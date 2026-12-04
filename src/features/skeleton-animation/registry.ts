import type { SkeletonClip } from './types';

/**
 * Registri 43 animasi skeleton BISINDO asli (`data/label_00.json` .. `label_42.json`).
 * Kata di luar kosakata tidak pernah diberi gerakan buatan (ADR-006).
 */
const files = import.meta.glob<SkeletonClip>('./data/label_*.json', { eager: true, import: 'default' });

const CLIPS: Record<string, SkeletonClip> = Object.fromEntries(
  Object.values(files).map((clip) => [clip.phraseId, clip]),
);

export function getSkeletonClip(phraseId: string | null | undefined): SkeletonClip | null {
  return phraseId ? (CLIPS[phraseId] ?? null) : null;
}

export const allSkeletonClips = (): SkeletonClip[] => Object.values(CLIPS);
