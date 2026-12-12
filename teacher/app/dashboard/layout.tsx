import Link from 'next/link';
import {requireTeacher} from '@/lib/roles';
import SessionControls from '../session-controls';

export default async function DashboardLayout({children}: {children: React.ReactNode}) {
  const {role} = await requireTeacher();
  return <>
    <div style={{display:'flex',alignItems:'center',justifyContent:'flex-end',gap:16,flexWrap:'wrap',padding:'0.6rem 1rem',background:'var(--cream)'}}>
      {role === 'admin' && <Link className="button" href="/dashboard/instructors">Approve instructors</Link>}
      <Link href="/dashboard/courses/review">Review work</Link>
      <Link href="/dashboard/courses/history">Grade history</Link>
      <SessionControls />
    </div>
    {children}
  </>;
}
