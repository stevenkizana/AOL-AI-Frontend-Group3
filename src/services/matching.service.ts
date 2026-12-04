import { APP } from '@/config/app.config';
import type { HandFrame, MatchAction, MatchResult } from '@/types/kiosk';

export class MatchingError extends Error {
  constructor(
    message: string,
    public kind: 'timeout' | 'network' | 'server' | 'too_large',
    public code?: string,
  ) {
    super(message);
  }
}

type ApiMatchResponse = {
  phrase_id: string | null;
  phrase_text: string | null;
  confidence: number;
  action: MatchAction;
  top_k?: { phrase_id: string; phrase_text: string; confidence: number }[];
};

export type HealthResponse = {
  status: string;
  modeling: 'loaded' | 'unavailable';
  model_version: string | null;
  vocabulary_size: number;
  max_frames: number | null;
};

/**
 * Subsampling seragam bila jumlah frame melampaui batas kontrak backend (default 600),
 * mempertahankan frame pertama dan terakhir agar awal/akhir gestur tidak terpotong.
 */
function capFrames(frames: HandFrame[], limit: number): HandFrame[] {
  if (frames.length <= limit) return frames;
  const out: HandFrame[] = [];
  const step = (frames.length - 1) / (limit - 1);
  for (let i = 0; i < limit; i++) {
    out.push(frames[Math.round(i * step)]);
  }
  return out;
}

/**
 * Konversi HandFrame[] -> SignSequence sesuai kontrak Backend (SYSTEM_DESIGN.md §3.3).
 * Kamera diproses tanpa mirror -> mirrored: false. width/height = ukuran asli kamera.
 */
export function toSignSequence(frames: HandFrame[], maxFrames = APP.maxFrames) {
  const capped = capFrames(frames, maxFrames);
  const t0 = capped[0]?.t ?? 0;
  const first = capped.find((f) => f.width && f.height);
  let lastT = 0;
  return {
    frames: capped.map((f) => {
      const tMs = Math.max(lastT, f.t - t0);
      lastT = tMs;
      return {
        t_ms: Math.round(tMs * 100) / 100,
        hands: f.hands.slice(0, 2).map((landmarks, i) => ({
          landmarks,
          handedness: f.handedness?.[i] ?? (i === 0 ? 'Right' : 'Left'),
          score: f.handScores?.[i] ?? f.score,
        })),
        pose: f.pose ?? null,
      };
    }),
    mirrored: false,
    width: Math.round(first?.width ?? 1280),
    height: Math.round(first?.height ?? 720),
  };
}

export async function matchSign(sequence: HandFrame[], durationMs: number): Promise<MatchResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), APP.requestTimeoutMs);
  try {
    const res = await fetch(`${APP.apiBaseUrl}/api/match/sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sequence: toSignSequence(sequence),
        duration_ms: Math.max(500, Math.round(durationMs)),
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      let code: string | undefined;
      try {
        const err = (await res.json()) as { error?: { code?: string; message?: string } };
        code = err.error?.code;
      } catch {
        // abaikan body non-JSON
      }
      if (res.status === 413) {
        throw new MatchingError('Gerakan terlalu panjang, coba peragakan lebih singkat.', 'too_large', code);
      }
      if (res.status === 503) {
        throw new MatchingError('Model pengenal isyarat sedang tidak tersedia. Coba lagi sebentar lagi.', 'server', code);
      }
      if (res.status === 504) {
        throw new MatchingError('Server pengenal sedang lambat, silakan coba lagi.', 'timeout', code);
      }
      throw new MatchingError(`Server merespons HTTP ${res.status}`, 'server', code);
    }
    const r = (await res.json()) as ApiMatchResponse;
    return {
      phraseId: r.phrase_id,
      phraseText: r.phrase_text,
      confidence: r.confidence,
      action: r.action,
      topK: (r.top_k ?? []).map((t) => ({
        phraseId: t.phrase_id,
        phraseText: t.phrase_text,
        confidence: t.confidence,
      })),
    };
  } catch (e) {
    if (e instanceof MatchingError) throw e;
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new MatchingError('Waktu tunggu habis, silakan coba lagi.', 'timeout');
    }
    throw new MatchingError('Tidak dapat terhubung ke server pengenal isyarat.', 'network');
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHealth(retries = 1): Promise<HealthResponse | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), APP.healthTimeoutMs);
    try {
      const res = await fetch(`${APP.apiBaseUrl}/api/health`, { signal: ctrl.signal });
      if (!res.ok) return null;
      return (await res.json()) as HealthResponse;
    } catch {
      if (attempt === retries) return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}
