'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { catalog, receipt, SessionEnded, studentRequest, type Catalog, type Chapter, type Selection } from './course';
import s from './study.module.css';
import {WrittenWork} from './written-work';

const sessionKey = 'lv.study.session';
const positionKey = 'lv.study.chapter';

function Flashcard({term, definition, reviewed}: {
  term: string; definition: string; reviewed: () => void;
}) {
  const [recall,setRecall] = useState(false);
  const [show,setShow] = useState(false);
  const [answer,setAnswer] = useState('');
  const [feedback,setFeedback] = useState('');
  const normalize = (value:string) => value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();

  function check(event: FormEvent) {
    event.preventDefault();
    if (!answer.trim()) return;
    if (normalize(answer) === normalize(term)) {
      setFeedback('That matches the term on the card.');
      reviewed();
    } else {
      setFeedback('Try the exact term or reveal it to compare.');
    }
  }

  return <section className={s.card}>
    <div className={s.row}>
      <span className={s.label}>Flashcard</span>
      <button type="button" className={s.link} onClick={()=>{
        setRecall(!recall); setShow(false); setAnswer(''); setFeedback('');
      }}>{recall ? 'Read the card' : 'Type the term'}</button>
    </div>
    <h2 dir="auto">{recall ? definition : term}</h2>
    {recall && <form onSubmit={check}>
      <label>Your answer<input dir="auto" value={answer} required maxLength={180} autoComplete="off"
        onChange={event=>{setAnswer(event.target.value);setFeedback('');}} /></label>
      <button type="submit" disabled={!answer.trim()} className="button primary">Check answer</button>
      <div role="status">{feedback && <p>{feedback}</p>}</div>
    </form>}
    <button type="button" className={s.link} aria-expanded={show}
      onClick={()=>{setShow(!show); if(!show) reviewed();}}>
      {show ? 'Hide answer' : 'Reveal answer'}
    </button>
    {show && <p dir="auto" role="status">{recall ? term : definition}</p>}
  </section>;
}

function Reader({chapter, done, busy, complete, result}: {
  chapter: Chapter; done: boolean; busy: boolean; complete: () => void; result: string;
}) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [choices, setChoices] = useState<Record<number, string>>({});
  const {lesson} = chapter;
  const ready = lesson.activities.every((item, i) =>
    item.type === 'card' ? revealed[i] : choices[i] === item.answer);

  return <article className={s.paper}>
    <div className={s.label}>{lesson.room ? 'Room ' + lesson.room : 'Reading'} {done && ' · Completed'}</div>
    <h1 dir="auto">{lesson.title || chapter.title}</h1>
    <div className={s.reading} dir="auto">{lesson.content}</div>
    {lesson.activities.map((item, i) => {
      if (item.type === 'card') return <Flashcard key={i} term={item.prompt} definition={item.answer}
        reviewed={()=>setRevealed(previous=>({...previous, [i]:true}))} />;
      const correct = choices[i] === item.answer;
      return <section className={s.practice} key={i}>
        <span className={s.label}>Practice</span>
        <h2 dir="auto">{item.prompt}</h2>
        <div role="group" aria-label={item.prompt}>
          {item.options.map((option, n) => <button type="button" key={n} className={s.option}
            aria-pressed={choices[i] === option} data-correct={correct && choices[i] === option}
            onClick={() => setChoices({...choices,[i]:option})}>
            <span>{String.fromCharCode(65+n)}</span><bdi>{option}</bdi>
          </button>)}
        </div>
        <div role="status">{choices[i] !== undefined && <p dir="auto">
          {correct ? 'Correct. ' + (item.explanation ?? '') : 'Try again. Look for evidence in the reading.'}
        </p>}</div>
      </section>;
    })}
    <footer className={s.finish}>
      {result ? <strong role="status">{result}</strong> : <>
        <button className="button primary" onClick={complete} disabled={!ready || busy}>
          {done ? 'Finish review' : 'Complete lesson'}
        </button>
        {!ready && <span>Review each card and answer the practice questions to finish.</span>}
      </>}
    </footer>
  </article>;
}

export default function Study() {
  const [data,setData] = useState<Catalog>();
  const [selection,setSelection] = useState<Selection>();
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState('');
  const [result,setResult] = useState('');
  const [attempt,setAttempt] = useState(0);
  const [connected,setConnected] = useState(false);
  const lock = useRef(false);
  const reader = useRef<HTMLDivElement>(null);

  const unsaved=useRef(new Set<string>());
  function changeDraft(id:string,dirty:boolean){
    if(dirty)unsaved.current.add(id);else unsaved.current.delete(id);
  }
  function canLeave(){
    if(!unsaved.current.size)return true;
    return window.confirm('Leave without saving your assignment changes?');
  }
  useEffect(()=>{
    function warn(e:BeforeUnloadEvent){
      if(unsaved.current.size){e.preventDefault();e.returnValue=true;}
    }
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[]);

  function clear() {
    unsaved.current.clear();
    sessionStorage.removeItem(sessionKey);
    sessionStorage.removeItem(positionKey);
    setData(undefined);
    setSelection(undefined);
    setConnected(false);
    setResult('');
  }

  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try { await action(); }
    catch (err) {
      if (err instanceof SessionEnded) {
        clear();
        setError('Your access changed. Ask your instructor for a new activation code.');
      } else {
        setError(err instanceof Error && err.constructor === Error ? err.message :
          'Could not confirm your progress. Check your connection and refresh.');
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function loadCourses() {
    const token = sessionStorage.getItem(sessionKey);
    if (!token) {clear(); return;}
    setConnected(true);
    const next = catalog.parse(await studentRequest('courses','GET',token));
    const saved = sessionStorage.getItem(positionKey);
    const chapters = next.courses.flatMap(course => course.curriculum.modules.map(module => ({
      packId:course.packId, moduleId:module.id, done:course.completed.includes(module.id)
    })));
    const current = chapters.find(c => saved === c.packId + '/' + c.moduleId)
      ?? chapters.find(c => !c.done) ?? chapters[0];
    setSelection(current && {packId:current.packId,moduleId:current.moduleId});
    setResult('');
    unsaved.current.clear();
    setData(next);
    setAttempt(value=>value+1);
  }

  useEffect(() => {
    void run(loadCourses);
    function restore(event: PageTransitionEvent) { if (event.persisted) window.location.reload(); }
    window.addEventListener('pageshow',restore);
    return () => window.removeEventListener('pageshow',restore);
  }, []);

  function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get('code') ?? '').trim();
    if (!/^[\w-]{43}$/.test(code)) {setError('Paste the entire 43-character code from your teacher.');return;}
    void run(async () => {
      const session = await studentRequest('session','POST',undefined,{activationCode:code});
      if (!/^[\w-]{43}$/.test(session?.accessToken ?? '')) throw new Error('Could not verify this student session.');
      sessionStorage.setItem(sessionKey,session.accessToken);
      sessionStorage.removeItem(positionKey);
      await loadCourses();
    });
  }

  function select(packId:string,moduleId:string) {
    if(!canLeave())return;
    unsaved.current.clear();
    sessionStorage.setItem(positionKey,packId+'/'+moduleId);
    setSelection({packId,moduleId});
    setAttempt(value=>value+1);
    setResult('');
    setError('');
    reader.current?.focus();
    reader.current?.scrollIntoView({block:'start'});
  }

  function finish() {
    if (!selection || !data) return;
    void run(async () => {
      const token = sessionStorage.getItem(sessionKey);
      if (!token) throw new SessionEnded();
      const saved = receipt.parse(await studentRequest('courses/complete','POST',token,selection));
      setData({...data,balance:saved.balance,xp:saved.xp,courses:data.courses.map(c =>
        c.packId === selection.packId ? {...c,completed:Array.from(new Set([...c.completed,selection.moduleId]))} : c)});
      setResult(saved.awarded > 0 ? 'Lesson complete · +' + saved.awarded + ' coins' : 'Review complete · No additional coins');
    });
  }

  const course = data?.courses.find(c=>c.packId===selection?.packId);
  const chapter = course?.curriculum.modules.find(m=>m.id===selection?.moduleId);
  const work = course?.curriculum.assignments.filter(task=>!task.moduleId || task.moduleId===chapter?.id)
    .sort((a,b)=>(a.dueDate || '9999').localeCompare(b.dueDate || '9999')) ?? [];
  const alert = error && <p className={s.error} role="alert">{error}</p>;
  return <main className={s.study}>
    <header className={s.head}>
      <Link href="/" className={s.brand}>✦ LumenVale</Link>
      {data && <span className={s.balance}>{data.balance.toLocaleString('en-US')} coins · {data.xp} XP</span>}
      {connected && <div className={s.tools}>
        {data && <a href="/study/library">Reading library</a>}
        <button disabled={busy} onClick={()=>{if(canLeave())void run(loadCourses);}}>Refresh</button>
        <button disabled={busy} onClick={()=>void run(async()=>{
          if(!canLeave())return;
          const token=sessionStorage.getItem(sessionKey);
          clear();
          if (token) {
            try { await studentRequest('session','DELETE',token); }
            catch (err) {
              if (!(err instanceof SessionEnded)) throw new Error('Signed out of this tab. The server could not confirm sign-out.');
            }
          }
        })}>Sign out</button>
      </div>}
    </header>
    {!connected ? <section className={s.login}>
      <div className={s.label}>Student access</div>
      <h1>Open your classroom</h1>
      <p>Use the one-time code from your instructor. Keep this tab open while you study.</p>
      <form onSubmit={activate}>
        <label>Activation code<input name="code" autoComplete="off" required spellCheck={false} placeholder="Paste your code" /></label>
        {alert}
        <button disabled={busy} className="button primary">{busy ? 'Opening…' : 'Open my lessons'}</button>
      </form>
    </section> : !data ? <section className={s.login}>{alert || 'Loading your courses…'}</section> :
    <div className={s.grid}>
      <aside className={s.sidebar}>
        <h2>My courses</h2>
        {data.courses.map(c=><section key={c.packId}>
          <div className={s.label}>{c.curriculum.subject}</div>
          <h3 dir="auto">{c.title}</h3>
          <small>{c.curriculum.modules.filter(m=>c.completed.includes(m.id)).length} of {c.curriculum.modules.length} complete</small>
          {c.curriculum.modules.map((m,i)=><button className={s.chapter} key={m.id} disabled={busy}
            aria-current={course===c && chapter===m?'step':undefined} onClick={()=>select(c.packId,m.id)}>
            <span>{c.completed.includes(m.id)?'✓':i+1}</span><bdi>{m.title}</bdi>
          </button>)}
        </section>)}
        {data.pathways.map(path=><section key={path.id}>
          <div className={s.label}>Learning pathway</div>
          <h3 dir="auto">{path.title}</h3>
          <p dir="auto">{path.description}</p>
          {path.courses.slice().sort((a,b)=>a.sequence-b.sequence).map(step=>{
            const linked=data.courses.find(c=>c.packId===step.courseId);
            if(!linked?.curriculum.modules.length) return null;
            const next=linked.curriculum.modules.find(m=>!linked.completed.includes(m.id)) ?? linked.curriculum.modules[0];
            return <button key={step.courseId} disabled={busy} className={s.link}
              onClick={()=>select(linked.packId,next.id)}>{step.sequence}. {linked.title} · {step.required?'Required':'Elective'}</button>;
          })}
        </section>)}
      </aside>
      <div ref={reader} tabIndex={-1} className={s.reader}>
        {alert}
        {course && course.curriculum.announcements.length>0 && <section className={s.notice}>
          <h2>Class announcements</h2>
          {course.curriculum.announcements.map(note=><details key={note.id}>
            <summary><bdi>{note.title}</bdi> {note.date && <time>{note.date}</time>}</summary>
            <p dir="auto">{note.body}</p>
          </details>)}
        </section>}
        {course&&work.length>0&&<WrittenWork key={attempt} packId={course.packId} tasks={work} onDirty={changeDraft}/>}
        {chapter && course ? <Reader key={course.packId+'/'+chapter.id+'/'+attempt} chapter={chapter}
          done={course.completed.includes(chapter.id)} busy={busy} complete={finish} result={result}/> :
          <div className={s.paper}><h1>Waiting for lessons</h1><p>Refresh after your teacher publishes a chapter to your class.</p></div>}
      </div>
    </div>}
  </main>;
}
