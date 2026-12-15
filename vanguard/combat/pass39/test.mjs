import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function keyGrand54('),j=s.indexOf("window.addEventListener('pointerup'",i);assert.ok(i>=0&&j>i);assert.ok(s.includes('nativeMenuKeyRelease41'));
let calls=0;const a={menu:'settings',keys:{},finished:false};const c=vm.createContext({grand54:a,inputCombat02:()=>({key:()=>{calls++;return {consumed:false};}}),interactionReady13:()=>false});vm.runInContext(s.slice(i,j),c);
const event=(key,kind)=>({key,target:{closest(q){return kind==='input'&&q.startsWith('input')||kind==='button'&&q.startsWith('button')?{}:null;}}});
for(const down of [true,false])for(const [key,kind] of [[' ','input'],['Enter','button'],[' ','button'],['Tab','other'],['End','input']])assert.equal(c.keyGrand54(event(key,kind),down),false);assert.equal(calls,0);
c.keyGrand54(event('w','other'),false);assert.equal(calls,1);a.menu=null;c.keyGrand54(event('w','other'),false);assert.equal(calls,2);
console.log('PASS: native menu keydown/keyup preserved; other releases and non-menu path unchanged');
