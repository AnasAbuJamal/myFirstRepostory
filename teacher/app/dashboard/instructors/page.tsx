import Link from 'next/link';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {requireTeacher} from '@/lib/roles';

async function administrator() {
  const account = await requireTeacher();
  if (account.role !== 'admin') redirect('/dashboard');
  return account;
}

async function approve(form: FormData) {
  'use server';
  const {user,sql} = await administrator();
  const input = z.object({
    id:z.string().trim().uuid(), email:z.string().trim().email().max(254),
    confirmed:z.literal('yes')
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect('/dashboard/instructors?result=invalid');
  const {id,email} = input.data;
  // Recheck authorization in the write. Never change an existing role.
  const rows = await sql`
    INSERT INTO teacher_memberships(auth_user_id,role)
    SELECT candidate.id::text,'teacher'
    FROM neon_auth."user" candidate
    JOIN teacher_memberships actor ON actor.auth_user_id=${user.id} AND actor.role='admin'
    WHERE candidate.id=${id}::uuid AND lower(candidate.email)=lower(${email})
      AND candidate.banned IS NOT TRUE AND candidate.id::text<>actor.auth_user_id
    ON CONFLICT(auth_user_id) DO NOTHING
    RETURNING auth_user_id`;
  redirect('/dashboard/instructors?result='+(rows.length?'approved':'unchanged'));
}

export default async function Instructors({searchParams}: {searchParams:Promise<{result?:string}>}) {
  await administrator();
  const {result} = await searchParams;
  return <main className="auth-page"><section className="auth-card">
    <Link className="backlink" href="/dashboard">← Teacher Studio</Link>
    <h1>Approve an instructor</h1>
    <p>Confirm the educator’s identity directly. Ask them for the email and account ID shown on their approval screen. Registration alone does not prove email ownership.</p>
    {result==='approved' && <p role="status">Instructor approved. They can refresh their approval page.</p>}
    {result==='unchanged' && <p role="alert">No role changed. Check both details and whether the account already has access.</p>}
    {result==='invalid' && <p role="alert">Enter a valid account ID and email, then confirm the identity check.</p>}
    <form action={approve}>
      <label>Account ID<input name="id" required autoComplete="off" maxLength={36} /></label>
      <label>Instructor email<input name="email" type="email" required autoComplete="off" maxLength={254} /></label>
      <label style={{display:'flex',alignItems:'center',gap:10}}><input style={{width:'auto'}} name="confirmed" type="checkbox" value="yes" required />I verified this instructor’s identity.</label>
      <button className="button primary" type="submit">Grant teacher access</button>
    </form>
  </section></main>;
}
