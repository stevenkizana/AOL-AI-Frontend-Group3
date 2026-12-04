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
 * Konversi HandFrame[] -> SignSequence sesuai kontrak Backend (SYSTEM_DESIGN.md §3.3).
 * Kamera diproses tanpa mirror -> mirrored: false. width/height = ukuran asli kamera.
 */
export function toSignSequence(frames: HandFrame[]) {
  const t0 = frames[0]?.t ?? 0;
  const first = frames.find((f) => f.width && f.height);
  return {
    frames: frames.map((f) => ({
      t_ms: Math.max(0, f.t - t0),
      hands: f.hands.slice(0, 2).map((landmarks, i) => ({
        landmarks,
        handedness: f.handedness?.[i] ?? (i === 0 ? 'Right' : 'Left'),
        score: f.handScores?.[i] ?? f.score,
      })),
      pose: f.pose ?? null,
    })),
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

export async function fetchHealth(): Promise<HealthResponse | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const res = await fetch(`${APP.apiBaseUrl}/api/health`, { signal: ctrl.signal });
    if (!res.ok) return null;
    return (await res.json()) as HealthResponse;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
