# موقع مؤسسة الرواد التعليمية النموذجية

الموقع الرسمي: https://alrwwaad.com

موقع ثابت (HTML + CSS + JavaScript) بلا خادم وبلا قاعدة بيانات، يُنشر تلقائياً على Cloudflare Pages عند كل تعديل في هذا المستودع.

## الملفات
- `index.html` — الصفحة كاملة (التصميم والحركة والبحث والمجسّم ثلاثي الأبعاد). كل قسم معلَّم بتعليق "القسم: ...".
- `assets/` — الشعار والخط والصور ولقطات انستقرام ومكتبة three.js.
- `favicon.ico`, `site.webmanifest` — أيقونة الموقع.
- `robots.txt`, `sitemap.xml` — لمحركات البحث.
- `_headers` — إعدادات التخزين المؤقت في Cloudflare.
- `worker.js` — عامل Cloudflare لاستمارة التقديم: يحفظ صورة الاستمارة (A4) ويعطي رابطاً سرياً يُرسل لواتساب الإدارة. الصور تُحذف تلقائياً بعد 180 يوماً.
- `wrangler.jsonc` — إعداد النشر على Cloudflare.

## رقم واتساب الإدارة
في `index.html` ابحث عن `ADMIN_WHATSAPP` وضع الرقم بالصيغة الدولية بدون + (مثال: 9647701234567).

## إعداد Cloudflare Pages
- Framework preset: None
- Build command: (فارغ)
- Build output directory: `/`
