/**
 * Tautan dari landing page ke aplikasi utama SIGNLY (/app).
 * Tanpa login: seluruh tombol Masuk / Mulai langsung menuju halaman penerjemah.
 */
export function isValidAppUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  if (url.startsWith('/')) return true;
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

export const LOGIN_URL = '/app';
export const REGISTER_URL = '/app';
export const APP_URL = '/app';
export const KIOSK_URL = '/app';
