import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass23.html Pass24.html');
let s=readFileSync(input,'utf8');const a="facade(sc,0,-28,30,15,9,'academy');";if(s.split(a).length!==2)throw Error('Academy anchor missing');s=s.replace('function capitalTemplate28(){',readFileSync(new URL('./architecture.js',import.meta.url),'utf8')+'\nfunction capitalTemplate28(){').replace(a,'academy24(sc,0,-28);');writeFileSync(output,s,'utf8');
