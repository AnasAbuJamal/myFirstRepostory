import Link from 'next/link';
import {requireTeacher} from '@/lib/roles';
import s from '../../../study/study.module.css';
export const dynamic='force-dynamic';

export default async function History(){
  const {sql,user}=await requireTeacher();
  const changes=await sql`
    SELECT h.score,h.points,h.feedback,h.recorded_at,p.title AS course,
      coalesce(t->>'title',h.assignment_id) AS task,a.display_name
    FROM lv_work_history h
    JOIN teacher_course_packs p ON p.id=h.pack_id AND p.teacher_user_id=h.owner_id
    JOIN lv_current_course_students c ON c.student_id=h.student_id AND c.pack_id=h.pack_id
    JOIN student_accounts a ON a.id=h.student_id
    LEFT JOIN LATERAL jsonb_array_elements(p.payload->'assignments') t ON t->>'id'=h.assignment_id
    WHERE h.owner_id=${user.id}
    ORDER BY h.recorded_at DESC,h.id DESC LIMIT 100`;
  return <main className="workspace">
    <div className={s.row}><h1>Grade history</h1>
      <Link href="/dashboard/courses/review" className="button primary">Review student work</Link></div>
    <p>Latest 100 changes to written grades and feedback for your current students. Times are in UTC.</p>
    {changes.length===0&&<p>No grades recorded yet.</p>}
    {changes.map((row,i)=><article key={i} className={s.notice}>
      <div className={s.row}>
        <span className={s.label}>{row.course} · {row.display_name}</span>
        <time>{new Date(row.recorded_at).toISOString().slice(0,19).replace('T',' ')} UTC</time>
      </div>
      <h2 dir="auto">{row.task}</h2>
      <strong>{row.score} / {row.points}</strong>
      <p dir="auto">{row.feedback || 'No written feedback.'}</p>
    </article>)}
  </main>;
}
