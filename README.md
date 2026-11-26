<div align="center">

# گالری پرامت — Prompt Gallery

**آرشیو آفلاین و بصری پرامت‌های تولید تصویر هوش مصنوعی**

An offline, visual archive for AI image-generation prompts — with 5-image previews, a local database, multi-user profiles, and a native Windows desktop app.

</div>

---

## ✨ Features / امکانات

- 🗂️ **Offline-first** — all prompts and images are stored locally in **IndexedDB**; no server, no account required.
- 🖼️ **Visual prompt cards** with up to 5 image variations per prompt and a slideshow mode.
- 👥 **Multi-user profiles** (optional PIN/password per user) with a "liquid glass" login screen.
- ⭐ Favorites, search, sort, grid density (2/3/4), and a review workflow.
- ✨ **Inspiration hub** + **analytics** dashboard.
- 💾 **Backup / restore** your whole library (export & import).
- 🌗 Light/Dark theme and **fa/en** bilingual UI (RTL supported).
- 🖥️ Packaged as a **native Windows desktop app** with Electron.

## 🧱 Tech Stack

- [React 19](https://react.dev/) + [Vite 8](https://vite.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS v4](https://tailwindcss.com/) + [lucide-react](https://lucide.dev/) + [motion](https://motion.dev/)
- [Three.js](https://threejs.org/) for the hero scene
- Self-hosted fonts via [Fontsource](https://fontsource.org/) (Vazirmatn, Outfit, Plus Jakarta Sans, JetBrains Mono) — fully offline
- [Electron](https://www.electronjs.org/) + [electron-builder](https://www.electron.build/) for the desktop build

## 🚀 Getting started (web / dev)

```bash
npm install
npm run dev      # start Vite dev server
npm run build    # production web build into dist/
```

> Note: this project uses `--legacy-peer-deps` for npm (a pinned esbuild/Vite peer
> conflict). It is enabled automatically via the committed `.npmrc`.

## 🖥️ Build the Windows installer (.exe)

```bash
npm run build                      # build the web app first
npx electron-builder --win --x64   # package the NSIS installer into release/
```

The installer is written to `release/PromptGallery-Setup-<version>.exe`.

### Automatic builds (CI)

A GitHub Actions workflow (`.github/workflows/build.yml`) builds the installer and
attaches it to a **GitHub Release** every time you push a tag that starts with `v`
(for example `v1.0.4`). You can also run it manually from the **Actions** tab.

## 📁 Project structure

```
electron/        Electron main process + app icon
public/          PWA icons and static assets
src/
  components/    UI components (cards, modals, login, views)
  db/            IndexedDB data layer, backup/restore, auth
  hooks/         React hooks
  types/         Shared TypeScript types
  App.tsx        Main application
index.html       Entry HTML
vite.config.ts   Vite + PWA configuration
```

## 📄 License

© **AfshinRecoder** — All rights reserved. No license is granted to use, copy, or
redistribute this software without explicit permission.
