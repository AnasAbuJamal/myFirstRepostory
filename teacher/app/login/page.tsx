'use client';

import {useState, type FormEvent} from 'react';
import Link from 'next/link';

function authError(status: number, code: string, signup: boolean) {
  if (status === 429) return 'Too many attempts. Wait a few minutes and try again.';
  if (status >= 500) return 'The sign-in service had a problem. Please try again shortly.';
  switch (code) {
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
    case 'EMAIL_ALREADY_IN_USE':
      return 'An account already uses this email. Select “Already have an account? Sign in” below.';
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_PASSWORD':
    case 'USER_NOT_FOUND':
      return 'The email or password is incorrect. Check both and try again.';
    case 'PASSWORD_TOO_SHORT': return 'Choose a password with at least 8 characters.';
    case 'PASSWORD_TOO_LONG': return 'Choose a password with at most 128 characters.';
    case 'INVALID_EMAIL': return 'Enter a valid email address.';
    case 'EMAIL_NOT_VERIFIED': return 'Verify your email before signing in.';
    case 'INVALID_ORIGIN': return 'This Teacher Studio address is not approved for sign-in. Contact the portal administrator.';
    case 'SIGNUP_DISABLED':
    case 'SIGN_UP_DISABLED': return 'Registration is closed. Contact your instructor.';
    case 'PASSWORD_COMPROMISED':
    case 'PASSWORD_FOUND_IN_BREACH': return 'Choose a different, unique password.';
  }
  if (!signup && status === 401) return 'Check your email and password and try again.';
  const reference = /^[A-Z][A-Z0-9_]{1,63}$/.test(code) ? code : String(status);
  return (signup ? 'Could not create the account. If you registered before, try signing in.' : 'Could not sign in. Please try again.') +
    ' If this continues, report error ' + reference + '.';
}

export default function Login(){
 const [signup,setSignup]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e:FormEvent){
  e.preventDefault();
  if(busy) return;
  setError('');
  if(signup && name.trim().length<2){setError('Enter your full name.');return;}
  if(signup && password.length>128){setError('Choose a password with at most 128 characters.');return;}
  setBusy(true);
  try{
   // Read the existing Neon handler response directly so rejected requests keep their error codes.
   const response=await fetch(signup?'/api/auth/sign-up/email':'/api/auth/sign-in/email',{
    method:'POST',credentials:'same-origin',redirect:'error',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({email:email.trim(),password,...(signup?{name:name.trim()}:{})})
   });
   const data=await response.json().catch(()=>null);
   if(!response.ok){
    setError(authError(response.status,typeof data?.code==='string'?data.code:'',signup));
    return;
   }
   if(!data?.user?.id){setError('Teacher Studio could not confirm your account. Try signing in again.');return;}
   if(signup && data.token===null){
    setSignup(false);setPassword('');
    setError('Check your email for a verification message, then sign in.');
    return;
   }
   window.location.assign('/dashboard');
  }catch{setError('Could not reach Teacher Studio. Check your connection and try again.');}
  finally{setBusy(false);}
 }
 return <main className="auth-page"><Link href="/" className="backlink">← LumenVale Teacher Studio</Link>
  <section className="auth-card"><span className="eyebrow">EDUCATOR ACCESS</span><h1>{signup?'Create an account':'Welcome back'}</h1>
   <p>{signup?'Create an account to request teacher access. Registration alone never grants teacher permissions.':'Sign in to manage curriculum and students.'}</p>
   <form onSubmit={submit}>
    {signup&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={100} required autoComplete="name"/></label>}
    <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label>
    <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required autoComplete={signup?'new-password':'current-password'}/></label>
    {error&&<div className="error" role="alert">{error}</div>}
    <button className="button primary" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Sign in'}</button>
   </form>
   <button className="text-button" disabled={busy} onClick={()=>{setSignup(!signup);setPassword('');setError('')}}>{signup?'Already have an account? Sign in':'New teacher? Create an account'}</button>
  </section>
 </main>;
}

