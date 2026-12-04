import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  Copy,
  Delete,
  Hand,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { CAPTURE } from '@/config/capture.config';
import { useCamera } from '@/hooks/useCamera';
import { MatchingError, matchSign } from '@/services/matching.service';
import type { CaptureMode, HandFrame, MatchResult } from '@/types/kiosk';
import { initialCapture, stepCapture, type CapturePhase } from './autoCapture';
import { initialContinuous, stepContinuous, type ContinuousPhase } from './continuousCapture';
import { frameBus } from './frameBus';
import { useHandTracking } from './useHandTracking';

type BannerState =
  | { kind: 'idle' }
  | { kind: 'processing' }
  | { kind: 'accepted'; text: string; confidence: number }
  | { kind: 'confirm'; result: MatchResult }
  | { kind: 'rejected'; confidence: number }
  | { kind: 'error'; message: string };

export function SignToTextPanel() {
  const [cameraOn, setCameraOn] = useState(false);
  const [mode, setMode] = useState<CaptureMode>('single');
  const [words, setWords] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [singlePhase, setSinglePhase] = useState<CapturePhase>('IDLE');
  const [contPhase, setContPhase] = useState<ContinuousPhase>('IDLE');
  const [banner, setBanner] = useState<BannerState>({ kind: 'idle' });

  const { videoRef, status: camStatus, start: startCam, stop: stopCam } = useCamera();
  const tracking = useHandTracking(videoRef, cameraOn && camStatus === 'ready');

  const singleRef = useRef(initialCapture());
  const contRef = useRef(initialContinuous());
  const busyRef = useRef(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const resetCaptureState = useCallback(() => {
    singleRef.current = initialCapture();
    contRef.current = initialContinuous();
    setSinglePhase('IDLE');
    setContPhase('IDLE');
  }, []);

  const handleToggleCamera = useCallback(() => {
    if (cameraOn) {
      stopCam();
      setCameraOn(false);
      resetCaptureState();
      setBanner({ kind: 'idle' });
    } else {
      setCameraOn(true);
      void startCam();
    }
  }, [cameraOn, resetCaptureState, startCam, stopCam]);

  const handleModeChange = useCallback(
    (next: CaptureMode) => {
      setMode(next);
      resetCaptureState();
      setBanner({ kind: 'idle' });
    },
    [resetCaptureState],
  );

  const sendSegment = useCallback(async (frames: HandFrame[], durationMs: number) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBanner({ kind: 'processing' });
    try {
      const res = await matchSign(frames, durationMs);
      if (res.action === 'accepted' && res.phraseText) {
        setWords((prev) => [...prev, res.phraseText!]);
        setBanner({ kind: 'accepted', text: res.phraseText, confidence: res.confidence });
      } else if (res.action === 'pending_confirmation' && res.phraseText) {
        setBanner({ kind: 'confirm', result: res });
      } else {
        setBanner({ kind: 'rejected', confidence: res.confidence });
      }
    } catch (e) {
      const msg = e instanceof MatchingError ? e.message : 'Gagal menghubungi server pengenal isyarat.';
      setBanner({ kind: 'error', message: msg });
    } finally {
      busyRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!cameraOn || camStatus !== 'ready') return;
    return frameBus.on((frame, now) => {
      // Di mode satu kata, hentikan capture sementara saat menunggu hasil atau konfirmasi.
      if (modeRef.current === 'single') {
        if (busyRef.current) return;
        const { state, event } = stepCapture(singleRef.current, frame, now, CAPTURE);
        singleRef.current = state;
        setSinglePhase(state.phase);
        if (event?.type === 'stop') {
          void sendSegment(event.frames, event.durationMs);
        }
        return;
      }

      // Mode berurutan: potong tiap kata pada jeda singkat tanpa menghentikan tangan.
      const { state, events } = stepContinuous(contRef.current, frame, now, CAPTURE);
      contRef.current = state;
      setContPhase(state.phase);
      for (const ev of events) {
        if (ev.type === 'word') {
          void sendSegment(ev.frames, ev.durationMs);
        }
      }
    });
  }, [cameraOn, camStatus, sendSegment]);

  const handleConfirmAdd = () => {
    if (banner.kind === 'confirm' && banner.result.phraseText) {
      setWords((prev) => [...prev, banner.result.phraseText!]);
      setBanner({ kind: 'accepted', text: banner.result.phraseText, confidence: banner.result.confidence });
      resetCaptureState();
    }
  };

  const handleRetry = () => {
    resetCaptureState();
    setBanner({ kind: 'idle' });
  };

  const fullText = words.join(' ');
  const handleCopy = async () => {
    if (!fullText) return;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // abaikan bila clipboard tidak diizinkan
    }
  };

  const isRecording =
    (mode === 'single' && (singlePhase === 'HAND_DETECTED' || singlePhase === 'RECORDING')) ||
    (mode === 'continuous' && (contPhase === 'ARMING' || contPhase === 'WORD'));

  const statusLabel = (() => {
    if (!cameraOn) return 'Kamera nonaktif';
    if (camStatus === 'starting') return 'Menyalakan kamera…';
    if (camStatus === 'denied') return 'Izin kamera ditolak';
    if (camStatus === 'unavailable' || camStatus === 'ended') return 'Kamera tidak tersedia';
    if (tracking.status === 'loading') return 'Memuat pelacak tangan MediaPipe…';
    if (tracking.status === 'error') return 'Gagal memuat MediaPipe';
    if (banner.kind === 'processing') return 'Memproses isyarat…';
    if (mode === 'single') {
      if (singlePhase === 'HAND_DETECTED') return 'Tangan terdeteksi…';
      if (singlePhase === 'RECORDING') return 'Merekam isyarat… (diam 1,5 dtk untuk selesai)';
      return 'Siap — angkat tangan untuk mulai';
    }
    if (contPhase === 'ARMING') return 'Tangan terdeteksi…';
    if (contPhase === 'WORD') return 'Merekam kata… (jeda singkat untuk kata berikutnya)';
    if (contPhase === 'PAUSE') return 'Jeda antar kata — lanjutkan kata berikutnya atau turunkan tangan';
    return 'Siap (Mode Berurutan) — angkat tangan untuk mulai';
  })();

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Kolom Kamera */}
      <div className="lg:col-span-7 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1 text-sm">
            <button
              type="button"
              onClick={() => handleModeChange('single')}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                mode === 'single' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Satu Kata
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('continuous')}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                mode === 'continuous' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Berurutan
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleCamera}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              cameraOn
                ? 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-50'
                : 'bg-orange-500 text-white hover:bg-orange-600'
            }`}
          >
            {cameraOn ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
            {cameraOn ? 'Matikan Kamera' : 'Nyalakan Kamera'}
          </button>
        </div>

        {/* Area Video */}
        <div
          className={`relative aspect-video w-full overflow-hidden rounded-2xl border-2 bg-stone-950 transition-colors ${
            isRecording ? 'border-red-500' : 'border-stone-200'
          }`}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full -scale-x-100 object-cover ${cameraOn && camStatus === 'ready' ? 'block' : 'hidden'}`}
          />

          {(!cameraOn || camStatus !== 'ready') && (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-stone-300">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-800 text-orange-400">
                <Hand className="h-7 w-7" />
              </div>
              <div className="max-w-sm space-y-1">
                <p className="text-base font-semibold text-white">
                  {camStatus === 'denied'
                    ? 'Izin kamera ditolak oleh browser'
                    : camStatus === 'unavailable'
                      ? 'Kamera tidak ditemukan di perangkat ini'
                      : 'Aktifkan kamera untuk menerjemahkan isyarat BISINDO'}
                </p>
                <p className="text-xs text-stone-400">
                  Video diproses langsung di browser Anda (MediaPipe on-device) dan tidak pernah direkam atau disimpan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleCamera}
                className="mt-1 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
              >
                <Camera className="h-4 w-4" />
                Nyalakan Kamera
              </button>
            </div>
          )}

          {/* Badge Status Visual */}
          <div
            aria-live="polite"
            className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl bg-stone-900/80 px-3.5 py-2 text-xs text-white backdrop-blur-sm"
          >
            <span className="flex items-center gap-2 font-medium">
              {banner.kind === 'processing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-400" />
              ) : (
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isRecording
                      ? 'bg-red-500 animate-pulse'
                      : cameraOn && camStatus === 'ready' && tracking.ready
                        ? 'bg-emerald-400'
                        : 'bg-stone-400'
                  }`}
                />
              )}
              {statusLabel}
            </span>
            {cameraOn && camStatus === 'ready' && (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] hover:bg-white/20"
              >
                <RotateCcw className="h-3 w-3" />
                Ulangi
              </button>
            )}
          </div>
        </div>

        {/* Kartu Hasil / Konfirmasi / Penolakan (3 Tingkat Keyakinan) */}
        <div aria-live="polite" className="min-h-[76px]">
          {banner.kind === 'accepted' && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <div>
                <span className="font-semibold">Diterima:</span> {banner.text}
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                {Math.round(banner.confidence * 100)}%
              </span>
            </div>
          )}

          {banner.kind === 'confirm' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <div>
                <p className="text-xs font-medium text-amber-800">
                  Maksudmu kata ini? · Keyakinan {Math.round(banner.result.confidence * 100)}%
                </p>
                <p className="text-base font-bold">{banner.result.phraseText}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  Ya, tambahkan
                </button>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Ulangi
                </button>
              </div>
            </div>
          )}

          {banner.kind === 'rejected' && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-300 bg-stone-100 px-4 py-3 text-sm text-stone-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-stone-500" />
                <span>
                  <strong>Isyarat belum dikenali.</strong> Pastikan tangan & bahu terlihat jelas lalu coba lagi.
                </span>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Coba lagi
              </button>
            </div>
          )}

          {banner.kind === 'error' && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <span>{banner.message}</span>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Kolom Hasil Terjemahan Teks */}
      <div className="lg:col-span-5 flex flex-col rounded-2xl border border-stone-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-stone-900">Hasil Terjemahan Teks</h2>
            <p className="text-xs text-stone-500">Kata yang diterima akan tersusun otomatis di sini.</p>
          </div>
          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
            {words.length} kata
          </span>
        </div>

        <div className="flex-1 min-h-[200px] rounded-xl border border-stone-200 bg-stone-50 p-4">
          {words.length === 0 ? (
            <p className="text-sm text-stone-400">
              Belum ada hasil. Nyalakan kamera dan peragakan salah satu dari 43 kosakata BISINDO terlatih.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-xl font-semibold leading-relaxed text-stone-900">{fullText}</p>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-stone-200">
                {words.map((w, idx) => (
                  <span
                    key={`${w}-${idx}`}
                    className="rounded-lg bg-orange-100 px-2.5 py-1 text-xs font-medium text-orange-900"
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={words.length === 0}
            onClick={handleCopy}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-40"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Tersalin!' : 'Salin Teks'}
          </button>
          <button
            type="button"
            disabled={words.length === 0}
            onClick={() => setWords((prev) => prev.slice(0, -1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-40"
            title="Hapus kata terakhir"
          >
            <Delete className="h-3.5 w-3.5" />
            Hapus 1
          </button>
          <button
            type="button"
            disabled={words.length === 0}
            onClick={() => {
              setWords([]);
              setBanner({ kind: 'idle' });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Bersihkan
          </button>
        </div>
      </div>
    </div>
  );
}
