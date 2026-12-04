/**
 * Parameter auto-capture SIGNLY (SYSTEM_DESIGN.md §7.3).
 * Nilai disinkronkan dengan AOL-BackendModel/ml/config/default.yaml -> capture:.
 */
export const CAPTURE = {
  // Mode satu kata (single-word)
  handStableMs: 250,
  detectGraceMs: 150,
  minRecordMs: 500,
  maxRecordMs: 8000,
  stillHoldMs: 1500,
  handLostMs: 500,
  motionWindowFrames: 10,
  motionThreshold: 0.008,
  minHandConfidence: 0,
  restMaskY: 1.35,

  // Mode berurutan (continuous signing — beberapa kata berturut-turut)
  wordPauseMs: 600,
  sentencePauseMs: 2000,
  minWordMs: 400,
  maxWordMs: 4000,
  wordMotionWindowFrames: 4,
  prerollFrames: 6,
} as const;

export type CaptureConfig = { [K in keyof typeof CAPTURE]: number };
