<div align="center">

# ✨ گالری پرامت — Prompt Gallery

**آرشیو آفلاین و بصریِ پرامت‌های تولید تصویر هوش مصنوعی**

تصوّر تو، منظم و زیبا. 💎
*Your imagination, beautifully organized.*

![Platform](https://img.shields.io/badge/platform-Windows-blue?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-desktop-2b2e3a?style=flat-square)
![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square)
![Offline](https://img.shields.io/badge/100%25-offline-16a34a?style=flat-square)

<br>

![گالری پرامت — نمای تیره](docs/screenshot-dark.png)

</div>

---

## 🌟 چرا گالری پرامت؟

گالری پرامت یک **اپ دسکتاپ آفلاین** برای جمع‌آوری، دسته‌بندی و مرور **پرامت‌های تولید تصویر هوش مصنوعی** است. همه‌چیز روی کامپیوتر خودت ذخیره می‌شه؛ بدون سرور، بدون اکانت، بدون اینترنت.

### 🖼️ تصاویر

<div align="center">
<table>
<tr>
<td align="center"><b>تم تیره</b><br><img src="docs/screenshot-dark.png" width="430" alt="تم تیره"/></td>
<td align="center"><b>تم روشن</b><br><img src="docs/screenshot-light.png" width="430" alt="تم روشن"/></td>
</tr>
</table>
</div>

---

## ✨ امکانات

- 🗂️ **کاملاً آفلاین** — پرامت‌ها و تصویرها در دیتابیس محلی (IndexedDB) ذخیره می‌شن؛ بدون نیاز به سرور یا اینترنت.
- 🎴 **کارت پرامت بصری** با تا ۵ تصویر برای هر پرامت و حالت **اسلایدشو** خودکار.
- 👥 **پروفایل‌های چند‌کاربره** با رمز/پین اختیاری برای هر کاربر و صفحه‌ی ورود شیشه‌ای (Liquid Glass).
- ⭐ **علاقه‌مندی‌ها، جست‌وجو، مرتب‌سازی** و چگالی شبکه (۲/۳/۴ ستون).
- 📝 **گردش کار بازبینی (Review)** — پرامت‌های در حال ساخت را جدا نگه دار و بعد به گالری منتقل کن.
- ✨ **مرکز الهام (Inspiration)** برای ذخیره‌ی ایده‌های خام و تبدیلشان به پرامت.
- 📊 **داشبورد آنالیتیکس** برای آمار پرامت‌ها، کپی‌ها و فعالیت‌ها.
- 💾 **پشتیبان‌گیری و بازیابی** کل کتابخانه (Export / Import).
- 🌗 **تم روشن و تیره** و رابط **دوزبانه‌ی فارسی/انگلیسی** با پشتیبانی کامل RTL.
- 🔤 **فونت‌های داخلی** (Vazirmatn، Outfit، Plus Jakarta Sans، JetBrains Mono) — بدون هیچ وابستگی آنلاین.
- 🖥️ بسته‌بندی‌شده به‌صورت **نرم‌افزار دسکتاپ ویندوز** با Electron.

## 🧱 تکنولوژی‌ها

- [React 19](https://react.dev/) + [Vite 8](https://vite.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS v4](https://tailwindcss.com/) + [lucide-react](https://lucide.dev/) + [motion](https://motion.dev/)
- [Three.js](https://threejs.org/) برای صحنه‌ی سه‌بعدی هدر
- فونت‌های خودمیزبان از [Fontsource](https://fontsource.org/) — کاملاً آفلاین
- [Electron](https://www.electronjs.org/) + [electron-builder](https://www.electron.build/) برای نسخه‌ی دسکتاپ

## 🚀 اجرای پروژه (وب / توسعه)

```bash
npm install          # به‌خاطر تعارض peer، خودکار با legacy-peer-deps (از .npmrc)
npm run dev          # راه‌اندازی سرور توسعه‌ی Vite
npm run build        # بیلد نسخه‌ی وب در dist/
```

## 🖥️ ساخت فایل نصبی ویندوز (.exe)

```bash
npm run build                       # اول نسخه‌ی وب را بیلد کن
npx electron-builder --win --x64    # ساخت نصب‌کننده NSIS در release/
```

خروجی: `release/PromptGallery-Setup-<version>.exe`

### 🤖 بیلد خودکار (CI)

یک workflow در گیت‌هاب اکشنز (`.github/workflows/build.yml`) هر بار که **تگی با پیشوند `v`** پوش بشه (مثلاً `v1.0.4`)، فایل `.exe` را می‌سازد و به‌صورت خودکار در **Releases** قرار می‌دهد. می‌توانی از تب **Actions** هم دستی اجراش کنی.

## 📁 ساختار پروژه

```
electron/        پروسه‌ی اصلی Electron + آیکون برنامه
public/          آیکون‌های PWA و فایل‌های ثابت
src/
  components/    کامپوننت‌های رابط (کارت‌ها، مودال‌ها، ورود، نماها)
  db/            لایه‌ی داده روی IndexedDB، پشتیبان‌گیری/بازیابی، احراز هویت
  hooks/         هوک‌های React
  types/         تایپ‌های مشترک TypeScript
  App.tsx        بدنه‌ی اصلی برنامه
index.html       ورودی HTML
vite.config.ts   پیکربندی Vite + PWA
```

## 📄 لایسنس

© **AfshinRecoder** — تمام حقوق محفوظ است. استفاده، کپی یا توزیع این نرم‌افزار بدون اجازه‌ی صریح مجاز نیست.

---

<div align="center">ساخته‌شده با ❤️ توسط <b>AfshinRecoder</b></div>
