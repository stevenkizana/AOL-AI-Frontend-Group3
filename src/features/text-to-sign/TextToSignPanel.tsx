import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  SkeletonPlayer,
  signWordsForText,
  useClipsDurationSec,
  useSegmentProgresses,
} from '@/features/skeleton-animation';
import { useSettings, type CaptionSize, type SignSpeed } from '@/state/SettingsContext';

const EXAMPLES = [
  'Halo teman selamat pagi apa kabar',
  'Saya belajar di rumah terima kasih',
  'Maaf saya bingung bagaimana makan siang',
];

const OVERLAY_TEXT_CLASS: Record<CaptionSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

type Props = {
  /** Opsional: isi otomatis teks saat pengguna mengklik kata di daftar 43 kosakata. */
  presetText?: string;
  presetVersion?: number;
};

export function TextToSignPanel({ presetText, presetVersion }: Props) {
  const { settings, update } = useSettings();
  const [input, setInput] = useState(EXAMPLES[0]);
  const [submitted, setSubmitted] = useState(EXAMPLES[0]);
  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [startProgress, setStartProgress] = useState(0);
  const [activeClipIndex, setActiveClipIndex] = useState(0);

  useEffect(() => {
    if (presetText) {
      setInput(presetText);
      setSubmitted(presetText);
      setPaused(false);
      setProgress(0);
      setStartProgress(0);
      setActiveClipIndex(0);
      setRun((r) => r + 1);
    }
  }, [presetText, presetVersion]);

  const words = useMemo(() => signWordsForText(submitted), [submitted]);

  // Hanya klip BISINDO asli yang diputar (ADR-006: tanpa gerakan buatan).
  const playable = useMemo(
    () =>
      words
        .map((w, wordIndex) => ({ ...w, wordIndex }))
        .filter((w): w is typeof w & { clip: NonNullable<typeof w.clip> } => w.available && w.clip !== null),
    [words],
  );

  const clips = useMemo(() => playable.map((p) => p.clip), [playable]);
  const durationSec = useClipsDurationSec(clips, settings.signSpeed);
  const segmentStarts = useSegmentProgresses(clips, settings.signSpeed);
  const unavailableCount = words.length - playable.length;
  const activeWord = playable[activeClipIndex];
  const activeWordIndex = activeWord?.wordIndex ?? -1;

  // Map wordIndex -> playable clipIndex agar chip kata bisa langsung di-klik untuk lompat
  const clipIndexByWord = useMemo(() => {
    const map = new Map<number, number>();
    playable.forEach((p, ci) => map.set(p.wordIndex, ci));
    return map;
  }, [playable]);

  const handlePlayText = (textToPlay: string) => {
    const clean = textToPlay.trim();
    if (!clean) return;
    setSubmitted(clean);
    setPaused(false);
    setProgress(0);
    setStartProgress(0);
    setActiveClipIndex(0);
    setRun((r) => r + 1);
  };

  const handleRestart = () => {
    setPaused(false);
    setProgress(0);
    setStartProgress(0);
    setActiveClipIndex(0);
    setRun((r) => r + 1);
  };

  const handleTogglePause = () => {
    if (progress >= 0.99) {
      handleRestart();
      return;
    }
    setStartProgress(progress);
    setPaused((p) => !p);
  };

  const handleSeek = (nextProgress: number) => {
    const clamped = Math.min(0.999, Math.max(0, nextProgress));
    setProgress(clamped);
    setStartProgress(clamped);
    setRun((r) => r + 1);
  };

  const handleJumpToWord = (wordIndex: number) => {
    const ci = clipIndexByWord.get(wordIndex);
    if (ci === undefined) return;
    const p = segmentStarts[ci] ?? 0;
    setProgress(p);
    setStartProgress(p);
    setActiveClipIndex(ci);
    setPaused(false);
    setRun((r) => r + 1);
  };

  const handleSpeedChange = (spd: SignSpeed) => {
    setStartProgress(progress);
    update('signSpeed', spd);
  };

  const formatTime = (sec: number) => {
    const s = Math.max(0, sec);
    return `${s.toFixed(1)} dtk`;
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Kolom Input Teks */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-xs lg:col-span-5">
        <div>
          <h2 className="text-base font-bold text-brand-900">Ketik Teks Bahasa Indonesia</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Kata dalam 43 kosakata BISINDO diperagakan dari rekaman asli. Kata lain dilewati dan ditandai &ldquo;belum tersedia&rdquo;.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handlePlayText(input);
          }}
          className="flex flex-col gap-3"
        >
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handlePlayText(input);
                }
              }}
              rows={4}
              placeholder="Contoh: Halo teman, selamat pagi, apa kabar?"
              aria-label="Masukkan teks Bahasa Indonesia"
              className="w-full resize-none rounded-xl border border-line bg-tint/60 p-3.5 pr-9 text-sm text-brand-950 outline-none transition placeholder:text-muted/70 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
            {input && (
              <button
                type="button"
                onClick={() => setInput('')}
                aria-label="Hapus teks input"
                className="absolute right-2.5 top-2.5 rounded-lg p-1 text-muted transition hover:bg-brand-50 hover:text-brand-900"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Peragakan Isyarat
          </button>
        </form>

        <div className="space-y-2 border-t border-line pt-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-800">
            <Sparkles className="h-3.5 w-3.5 text-brand-500" />
            Contoh kalimat cepat:
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => {
              const isCurrent = submitted === ex;
              return (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setInput(ex);
                    handlePlayText(ex);
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-left text-xs font-medium transition ${
                    isCurrent
                      ? 'border-brand-300 bg-brand-50 text-brand-800'
                      : 'border-line bg-tint/50 text-brand-900 hover:border-brand-200 hover:bg-brand-50'
                  }`}
                >
                  {ex}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Kolom Animator Skeleton & Caption */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-xs lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-brand-900">Animator Skeleton BISINDO</h2>
            <p className="text-xs text-muted">
              <span className="font-semibold text-ok-ink">{playable.length} kata tersedia</span>
              {' · '}
              <span>{unavailableCount} kata belum tersedia</span>
            </p>
          </div>

          {/* Kontrol Kecepatan */}
          <div
            role="group"
            aria-label="Kecepatan animasi"
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-brand-50/70 p-1 text-xs"
          >
            {([0.75, 1, 1.25] as SignSpeed[]).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => handleSpeedChange(spd)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  settings.signSpeed === spd
                    ? 'bg-white text-brand-900 shadow-xs'
                    : 'text-muted hover:text-brand-900'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>

        {/* Kanvas SkeletonPlayer */}
        <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-tint/70 to-white">
          {clips.length > 0 ? (
            <>
              <SkeletonPlayer
                clips={clips}
                run={run}
                startProgress={startProgress}
                paused={paused}
                speed={settings.signSpeed}
                onProgress={setProgress}
                onSegment={setActiveClipIndex}
                onDone={() => setPaused(true)}
                className="h-full w-full"
              />

              {/* Caption Kata Aktif Langsung di Kanvas */}
              {activeWord && (
                <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full border border-brand-200/80 bg-white/92 px-3 py-1 shadow-xs backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-brand-600" />
                  <span className={`font-bold text-brand-950 ${OVERLAY_TEXT_CLASS[settings.captionSize]}`}>
                    {activeWord.text}
                  </span>
                  <span className="text-[11px] font-semibold text-muted">
                    {activeClipIndex + 1}/{playable.length}
                  </span>
                </div>
              )}

              {/* Indikator Durasi */}
              <div className="pointer-events-none absolute right-3 top-3 rounded-full border border-line bg-white/88 px-2.5 py-1 text-[11px] font-semibold text-muted backdrop-blur-md">
                {formatTime(progress * durationSec)} / {formatTime(durationSec)}
              </div>
            </>
          ) : (
            <div className="flex max-w-sm flex-col items-center gap-2 p-6 text-center text-muted">
              <AlertTriangle className="h-8 w-8 text-amber-500" />
              <p className="text-sm font-bold text-brand-900">
                Belum ada kata yang tersedia di 43 kosakata BISINDO
              </p>
              <p className="text-xs leading-relaxed text-muted">
                SIGNLY tidak membuat gerakan buatan. Coba gunakan kata dari daftar 43 kosakata terlatih di bawah.
              </p>
            </div>
          )}
        </div>

        {/* Progress Seekbar Interaktif & Kontrol Putar */}
        {clips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePause}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-800"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {paused ? (progress >= 0.99 ? 'Putar Ulang' : 'Lanjutkan') : 'Jeda'}
              </button>
              {progress < 0.99 && (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ulang
                </button>
              )}
            </div>

            <div className="flex min-w-[160px] flex-1 items-center gap-2">
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round(progress * 1000)}
                onChange={(e) => handleSeek(Number(e.target.value) / 1000)}
                aria-label="Posisi animasi isyarat"
                className="h-2 w-full cursor-pointer accent-brand-600"
              />
            </div>
          </div>
        )}

        {/* Caption Sorotan Interaktif & Penanda "belum tersedia" */}
        {words.length > 0 && (
          <div className="rounded-xl border border-line bg-tint/60 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                Urutan Kata & Status Ketersediaan
              </p>
              {playable.length > 1 && (
                <span className="text-[11px] text-muted">Klik kata untuk melompat</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {words.map((w, idx) => {
                const isActive = idx === activeWordIndex && clips.length > 0;
                if (!w.available) {
                  return (
                    <span
                      key={`${w.text}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-line bg-white px-2.5 py-1 text-xs text-muted"
                    >
                      <span className="line-through">{w.text}</span>
                      <span className="rounded bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                        belum tersedia
                      </span>
                    </span>
                  );
                }
                return (
                  <button
                    key={`${w.text}-${idx}`}
                    type="button"
                    onClick={() => handleJumpToWord(idx)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'border border-brand-200 bg-brand-50 text-brand-900 hover:border-brand-400 hover:bg-brand-100'
                    }`}
                  >
                    {w.text}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
