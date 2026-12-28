const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const WORDS = JSON.parse(fs.readFileSync('words.json', 'utf8'));
const grabC = (n) => { const m = html.match(new RegExp('(?:const|let) ' + n + ' = [\\s\\S]*?\\n(?=const |let |function |var )')); return m ? m[0] : ''; };
const grabF = (n) => { const m = html.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n\\}\\n')); if (!m) throw new Error('missing ' + n); return m[0]; };
const src = ['LF_VSET','LF_FUNC','LF_3S','LF_3S_MAP','LF_VERBS','LF_AGREE','LF_AUX','LF_SING','LF_PLUR','LF_PLUR_BE','LF_NUM','LF_NUM_GUARD','LF_PAST','LF_VERY_VERB','LF_CLAUSE_OK'].map(grabC).join('\n')
  + ['lfVerbSet','lfVerbForms','lfIsVerb','lfVerbDoubt','lfToks','lfThird','lfAgreeHits','lfNorm','lfNormTxt','lfSoftNote','lfOpenStrict'].map(grabF).join('\n')
  + '\nreturn { lfAgreeHits, lfOpenStrict, lfSoftNote, lfNorm };';
const M = new Function('WORDS', src)(WORDS);
const all = fs.readFileSync(process.argv[2] || '/downloads/sentences-1264-88baa7d5.txt', 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
const ar = all.filter((s) => /[\u0600-\u06FF]/.test(s));
const corpus = all.filter((s) => !/[\u0600-\u06FF]/.test(s));
const per = {};
const fatal = [];
corpus.forEach((s) => {
  M.lfAgreeHits(s.toLowerCase()).forEach((h) => { (per[h.rule] = per[h.rule] || []).push([s, h.msg]); });
  const f = M.lfOpenStrict(s).filter((n) => !M.lfSoftNote(n));
  if (f.length) fatal.push([s, f]);
});
console.log('سطور الملف: ' + all.length + ' · عربي (مستثنى): ' + ar.length + ' · مقيس: ' + corpus.length);
['R1','R2','R3','R4','R5','R6','R7','R8','R9','R10','R11','R12','R13','R14','R15'].forEach((r) => {
  const n = (per[r] || []).length;
  console.log(r + ' false=' + n + (n ? '  ' + JSON.stringify(per[r].slice(0, 4)) : ''));
});
console.log('إجمالي الجمل اللي كل القواعد المحلية بترفضها (ملاحظة صلبة): ' + fatal.length);
fatal.slice(0, 12).forEach(([s, f]) => console.log('  · ' + s + ' → ' + f[0]));
