#!/usr/bin/env bash
# بناء index.html من المصادر — ناتج مطابق بايت-بايت للنسخة الحية 5.105.
# الاستخدام: ./build.sh [ملف-الخرج]   (من جذر المستودع)
set -euo pipefail
cd "$(dirname "$0")"

OUT="${1:-index.html}"

# الأمثلة بتتدمج في words.json من المصدر الوحيد قبل البناء — ممنوع الكتابة في الاتنين بالإيد
python3 proof/merge-examples.py
python3 - "$OUT" <<'PY'
import json, pathlib, sys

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
import hashlib as _hl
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
js += 'const WIMG=' + compact(root / 'wordimages.json') + ';'

html = head + '\n<script>\n' + js + '\n</script>\n<script>\n' + app + '\n</script>\n</body>\n</html>\n'
build_id = _hl.sha256(html.encode('utf-8')).hexdigest()[:7]
html = html.replace('__BUILD_SHA__', build_id)
out.write_text(html, encoding='utf-8')
print('built', out, len(html), 'chars')

# ===== اسم الكاش في sw.js بيتشتق من هاش البناء نفسه — ممنوع يتكتب بالإيد =====
# لو البناء اتغير (حتى في نفس الإصدار) الهاش بيتغير، فالمتصفح بيسيب الكاش القديم كله.
import hashlib, re
h = hashlib.sha256(out.read_bytes()).hexdigest()[:8]
ver = re.search(r"const APP_VER = '([0-9.]+)'", app).group(1)
swp = root / 'sw.js'
sw = swp.read_text(encoding='utf-8')
new_cache = "const CACHE = 'a1w-v" + ver + "-" + h + "';"
sw2 = re.sub(r"const CACHE = '[^']*';", new_cache, sw, count=1)
if sw2 != sw:
    swp.write_text(sw2, encoding='utf-8')
print('cache', new_cache, '· sha256(index)', hashlib.sha256(out.read_bytes()).hexdigest()[:16])
PY
