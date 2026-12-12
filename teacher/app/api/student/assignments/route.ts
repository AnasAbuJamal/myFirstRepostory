import {NextResponse} from 'next/server';
import {z} from 'zod';
import {requireStudent,studentJson,studentError,studentCors} from '@/lib/student/auth';

export const dynamic='force-dynamic';
export function OPTIONS(){return new NextResponse(null,{status:204,headers:studentCors});}

const write=z.object({
  packId:z.string().uuid(),task:z.string().min(1).max(100),
  edition:z.string().regex(/^[a-f0-9]{64}$/),revision:z.number().int().min(0).max(2147483646),
  body:z.string().max(10000),action:z.enum(['save','submit'])
}).strict().refine(v=>v.action==='save'||v.body.trim().length>0);

export async function GET(request:Request){
  try {
    const {sql,student}=await requireStudent(request);
    const work=await sql`
      SELECT w.pack_id AS "packId",w.assignment_id task,w.edition,w.due_date due,
        w.title,w.prompt,w.points,coalesce(d.revision,0) revision,
        coalesce(r.response,d.body,'') body,d.updated_at saved,
        coalesce(d.edition<>w.edition,false) changed,r.submitted_at submitted,
        r.score,r.feedback,r.graded_at graded
      FROM lv_student_work w
      LEFT JOIN lv_work_draft d USING(student_id,pack_id,assignment_id)
      LEFT JOIN lv_assignment_response r USING(student_id,pack_id,assignment_id)
      WHERE w.student_id=${student.id} ORDER BY w.due_date NULLS LAST,w.title`;
    return studentJson({work});
  }catch(error){return studentError(error);}
}

export async function POST(request:Request){
  try {
    const {sql,student}=await requireStudent(request);
    const v=write.parse(await request.json());
    const [row]=await sql`SELECT lv_write_assignment(${student.id},${v.packId},${v.task},
      ${v.edition},${v.revision},${v.body},${v.action==='submit'}) status, now() AS stamp`;
    if(row.status===403)return studentJson({error:'Unavailable assignment'},403);
    if(row.status===409)return studentJson({error:'Assignment or response changed'},409);
    if(row.status!==200)return studentJson({error:'Invalid response'},400);
    return studentJson({stamp:row.stamp});
  }catch(error){return studentError(error);}
}
