#!/usr/bin/env bash
# بناء index.html من المصادر — ناتج مطابق بايت-بايت للنسخة الحية 5.105.
# الاستخدام: ./build.sh [ملف-الخرج]   (من جذر المستودع)
set -euo pipefail
cd "$(dirname "$0")"

OUT="${1:-index.html}"


# ===== b412: حارس الملفات — أي .html في الجذر غير index.html يوقف البيلد =====
STRAY=$(ls -1 *.html 2>/dev/null | grep -v -E '^(index|head)\.html$' || true)
if [ -n "$STRAY" ]; then
  echo "BUILD FAILED: ملفات HTML مش من المنصة في الجذر: $STRAY" >&2
  exit 1
fi

# الأمثلة بتتدمج في words.json من المصدر الوحيد قبل البناء — ممنوع الكتابة في الاتنين بالإيد
python3 tools/merge-examples.py
python3 - "$OUT" <<'PY'
import json, pathlib, sys, re, hashlib as _hl

root = pathlib.Path('.')
out = pathlib.Path(sys.argv[1])

def compact(p):
    return json.dumps(json.loads(pathlib.Path(p).read_text(encoding='utf-8')),
                      ensure_ascii=False, separators=(',', ':'))

head = (root / 'head.html').read_text(encoding='utf-8')
app  = (root / 'app.js').read_text(encoding='utf-8')

# بصمة البناء: أول ٧ حروف من الكوميت — تتبدل في البناء بس، والمصدر بيفضل بليس-هولدر
# بصمة البناء = هاش المحتوى نفسه (مش الكوميت: الكوميت بيتغير بعد الكتابة فيعمل حلقة).
# بنحسب الهاش على النص بالليس-هولدر، وبعدها بنحط أول ٧ حروف مكانه.
app = app
cloud = (root / 'cloud.js').read_text(encoding='utf-8')
games = (root / 'games.js').read_text(encoding='utf-8')
app = app + '\n' + cloud + '\n' + games
coach = (root / 'coach.js').read_text(encoding='utf-8')
app = app + '\n' + coach

js  = 'const WORDS=' + compact(root / 'words.json') + ';'
js += 'const REF=' + compact(root / 'ref.json') + ';'
js += 'const UNITS=' + compact(root / 'units.json') + ';'
js += 'const UCONTENT=' + compact(root / 'ucontent.json') + ';'
js += 'const TALKC=' + compact(root / 'talkconv.json') + ';'
js += 'const TALKLIB=' + compact(root / 'talklib.json') + ';'
js += 'const TOPICQ=' + compact(root / 'topicq.json') + ';'
js += 'const USENT=' + compact(root / 'unitsent.json') + ';'
js += 'const BOOKL=' + compact(root / 'booklessons.json') + ';'
js += 'const BOOKV=' + compact(root / 'bookvideos.json') + ';'
js += 'const RQ=' + compact(root / 'readingq.json') + ';'
js += 'const TITLES=' + compact(root / 'titles.json') + ';'
js += 'const ZIMG=' + compact(root / 'zeroimg.json') + ';'

# ===== b347: الفصل — البيانات والتطبيق ملفات منفصلة بدل سكريبت واحد في index.html =====
# السبب: كل فتحة كانت بتنزّل ٣٫٣ ميجا HTML من الشبكة (no-store). بعد الفصل:
# index.html صغير، وapp.bundle.js وdata.js بيتخزّنوا في الكاش وبيتحمّلوا بـ?v=<hash>،
# فالفتح التاني والتالت = ٠ بايت من الشبكة.
bundle = app
data_js = js
# الهاش بيغطي الصفحة كمان (head.html = الـCSS) — وإلا تعديل ستايل مايغيّرش اسم الكاش،
# والمتصفح يفضل يخدم نسخة قديمة للأبد.
h8 = _hl.sha256((bundle + data_js + head).encode('utf-8')).hexdigest()[:8]

(root / 'data.js').write_text(data_js, encoding='utf-8')
bundle = bundle.replace('__BUILD_SHA__', h8)
(root / 'app.bundle.js').write_text(bundle, encoding='utf-8')
(root / 'version.json').write_text('{"v":"' + re.search(r"const APP_VER = '([0-9.]+)'", app).group(1) + '","h":"' + h8 + '"}\n', encoding='utf-8')

html = (head
        + '\n<script src="./data.js?v=' + h8 + '"></script>\n'
        + '<script src="./app.bundle.js?v=' + h8 + '"></script>\n</body>\n</html>\n')
out.write_text(html, encoding='utf-8')
print('built', out, len(html), 'chars · data', len(data_js), '· app', len(bundle))

# ===== اسم الكاش في sw.js بيتشتق من نفس الهاش — ممنوع يتكتب بالإيد =====
h = h8
ver = re.search(r"const APP_VER = '([0-9.]+)'", app).group(1)
swp = root / 'sw.js'
sw = swp.read_text(encoding='utf-8')
new_cache = "const CACHE = 'a1w-v" + ver + "-" + h + "';"
sw2 = re.sub(r"const CACHE = '[^']*';", new_cache, sw, count=1)
sw2 = re.sub(r"const ASSETS = '[^']*';", "const ASSETS = '" + h8 + "';", sw2, count=1)
if sw2 != sw:
    swp.write_text(sw2, encoding='utf-8')
print('cache', new_cache)
PY
