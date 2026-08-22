# Yazin Khazinaty Personal Vault

> مساحة شخصية ثنائية اللغة لإدارة تفاصيل الحياة اليومية والبيانات الخاصة بطريقة منظمة، صُممت بواجهة عربية أولاً وتجربة هاتفية متجاوبة.

**Yazin Khazinaty Personal Vault** هو مشروع ويب متكامل لإدارة البريد الإلكتروني والروابط والملفات والمهام والتقويم والرحلات والأماكن والذكريات والمعلومات الحساسة من مركز تحكم شخصي واحد. يدعم التطبيق العربية والإنجليزية مع اتجاه RTL/LTR، ويجمع بين تنظيم المحتوى السريع وواجهة متسقة على الهاتف والسطح، بينما يبقى المحتوى الشخصي مرتبطاً بالحساب المسجل.

## ما الذي يقدمه المشروع؟

| المجال | القدرات الرئيسية |
| --- | --- |
| لوحة التحكم | ملخص يومي للأقسام، وبحث موحّد، وتصنيفات قابلة لإعادة الاستخدام. |
| التنظيم الشخصي | مهام بحالات وأولويات، تقويم تفاعلي، ورحلات وذكريات قابلة للتوسيع. |
| الملفات والوسائط | مجلدات وتصنيفات، صور وفيديوهات ومستندات، ورفع دفعات حتى 50 ملفاً في الطلب الواحد مع نتيجة منفصلة لكل ملف. |
| الذكريات والأماكن | ملاحظات وصور وفيديو ومشاعر حرة وتاريخ ومكان اختياري وروابط خرائط. |
| الخصوصية | خزنة للقيم الخاصة بتشفير محلي في المتصفح، ورموز استرداد يحددها المستخدم، وإخفاء القيم الحساسة افتراضياً. |
| التخصيص | اسم مساحة شخصي، وضع فاتح أو داكن، لغة عربية أو إنجليزية، وكتالوج إرشادي داخل الإعدادات. |

## تجربة رفع ملفات عملية

يستخدم التطبيق مسار رفع قياسيًا من نوع `multipart/form-data` لتقليل التعقيد ودعم الهاتف بصورة أفضل. تُرسل الصور والفيديوهات والملفات المختلطة كدفعة واحدة، وتُعالج على الخادم بتوازٍ مضبوط مع حفظ نتيجة كل ملف؛ لذلك لا تضيع الملفات الناجحة عندما يفشل ملف واحد. تخزن بايتات الملفات في التخزين السحابي، بينما تحفظ قاعدة البيانات البيانات الوصفية وروابط الملفات فقط.

## البنية التقنية

المشروع مبني باستخدام **React 19** و**TypeScript** و**Tailwind CSS 4** في الواجهة، و**Express 4** و**tRPC 11** في الخادم، مع **MySQL/Drizzle** للبيانات و**Manus OAuth** للمصادقة. يتضمن اختبارات Vitest لمنطق التاريخ، وحماية الإجراءات، والتفضيلات، وتشفير الخزنة، ومسارات رفع الملفات الفردية ودفعات الصور والفيديو.

```text
client/          React interface, responsive components, Arabic/English context
server/          Express routes, tRPC procedures, authentication and storage upload
drizzle/         MySQL schema and relational data models
docs/            Static GitHub Pages introduction
```

## التشغيل محلياً

يتطلب التشغيل بيئة Node.js حديثة، وتكوين متغيرات البيئة الخاصة بقاعدة البيانات والمصادقة والتخزين. بعد إعداد البيئة، ثبّت الحزم ثم شغّل الخادم:

```bash
pnpm install
pnpm dev
```

وللتأكد من سلامة المشروع قبل أي نشر:

```bash
pnpm check
pnpm test
pnpm build
```

## GitHub Pages

تُنشَر صفحة GitHub Pages في هذا المستودع كواجهة تعريفية ثابتة للمشروع ومصدره. وتحتوي هذه الصفحة على زر مباشر لفتح النسخة التفاعلية الحالية. أمّا التطبيق الكامل — بما فيه تسجيل الدخول وقاعدة البيانات والتخزين ورفع الملفات — فيعتمد خادم Express وقاعدة MySQL، ولذلك يحتاج بيئة استضافة Node.js داعمة للخادم لكي تعمل الميزات الحية بصورة دائمة.

## الاعتمادات والحقوق

صُمم المشروع لصالح **Yazin**. تظهر في الواجهة معرفات التواصل المطلوبة: [@pro_hg_i](https://instagram.com/pro_hg_i) و`bydnottesla@gmail.com`.

---

## English overview

Yazin Khazinaty Personal Vault is a bilingual Arabic/English personal workspace for email accounts, bookmarks, files, tasks, calendar events, trips, memories, saved places and sensitive records. It uses React, Express, tRPC, MySQL and Drizzle, with responsive RTL/LTR design, local vault encryption, and a standard multipart batch uploader for media and documents. GitHub Pages hosts the static project introduction; the fully interactive application requires a Node.js server, database, authentication and object storage.
