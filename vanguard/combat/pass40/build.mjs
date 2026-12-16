import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
const anchor='</head>';assert.equal(s.split(anchor).length,2);
const css='<style id="campaignHint44">@media(min-width:801px){#game25:not(:has(#aviation27:not([hidden]))) .help25{left:50%;bottom:84px;transform:translateX(-50%);width:max-content;max-width:250px;text-align:center;pointer-events:none}}</style>';
s=s.replace(anchor,css+anchor);writeFileSync(output,s);console.log('Built '+output);
