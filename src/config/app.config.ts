/** Konfigurasi umum aplikasi SIGNLY (stateless, tanpa login & tanpa suara). */
export const APP = {
  /** Kosong atau "/" = origin sama lewat Vite proxy (/api -> :8000) atau Vercel rewrite. */
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, ''),
  /** Batas timeout request POST /api/match/sign di Frontend (SYSTEM_DESIGN.md §8). */
  requestTimeoutMs: 4000,
} as const;
