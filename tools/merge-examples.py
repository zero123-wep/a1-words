#!/usr/bin/env python3
"""يدمج أمثلة الكلمات من tools/examples-1184.json في words.json (حقل ex/exAr).
المصدر الوحيد للأمثلة هو examples-1184.json — ممنوع الكتابة في words.json بالإيد.
بيشتغل من build.sh، وأي كلمة ملهاش مثال في المصدر بيتشال منها ex (مفيش نسخة قديمة تفضل)."""
import json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
words_p = root / 'words.json'
src_p = root / 'tools' / 'examples-1184.json'
check_only = '--check' in sys.argv

words = json.loads(words_p.read_text(encoding='utf-8'))
src = json.loads(src_p.read_text(encoding='utf-8'))

added = missing = 0
for w in words:
    e = src.get(str(w.get('id')))
    if e and (e.get('ex') or '').strip():
        if w.get('ex') != e['ex'] or w.get('exAr') != e.get('exAr', ''):
            added += 1
        w['ex'] = e['ex']
        w['exAr'] = e.get('exAr', '')
    else:
        if 'ex' in w or 'exAr' in w:
            missing += 1
        w.pop('ex', None)
        w.pop('exAr', None)

ids = {w.get('id') for w in words}
orphans = [k for k in src if k not in {str(i) for i in ids}]

if check_only:
    # بوضع الفحص: ممنوع يكتب، وبيرجع كود ١ لو فيه اختلاف
    print('changed=%d cleaned=%d orphans=%d examples=%d words_with_ex=%d' %
          (added, missing, len(orphans), len(src), sum(1 for w in words if w.get('ex'))))
    sys.exit(1 if (added or missing or orphans) else 0)

words_p.write_text(json.dumps(words, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('examples merged: %d كلمة ليها مثال · %d اتغيروا · %d اتشال منهم · %d id غريب'
      % (sum(1 for w in words if w.get('ex')), added, missing, len(orphans)))
