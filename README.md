<div align="center">

# Linepop

### Styled captions for your videos — entirely in the browser

**Upload → transcribe → edit → download an MP4 with burned-in subtitles.**  
No accounts. No API keys. Your files never leave your device.

<br />

[![MIT License](https://img.shields.io/badge/License-MIT-1a1a2e?style=for-the-badge&labelColor=e8c547&color=1a1a2e)](LICENSE)
[![Vite](https://img.shields.io/badge/Built%20with-Vite-646cff?style=for-the-badge&labelColor=1a1a2e)](https://vitejs.dev/)
[![Preact](https://img.shields.io/badge/UI-Preact-673ab8?style=for-the-badge&labelColor=1a1a2e)](https://preactjs.com/)
[![Privacy](https://img.shields.io/badge/Keys-None%20required-3ecf8e?style=for-the-badge&labelColor=1a1a2e)](#privacy)

<br />

[Features](#features) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Deploy](#hosting) · [Contributing](#contributing)

</div>

---

## Why Linepop?

Creators need **short-form captions** that look good and export as a real video file — not a pile of SRT files and desktop apps. Linepop is a **single-page editor** that runs **Whisper** and **FFmpeg** in WebAssembly so transcription and export happen **on your machine**, with a flow inspired by modern web editors: one script box, live preview, one **Download video** action.

| | |
|---|---|
| **English & Hinglish** | Pick speech mode; Whisper runs locally (Fast / Accurate). |
| **VEED-style script** | One textarea for the full script; caret line shows timing detail. |
| **Templates** | Presets for look; placement, size, and color controls. |
| **Real export** | H.264 MP4 with **burned-in** captions via FFmpeg drawtext (wasm-safe). |

---

## Features

- **Local transcription** — `@huggingface/transformers` + Whisper (small default, medium optional) with OOM fallback messaging.
- **In-browser encode** — `@ffmpeg/ffmpeg` remuxes when needed and burns captions; multi-pass drawtext for long scripts.
- **No secrets in the repo** — nothing to paste into `.env`; optional Remotion studio lives under `remotion/` for experiments only.
- **SharedArrayBuffer-ready** — dev/preview and static hosts that send COOP/COEP headers (see [Hosting](#hosting)).

---

## How it works

```mermaid
flowchart LR
  A[Upload video] --> B[Extract audio\nFFmpeg wasm]
  B --> C[Whisper\nWebAssembly]
  C --> D[Edit script\n+ style]
  D --> E[Preview\nnative video]
  D --> F[Burn captions\nFFmpeg drawtext]
  F --> G[Download MP4]
```

1. **Upload** — MP4/WebM/etc.; large files are handled with streaming-friendly paths where possible.  
2. **Transcribe** — Audio is extracted in-browser; Whisper produces timed lines.  
3. **Edit** — Change copy in one script; timings stay tied to lines.  
4. **Export** — FFmpeg draws text per cue and muxes audio back in.

---

## Quick start

**Requirements:** Node.js 20+ and npm.

```bash
git clone https://github.com/radhakishan404/linepop.git
cd linepop
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).  
Use **Upload**, wait for transcription, then **Download video**.

Production build:

```bash
npm run build
npm run preview   # serves dist/ with COOP/COEP headers
```

FFmpeg core files are synced on `postinstall` via `scripts/sync-ffmpeg-core.mjs` into `public/ffmpeg/`.

---

## Privacy

Linepop is designed **without backend API keys**:

- Transcription models download from Hugging Face **CDN** into browser cache (standard Transformers.js behavior).
- Video and audio stay in **memory / IndexedDB-style browser storage** for the session — not uploaded to a Linepop server.
- Do not commit `.env` files; the project does not require them for core features.

---

## Hosting

Wasm (Whisper + FFmpeg) needs **cross-origin isolation** headers:

| Header | Value |
|--------|--------|
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Embedder-Policy` | `credentialless` |

- **Local:** `npm run dev` / `npm run preview` — configured in `vite.config.ts`.
- **Cloudflare Pages / Netlify:** use `public/_headers` (copied to `dist/` on build).
- **GitHub Pages:** does not support custom security headers on the default CDN; use **Cloudflare Pages** (free) or run locally instead.

Example **Cloudflare Pages**: build command `npm run build`, output directory `dist`.

---

## Project layout

```
linepop/
├── src/
│   ├── App.tsx              # Main flow
│   ├── asr/transcribe.ts    # Whisper
│   ├── ffmpeg/              # Extract + burn export
│   ├── components/          # Editor UI
│   └── core/                # Transcript, ASS, drawtext
├── public/ffmpeg/           # FFmpeg wasm core (generated)
├── remotion/                # Optional Remotion studio (dev)
└── scripts/sync-ffmpeg-core.mjs
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server with isolation headers |
| `npm run build` | Production bundle to `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run remotion:studio` | Open optional Remotion project |

---

## Contributing

Issues and PRs are welcome on **[radhakishan404/linepop](https://github.com/radhakishan404/linepop)** (source of truth). A deploy mirror may live at [rkcodex/linepop](https://github.com/rkcodex/linepop); see [docs/SYNC-RKCODEX.md](docs/SYNC-RKCODEX.md).

1. Fork the repo  
2. Create a branch (`git checkout -b fix/export-quality`)  
3. Commit with a clear message  
4. Open a pull request  

---

## License

[MIT](LICENSE) — Copyright (c) 2026 Radhakishan Jangid

---

<div align="center">

**If Linepop saves you time, star the repo — it helps others find it.**

</div>
