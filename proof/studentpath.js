const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const WORDS = JSON.parse(fs.readFileSync('words.json', 'utf8'));
const gc = (n) => { const m = html.match(new RegExp('(?:const|let) ' + n + ' = [\\s\\S]*?\\n(?=const |let |function |var )')); return m ? m[0] : ''; };
const gf = (n) => { const m = html.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n\\}\\n')); if (!m) throw new Error('missing ' + n); return m[0]; };
const src = ['LF_VSET', 'LF_FUNC', 'LF_3S', 'LF_3S_MAP', 'LF_VERBS', 'LF_AGREE', 'LF_AUX', 'LF_SING', 'LF_PLUR', 'LF_PLUR_BE', 'LF_NUM', 'LF_NUM_GUARD', 'LF_PAST', 'LF_VERY_VERB', 'LF_CLAUSE_OK', 'LF_NUMW', 'LF_STOP', 'LF_CONTENT'].map(gc).join('\n')
  + ['lfVerbSet', 'lfVerbForms', 'lfIsVerb', 'lfVerbDoubt', 'lfToks', 'lfThird', 'lfAgreeHits', 'lfNorm', 'lfNormTxt', 'lfSoftNote', 'lfOpenStrict', 'lfOpenJudge'].map(gf).join('\n')
  + '\nreturn { lfOpenStrict, lfOpenJudge, lfSoftNote, lfNorm };';
const M = new Function('WORDS', 'fmt', src)(WORDS, (n) => String(n));

/* المسار اللي الطالب بيشوفه فعلًا: lfOpenJudge + lfOpenStrict بعد فلتر lfSoftNote */
function studentRejects(txt) {
  const st = { minWords: Number(process.env.MINW || 4) };
  const j = M.lfOpenJudge(txt, st);
  const fatal = M.lfOpenStrict(txt).filter((n) => !M.lfSoftNote(n));
  return { judgeOk: j.ok, judgeErrs: j.errs || [], fatal };
}
const named = [
  'Grandma drinks tea with milk.',
  'I help my mother at home.',
  'He came late because of the rain.',
  "I like tea but I don't like coffee.",
  'I go to school by bus',
  'Have a nice day at work',
  'Go straight and turn left at the traffic light.',
  'Take the medicine twice a day',
  'See you at the school',
  'What does this word mean?',
  'I live in Giza'
];
console.log('=== الجمل المسمّاة (المسار الكامل: judge + strict بعد soft) ===');
let badNamed = 0;
named.forEach((s) => {
  const r = studentRejects(s);
  const rejected = !r.judgeOk || r.fatal.length > 0;
  if (rejected) badNamed++;
  console.log((rejected ? 'مرفوضة ✗ ' : 'عدّت ✓   ') + JSON.stringify(s) + (rejected ? '  → judge=' + JSON.stringify(r.judgeErrs) + ' strict=' + JSON.stringify(r.fatal) : ''));
});

const all = fs.readFileSync('/downloads/sentences-1264-88baa7d5.txt', 'utf8').split('\n').map((x) => x.trim()).filter(Boolean);
const rejected = [];
all.forEach((s) => { const r = studentRejects(s); if (!r.judgeOk || r.fatal.length) rejected.push([s, r]); });
console.log('\n=== الـ١٢٦٤ على المسار الكامل ===');
console.log('مرفوضة: ' + rejected.length + ' من ' + all.length);
rejected.slice(0, 15).forEach(([s, r]) => console.log('  · ' + s + ' → ' + JSON.stringify(r.judgeErrs) + ' ' + JSON.stringify(r.fatal)));
