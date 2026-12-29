const fs = require('fs');
const cp = require('child_process');

/* ١) اختبار سلبي: هل حرس التكرار بيفشل فعلًا لما يكون فيه تكرار؟ */
const html = fs.readFileSync('index.html', 'utf8');
function dupes(src) {
  const names = [...src.matchAll(/\nfunction ([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]);
  const seen = {}, dup = [];
  names.forEach((n) => { if (seen[n]) { if (dup.indexOf(n) < 0) dup.push(n); } else seen[n] = 1; });
  return dup;
}
const injected = html.replace('\nfunction lfSeed(s) {', '\nfunction lfSeed(s) {\n  return 1;\n}\nfunction lfSeed(s) {');
console.log('الحرس على الملف الحقيقي: ' + JSON.stringify(dupes(html)));
console.log('الحرس على نسخة فيها تكرار متعمد (lfSeed مرتين): ' + JSON.stringify(dupes(injected)));

/* ٢) sameMeaning: مين بيناديها، وإيه الفرق بين التنفيذين */
const app = fs.readFileSync('app.js', 'utf8');
const callers = [...app.matchAll(/([^\n]*sameMeaning\([^\n]*)/g)]
  .map((m) => m[1].trim())
  .filter((l) => !l.startsWith('function sameMeaning'));
console.log('\nنداءات sameMeaning (' + callers.length + '):');
callers.slice(0, 12).forEach((l, i) => {
  const at = app.indexOf(l);
  const line = app.slice(0, at).split('\n').length;
  console.log('  سطر ' + line + ': ' + l.slice(0, 110));
});

const grab = (n) => {
  const at = app.indexOf('\nfunction ' + n + '(');
  if (at < 0) return '';
  const o = app.indexOf('{', at);
  let d = 0;
  for (let i = o; i < app.length; i++) { if (app[i] === '{') d++; else if (app[i] === '}') { d--; if (!d) return app.slice(at, i + 2); } }
  return '';
};
const firstAt = app.indexOf('\nfunction sameMeaning(');
const secondAt = app.indexOf('\nfunction sameMeaning(', firstAt + 10);
const cut = (start, end) => { const s = app.slice(start, end); const o = s.indexOf('{'); let d = 0; for (let i = o; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}') { d--; if (!d) return s.slice(0, i + 2); } } return s; };
const implA = cut(firstAt, secondAt);
const implB = cut(secondAt, secondAt + 2000);
const mk = (src) => {
  const src2 = src.replace('function sameMeaning', 'function SM');
  const need = ['arKeyWords', 'meanTokens', 'AR_STOP_WORDS'].map(grab).join('\n');
  return new Function(need + '\n' + src2 + '\nreturn SM;')();
};
let A, B;
try { A = mk(implA); } catch (e) { A = null; console.log('A فشل: ' + e.message); }
try { B = mk(implB); } catch (e) { B = null; console.log('B فشل: ' + e.message); }
const pairs = [
  ['مرحبا', 'هاي / مرحبا'], ['سيارة', 'عربية'], ['سريع', 'سريع جدا'], ['مطعم', 'مطعم صغير'],
  ['بيت', 'منزل'], ['دكتور', 'طبيب'], ['مدرسة', 'مدرسة'], ['قهوة', 'شاي'], ['يوم', 'يوم جميل'], ['كتاب', 'قلم']
];
if (A && B) {
  console.log('\nالمقارنة على ١٠ أزواج (A = التنفيذ الأول، B = التاني اللي بيغلب):');
  pairs.forEach(([x, y]) => {
    let a = 'err', b = 'err';
    try { a = A(x, y); } catch (e) {}
    try { b = B(x, y); } catch (e) {}
    console.log('  ' + JSON.stringify([x, y]) + ' → A=' + a + ' B=' + b + (a !== b ? '   ← مختلفين' : ''));
  });
}
