const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const WORDS = JSON.parse(fs.readFileSync('words.json', 'utf8'));
const gc = (n) => { const m = html.match(new RegExp('(?:const|let) ' + n + ' = [\\s\\S]*?\\n(?=const |let |function |var )')); return m ? m[0] : ''; };
const gf = (n) => { const m = html.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n\\}\\n')); return m ? m[0] : ''; };
const src = ['LF_VSET','LF_FUNC','LF_3S','LF_3S_MAP','LF_VERBS','LF_AGREE','LF_AUX','LF_SING','LF_PLUR','LF_PLUR_BE','LF_NUM','LF_NUM_GUARD','LF_PAST','LF_VERY_VERB','LF_CLAUSE_OK'].map(gc).join('\n')
  + ['lfVerbSet','lfVerbForms','lfIsVerb','lfVerbDoubt','lfToks','lfThird','lfAgreeHits'].map(gf).join('\n')
  + '\nreturn { lfAgreeHits, lfToks };';
const M = new Function('WORDS', src)(WORDS);
const AP = String.fromCharCode(8217);
const cases = [
  "He don't like tea", 'He don' + AP + 't like tea',
  "I doesn't work here", 'I doesn' + AP + 't work here',
  'I have two brother', 'I have two brother.', 'I have two brothers',
  'The children is happy', 'She go to school'
];
cases.forEach((s) => {
  const h = M.lfAgreeHits(s.toLowerCase());
  console.log(JSON.stringify(s) + ' → ' + (h.length ? h[0].rule + ' · ' + h[0].msg : 'MISS'));
});
console.log('tokens of don' + AP + 't: ' + JSON.stringify(M.lfToks('he don' + AP + 't like tea')));
console.log('lfIsVerb defs in index.html: ' + (html.match(/function lfIsVerb\(/g) || []).length);
const raw = fs.readFileSync('/downloads/sentences-1264-88baa7d5.txt', 'utf8').split('\n').filter(Boolean);
console.log('lines: ' + raw.length + ' · with arabic: ' + raw.filter((l) => /[\u0600-\u06FF]/.test(l)).length);
