/** Konfigurasi umum aplikasi SIGNLY (stateless, tanpa login & tanpa suara). */
export const APP = {
  /** Kosong atau "/" = origin sama lewat Vite proxy (/api -> :8000) atau Vercel rewrite. */
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, ''),
  /** Batas timeout request POST /api/match/sign di Frontend (toleran cold-start serverless). */
  requestTimeoutMs: 6500,
  /** Batas timeout GET /api/health (toleran cold-start ONNX Runtime di Vercel). */
  healthTimeoutMs: 8000,
  /** Batas maksimum frame per request sesuai kontrak Backend (SYSTEM_DESIGN.md §3.3). */
  maxFrames: 600,
} as const;
