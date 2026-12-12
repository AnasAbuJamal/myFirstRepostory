'use client';

import {useEffect,useRef,useState} from 'react';
import {SessionEnded,studentRequest} from '../course';
import s from '../study.module.css';
import l from './library.module.css';

type Mark = {page:number;bookmark:boolean;note:string;start:number;end:number};
type Book = {
  id:string; title:string; subject:string; genre:string; course:string; room:string|null;
  pages:string[]; edition:string; revision:number; page:number; marks:Mark[];
  due:string|null; score:number|null; points:number; rewards:boolean; coins:number|null;
  questions:{prompt:string;choices:string[]}[];
};
type Word = {word:string;definition:string;example_sentence:string;arabic_gloss:string;
  mastery_level:number;interval_days:number;next_review_at:string};
const key='lv.study.session';

async function request(path:'library'|'reading/submit'|'vocabulary',body?:object) {
  const token=sessionStorage.getItem(key);
  if (!token) throw new SessionEnded();
  return studentRequest(path,body?'POST':'GET',token,body);
}

function pageMark(book:Book) {
  return book.marks.find(m=>m.page===book.page) ??
    {page:book.page,bookmark:false,note:'',start:0,end:0};
}

export default function Library(){
  const [books,setBooks]=useState<Book[]>([]);
  const [words,setWords]=useState<Word[]>([]);
  const [view,setView]=useState<'shelf'|'reader'|'cards'>('shelf');
  const [id,setId]=useState('');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('All');
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [draft,setDraft]=useState('');
  const [answers,setAnswers]=useState<Record<number,number>>({});
  const [shown,setShown]=useState<string>();
  const [term,setTerm]=useState('');
  const [example,setExample]=useState('');
  const [large,setLarge]=useState(false);
  const lock=useRef(false);
  const passage=useRef<HTMLDivElement>(null);
  const top=useRef<HTMLHeadingElement>(null);
  const book=books.find(b=>b.id===id);
  const mark=book && pageMark(book);
  const text=book?.pages[book.page] ?? '';
  const dirty=!!mark && draft!==mark.note;
  const filtered=books.filter(b=>(filter==='All'||(filter==='Completed')===(b.score!==null)) &&
    [b.title,b.course,b.subject,b.genre,b.room].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  async function run(fn:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');setNotice('');
    try{await fn();}
    catch(e){
      if(e instanceof SessionEnded){
        sessionStorage.removeItem(key);window.location.replace('/study');
      }else setError(e instanceof Error && e.constructor===Error ? e.message :
        'Unable to confirm the change. Check your connection and try again.');
    }finally{lock.current=false;setBusy(false);}
  }

  async function load(){
    const data=await request('library');
    setBooks(data.books);
  }
  useEffect(()=>{
    void run(load);
    function restore(e:PageTransitionEvent){if(e.persisted)window.location.reload();}
    window.addEventListener('pageshow',restore);
    return ()=>window.removeEventListener('pageshow',restore);
  },[]);
  useEffect(()=>{
    if(!dirty)return;
    function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true;}
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[dirty]);

  function focusPage(){
    requestAnimationFrame(()=>{top.current?.focus({preventScroll:true});top.current?.scrollIntoView({block:'start'});});
  }
  function open(b:Book){
    setId(b.id);setDraft(pageMark(b).note);setAnswers({});setView('reader');
    setError('');setNotice('');setTerm('');setExample('');focusPage();
  }
  async function save(patch:Partial<Mark>={},page=book?.page){
    if(!book||!mark||page===undefined)return;
    const changed={...mark,note:draft,...patch};
    const marks=book.marks.filter(m=>m.page!==book.page);
    if(changed.bookmark||changed.note||changed.end>changed.start)marks.push(changed);
    const result=await request('library',{type:'save',assignment:id,edition:book.edition,
      page,revision:book.revision,marks});
    const next={...book,page,revision:result.revision,marks};
    setBooks(prev=>prev.map(b=>b.id===id?next:b));
    setDraft(pageMark(next).note);
    setNotice('Saved to your account.');
    if(page!==book.page){setTerm('');setExample('');focusPage();}
  }

  function go(target:'shelf'|'cards'){
    void run(async()=>{
      if(view==='reader' && dirty)await save();
      if(target==='cards'){setWords((await request('vocabulary')).words);setShown(undefined);}
      else await load();
      setView(target);setId('');setDraft('');setNotice('');window.scrollTo(0,0);
    });
  }
  function highlight(){
    const selection=window.getSelection();
    const root=passage.current;
    if(!root||!selection||!selection.rangeCount||selection.isCollapsed||
       !root.contains(selection.anchorNode)||!root.contains(selection.focusNode)){
      setError('Select text inside the book first.');return;
    }
    const selected=selection.getRangeAt(0);
    const prefix=selected.cloneRange();prefix.selectNodeContents(root);
    prefix.setEnd(selected.startContainer,selected.startOffset);
    const start=prefix.toString().length, end=start+selected.toString().length;
    selection.removeAllRanges();
    void run(()=>save({start,end}));
  }
  async function review(w:Word,correct:boolean){
    await request('vocabulary',{word:w.word,definition:w.definition,
      exampleSentence:w.example_sentence||'',arabicGloss:w.arabic_gloss||'',reviewedCorrect:correct});
    setWords((await request('vocabulary')).words);setShown(undefined);setNotice('Review scheduled.');
  }

  return <main className={s.study}>
    <header className={s.head}>
      <a className={s.brand} href="/study">✦ LumenVale</a>
      <nav className={s.tools+" "+l.navigation} aria-label="Study">
        <a href="/study">My lessons</a>
        <button disabled={busy} onClick={()=>go('shelf')}>Bookshelf</button>
        <button disabled={busy} onClick={()=>go('cards')}>Word cards</button>
        <button disabled={busy} onClick={()=>void run(async()=>{
          if(dirty && !window.confirm('Discard the unsaved note and sign out?'))return;
          const token=sessionStorage.getItem(key);
          sessionStorage.removeItem(key);sessionStorage.removeItem('lv.study.chapter');
          try{if(token)await studentRequest('session','DELETE',token);}
          finally{window.location.replace('/study');}
        })}>Sign out</button>
      </nav>
    </header>
    <div className={l.wrap}>
      {error&&<div role="alert" className={s.error+" "+l.alert}>{error}</div>}
      {notice&&<div role="status" className={l.toast}>{notice}</div>}
      {view==='shelf'&&<>
        <div className={s.label}>Student collection</div>
        <h1>Reading library</h1>
        <div className={l.search}>
          <input aria-label="Search assigned books" type="search" placeholder="Search by title, subject, course or room"
            value={query} onChange={e=>setQuery(e.target.value)}/>
          <select aria-label="Reading status" value={filter} onChange={e=>setFilter(e.target.value)}>
            <option>All</option><option>Assigned</option><option>Completed</option>
          </select>
        </div>
        <div className={l.shelf}>
          {filtered.map(b=><article key={b.id} className={l.book}>
            <div className={l.cover}>
              <small>{b.subject} · {b.room}</small><h2 dir="auto">{b.title}</h2><span>✦</span><small>{b.genre}</small>
            </div>
            <div className={l.info}>
              <div className={s.label}>{b.course}</div>
              <p>Page {b.page+1} of {b.pages.length}</p>
              {b.due&&<p>Due <time>{b.due}</time></p>}
              {b.score!==null&&<p>Completed · {b.score} / {b.points}</p>}
              <button disabled={busy} className="button primary" onClick={()=>open(b)}>
                {b.score!==null?'Review book':b.revision?'Continue reading':'Start reading'}</button>
            </div>
          </article>)}
        </div>
        {!filtered.length&&<p>{busy?'Loading books…':books.length?'No matching books.':'Your assigned books will appear here.'}</p>}
      </>}
      {view==='reader'&&book&&mark&&<div className={l.layout}>
        <article className={s.paper}>
          <div className={s.row}>
            <span className={s.label}>{book.subject} · {book.genre}</span>
            <button className={s.link} onClick={()=>setLarge(!large)}>{large?'Standard text':'Larger text'}</button>
          </div>
          <h1 ref={top} tabIndex={-1} dir="auto">{book.title}</h1>
          <div className={l.rule}><span>✦</span></div>
          <div className={s.reading} style={large?{fontSize:'1.55rem'}:undefined} dir="auto" ref={passage}>
            {text.slice(0,mark.start)}{mark.end>mark.start&&<mark>{text.slice(mark.start,mark.end)}</mark>}{text.slice(mark.end)}
          </div>
          <div className={l.controls}>
            <button disabled={busy||book.page===0} onClick={()=>void run(()=>save({},book.page-1))}>Previous</button>
            <span aria-live="polite">Page {book.page+1} of {book.pages.length}</span>
            <button disabled={busy||book.page+1===book.pages.length} onClick={()=>void run(()=>save({},book.page+1))}>Next</button>
          </div>
          <div className={s.row}>
            <button className={s.link} disabled={busy} onClick={()=>void run(()=>save({bookmark:!mark.bookmark}))}>
              {mark.bookmark?'Remove bookmark':'Bookmark page'}</button>
            <button title="Save one highlighted passage per page" className={s.link} disabled={busy} onMouseDown={e=>e.preventDefault()} onClick={highlight}>Highlight selection</button>
            {mark.end>mark.start&&<button className={s.link} disabled={busy} onClick={()=>void run(()=>save({start:0,end:0}))}>Clear highlight</button>}
          </div>
          {book.page===book.pages.length-1 && <section className={s.finish}>
            {book.score!==null?<div>
              <h2>Reading score · {book.score} / {book.points}</h2>
              {book.coins?<p>Earned {book.coins} coins</p>:book.rewards && book.points>0 && book.score>=book.points*.8 &&
                <button disabled={busy} className="button primary" onClick={()=>void run(async()=>{
                  await request('library',{type:'claim',assignment:id});await load();
                })}>Claim reading reward</button>}
            </div>:book.questions.length>0&&<form onSubmit={e=>{
              e.preventDefault();
              void run(async()=>{
                if(dirty)await save();
                await request('reading/submit',{assignmentId:id,answers:book.questions.map((_,i)=>answers[i])});
                await load();setNotice('Reading assessment submitted.');
              });
            }}>
              <h2>Reading assessment</h2>
              {book.questions.map((q,i)=><fieldset key={i} disabled={busy}>
                <legend dir="auto">{i+1}. {q.prompt}</legend>
                {q.choices.map((choice,j)=><label key={j}>
                  <input type="radio" name={'question'+i} required checked={answers[i]===j}
                    onChange={()=>setAnswers({...answers,[i]:j})}/><bdi>{choice}</bdi>
                </label>)}
              </fieldset>)}
              <button className="button primary" disabled={busy||book.questions.some((_,i)=>answers[i]===undefined)}>Submit assessment</button>
            </form>}
          </section>}
        </article>
        <aside className={l.desk}>
          <div className={s.label}>Reading tools</div>
          <h2>My pages</h2>
          <div className={l.pages}>{book.pages.map((_,i)=>{
            const entry=book.marks.find(m=>m.page===i);
            return <button key={i} disabled={busy} aria-label={'Go to page '+(i+1)+(entry?.bookmark?', bookmarked':'')}
              aria-current={book.page===i?'page':undefined} onClick={()=>void run(()=>save({},i))}>
              {i+1}{entry?.bookmark?' ★':entry?' •':''}</button>;
          })}</div>
          <small>★ Bookmark · • Note or highlight</small>
          <label>Private note · page {book.page+1}
            <textarea rows={5} maxLength={1200} disabled={busy} value={draft} dir="auto" onChange={e=>setDraft(e.target.value)}/>
          </label>
          <button className={s.link} disabled={busy||!dirty} onClick={()=>void run(()=>save())}>Save note</button>
          <hr/>
          <h2>New word card</h2>
          <form onSubmit={e=>{
            e.preventDefault();
            const form=e.currentTarget;
            const definition=String(new FormData(form).get('definition')??'').trim();
            void run(async()=>{
              await request('vocabulary',{word:term.trim(),definition,exampleSentence:example.trim()});
              setTerm('');setExample('');form.reset();setNotice('Saved to Word cards.');
            });
          }}>
            {mark.end>mark.start&&<button className={s.link} type="button" onClick={()=>{
              const quote=text.slice(mark.start,mark.end);
              setTerm(quote.slice(0,80));setExample(quote.slice(0,500));
            }}>Use highlight</button>}
            <label>Term<input required maxLength={80} value={term} onChange={e=>setTerm(e.target.value)}/></label>
            <label>Meaning<input required name="definition" minLength={2} maxLength={500}/></label>
            <label>Example<input value={example} maxLength={500} onChange={e=>setExample(e.target.value)}/></label>
            <button className="button primary" disabled={busy}>Save card</button>
          </form>
        </aside>
      </div>}
      {view==='cards'&&<>
        <div className={s.label}>Vocabulary · earliest review first</div>
        <h1>Word cards</h1>
        {!words.length&&<p>Open a book to save a word and its meaning.</p>}
        <div className={l.shelf}>{words.map(w=><section className={s.paper} key={w.word}>
          <div className={s.label}>Review {new Date(w.next_review_at).toLocaleDateString()} · {w.interval_days} {Number(w.interval_days)===1?'day':'days'}</div>
          <h2 dir="auto">{w.word}</h2>
          {shown!==w.word?<button className={s.link} onClick={()=>setShown(w.word)}>Reveal meaning</button>:<>
            <p dir="auto">{w.definition}</p><p dir="auto">{w.example_sentence}</p>
            {w.arabic_gloss&&<p dir="auto">{w.arabic_gloss}</p>}
            <div className={s.row}>
              <button disabled={busy} className={s.link} onClick={()=>void run(()=>review(w,false))}>Study again</button>
              <button disabled={busy} className="button primary" onClick={()=>void run(()=>review(w,true))}>I remembered</button>
            </div>
          </>}
        </section>)}</div>
      </>}
    </div>
  </main>;
}
