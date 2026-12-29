# One-time image slimming for img/*.webp. Same file names and paths (no reference changes).
# Rule: longest side at most MAX_SIDE px (2x the largest CSS size shown), WebP quality QUALITY,
# alpha kept. A file is rewritten only when the new one is smaller. Run from the repo root:
#   python3 -I proof/optimize-images.py            (writes in place)
#   python3 -I proof/optimize-images.py --dry      (only prints)
import os, sys, io
from PIL import Image

MAX_SIDE = 720
QUALITY = 80
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
DRY = '--dry' in sys.argv

total_before = total_after = 0
rows = []
for name in sorted(os.listdir(DIR)):
    if not name.lower().endswith('.webp'):
        continue
    p = os.path.join(DIR, name)
    before = os.path.getsize(p)
    im = Image.open(p)
    im.load()
    w, h = im.size
    mode = 'RGBA' if ('A' in im.getbands() or im.mode in ('RGBA', 'LA')) else 'RGB'
    im = im.convert(mode)
    s = min(1.0, MAX_SIDE / float(max(w, h)))
    if s < 1.0:
        im = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=QUALITY, method=6, alpha_quality=90 if mode == 'RGBA' else 100)
    data = buf.getvalue()
    after = before
    if len(data) < before:
        after = len(data)
        if not DRY:
            tmp = p + '.tmp'
            with open(tmp, 'wb') as f:
                f.write(data)
            os.replace(tmp, p)
    total_before += before
    total_after += after
    rows.append((name, w, h, im.size[0], im.size[1], before, after))

for r in rows:
    print('%-40s %5dx%-5d -> %5dx%-5d  %8d -> %8d' % r)
print('TOTAL before %.3f MB  after %.3f MB  files %d' % (total_before / 1e6, total_after / 1e6, len(rows)))
