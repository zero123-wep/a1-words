const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const WORDS = JSON.parse(fs.readFileSync('words.json', 'utf8'));
const grabC = (n) => { const m = html.match(new RegExp('(?:const|let) ' + n + ' = [\\s\\S]*?\\n(?=const |let |function |var )')); return m ? m[0] : ''; };
const grabF = (n) => { const m = html.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n\\}\\n')); if (!m) throw new Error('missing ' + n); return m[0]; };
const src = ['LF_VSET','LF_FUNC','LF_3S','LF_3S_MAP','LF_VERBS','LF_AGREE','LF_AUX','LF_SING','LF_PLUR','LF_PLUR_BE','LF_NUM','LF_NUM_GUARD','LF_PAST','LF_VERY_VERB','LF_CLAUSE_OK'].map(grabC).join('\n')
  + ['lfVerbSet','lfVerbForms','lfIsVerb','lfVerbDoubt','lfToks','lfThird','lfAgreeHits','lfOpenStrict'].map(grabF).join('\n')
  + '\nreturn { lfAgreeHits, lfOpenStrict, lfIsVerb };';
const M = new Function('WORDS', src)(WORDS);

/* corpus: كل جملة إنجليزي سليمة من محتوى المنصة */
const set = new Set();
WORDS.forEach((w) => { if (w.ex && /[A-Za-z]{3}/.test(w.ex) && !/[\u0600-\u06FF]/.test(w.ex)) set.add(w.ex.trim()); });
['app.js', 'index.html'].forEach((f) => {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/'([A-Z][^'\n]{15,120}[.!?])'/g)) { const s = m[1]; if ((s.match(/[A-Za-z]+/g) || []).length >= 4 && !/[\u0600-\u06FF]/.test(s) && !/[<>{}$]/.test(s)) set.add(s.trim()); }
});
const corpusAll = [...set];
const corpusClean = [...new Set(WORDS.map((w) => (w.ex || '').trim()).filter((x) => /[A-Za-z]{3}/.test(x) && !/[\u0600-\u06FF]/.test(x)))];
function measure(corpus, label) {
  const rules = {};
  corpus.forEach((s) => M.lfAgreeHits(s.toLowerCase()).forEach((h) => { (rules[h.rule] = rules[h.rule] || []).push([s, h.msg]); }));
  console.log('== ' + label + ': ' + corpus.length + ' جملة');
  ['R1','R2','R3','R4','R5','R6','R7','R8','R9','R10','R11','R12','R13','R14','R15'].forEach((r) => {
    const n = (rules[r] || []).length;
    console.log('  ' + r + ' false=' + n + (n ? '  ' + JSON.stringify(rules[r].slice(0, 3)) : ''));
  });
  return rules;
}
measure(corpusClean, 'أمثلة words.json (صح)');
measure(corpusAll, 'مختلط (فيه خيارات غلط من أسئلة القواعد)');
const corpus = corpusAll;

const rules = {};
corpus.forEach((s) => M.lfAgreeHits(s.toLowerCase()).forEach((h) => { (rules[h.rule] = rules[h.rule] || []).push([s, h.msg]); }));

const GOOD = ['My mother cooks very well.', 'My father works in a bank.', 'My friends work in a bank.',
  'He can take the medicine himself at night.', 'How often does he take the medicine?'];
const BAD = ['I has two brothers', 'They has a car', 'He are a teacher', 'We was at home', 'He don\'t like tea',
  'I doesn\'t work here', 'The children is happy', 'My father work in a bank', 'I have two brother',
  'I very like English', 'My sister study English', 'She go to school', 'It have four legs'];

let badFP = 0, badMiss = 0;
console.log('CORPUS ' + corpus.length + ' جملة');
['R1','R2','R3','R4','R5','R6','R7','R8','R9','R10','R11','R12','R13','R14','R15'].forEach((r) => {
  const n = (rules[r] || []).length;
  console.log(r + ' false=' + n + (n ? '  مثال: ' + JSON.stringify(rules[r][0]) : ''));
  if (n) badFP++;
});
console.log('\n--- صح (لازم صفر ملاحظة) ---');
GOOD.forEach((s) => { const h = M.lfAgreeHits(s.toLowerCase()); if (h.length) badFP++; console.log((h.length ? 'FAIL ' : 'ok   ') + s + (h.length ? ' → ' + JSON.stringify(h) : '')); });
console.log('\n--- غلط (لازم ملاحظة) ---');
BAD.forEach((s) => { const h = M.lfAgreeHits(s.toLowerCase()); if (!h.length) badMiss++; console.log((h.length ? 'ok   ' : 'MISS ') + s + (h.length ? ' → ' + h[0].rule + ' ' + h[0].msg : '')); });
console.log('\nقواعد فيها إنذار كاذب: ' + badFP + ' · جمل غلط عدّت: ' + badMiss);
