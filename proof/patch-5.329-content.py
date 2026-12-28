#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""دفعة المحتوى: B3 (أرقام لاتينية في نص إنجليزي)، B5 (why بحرف زيادة)،
B6 (المعنى الوحش)، B10 (تلميح ملزوق بالكلمة)، B14 (٥٠ عنصر من غير why)،
+ إجابات نموذجية ومفاتيح ونص عربي وتلميحات حروف وwhys مش بتشرح.
كل تعديل بيطبع قبل/بعد. مفيش تعديل من غير ما يتحسب."""
import json, io, re, sys, unicodedata

ROOT = '.'
log = []
def rec(kind, path, before, after):
    log.append((kind, path, before, after))

uc = json.load(open(f'{ROOT}/ucontent.json', encoding='utf-8'))
words = json.load(open(f'{ROOT}/words.json', encoding='utf-8'))

def wi(uid, idx):
    return uc[uid]['write']['items'][idx]

# ---------- B3: أرقام هندية جوه نص إنجليزي ----------
p = ('u6', 'write', 7, 'after')
b = uc['u6']['write']['items'][7]['after']
if b != ' of July. (5)':
    uc['u6']['write']['items'][7]['after'] = ' of July. (5)'
    rec('B3', 'u6.write[7].after', b, ' of July. (5)')

b = uc['u8']['grammar']['explain'][0]
a = ('half past seven = 7:30 · quarter past nine = 9:15 · quarter to ten = 9:45.')
if b != a:
    uc['u8']['grammar']['explain'][0] = a
    rec('B3', 'u8.grammar.explain[0]', b, a)

# ---------- B5: why بحرف زيادة ----------
b = uc['u6']['write']['items'][6]['why']
a = 'فبراير تاني شهر في السنة — والكلمة اللي تنقص هي February.'
uc['u6']['write']['items'][6]['why'] = a
rec('B5', 'u6.write[6].why', b, a)

# ---------- B6: «ترابيزة» في words.json ----------
for w in words:
    if w['id'] == 146:
        b = w['ar']
        w['ar'] = 'طاولة'
        rec('B6', 'words[146] table.ar', b, w['ar'])

# ---------- B10: فصل التلميح عن الكلمة ----------
for w in words:
    m = re.match(r'^([0-9][0-9,]*[a-z]{0,2})\s+(.+)$', w['en'])
    if m:
        b = w['en']
        w['hint'] = m.group(1)
        w['en'] = m.group(2)
        rec('B10', 'words[%d].en' % w['id'], b, w['en'] + '  (+hint ' + w['hint'] + ')')

# ---------- B14: ٥٠ why ناقصة ----------
WHY = {
 ('u1','read',1): 'النص بيبدأ بـ «My name is Omar» — فالاسم عمر.',
 ('u1','read',2): '«She is from Cairo» — يعني سارة من القاهرة.',
 ('u1','read',3): '«they are students» — عمر وسارة الاتنين طلبة.',
 ('u4','read',1): '«I am nineteen years old» — ندا عندها ١٩ سنة.',
 ('u4','read',3): '«I have two brothers» — عندها أخين.',
 ('u4','read',4): '«He is forty years old» — المدرس عنده ٤٠ سنة.',
 ('u15','read',6): '«My sister wants to become a teacher» — أخته هي اللي عايزة تبقى مدرّسة.',
 ('u15','read',7): '«I get up at six» — بيصحى الساعة ستة.',
 ('u15','listen',7): 'اللي قاله: «I get up at six» — يعني الساعة ستة.',
 ('u15','listen',8): '«don\'t laugh at me» — بيطلب منه ما يضحكش عليه.',
 ('u36','read',1): '«I enjoy playing tennis» — بتستمتع بلعب التنس.',
 ('u36','read',2): '«my brother loves it» — أخوها هو اللي بيحب كورة القدم.',
 ('u36','read',3): '«On Sunday I read a magazine or a newspaper».',
 ('u36','read',4): '«My favourite photo is of my family in the garden».',
 ('u37','read',1): '«I play the guitar in a small band» — بيلعب جيتار.',
 ('u37','read',2): '«We practise on Tuesday» — التمرين يوم الثلاثاء.',
 ('u37','read',3): '«I prefer music to sport» — بيفضل الموسيقى على الرياضة.',
 ('u37','read',4): '«I am excited about our next concert» — متحمس للحفلة الجاية.',
 ('u38','read',1): '«In summer it is very hot and sunny» — حر ومشمس.',
 ('u38','read',2): '«In winter it is cool, and sometimes it is rainy» — بارد شوية وأحيانًا ممطر.',
 ('u38','read',3): '«I like winter because I can walk in the street».',
 ('u38','read',4): '«there is snow and ice in winter, and it is foggy in the morning».',
 ('u39','read',1): '«My grandfather lives in the countryside» — ساكن في الريف.',
 ('u39','read',2): '«His house is near a river» — بيته جنب نهر.',
 ('u39','read',3): '«He has a horse, two cows and a lot of sheep».',
 ('u39','read',4): '«At night we sit near the fire and listen to the sounds of the animals».',
 ('u40','read',1): '«He is tall and he is not fat» — طويل ومش تخين.',
 ('u40','read',2): '«he is famous in our school because he is good at football».',
 ('u40','read',3): '«he is not angry when he loses» — مبيغضبش لما يخسر.',
 ('u40','read',4): '«I am quiet and he is not» — واحد هادي والتاني لأ.',
 ('u41','read',1): '«It is not famous, but it is wonderful» — مش مشهور بس رائع.',
 ('u41','read',2): '«The chairs are old but they are very comfortable».',
 ('u41','read',3): '«The price is not high» — السعر مش عالي.',
 ('u41','read',4): '«The only problem is that it is small» — المشكلة إنه صغير.',
 ('u42','read',1): '«I live in a small street in Cairo» — ساكن في القاهرة.',
 ('u42','read',2): '«My flat is on the third floor» — الدور التالت.',
 ('u42','read',3): '«next to the shop there is a bank» — جنب المحل بنك.',
 ('u42','read',4): '«I come home at four o\'clock» — بيرجع الساعة ٤.',
 ('u43','read',1): '«I woke up late because my alarm was broken».',
 ('u43','read',2): '«I arrived at work at ten o\'clock» — وصل الساعة ١٠.',
 ('u43','read',3): '«it was very slow because of the traffic» — بطيء بسبب الزحمة.',
 ('u43','read',4): '«I stayed at home and watched a film».',
 ('u44','read',1): '«We want to start a small project» — مشروع صغير.',
 ('u44','read',2): '«we need more information about the price».',
 ('u44','read',3): '«The main reason is that we do not have much money».',
 ('u44','read',4): '«We wrote every detail on one piece of paper» — على ورقة.',
 ('u45','read',1): '«I learn English online» — بيتعلم أونلاين.',
 ('u45','read',2): '«Every morning I read a short blog and I listen to the news».',
 ('u45','read',3): '«a lot of information on the internet is not true».',
 ('u45','read',4): '«check the facts, write your opinion in your notebook».',
}
for (uid, sec, idx), why in WHY.items():
    it = uc[uid][sec]['items'][idx - 1]
    if not (it.get('why') or '').strip():
        it['why'] = why
        rec('B14', f'{uid}.{sec}[{idx}]', '(فاضي)', why)

# ---------- إجابات نموذجية غلط ----------
def fix_order(uid, idx, new_a, new_words=None):
    it = wi(uid, idx)
    b = it['a']
    it['a'] = new_a
    if new_words is not None:
        it['words'] = new_words
    rec('ANS', f'{uid}.write[{idx}]', b, new_a)

fix_order('u14', 3, "I can't find a seat, so I stand",
          ['I', "can't", 'find', 'a', 'seat', 'so', 'I', 'stand'])
fix_order('u21', 2, 'This food is delicious', ['This', 'food', 'is', 'delicious'])
fix_order('u18', 3, 'My room is dirty. I must clean it',
          ['My', 'room', 'is', 'dirty', '.', 'I', 'must', 'clean', 'it'])
fix_order('u19', 0, 'I am hungry. I want some bread',
          ['I', 'am', 'hungry', '.', 'I', 'want', 'some', 'bread'])
fix_order('u23', 0, 'Put on your jacket. It is cold',
          ['Put', 'on', 'your', 'jacket', '.', 'It', 'is', 'cold'])

# ---------- مفاتيح غلط (alt) ----------
def drop_alt(uid, idx, val):
    it = wi(uid, idx)
    b = list(it.get('alt') or [])
    it['alt'] = [x for x in b if x != val]
    rec('KEY', f'{uid}.write[{idx}].alt', b, it['alt'])

drop_alt('u22', 6, 'very')
drop_alt('u26', 4, 'garden')
drop_alt('u21', 4, 'acidic')

# ---------- نص عربي ناقص / ترجمة غلط / تكرار ----------
b = wi('u15', 6).get('ar')
wi('u15', 6)['ar'] = 'عايز أشكرك'
rec('AR', 'u15.write[6].ar', b, wi('u15', 6)['ar'])
b = wi('u15', 7).get('ar')
wi('u15', 7)['ar'] = 'هي هتنضم لكلاس'
rec('AR', 'u15.write[7].ar', b, wi('u15', 7)['ar'])
b = wi('u15', 5).get('ar')
wi('u15', 5)['ar'] = 'شالت الكرتونة وحملتها — ⁦(p____ __)⁩'
rec('AR', 'u15.write[5].ar', b, wi('u15', 5)['ar'])
b = wi('u11', 2).get('ar')
wi('u11', 2)['ar'] = 'ده ابن أخويا — كلمة واحدة'
rec('DUP', 'u11.write[2].ar', b, wi('u11', 2)['ar'])

# ---------- عنصر اختيار جوه بنك الكتابة: u33.5 ----------
it = wi('u33', 5)
b = dict(it)
it.clear()
it.update({'kind': 'type', 'before': 'How many ', 'after': ' are there?', 'a': 'pages',
           'alt': [], 'ar': 'كام صفحة فيه؟ — ⁦(p_____)⁩',
           'why': 'how many بياخد اسم جمع: pages.'})
rec('MCQ', 'u33.write[5]', json.dumps(b, ensure_ascii=False)[:90], json.dumps(it, ensure_ascii=False))

# ---------- تلميح بيدّي الإجابة: u9.5 و u13.6 ----------
for uid, idx in (('u9', 5), ('u13', 6)):
    it = wi(uid, idx)
    b = it['ar']
    it['ar'] = re.sub(r'\((?:a)\)\s*$', '(حرف واحد)', b.strip())
    rec('HINTLEAK', f'{uid}.write[{idx}].ar', b, it['ar'])

# ---------- ١٩ تلميح عدد حروفهم مش مطابق للإجابة ----------
def hint_for(ans):
    parts = []
    for i, w in enumerate(str(ans).split()):
        if i == 0 and len(w) > 1:
            parts.append(w[0] + '_' * (len(w) - 1))
        else:
            parts.append('_' * len(w))
    return ' '.join(parts)

BAD_HINTS = [('u7', 6), ('u8', 3), ('u11', 5), ('u15', 5), ('u16', 4), ('u16', 5), ('u18', 4),
             ('u18', 6), ('u21', 4), ('u23', 5), ('u24', 4), ('u24', 6), ('u26', 7), ('u28', 4),
             ('u31', 4), ('u36', 4), ('u39', 5), ('u45', 3), ('u45', 4)]
for uid, idx in BAD_HINTS:
    it = wi(uid, idx)
    h = hint_for(it['a'])
    b = it['ar']
    # استبدال آخر قوس فيه حروف/شرطات بس
    m = list(re.finditer(r'\(([A-Za-z][A-Za-z_ ]*)\)', b))
    if not m:
        rec('HINT', f'{uid}.write[{idx}].ar', b, '!! مفيش قوس تلميح')
        continue
    last = m[-1]
    it['ar'] = b[:last.start()] + '(' + h + ')' + b[last.end():]
    rec('HINT', f'{uid}.write[{idx}].ar', b, it['ar'])

# ---------- ٢٣ why مش بتسمّي القاعدة ----------
WHY2 = {
 ('u6',3): 'الشهور بتاخد in: My birthday is in March.',
 ('u6',4): 'الأيام بتاخد on: See you on Friday.',
 ('u8',3): "بعد «half» بنقول past: It's half past six.",
 ('u8',4): "قبل الساعة بنقول to: It's quarter to eight.",
 ('u9',7): 'الأيام بتاخد on: We meet on Friday.',
 ('u13',5): "في النفي بنقول any: I don't have any questions.",
 ('u14',4): 'الفطار بياخد have مش eat: I have breakfast at seven.',
 ('u14',5): 'الأخطاء بتتعمل بـ make: She makes a lot of mistakes.',
 ('u14',6): 'الواجب بيتعمل بـ do: He does his homework at night.',
 ('u16',5): 'الموافقة بتاخد with: I agree with you.',
 ('u17',4): 'الجمع بياخد are: There are two bedrooms in my flat.',
 ('u18',4): 'التليفزيون بيتشغّل بـ turn on: Please turn on the TV.',
 ('u18',7): 'السكن مع حد بياخد with: I live with my flatmate.',
 ('u19',7): 'الساعة بتاخد at: I have lunch at two.',
 ('u25',5): 'الدوا بيتاخد بـ take: You should take this medicine.',
 ('u32',3): 'الشغل في شركة بياخد in: She works in a big company.',
 ('u33',3): 'المفرد بياخد is: There is a computer in the classroom.',
 ('u36',5): 'الهوبي مفرد فبياخد is: My favourite hobby is playing games.',
 ('u38',5): 'snow غير معدود فبياخد is: There is a lot of snow in winter.',
 ('u39',3): 'الورد جمع فبياخد are: There are many flowers in the garden.',
 ('u39',4): 'الفيل مفرد فبياخد is: An elephant is a big animal.',
 ('u42',3): 'الساعة بتاخد at: The lesson starts at nine.',
 ('u42',4): 'المواصلات بتاخد by: She goes to school by bus.',
}
for (uid, idx), why in WHY2.items():
    it = wi(uid, idx)
    b = it.get('why')
    it['why'] = why
    rec('WHY', f'{uid}.write[{idx}].why', b, why)

# ---------- معاني مصدر المشتتات: رقم هندي/حرف واحد (لقاها proof/content-audit.py) ----------
for wid, newar in ((446, 'قرن (مية سنة)'), (1068, 'و (ربط)'), (1190, 'واحد وعشرين')):
    for w in words:
        if w['id'] == wid:
            b = w['ar']
            if b != newar:
                w['ar'] = newar
                rec('GLOSS', 'words[%d] %s' % (wid, w['en']), b, newar)

# ---------- تلميحات لقيها الفحص: u2.3 وu33.5 ----------
for uid, idx, hint in (('u2', 3, 'W_____'), ('u33', 5, 'p____')):
    it = wi(uid, idx)
    b = it['ar']
    m = list(re.finditer(r'\(([A-Za-z_][A-Za-z_ ]*)\)', b))
    if m:
        last = m[-1]
        it['ar'] = b[:last.start()] + '(' + hint + ')' + b[last.end():]
        rec('HINT2', '%s.write[%d].ar' % (uid, idx), b, it['ar'])

# ---------- كتابة ----------
json.dump(uc, open(f'{ROOT}/ucontent.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(words, open(f'{ROOT}/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

from collections import Counter
c = Counter(x[0] for x in log)
print('تعديلات:', dict(c), 'الإجمالي', len(log))
for kind, path, before, after in log:
    print(f'  [{kind}] {path}: {before!r} -> {after!r}')
