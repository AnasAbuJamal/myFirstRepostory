'use client';

import {useEffect,useRef,useState} from 'react';
import {studentRequest,SessionEnded,type Catalog} from './course';
import s from './study.module.css';

type Task=Catalog['courses'][number]['curriculum']['assignments'][number];
type RecordRow={
  packId:string;task:string;title:string;prompt:string;points:number;due:string|null;
  edition:string;revision:number;changed:boolean;body:string;saved:string|null;
  submitted:string|null;score:number|null;feedback:string|null;graded:string|null;
};
const dateText=(time:string)=>new Date(time).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'});

function failure(e:unknown){
  if(e instanceof SessionEnded)return 'Your session ended. Copy your work before signing in again.';
  return e instanceof Error && e.constructor===Error?e.message:'Could not confirm your work. Check your connection and try again.';
}

function request(data?:object){
  const token=sessionStorage.getItem('lv.study.session');
  if(!token)throw new SessionEnded();
  return studentRequest('assignments',data?'POST':'GET',token,data);
}

function ResponseForm({initial,onDirty}:{initial:RecordRow;onDirty:(changed:boolean)=>void}){
  const [row,setRow]=useState(initial);
  const [text,setText]=useState(row.body);
  const [confirm,setConfirm]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  async function send(action:'save'|'submit'){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');setMessage('');
    try{
      const result=await request({action,packId:row.packId,task:row.task,edition:row.edition,
        revision:row.revision,body:text});
      const submit=action==='submit';
      setRow({...row,body:text,changed:false,revision:row.revision+1,
        submitted:submit?result.stamp:null,saved:submit?null:result.stamp});
      setMessage(submit?'Submitted to your instructor.':'Draft saved.');
      onDirty(false);
    }catch(e){setError(failure(e));}
    finally{lock.current=false;setBusy(false);setConfirm(false);}
  }
  const late=row.due && (row.submitted||new Date().toISOString()).slice(0,10)>row.due;
  const graded=row.score!==null;
  return <details className={s.written}>
    <summary>
      <bdi>{row.title}</bdi> {row.due&&<time>Due {row.due}</time>}
      <span className={s.workStatus}>{graded?'Graded':row.submitted?'Submitted':row.revision?'Draft':'To do'}</span>
    </summary>
    <p dir="auto">{row.prompt}</p>
    <small>{row.points} points {row.due&&' · Deadline at the end of the day UTC'} {late&&(row.submitted?' · Submitted late':' · Past due')}</small>
    {row.submitted?<div>
      <h3>Your submission</h3>
      <p dir="auto">{row.body}</p>
      <small>Submitted {dateText(row.submitted)}</small>
      {graded?<div className={s.returned}>
        <strong>Grade · {row.score} / {row.points}</strong>
        {row.feedback&&<><h3>Instructor feedback</h3><p dir="auto">{row.feedback}</p></>}
        {row.graded&&<small>Graded {dateText(row.graded)}</small>}
      </div>:<p>Awaiting review. Refresh to check for feedback.</p>}
    </div>:<>
      {row.changed&&<p role="alert">Your instructor changed the assignment. Review your draft against the new instructions.</p>}
      <label>Your response
        <textarea dir="auto" maxLength={10000} rows={6} value={text} disabled={busy}
          onChange={e=>{setText(e.target.value);onDirty(e.target.value!==row.body);setConfirm(false);setMessage('');}}/>
      </label>
      <div className={s.row}>
        <small>{text!==row.body?'Unsaved changes':row.saved?'Private draft · '+dateText(row.saved):'Only you can see your draft.'}</small>
        <small>{text.length.toLocaleString('en-US')} / 10,000</small>
      </div>
      {confirm?<div className={s.returned}>
        <p>Submit your final answer? You cannot edit it after submission.</p>
        <div className={s.row}>
          <button className={s.link} disabled={busy} onClick={()=>setConfirm(false)}>Keep editing</button>
          <button className="button primary" disabled={busy} onClick={()=>void send('submit')}>Confirm submission</button>
        </div>
      </div>:<div className={s.row}>
        <button className={s.link} disabled={busy||text===row.body} onClick={()=>void send('save')}>Save draft</button>
        <button className="button primary" disabled={busy||!text.trim()} onClick={()=>setConfirm(true)}>Submit work</button>
      </div>}
    </>}
    {message&&<p role="status">{message}</p>}
    {error&&<p role="alert" className={s.error}>{error}</p>}
  </details>;
}

export function WrittenWork({packId,tasks,onDirty}:{packId:string;tasks:Task[];onDirty:(id:string,value:boolean)=>void}){
  const [rows,setRows]=useState<RecordRow[]>();
  const [error,setError]=useState('');
  useEffect(()=>{
    let live=true;
    Promise.resolve().then(()=>request()).then(data=>{if(live)setRows(data.work);})
      .catch(e=>{if(live)setError(failure(e));});
    return ()=>{live=false;};
  },[]);
  return <section className={s.notice}>
    <h2>Assigned work</h2>
    {error?<p role="alert">{error}</p>:!rows?<p>Checking assignments…</p>:tasks.map(task=>{
      const row=rows.find(r=>r.packId===packId&&r.task===task.id);
      return row?<ResponseForm key={task.id} initial={row} onDirty={value=>onDirty(task.id,value)}/>:
        <p key={task.id}><bdi>{task.title}</bdi> · Refresh to check your classroom access.</p>;
    })}
  </section>;
}
