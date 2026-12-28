import fs from 'fs';
const u=JSON.parse(fs.readFileSync('units.json','utf8'));
const w=JSON.parse(fs.readFileSync('words.json','utf8'));
const c=JSON.parse(fs.readFileSync('ucontent.json','utf8'));
const arr=Array.isArray(u)?u:u.units, W=Array.isArray(w)?w:w.words;
const cand=JSON.parse(fs.readFileSync('cand.json','utf8'));
for(const id of Object.keys(cand)){
  const x=arr.find(y=>y.id===id);
  const txt=cand[id].toLowerCase().replace(/[«»]/g,'');
  const has=(hay,needle)=>new RegExp('(^|[^a-z])'+needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z]|$)').test(hay);
  const words=txt.split(/\s+/).filter(Boolean).length;
  const hit=[],miss=[];
  x.words.forEach(i=>{const en=String((W[i]||{}).en||'').toLowerCase(); if(!en)return; (has(txt,en)?hit:miss).push(en);});
  const oldTxt=(c[id].read.text||'').toLowerCase().replace(/[«»]/g,'');
  const oldHit=x.words.map(i=>String((W[i]||{}).en||'').toLowerCase()).filter(en=>en&&has(oldTxt,en));
  const lost=oldHit.filter(en=>!has(txt,en));
  console.log(id,'| words:',words,'| target hit:',hit.length+'/'+x.words.length,'| baseline:',oldHit.length,'| LOST:',lost.join(', ')||'—');
  console.log('   still missing (not in baseline):', miss.filter(m=>!oldHit.includes(m)).join(', ')||'—');
}
