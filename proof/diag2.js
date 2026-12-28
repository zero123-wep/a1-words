const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const WORDS = JSON.parse(fs.readFileSync('words.json', 'utf8'));
const gc = (n) => { const m = html.match(new RegExp('(?:const|let) ' + n + ' = [\\s\\S]*?\\n(?=const |let |function |var )')); return m ? m[0] : ''; };
const gf = (n) => { const m = html.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n\\}\\n')); return m ? m[0] : ''; };
const src = ['LF_VSET','LF_FUNC','LF_3S','LF_3S_MAP','LF_VERBS','LF_AGREE','LF_AUX','LF_SING','LF_PLUR','LF_PLUR_BE','LF_NUM','LF_NUM_GUARD','LF_PAST','LF_VERY_VERB','LF_CLAUSE_OK'].map(gc).join('\n')
  + ['lfVerbSet','lfVerbForms','lfIsVerb','lfVerbDoubt','lfToks','lfThird','lfAgreeHits','lfNorm','lfNormTxt','lfSoftNote','lfOpenStrict'].map(gf).join('\n')
  + '\nreturn { lfAgreeHits, lfOpenStrict, lfSoftNote };';
const M = new Function('WORDS', src)(WORDS);
const seven = [
  'Grandma likes tea with milk.',
  'See you at the school.',
  'The first month of the year is January.',
  "I like tea but I don't like coffee",
  'Take the medicine twice a day',
  'I help my mother at home.',
  'What does this word mean?'
];
console.log('=== السبع جمل على HEAD الحالي ===');
seven.forEach((s) => {
  const ag = M.lfAgreeHits(s.toLowerCase());
  const fatal = M.lfOpenStrict(s).filter((n) => !M.lfSoftNote(n));
  console.log(JSON.stringify(s) + '\n   قواعد: ' + (ag.length ? ag.map((h) => h.rule + ' ' + h.msg).join(' | ') : 'لا شيء') + '\n   رفض محلي: ' + (fatal.length ? fatal.join(' | ') : 'لا شيء'));
});
const raw = fs.readFileSync('/downloads/sentences-1264-88baa7d5.txt', 'utf8').split('\n').filter(Boolean);
const cp = raw.filter((l) => [...l].some((c) => { const v = c.codePointAt(0); return v >= 0x600 && v <= 0x6ff; }));
console.log('\n=== العربي ===');
console.log('أسطر فيها محارف U+0600–U+06FF: ' + cp.length);
const anyNonLatin = raw.filter((l) => /[^\x00-\x7F]/.test(l));
console.log('أسطر فيها أي محرف غير ASCII: ' + anyNonLatin.length);
anyNonLatin.slice(0, 3).forEach((l) => console.log('   ' + JSON.stringify(l.slice(0, 90))));
console.log('\nlfIsVerb defs: ' + (html.match(/function lfIsVerb\(/g) || []).length);
