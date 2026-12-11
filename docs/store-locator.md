# نقاط بيع VOIC

مسار العميل `/store-locator` عام ويقبل `product` و`region` و`city` و`q`.
زر «أين تجد المنتج؟» يمرّر معرّف المنتج. مسار `/staff/stores` يتطلب حساب
مسؤول وجلسة تحقق بخطوتين. يظل استفسار التوريد في «لقطاع الأعمال» مع تمرير
المنتجات المختارة إلى مسار الاستفسار الحالي.

## الخرائط والمواقع

- تعرض MapLibre GL JS خرائط OpenFreeMap دون مفتاح. النمط المحلي
  `frontend/public/maps/voic-places.json` يكيّف Positron بألوان VOIC ويخفّف الرموز.
  يحفظ التطبيق إسناد OpenFreeMap وOpenMapTiles وOpenStreetMap وحقوق النمط.
  [دليل OpenFreeMap](https://openfreemap.org/quick_start/)
- يعتمد فتح الاتجاهات على رابط Google Maps للعنوان المرقّم. يفتح المتجر
  التقريبي نطاق الشارع في OpenStreetMap. المتجر بلا إحداثيات يظهر في القائمة
  ويمكن نسخ عنوانه. موقع العميل اختياري في المتصفح، ويستخدم لحساب المسافة بخط مستقيم.
  [توثيق روابط Google Maps](https://developers.google.com/maps/documentation/urls/get-started#directions-action)
- نقاط برلين المرقّمة من Adressen Berlin، بترخيص Datenlizenz Deutschland – Zero
  2.0. المتجران Azzam وAl-Madina يشتركان في مركز مجموعة عناوين Sonnenallee
  في Neukölln، لأن رقم المبنى غير متوفر. [Berlin Open Data](https://daten.berlin.de/datensaetze/adressen-berlin-wfs-634ab8ba)
- النقاط الست في Erfurt وWeimar من خدمة العناوين الرسمية للولاية © GDI-Th
  (Thüringer Landesamt für Bodenmanagement und Geoinformation). الإحداثيات
  تخص العناوين، ولا تمثل تدقيقًا ميدانيًا للمداخل. [توثيق خدمة GDI-Th](https://geoportal.thueringen.de/media/Download/Geoproxy/Geoproxy_-_Beispiele_zur_Nutzung_des_Web_Feature_Service_Gazetteer__WFS-G__fuer_freie_FeatureTypes.pdf)
- يتصل المتصفح بخدمة البلاطات والخطوط الخارجية عند فتح الخريطة. تبقى قائمة
  المتاجر والفلاتر والاتجاهات قابلة للاستخدام عند تعذّر تحميل الخريطة.

## البيانات والتشغيل المحلي

ترحيل `StoreLocator1796983200000` يضيف جدولَي `locator_stores` و
`locator_store_products` باستخدام InnoDB. يعرض API العام المتاجر المفعّلة
والمنتجات المؤهلة في كتالوج اللغة المطلوبة. إلغاء نشر المنتج يحجبه من
البحث العام ويحفظ الارتباط للمراجعة الإدارية. تُزال المتاجر المحذوفة من
القراءتين العامّة والإداريّة مع حفظ هوية الاستيراد لمنع إعادة إدراجها.

سجلات البداية معتمدة محليًا. ارتباطات المنتجات موزعة بشكل حتمي، مع أولوية
للسمن النباتي، وتوسم داخليًا بأنها تجريبية. لا تمثل مخزونًا أو أسعارًا أو ساعات عمل.

من مجلد `backend` في Git Bash، وبعد التحقق من قاعدة البيانات المقصودة:

```bash
pnpm.cmd build
node dist/stores/seed-command.js backup ../.tmp/locator/voic_development-before-store-locator.json
```

يُطبق الترحيل بحساب تشغيل الترحيلات المفوض على المخطط المحلي. الأداة
`scripts/apply-native-stores.mjs` تستخدم اتصال المسؤول المؤقت لقراءة سجل
الترحيلات وتطبيق هذا الترحيل ومنح CRUD لحساب التشغيل على الجدولين الجديدين
فقط. تتلقى بيانات المسؤول من الإدخال القياسي في جلسة محلية تخفي كلمة المرور.
تعمل الواجهة الخلفية بحسابها الأصلي من `backend/.env`.

```bash
node dist/stores/seed-command.js seed
node dist/stores/seed-command.js seed
node dist/stores/seed-command.js check
```

الأمر الثاني لا يضيف صفوفًا جديدة ولا يكتب فوق تعديلات الإدارة. الأمر
`check` قراءة فقط. استخدم قاعدة بيانات معزولة للتحقق من التعديلات والحذف.
