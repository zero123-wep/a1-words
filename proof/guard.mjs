/* حارس: ممنوع أي سطح تاني لمحتوى الكلام/الأسئلة وقت التشغيل. المصدر الوحيد ucontent.json مدموج في index.html */
import fs from 'fs';
const files = ['app.js','cloud.js','sw.js','index.html'];
const pats = [
  [/fetch\s*\(\s*['"`][^'"`]*(ucontent|content|speak)[^'"`]*['"`]/i, 'fetch to a content/speak URL'],
  [/\.from\s*\(\s*['"`][^'"`]*(ucontent|content|speak)[^'"`]*['"`]/i, 'supabase .from(content/speak)'],
  [/XMLHttpRequest[^\n]{0,80}(content|speak)/i, 'XHR to content'],
];
const bad = [];
for (const f of files) {
  if (!fs.existsSync(f)) continue;
  const s = fs.readFileSync(f, 'utf8');
  for (const [re, why] of pats) { const m = s.match(re); if (m) bad.push(f + ' :: ' + why + ' :: ' + m[0].slice(0, 80)); }
}
const built = fs.readFileSync('index.html', 'utf8');
const n = (built.match(/const UCONTENT=/g) || []).length;
if (n !== 1) bad.push('index.html: const UCONTENT= appears ' + n + ' times (expected exactly 1 inlined source)');
if (!/const UCONTENT=\{/.test(built)) bad.push('index.html: UCONTENT is not inlined from ucontent.json');
console.log(JSON.stringify({filesChecked: files.length, offenses: bad.length, bad}, null, 1));
process.exitCode = bad.length ? 1 : 0;
