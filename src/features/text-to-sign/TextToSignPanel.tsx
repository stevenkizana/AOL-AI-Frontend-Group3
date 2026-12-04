import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { SkeletonPlayer, signWordsForText } from '@/features/skeleton-animation';
import { useSettings, type SignSpeed } from '@/state/SettingsContext';

const EXAMPLES = [
  'Halo teman selamat pagi apa kabar',
  'Saya belajar di rumah terima kasih',
  'Maaf saya bingung bagaimana makan siang',
];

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
  const [activeClipIndex, setActiveClipIndex] = useState(0);

  useEffect(() => {
    if (presetText) {
      setInput(presetText);
      setSubmitted(presetText);
      setPaused(false);
      setProgress(0);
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
  const unavailableCount = words.length - playable.length;
  const activeWordIndex = playable[activeClipIndex]?.wordIndex ?? -1;

  const handlePlayText = (textToPlay: string) => {
    const clean = textToPlay.trim();
    if (!clean) return;
    setSubmitted(clean);
    setPaused(false);
    setProgress(0);
    setActiveClipIndex(0);
    setRun((r) => r + 1);
  };

  const handleRestart = () => {
    setPaused(false);
    setProgress(0);
    setActiveClipIndex(0);
    setRun((r) => r + 1);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Kolom Input Teks */}
      <div className="lg:col-span-5 flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div>
          <h2 className="text-base font-bold text-stone-900">Ketik Teks Bahasa Indonesia</h2>
          <p className="text-xs text-stone-500">
            Kata dalam 43 kosakata BISINDO diperagakan oleh skeleton. Kata lain dilewati dan ditandai &ldquo;belum tersedia&rdquo;.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handlePlayText(input);
          }}
          className="flex flex-col gap-3"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
            placeholder="Contoh: Halo teman, selamat pagi, apa kabar?"
            className="w-full resize-none rounded-xl border border-stone-300 bg-stone-50 p-3.5 text-sm text-stone-900 outline-none focus:border-orange-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Peragakan Isyarat
          </button>
        </form>

        <div className="space-y-2 border-t border-stone-100 pt-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
            <Sparkles className="h-3.5 w-3.5 text-orange-500" />
            Contoh kalimat cepat:
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setInput(ex);
                  handlePlayText(ex);
                }}
                className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-left text-xs text-stone-700 hover:border-orange-300 hover:bg-orange-50"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Kolom Animator Skeleton & Caption */}
      <div className="lg:col-span-7 flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-stone-900">Animator Skeleton BISINDO</h2>
            <p className="text-xs text-stone-500">
              {playable.length} kata tersedia · {unavailableCount} kata belum tersedia
            </p>
          </div>

          {/* Kontrol Kecepatan */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1 text-xs">
            {([0.75, 1, 1.25] as SignSpeed[]).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => update('signSpeed', spd)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  settings.signSpeed === spd
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>

        {/* Kanvas SkeletonPlayer */}
        <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-stone-200 bg-stone-50">
          {clips.length > 0 ? (
            <SkeletonPlayer
              clips={clips}
              run={run}
              paused={paused}
              speed={settings.signSpeed}
              onProgress={setProgress}
              onSegment={setActiveClipIndex}
              onDone={() => setPaused(true)}
              className="h-full w-full"
            />
          ) : (
            <div className="flex max-w-sm flex-col items-center gap-2 p-6 text-center text-stone-600">
              <AlertTriangle className="h-8 w-8 text-amber-500" />
              <p className="text-sm font-semibold text-stone-900">
                Belum ada kata yang tersedia di 43 kosakata BISINDO
              </p>
              <p className="text-xs text-stone-500">
                SIGNLY tidak membuat gerakan buatan. Coba gunakan kata dari daftar 43 kosakata terlatih di bawah.
              </p>
            </div>
          )}
        </div>

        {/* Progress Bar & Kontrol Putar */}
        {clips.length > 0 && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (progress >= 0.99) handleRestart();
                else setPaused((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Putar' : 'Jeda'}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Ulang
            </button>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full rounded-full bg-orange-500 transition-[width] duration-75"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Caption Sorotan & Penanda "belum tersedia" */}
        {words.length > 0 && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
              Urutan Kata & Status Ketersediaan
            </p>
            <div className="flex flex-wrap gap-2">
              {words.map((w, idx) => {
                const isActive = idx === activeWordIndex && clips.length > 0;
                if (!w.available) {
                  return (
                    <span
                      key={`${w.text}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-500"
                    >
                      <span className="line-through">{w.text}</span>
                      <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                        belum tersedia
                      </span>
                    </span>
                  );
                }
                return (
                  <span
                    key={`${w.text}-${idx}`}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'border border-orange-200 bg-orange-50 text-orange-950'
                    }`}
                  >
                    {w.text}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
