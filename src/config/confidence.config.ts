import type { MatchAction } from '@/types/kiosk';

/** Ambang batas referensi (penegakan utama selalu di Backend, ADR-004). */
export const CONFIDENCE = {
  accept: 0.85,
  confirm: 0.6,
} as const;

export function decideAction(score: number): MatchAction {
  if (score >= CONFIDENCE.accept) return 'accepted';
  if (score >= CONFIDENCE.confirm) return 'pending_confirmation';
  return 'rejected';
}
