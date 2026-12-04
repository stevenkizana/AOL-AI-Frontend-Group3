<div align="center">

# SIGNLY — Smart Inclusive Gesture Navigator for Learners & Youth

**Aplikasi web penerjemah bahasa isyarat BISINDO dua arah tanpa login untuk membantu komunikasi inklusif pelajar Tuli dan masyarakat dengar.**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=1F1B16)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Tasks_Vision-F28A2E)](https://developers.google.com/mediapipe)

*Repositori ini memuat **Frontend (`AOL-Frontend`)** untuk ekosistem **SIGNLY** yang terhubung ke repositori Backend + Model (`AOL-BackendModel`) melalui Vercel.*

</div>

---

## Mengapa SIGNLY Dibuat?

Tidak semua orang dengar memahami bahasa isyarat BISINDO yang digunakan sehari-hari oleh penyandang disabilitas Tuli. Sebaliknya, bagi banyak penyandang Tuli, bahasa isyarat adalah bahasa pertama mereka secara alami sehingga bahasa lisan maupun teks sering menjadi hambatan komunikasi.

**SIGNLY** hadir untuk pelajar di seluruh jenjang (**SD, SMP, SMA, dan Perguruan Tinggi**) beserta lingkungan belajarnya agar dapat berkomunikasi dua arah secara langsung, cepat, dan tanpa hambatan pendaftaran akun.

> **Framing Resmi Produk:** *AI membantu mengenali 43 kosakata BISINDO yang telah divalidasi untuk membantu komunikasi dua arah.* SIGNLY bukan penerjemah kalimat bebas BISINDO dan selalu jujur ketika isyarat belum dikenali atau kata belum tersedia.

---

## Fitur Utama

| Fitur | Ringkasan |
|---|---|
| **Isyarat → Teks *(Halaman Utama `/`)* ** | Langsung aktif saat membuka tautan Vercel tanpa login. MediaPipe mengekstrak landmark tangan & pose atas secara *on-device* di browser. Mendukung mode **Satu Kata** dan **Berurutan** (beberapa kata berturut-turut) dengan 3 tingkat keyakinan: **≥ 85%** diterima langsung, **60–84%** meminta konfirmasi (*"Maksudmu kata ini?"*), dan **< 60%** menolak secara jujur (*"Isyarat belum dikenali"*). |
| **Teks → Animasi Isyarat** | Mengubah teks Bahasa Indonesia menjadi animasi gerakan BISINDO yang diperagakan oleh **SkeletonPlayer** menggunakan rekaman asli untuk 43 kosakata terlatih lengkap dengan *caption* sorotan kata aktif. Kata di luar 43 kosakata **dilewati dan ditandai "belum tersedia"** (tanpa gerakan buatan). |
| **Landing Page Terintegrasi** | Terletak tepat di bawah area penerjemah pada halaman utama (`/`). Pengguna cukup menggulir (*scroll*) ke bawah untuk membaca latar belakang, cara kerja sistem, cakupan 43 kosakata, dan penjelasan transparansi AI. |

---

## Arsitektur Sistem (2 Repo di Vercel, Stateless)

SIGNLY tidak menggunakan database, autentikasi, fitur suara (TTS/STT), maupun chatbot LLM. Seluruh ekstraksi kamera berjalan di browser dan Backend hanya memproses koordinat numerik di memori.

```mermaid
flowchart LR
    subgraph Client["Browser Pengguna (AOL-Frontend · Vercel)"]
        UI["Halaman Utama (/)<br/>Isyarat → Teks | Teks → Isyarat<br/>+ Landing Page (scroll)"]
        MP["MediaPipe Tasks Vision<br/>(WASM + .task lokal, on-device)"]
        SK["SkeletonPlayer<br/>(43 rekaman BISINDO asli)"]
        UI --- MP
        UI --- SK
    end

    subgraph Server["Backend + Model (AOL-BackendModel · Vercel Serverless)"]
        API["FastAPI REST API<br/>(/api/match/sign, /api/phrases, /api/health)"]
        DEC["Confidence Decision Logic<br/>(≥ 85% / 60–84% / < 60%)"]
        ML["bisindo.predict.Predictor<br/>(ONNX Runtime · BiLSTM + Attention)"]
        API --> DEC --> ML
    end

    UI -- "JSON koordinat landmark<br/>/api/* (Vite proxy / Vercel rewrite)" --> API
```

---

## Tech Stack (Frontend)

| Kategori | Teknologi |
|---|---|
| **Core** | React 19, TypeScript 5.9, Vite 8 |
| **Styling & Ikon** | Tailwind CSS 4 (`@tailwindcss/vite`), `lucide-react` |
| **Animasi** | Framer Motion & GSAP (bagian Landing Page) |
| **Computer Vision (On-Device)** | `@mediapipe/tasks-vision` + file `.task` lokal (`hand_landmarker.task`, `pose_landmarker_lite.task`) |
| **Hosting** | Vercel (`vercel.json` rewrite `/api/*` ke `AOL-BackendModel`) |

---

## Struktur Folder (Target SIGNLY)

```text
AOL-Frontend/
├── models/                     # Model MediaPipe .task lokal (salinan dari AOL-BackendModel/ml/mp_models)
├── public/                     # logo, favicon, dev-samples (mediapipe/ disalin otomatis saat predev/prebuild)
├── scripts/                    # copy-mediapipe.mjs, sync-vocabulary.mjs, sync-skeletons.mjs
├── src/
│   ├── components/             # Komponen UI reusable & ErrorBoundary
│   ├── config/                 # app.config.ts, capture.config.ts, confidence.config.ts
│   ├── data/                   # vocabulary.ts (43 kata + aliases dari label_map.json)
│   ├── features/
│   │   ├── sign-to-text/       # MediaPipe tracking, autoCapture (satu kata & berurutan), panel Isyarat → Teks
│   │   ├── text-to-sign/       # Input teks, pencocokan 43 kata, penanda "belum tersedia"
│   │   └── skeleton-animation/ # SkeletonPlayer, processSkeleton, registry, data/label_00..42.json
│   ├── landing/                # Seksi Landing Page (muncul saat scroll ke bawah di halaman utama)
│   ├── services/               # matching.service.ts (/api/match/sign), textMatch.ts
│   └── state/                  # SettingsContext (preferensi tampilan lokal)
├── PRD.md                      # Kebutuhan produk, framing wajib, dan skenario uji
├── ARCHITECTURE.md             # Arsitektur 2 repo Vercel, tech stack, dan deployment
├── SYSTEM_DESIGN.md            # Kontrak REST API, pipeline BiLSTM, dan auto-capture
└── decisions.md                # Catatan keputusan arsitektur (ADR SIGNLY)
```

---

## Menjalankan Secara Lokal

### Prasyarat
- **Node.js 20+** dan `npm`
- **Backend SIGNLY (`AOL-BackendModel`)** berjalan di `http://127.0.0.1:8000`

### Langkah Setup
```powershell
# 1. Install dependensi
npm install

# 2. Salin konfigurasi environment lokal
copy .env.example .env

# 3. Jalankan dev server (otomatis menyalin aset WASM & model MediaPipe)
npm run dev
# Buka http://localhost:5174
```

> Untuk menguji kamera dari HP/tablet di jaringan Wi-Fi yang sama, jalankan `npm run dev:https` lalu buka `https://<IP-laptop>:5174`.

### Variabel Lingkungan (`.env`)

| Variabel | Fungsi |
|---|---|
| `VITE_API_BASE_URL` | `/` (pakai Vite proxy saat dev atau Vercel rewrite di produksi) atau URL penuh Backend |
| `VITE_BACKEND_URL` | *(Dev)* Target proxy `/api`, default `http://127.0.0.1:8000` |

### Cek Sebelum Push
```powershell
npm run typecheck
npm run build
```

---

## Deploy ke Vercel

1. Import repositori `AOL-Frontend` di **Vercel** (framework **Vite** terdeteksi otomatis).
2. Pastikan URL tujuan *rewrite* `/api/:path*` di `vercel.json` mengarah ke domain produksi Vercel milik `AOL-BackendModel`.
3. Isi Environment Variable `VITE_API_BASE_URL=/`.
4. `npm run build` otomatis menyalin aset WASM & model `.task` MediaPipe sehingga disajikan langsung dari domain sendiri tanpa CDN eksternal.

---

## Peta Dokumentasi

| Dokumen | Isi |
|---|---|
| [PRD.md](PRD.md) | Latar belakang, target pengguna, fitur MVP, framing resmi, dan strategi model AI |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arsitektur 2 repo Vercel (stateless), tech stack, dan deployment |
| [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) | Alur *end-to-end*, kontrak REST API, pipeline BiLSTM, dan state machine auto-capture |
| [decisions.md](decisions.md) | Catatan keputusan arsitektur (ADR-001 s.d. ADR-007) |
