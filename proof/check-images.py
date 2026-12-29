# Read-only check: every image path named in the data exists under img/, and no stray temp files.
# Usage: python3 -I check-images.py <repoDir>
import json, os, re, sys
repo = sys.argv[1]
refs = set()
def walk(x):
    if isinstance(x, dict):
        for k, v in x.items():
            if k in ('img', 'image_drawing', 'image_card', 'image') and isinstance(v, str):
                refs.add(v)
            walk(v)
    elif isinstance(x, list):
        for v in x: walk(v)
    elif isinstance(x, str):
        for m in re.finditer(r'img/[^\s"\'<>)]+', x): refs.add(m.group(0))
for name in ('zeroimg.json', 'booklessons.json', 'words.json', 'ucontent.json', 'units.json', 'ref.json'):
    p = os.path.join(repo, name)
    if os.path.exists(p):
        walk(json.load(open(p, encoding='utf8')))
imgs = sorted(f for f in os.listdir(os.path.join(repo, 'img')) if not f.startswith('.'))
rel = set()
for r in refs:
    r = r.lstrip('./')
    if r.startswith('img/'):
        rel.add(r[4:])
    elif '/' not in r and r:
        rel.add(r)
missing = sorted(f for f in rel if f and not os.path.exists(os.path.join(repo, 'img', f)))
unref = sorted(set(imgs) - rel)
tmp = [f for f in imgs if f.endswith(('.tmp', '.bak', '.orig')) or f.startswith('~')]
print('refs', len(rel), 'files', len(imgs), 'missing', len(missing), 'unreferenced', len(unref), 'tmp', len(tmp))
for f in missing[:20]: print('MISSING', f)
for f in unref[:20]: print('UNREF', f)
for f in tmp[:20]: print('TMP', f)
sys.exit(1 if (missing or tmp) else 0)
