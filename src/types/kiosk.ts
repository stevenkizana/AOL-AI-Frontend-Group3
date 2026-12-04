/** Tipe inti SIGNLY sesuai kontrak API di SYSTEM_DESIGN.md §3. */

export type Landmark = [x: number, y: number, z: number];

/** Satu frame hasil hand + pose tracking MediaPipe on-device. */
export type HandFrame = {
  t: number;
  hands: Landmark[][];
  handedness?: ('Left' | 'Right')[];
  handScores?: number[];
  raised?: boolean[];
  pose?: number[][] | null;
  width?: number;
  height?: number;
  score: number;
};

export type MatchAction = 'accepted' | 'pending_confirmation' | 'rejected';

export type TopKPrediction = {
  phraseId: string;
  phraseText: string;
  confidence: number;
};

export type MatchResult = {
  phraseId: string | null;
  phraseText: string | null;
  confidence: number;
  action: MatchAction;
  topK: TopKPrediction[];
};

/** Satu segmen kata dari teks input. phraseId null = kata di luar 43 kosakata ("belum tersedia"). */
export type TextSegment = {
  phraseId: string | null;
  text: string;
};

export type CaptureMode = 'single' | 'continuous';
