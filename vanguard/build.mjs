import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url));
const scratch=mkdtempSync(join(tmpdir(),'vanguard-build-'));
const source=join(root,'source','base.html');
const expected='f29c51540eeebdb1d5959d3fb7bb4416e38924adf2bb547819034fe8aaf385eb';
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
if(sha(source)!==expected)throw new Error('Unexpected base source checksum');
const passes=[];
function run(args){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(r.status!==0)throw new Error('Failed: '+args.join(' '),{cause:r.error});}
function apply(dir,label,test=false){const next=join(scratch,label+'.html');run([join(root,dir,'build.mjs'),current,next]);if(test)run([join(root,dir,'test.mjs'),next]);passes.push(label);current=next;}
let current=source;
try{
 for(let n=1;n<=26;n++){const p='pass'+String(n).padStart(2,'0');apply(p,'original-'+p);}
 for(let n=1;n<=40;n++){const p='pass'+String(n).padStart(2,'0');apply('combat/'+p,'combat-'+p,n>=3);}
 const html=readFileSync(current,'utf8');let i=0;
 for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)){if(!m[1].trim())continue;const file=join(scratch,'script-'+(++i)+'.js');writeFileSync(file,m[1]);run(['--check',file]);}
 if(i<6||!html.includes('campaignHint44')||!html.includes('nativeMenuKeyRelease41')||!html.includes('focusOverlay38')||!html.includes('styleIfChanged37')||!html.includes('refreshCameraToggle36')||!html.includes('samples35')||!html.includes('refreshPreferenceForm34')||!html.includes('attributeIfChanged33')||!html.includes('preferenceStatus32')||!html.includes('returnContext31')||!html.includes('copyPracticeContext30')||!html.includes('clearPresentation29')||!html.includes('scoreText28')||!html.includes('objectiveStatus27')||!html.includes('altitudeRange26')||!html.includes('toggleView25')||!html.includes('aircraftCamera24')||!html.includes('aircraftStatus23')||!html.includes('groundStatus22')||!html.includes('syncPlayerVisual21')||!html.includes('groundCamera20')||!html.includes('driveGround19')||!html.includes('sampleFrame18')||!html.includes('writeNpcPose17')||!html.includes('npcRig16')||!html.includes('resetNpcPose15')||!html.includes('syncNpcVisual14')||!html.includes('interactionReady13')||!html.includes('queueNotice12')||!html.includes('healthStatus11')||!html.includes('rechargeStatus10')||!html.includes('normalizeCamera09')||!html.includes('sprintCombat08')||!html.includes('stanceCombat07')||!html.includes('academy26'))throw Error('Incomplete integrated build');
 const dist=join(root,'dist');mkdirSync(dist,{recursive:true});copyFileSync(current,join(dist,'index.html'));
 writeFileSync(join(dist,'build-info.json'),JSON.stringify({commit:process.env.VERCEL_GIT_COMMIT_SHA??null,passes,combatPasses:40,sourceSha256:expected,outputSha256:sha(current),syntaxCheckedScripts:i},null,2)+'\n');
 console.log('PASS: '+passes.length+' patches, '+i+' inline scripts; dist/index.html generated');
}finally{rmSync(scratch,{recursive:true,force:true});}
