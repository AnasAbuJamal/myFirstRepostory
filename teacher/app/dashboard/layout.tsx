import Link from 'next/link';
import {requireTeacher} from '@/lib/roles';
import SessionControls from '../session-controls';

export default async function DashboardLayout({children}: {children: React.ReactNode}) {
  const {role} = await requireTeacher();
  return <>
    <div style={{display:'flex',alignItems:'center',justifyContent:'flex-end',gap:16,padding:'0.6rem 1rem',background:'var(--cream)'}}>
      {role === 'admin' && <Link className="button" href="/dashboard/instructors">Approve instructors</Link>}
      <SessionControls />
    </div>
    {children}
  </>;
}
