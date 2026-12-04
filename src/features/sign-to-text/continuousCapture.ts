import { CAPTURE, type CaptureConfig } from '@/config/capture.config';
import type { HandFrame, Landmark } from '@/types/kiosk';
import { activeHands, frameMotion } from './autoCapture';

/**
 * State machine mode berurutan (continuous signing) — beberapa kata berturut-turut
 * tanpa perlu menurunkan tangan di antara kata (SYSTEM_DESIGN.md §7.2, ADR-005).
 *
 *   IDLE -> ARMING -> WORD <-> PAUSE -> IDLE
 */
export type ContinuousPhase = 'IDLE' | 'ARMING' | 'WORD' | 'PAUSE';

export type ContinuousState = {
  phase: ContinuousPhase;
  detectedAt: number | null;
  segStart: number | null;
  lastHandAt: number | null;
  stillSince: number | null;
  lostSince: number | null;
  pauseSince: number | null;
  prevHands: Landmark[][] | null;
  motions: number[];
  frames: HandFrame[];
  recent: HandFrame[];
};

export type ContinuousEvent =
  | { type: 'word'; frames: HandFrame[]; durationMs: number }
  | { type: 'discard'; durationMs: number }
  | { type: 'sentenceEnd' };

export const initialContinuous = (): ContinuousState => ({
  phase: 'IDLE',
  detectedAt: null,
  segStart: null,
  lastHandAt: null,
  stillSince: null,
  lostSince: null,
  pauseSince: null,
  prevHands: null,
  motions: [],
  frames: [],
  recent: [],
});

export function stepContinuous(
  s: ContinuousState,
  frame: HandFrame | null,
  now: number,
  cfg: CaptureConfig = CAPTURE,
): { state: ContinuousState; events: ContinuousEvent[] } {
  const active = frame ? activeHands(frame) : [];
  const hasHand = active.length > 0 && frame!.score >= cfg.minHandConfidence;
  const asFrame = (): HandFrame => frame ?? { t: now, hands: [], score: 0 };
  const recent = frame ? [...s.recent, frame].slice(-cfg.prerollFrames) : s.recent;
  const events: ContinuousEvent[] = [];

  const computeMotion = (prev: Landmark[][] | null, motions: number[]) => {
    if (!hasHand) return { avg: 0, motions, prev: null as Landmark[][] | null };
    const m = prev && prev.length === active.length ? frameMotion(prev, active) : null;
    const nextMotions = m === null ? motions : [...motions, m].slice(-cfg.wordMotionWindowFrames);
    const avg = nextMotions.length ? nextMotions.reduce((a, b) => a + b, 0) / nextMotions.length : 1;
    return { avg, motions: nextMotions, prev: active };
  };

  if (s.phase === 'IDLE') {
    if (!hasHand) return { state: { ...s, recent }, events };
    return {
      state: {
        ...initialContinuous(),
        phase: 'ARMING',
        detectedAt: now,
        lastHandAt: now,
        prevHands: active,
        frames: [frame!],
        recent,
      },
      events,
    };
  }

  if (s.phase === 'ARMING') {
    if (!hasHand) {
      if (now - (s.lastHandAt ?? now) > cfg.detectGraceMs) {
        return { state: { ...initialContinuous(), recent }, events };
      }
      return { state: { ...s, recent }, events };
    }
    const frames = [...s.frames, frame!];
    if (now - (s.detectedAt ?? now) >= cfg.handStableMs) {
      return {
        state: {
          ...s,
          phase: 'WORD',
          segStart: s.detectedAt ?? now,
          lastHandAt: now,
          frames,
          prevHands: null,
          motions: [],
          stillSince: null,
          lostSince: null,
          recent,
        },
        events,
      };
    }
    return { state: { ...s, lastHandAt: now, prevHands: active, frames, recent }, events };
  }

  if (s.phase === 'WORD') {
    const frames = [...s.frames, asFrame()];
    const endWord = (tEnd: number) => {
      const dur = tEnd - (s.segStart ?? tEnd);
      if (dur >= cfg.minWordMs) {
        events.push({ type: 'word', frames, durationMs: dur });
      } else {
        events.push({ type: 'discard', durationMs: dur });
      }
    };

    if (!hasHand) {
      const lostSince = s.lostSince ?? now;
      if (now - lostSince > cfg.handLostMs) {
        endWord(lostSince);
        events.push({ type: 'sentenceEnd' });
        return { state: { ...initialContinuous(), recent }, events };
      }
      return { state: { ...s, frames, lostSince, recent }, events };
    }

    const { avg, motions, prev } = computeMotion(s.prevHands, s.motions);
    const isStill = avg < cfg.motionThreshold;
    const stillSince = isStill ? (s.stillSince ?? now) : null;

    if (now - (s.segStart ?? now) >= cfg.maxWordMs) {
      endWord(now);
      return {
        state: {
          ...s,
          phase: 'PAUSE',
          pauseSince: now,
          lastHandAt: now,
          lostSince: null,
          stillSince: now,
          prevHands: prev,
          motions,
          frames: [],
          recent,
        },
        events,
      };
    }

    if (stillSince !== null && now - stillSince >= cfg.wordPauseMs) {
      endWord(now);
      return {
        state: {
          ...s,
          phase: 'PAUSE',
          pauseSince: stillSince,
          lastHandAt: now,
          lostSince: null,
          stillSince,
          prevHands: prev,
          motions,
          frames: [],
          recent,
        },
        events,
      };
    }

    return {
      state: {
        ...s,
        frames,
        lastHandAt: now,
        lostSince: null,
        stillSince,
        prevHands: prev,
        motions,
        recent,
      },
      events,
    };
  }

  // PAUSE: menunggu kata berikutnya atau jeda panjang / tangan turun untuk mengakhiri rangkaian
  if (!hasHand) {
    const lostSince = s.lostSince ?? now;
    if (now - lostSince > cfg.handLostMs) {
      events.push({ type: 'sentenceEnd' });
      return { state: { ...initialContinuous(), recent }, events };
    }
    return { state: { ...s, lostSince, recent }, events };
  }

  const { avg, motions, prev } = computeMotion(s.prevHands, s.motions);
  if (avg >= cfg.motionThreshold * 1.15) {
    // Mulai kata berikutnya dengan pre-roll frame terbaru
    return {
      state: {
        ...s,
        phase: 'WORD',
        segStart: recent[0]?.t ?? now,
        lastHandAt: now,
        lostSince: null,
        stillSince: null,
        pauseSince: null,
        prevHands: prev,
        motions: [],
        frames: [...recent],
        recent,
      },
      events,
    };
  }

  if (s.pauseSince !== null && now - s.pauseSince >= cfg.sentencePauseMs) {
    events.push({ type: 'sentenceEnd' });
    return { state: { ...initialContinuous(), recent }, events };
  }

  return {
    state: { ...s, lastHandAt: now, lostSince: null, prevHands: prev, motions, recent },
    events,
  };
}
