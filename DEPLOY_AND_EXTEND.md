# دليل رفع منصة MarketFlow على استضافة مجانية وإمكانية التطوير مستقبلاً

## 1. أسهل طريقتين لرفع الموقع مجاناً على Vercel (تستغرق دقيقتين)

### الطريقة الأولى: الرفع المباشر من جهازك بأمر واحد (بدون GitHub)
افتح موجه الأوامر (`PowerShell` أو `CMD`) داخل مجلد المشروع ونفّذ:

```powershell
cd C:\Users\Ahmedeltaweel2019\.gemini\antigravity\scratch\smart-marketing-hub
npx.cmd vercel login
npx.cmd vercel --prod
```
- عند سؤالك عن إعدادات المشروع اضغط `Enter` للقبول التلقائي (ملف `.npmrc` مضبوط بالفعل بـ `legacy-peer-deps=true`).
- سيعطيك Vercel رابطاً مجانياً فورياً بصيغة `https://your-project.vercel.app`.

### الطريقة الثانية: الرفع عبر GitHub + Vercel (تحديث تلقائي مستمر)
1. أنشئ مستودعاً جديداً (Repository) على [GitHub](https://github.com/new) وارفع له ملفات المشروع (يمكنك فك الضغط عن الملف الجاهز `marketflow-ready-to-deploy.zip` ورفعه مباشرة).
2. ادخل على [vercel.com/new](https://vercel.com/new) واختر المستودع واضغط **Deploy**.
3. بعد اكتمال الرفع، ادخل على `https://your-site.vercel.app/login` واضغط **حساب الإدارة (Admin)** لتغيير اسم الموقع وأرقام الهاتف وروابطك والباقات والمحتوى من تبويب **«لوحة الإدارة والكوبونات»**.

---

## 2. هيكل المشروع القابل للتطوير وإضافة أدوات جديدة مستقبلاً

صُمم المشروع بنظام وحدات مستقلة (**Modular Architecture**) لتسهيل التوسع:
- **أنواع البيانات**: `src/types/platform.ts`
- **قاعدة البيانات (قابلة للتحويل إلى PostgreSQL / Supabase / Prisma)**: `src/lib/db.ts`
- **محرك الذكاء الاصطناعي (Gemini / OpenAI / RAG)**: `src/lib/ai-engine.ts`
- **محرك واتساب QR و Meta Graph API**: `src/lib/whatsapp-qr.ts` و `src/lib/meta-graph.ts`
- **واجهات الـ API**: `src/app/api/` (`workspace`, `ai`, `auth`, `public`, `whatsapp-qr`, `webhooks/meta`, `oauth/meta`)
- **وحدات لوحة التحكم**: `src/components/dashboard/` — لإضافة أي أداة جديدة مستقبلاً (مثل اختصار الروابط، صفحات الهبوط، مولد QR، أو نظام CRM)، أنشئ ملفاً جديداً داخل `src/components/dashboard/` وأضفه إلى القائمة في `src/app/dashboard/page.tsx` وإلى `enabledModules` في `PlatformSettings`.
