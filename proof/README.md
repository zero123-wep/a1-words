# دليل قابل للتشغيل — 5.317

كل سكربت هنا بيتوقع إنه يتشغّل من **جذر الموقع** (نفس مكان `index.html` و`ucontent.json`)، مش من `proof/`:

    cd <جذر الموقع>
    node proof/tests.js          # 33 اختبار وحدة
    node proof/guard.mjs         # ممنوع أي سطح محتوى تاني وقت التشغيل
    node proof/passages.mjs      # تغطية كلمات الوحدة في نصوص القراءة (كلمات كاملة)
    node proof/unitvideo.mjs     # لازم سيرفر محلي على 8099 + شوية متصفح
    node proof/markertest4.mjs   # سباق «محدّث» (نفس الشرط)

## المتطلبات
- `unitvideo.mjs` بيقرا `proof/a1-units-video-cards-1ad8f711.csv` (نسخة من جدول الفيديوهات) وبيحتاج `puppeteer-core` + كروم + `python3 -m http.server 8099` في جذر الموقع.
- `passages.mjs` بيقرا `proof/cand.json` (نصوص القراءة الحالية) + `ucontent.json`.
- `markertest4.mjs` و`markertest3.mjs` بيحتاجوا نفس السيرفر على 8099.
- `tests.js` مش محتاج متصفح.

## أرقام الاختبارات (من تشغيل حقيقي، مش من الذاكرة)
- `tests.js`: 33 ناجح · 0 فاشل على جهاز فيه `supabase/` ومجلد `fonts/`.
- **3 من الـ33 دول «تخطي» متحسوبين نجاح** (الاختبارات اللي بتقفز لما مفيش مزوّد ذكاء أو مفيش شبكة).
- على جهاز من غير `supabase/`: 29 ناجح · 4 فاشل — الاختبارات دي بتقرا ملفات الدوال.
