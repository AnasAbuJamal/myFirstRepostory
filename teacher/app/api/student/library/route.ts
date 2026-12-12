import {NextResponse} from 'next/server';
import {z} from 'zod';
import {requireStudent,studentJson,studentError,studentCors} from '@/lib/student/auth';

export const dynamic='force-dynamic';
export function OPTIONS(){return new NextResponse(null,{status:204,headers:studentCors});}

const question=z.object({prompt:z.string(),choices:z.array(z.string())});
const pageNumber=z.number().int().min(0).max(10000);
const mark=z.object({
  page:pageNumber, bookmark:z.boolean(), note:z.string().max(1200),
  start:z.number().int().min(0), end:z.number().int().min(0)
}).strict();
const action=z.discriminatedUnion('type',[
  z.object({type:z.literal('claim'),assignment:z.string().uuid()}).strict(),
  z.object({type:z.literal('save'),assignment:z.string().uuid(),edition:z.string().regex(/^[a-f0-9]{64}$/),
    revision:z.number().int().nonnegative(),page:pageNumber,marks:z.array(mark).max(100)}).strict()
]);

export async function GET(request:Request) {
  try {
    const {sql,student}=await requireStudent(request);
    const rows=await sql`
      SELECT v.assignment_id id, v.title,v.genre,v.pages,v.subject,v.course,v.room_code room,
             v.edition,v.points,v.due_date::text due,v.points_earned::float8 score,
             coalesce(r.page,0) page,coalesce(r.marks,'[]'::jsonb) marks,coalesce(r.revision,0) revision,
             l.questions,coalesce(policy.enabled,false) AS rewards,claim.coins
      FROM lv_library_access v JOIN lessons l ON l.id=v.lesson_id
      LEFT JOIN lv_reading_state r USING(student_id,lesson_id,edition)
      LEFT JOIN academic_reward_policies policy ON policy.event_type='reading_complete'
      LEFT JOIN academic_reward_claims claim ON claim.student_id=v.student_id
        AND claim.event_type='reading_complete' AND claim.source_id=v.lesson_id::text
      WHERE v.student_id=${student.id}
      ORDER BY v.due_date NULLS LAST,v.created_at DESC`;
    // Allow only display fields, including when teachers add richer grading metadata.
    return studentJson({books:rows.map(({questions,...book})=>({
      ...book,questions:z.array(question).parse(questions)
    }))});
  } catch(error){return studentError(error);}
}

export async function POST(request:Request) {
  try {
    const {sql,student}=await requireStudent(request);
    const body=action.parse(await request.json());
    if (body.type==='claim') {
      const [row]=await sql`SELECT awarded,balance::float8 balance FROM lv_claim_reading(${student.id},${body.assignment})`;
      return row?studentJson(row):studentJson({error:'No eligible assessment'},403);
    }
    const [book]=await sql`SELECT pages,edition FROM lv_library_access
      WHERE student_id=${student.id} AND assignment_id=${body.assignment}`;
    if (!book) return studentJson({error:'Assignment unavailable'},403);
    if (book.edition!==body.edition) return studentJson({error:'New edition'},409);
    const pages=z.array(z.string()).parse(book.pages);
    if (body.page>=pages.length || new Set(body.marks.map(m=>m.page)).size!==body.marks.length ||
      body.marks.some(m=>m.page>=pages.length || m.end<m.start || m.end>pages[m.page].length)) {
      return studentJson({error:'Invalid page or selection'},400);
    }
    const [saved]=await sql`
      INSERT INTO lv_reading_state AS state(student_id,lesson_id,edition,page,marks)
      SELECT student_id,lesson_id,edition,${body.page},${JSON.stringify(body.marks)}::jsonb
      FROM lv_library_access WHERE student_id=${student.id} AND assignment_id=${body.assignment} AND edition=${body.edition}
      ON CONFLICT(student_id,lesson_id,edition) DO UPDATE SET
        page=excluded.page,marks=excluded.marks,revision=state.revision+1,updated_at=now()
      WHERE state.revision=${body.revision}
      RETURNING revision`;
    return saved?studentJson(saved):studentJson({error:'Reading state changed'},409);
  } catch(error){return studentError(error);}
}
