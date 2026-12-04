import { tokenizeWords } from '@/services/textMatch';
import type { TextSegment } from '@/types/kiosk';
import { getSkeletonClip } from './registry';
import type { SkeletonClip } from './types';

/**
 * Satu segmen kata untuk fitur Teks -> Animasi Isyarat (ADR-006).
 * - `available === true`: punya rekaman skeleton BISINDO asli (`clip !== null`).
 * - `available === false`: kata di luar 43 kosakata -> animasi dilewati & ditandai "belum tersedia".
 */
export type SignWord = {
  text: string;
  phraseId: string | null;
  clip: SkeletonClip | null;
  available: boolean;
};

export const MAX_SIGNED_WORDS = 80;

export function clipsForSegments(segments: TextSegment[]): SignWord[] {
  return segments.slice(0, MAX_SIGNED_WORDS).map((s) => {
    const real = getSkeletonClip(s.phraseId);
    return real
      ? { text: s.text, phraseId: s.phraseId, clip: real, available: true }
      : { text: s.text, phraseId: null, clip: null, available: false };
  });
}

export const signWordsForText = (text: string): SignWord[] => clipsForSegments(tokenizeWords(text));
