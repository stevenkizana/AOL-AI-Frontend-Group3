/**
 * Modul animasi skeleton BISINDO asli untuk SIGNLY (tanpa gerakan buatan, ADR-006).
 */
export { SkeletonPlayer, useClipsDurationSec } from './SkeletonPlayer';
export { getSkeletonClip, allSkeletonClips } from './registry';
export { clipsForSegments, signWordsForText, type SignWord } from './sentence';
export { SKELETON } from './skeleton.config';
export type { SkeletonClip } from './types';
