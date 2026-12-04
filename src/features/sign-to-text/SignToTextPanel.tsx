import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Camera,
  CameraOff,
  Check,
  Copy,
  Delete,
  Eye,
  EyeOff,
  Hand,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { CAPTURE } from '@/config/capture.config';
import { useCamera } from '@/hooks/useCamera';
import { MatchingError, matchSign } from '@/services/matching.service';
import { useSettings, type CaptionSize } from '@/state/SettingsContext';
import type { CaptureMode, HandFrame, MatchResult } from '@/types/kiosk';
import { initialCapture, stepCapture, type CapturePhase } from './autoCapture';
import { initialContinuous, stepContinuous, type ContinuousPhase } from './continuousCapture';
import { frameBus } from './frameBus';
import { useHandTracking } from './useHandTracking';

type BannerState =
  | { kind: 'idle' }
  | { kind: 'processing'; queued: number }
  | { kind: 'accepted'; text: string; confidence: number }
  | { kind: 'confirm'; result: MatchResult }
  | { kind: 'rejected'; confidence: number }
  | { kind: 'error'; message: string };

type QueuedSegment = { frames: HandFrame[]; durationMs: number };

type Props = {
  /** Opsional: kirim teks hasil terjemahan langsung ke tab Teks -> Isyarat. */
  onSendToSign?: (text: string) => void;
};

const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

const CAPTION_TEXT_CLASS: Record<CaptionSize, string> = {
  sm: 'text-base sm:text-lg',
  md: 'text-xl sm:text-2xl',
  lg: 'text-2xl sm:text-3xl',
};

/**
 * Gambar overlay landmark tangan & garis bahu langsung di atas video (koordinat disamakan dengan object-cover).
 */
function drawLandmarkOverlay(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  frame: HandFrame,
  isRecording: boolean,
) {
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (!cw || !ch) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(cw * dpr);
  const targetH = Math.round(ch * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  const vw = video.videoWidth || frame.width || 1280;
  const vh = video.videoHeight || frame.height || 720;
  // Hitung pemetaan object-cover video ke ukuran kanvas
  const scale = Math.max(cw / vw, ch / vh);
  const drawW = vw * scale;
  const drawH = vh * scale;
  const offX = (cw - drawW) / 2;
  const offY = (ch - drawH) / 2;
  const toPt = (nx: number, ny: number): [number, number] => [offX + nx * drawW, offY + ny * drawH];

  // Garis bahu + batas tangan istirahat (penting karena model BiLSTM menormalisasi terhadap bahu)
  const pose = frame.pose;
  if (pose && pose.length > 16) {
    const lSh = pose[11];
    const rSh = pose[12];
    const [lx, ly] = toPt(lSh[0], lSh[1]);
    const [rx, ry] = toPt(rSh[0], rSh[1]);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(rx, ry);
    ctx.stroke();

    // Titik sendi bahu
    ctx.setLineDash([]);
    ctx.fillStyle = '#34d399';
    for (const [px, py] of [[lx, ly], [rx, ry]]) {
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Skeleton 21 titik per tangan
  frame.hands.forEach((landmarks, hi) => {
    const raised = frame.raised ? frame.raised[hi] : true;
    const boneColor = raised
      ? isRecording
        ? 'rgba(248, 113, 113, 0.92)'
        : 'rgba(52, 211, 153, 0.9)'
      : 'rgba(168, 162, 158, 0.5)';
    const dotColor = raised ? (isRecording ? '#fecaca' : '#ecfdf5') : '#d6d3d1';

    ctx.save();
    ctx.strokeStyle = boneColor;
    ctx.lineWidth = raised ? 2.4 : 1.5;
    ctx.lineCap = 'round';
    for (const [a, b] of HAND_CONNECTIONS) {
      const pa = landmarks[a];
      const pb = landmarks[b];
      if (!pa || !pb) continue;
      const [ax, ay] = toPt(pa[0], pa[1]);
      const [bx, by] = toPt(pb[0], pb[1]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    ctx.fillStyle = dotColor;
    for (let i = 0; i < landmarks.length; i++) {
      const [px, py] = toPt(landmarks[i][0], landmarks[i][1]);
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.beginPath();
      ctx.arc(px, py, isTip ? 3.8 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function SignToTextPanel({ onSendToSign }: Props) {
  const { settings } = useSettings();
  const [cameraOn, setCameraOn] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [mode, setMode] = useState<CaptureMode>('single');
  const [words, setWords] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [singlePhase, setSinglePhase] = useState<CapturePhase>('IDLE');
  const [contPhase, setContPhase] = useState<ContinuousPhase>('IDLE');
  const [banner, setBanner] = useState<BannerState>({ kind: 'idle' });
  const [framing, setFraming] = useState({ hands: 0, poseVisible: false });

  const { videoRef, status: camStatus, start: startCam, stop: stopCam } = useCamera();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tracking = useHandTracking(videoRef, cameraOn && camStatus === 'ready');

  const singleRef = useRef(initialCapture());
  const contRef = useRef(initialContinuous());
  const busyRef = useRef(false);
  const queueRef = useRef<QueuedSegment[]>([]);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const showOverlayRef = useRef(showOverlay);
  showOverlayRef.current = showOverlay;
  const confirmOpenRef = useRef(false);
  confirmOpenRef.current = banner.kind === 'confirm';
  const lastHudUpdateRef = useRef(0);

  const clearOverlay = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
  }, []);

  const resetCaptureState = useCallback(() => {
    singleRef.current = initialCapture();
    contRef.current = initialContinuous();
    queueRef.current = [];
    setSinglePhase('IDLE');
    setContPhase('IDLE');
  }, []);

  const handleToggleCamera = useCallback(() => {
    if (cameraOn) {
      stopCam();
      setCameraOn(false);
      resetCaptureState();
      clearOverlay();
      setFraming({ hands: 0, poseVisible: false });
      setBanner({ kind: 'idle' });
    } else {
      setCameraOn(true);
      void startCam();
    }
  }, [cameraOn, clearOverlay, resetCaptureState, startCam, stopCam]);

  const handleModeChange = useCallback(
    (next: CaptureMode) => {
      setMode(next);
      resetCaptureState();
      setBanner({ kind: 'idle' });
    },
    [resetCaptureState],
  );

  const drainQueue = useCallback(async () => {
    if (busyRef.current) return;
    const next = queueRef.current.shift();
    if (!next) return;
    busyRef.current = true;
    setBanner({ kind: 'processing', queued: queueRef.current.length });
    try {
      const res = await matchSign(next.frames, next.durationMs);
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
      if (queueRef.current.length > 0 && modeRef.current === 'continuous') {
        void drainQueue();
      }
    }
  }, []);

  const enqueueSegment = useCallback(
    (frames: HandFrame[], durationMs: number) => {
      if (frames.length < 4) return;
      if (modeRef.current === 'single') {
        if (busyRef.current) return;
        queueRef.current = [{ frames, durationMs }];
      } else {
        // Batasi antrean mode berurutan agar tetap responsif saat jaringan lambat
        if (queueRef.current.length >= 4) queueRef.current.shift();
        queueRef.current.push({ frames, durationMs });
        if (busyRef.current) {
          setBanner({ kind: 'processing', queued: queueRef.current.length });
          return;
        }
      }
      void drainQueue();
    },
    [drainQueue],
  );

  useEffect(() => {
    if (!showOverlay) clearOverlay();
  }, [showOverlay, clearOverlay]);

  useEffect(() => {
    if (!cameraOn || camStatus !== 'ready') return;
    return frameBus.on((frame, now) => {
      // Update indikator framing (throttle ~5 fps agar tidak membebani render React)
      if (now - lastHudUpdateRef.current > 200) {
        lastHudUpdateRef.current = now;
        const activeCount = frame
          ? frame.raised
            ? frame.raised.filter(Boolean).length
            : frame.hands.length
          : 0;
        const poseOk = Boolean(frame?.pose && frame.pose.length > 12);
        setFraming((prev) =>
          prev.hands === activeCount && prev.poseVisible === poseOk
            ? prev
            : { hands: activeCount, poseVisible: poseOk },
        );
      }

      let recordingNow = false;

      if (modeRef.current === 'single') {
        // Hentikan capture saat sedang memproses atau menunggu konfirmasi pengguna (60–84%).
        if (!busyRef.current && !confirmOpenRef.current) {
          const { state, event } = stepCapture(singleRef.current, frame, now, CAPTURE);
          singleRef.current = state;
          setSinglePhase(state.phase);
          recordingNow = state.phase === 'HAND_DETECTED' || state.phase === 'RECORDING';
          if (event?.type === 'stop') {
            enqueueSegment(event.frames, event.durationMs);
          }
        }
      } else {
        // Mode berurutan: potong tiap kata pada jeda singkat tanpa menghentikan tangan.
        const { state, events } = stepContinuous(contRef.current, frame, now, CAPTURE);
        contRef.current = state;
        setContPhase(state.phase);
        recordingNow = state.phase === 'ARMING' || state.phase === 'WORD';
        for (const ev of events) {
          if (ev.type === 'word') {
            enqueueSegment(ev.frames, ev.durationMs);
          }
        }
      }

      if (showOverlayRef.current && canvasRef.current && videoRef.current) {
        if (frame) {
          drawLandmarkOverlay(canvasRef.current, videoRef.current, frame, recordingNow);
        } else {
          clearOverlay();
        }
      }
    });
  }, [cameraOn, camStatus, clearOverlay, enqueueSegment, videoRef]);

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

  const isCameraActive = cameraOn && camStatus === 'ready';
  const isRecording =
    isCameraActive &&
    ((mode === 'single' && (singlePhase === 'HAND_DETECTED' || singlePhase === 'RECORDING')) ||
      (mode === 'continuous' && (contPhase === 'ARMING' || contPhase === 'WORD')));

  const phaseBadge = (() => {
    if (!isCameraActive) return null;
    if (banner.kind === 'processing') {
      return {
        label: banner.queued > 0 ? `Memproses (+${banner.queued})` : 'Memproses',
        cls: 'bg-brand-600/90 text-white',
      };
    }
    if (banner.kind === 'confirm' && mode === 'single') {
      return { label: 'Menunggu konfirmasi', cls: 'bg-amber-500/90 text-white' };
    }
    if (isRecording) {
      return { label: 'Merekam isyarat', cls: 'bg-rec/95 text-white' };
    }
    if (mode === 'continuous' && contPhase === 'PAUSE') {
      return { label: 'Jeda antar kata', cls: 'bg-amber-500/90 text-white' };
    }
    if (tracking.ready) {
      return { label: 'Siap', cls: 'bg-ok/90 text-white' };
    }
    return { label: 'Memuat MediaPipe…', cls: 'bg-brand-900/85 text-white' };
  })();

  const statusLabel = (() => {
    if (!cameraOn) return 'Kamera nonaktif';
    if (camStatus === 'starting') return 'Menyalakan kamera…';
    if (camStatus === 'denied') return 'Izin kamera ditolak oleh browser';
    if (camStatus === 'unavailable' || camStatus === 'ended') return 'Kamera tidak tersedia';
    if (tracking.status === 'loading') return 'Memuat pelacak tangan & pose MediaPipe…';
    if (tracking.status === 'error') return 'Gagal memuat MediaPipe';
    if (banner.kind === 'processing') {
      return banner.queued > 0
        ? `Mengenali isyarat… (${banner.queued} segmen dalam antrean)`
        : 'Mengenali isyarat…';
    }
    if (banner.kind === 'confirm' && mode === 'single') {
      return 'Konfirmasi hasil di bawah sebelum melanjutkan';
    }
    if (mode === 'single') {
      if (singlePhase === 'HAND_DETECTED') return 'Tangan terdeteksi, tahan sejenak…';
      if (singlePhase === 'RECORDING') return 'Merekam… diam 1,5 dtk atau turunkan tangan untuk selesai';
      return 'Siap — posisikan bahu terlihat, lalu angkat tangan';
    }
    if (contPhase === 'ARMING') return 'Tangan terdeteksi…';
    if (contPhase === 'WORD') return 'Merekam kata… jeda 0,6 dtk untuk lanjut kata berikutnya';
    if (contPhase === 'PAUSE') return 'Jeda antar kata — lanjutkan gestur berikutnya atau turunkan tangan';
    return 'Mode Berurutan siap — angkat tangan untuk merangkai kata';
  })();

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Kolom Kamera */}
      <div className="flex flex-col gap-3 lg:col-span-7">
        {/* Toolbar Kamera */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Mode penangkapan isyarat"
              className="inline-flex rounded-xl border border-line bg-brand-50/80 p-1 text-xs sm:text-sm"
            >
              <button
                type="button"
                onClick={() => handleModeChange('single')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  mode === 'single'
                    ? 'bg-white text-brand-900 shadow-xs'
                    : 'text-muted hover:text-brand-900'
                }`}
              >
                Satu Kata
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('continuous')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  mode === 'continuous'
                    ? 'bg-white text-brand-900 shadow-xs'
                    : 'text-muted hover:text-brand-900'
                }`}
              >
                Berurutan
              </button>
            </div>
            <span className="hidden text-xs text-muted xl:inline">
              {mode === 'single' ? '1 kata per rekaman' : 'Beberapa kata tanpa menurunkan tangan'}
            </span>
          </div>

          {cameraOn && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOverlay((v) => !v)}
                aria-pressed={showOverlay}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  showOverlay
                    ? 'border-brand-200 bg-brand-50 text-brand-700'
                    : 'border-line bg-white text-muted hover:text-brand-900'
                }`}
                title="Tampilkan atau sembunyikan panduan skeleton MediaPipe"
              >
                {showOverlay ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                Panduan
              </button>
              <button
                type="button"
                onClick={handleToggleCamera}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-brand-900 transition hover:bg-brand-50"
              >
                <CameraOff className="h-3.5 w-3.5" />
                Matikan Kamera
              </button>
            </div>
          )}
        </div>

        {/* Area Video (min-h mencegah konten terpotong di layar mobile 390px) */}
        <div
          className={`relative min-h-[320px] w-full overflow-hidden rounded-2xl border-2 bg-brand-950 transition-colors sm:aspect-video sm:min-h-0 ${
            isRecording ? 'border-rec shadow-[0_0_0_4px_rgba(201,58,50,0.14)]' : 'border-line'
          }`}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full -scale-x-100 object-cover ${isCameraActive ? 'block' : 'hidden'}`}
          />

          {/* Kanvas overlay landmark MediaPipe (cermin sama dengan video) */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full -scale-x-100 ${
              isCameraActive && showOverlay ? 'block' : 'hidden'
            }`}
          />

          {/* HUD Atas saat Kamera Aktif */}
          {isCameraActive && (
            <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
              {phaseBadge && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-md ${phaseBadge.cls}`}
                >
                  {isRecording && <span className="anim-rec h-2 w-2 rounded-full bg-white" />}
                  {phaseBadge.label}
                </span>
              )}
              {tracking.ready && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                  <span
                    className={`rounded-full px-2.5 py-1 backdrop-blur-md ${
                      framing.poseVisible
                        ? 'bg-emerald-950/70 text-emerald-200'
                        : 'bg-amber-950/75 text-amber-200'
                    }`}
                  >
                    {framing.poseVisible ? 'Bahu terlihat' : 'Arahkan bahu ke frame'}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 backdrop-blur-md ${
                      framing.hands > 0
                        ? 'bg-emerald-950/70 text-emerald-200'
                        : 'bg-brand-950/70 text-stone-300'
                    }`}
                  >
                    {framing.hands > 0 ? `${framing.hands} tangan` : 'Tangan belum terangkat'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Placeholder saat Kamera Nonaktif (termasuk ruang aman untuk bar bawah di mobile) */}
          {!isCameraActive && (
            <div className="flex min-h-[320px] w-full flex-col items-center justify-center gap-3 px-5 pb-16 pt-7 text-center text-stone-300 sm:h-full sm:min-h-0">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-400/30 bg-brand-600/20 text-brand-200 sm:h-14 sm:w-14">
                {camStatus === 'starting' ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Hand className="h-6 w-6 sm:h-7 sm:w-7" />
                )}
              </div>
              <div className="max-w-sm space-y-1.5">
                <p className="text-sm font-bold text-white sm:text-base">
                  {camStatus === 'starting'
                    ? 'Meminta izin akses kamera…'
                    : camStatus === 'denied'
                      ? 'Izin kamera ditolak oleh browser'
                      : camStatus === 'unavailable'
                        ? 'Kamera tidak ditemukan di perangkat ini'
                        : 'Aktifkan kamera untuk menerjemahkan isyarat BISINDO'}
                </p>
                <p className="text-xs leading-relaxed text-stone-300/80">
                  Video diproses langsung di browser Anda (MediaPipe on-device) dan tidak pernah direkam atau disimpan.
                </p>
              </div>
              <button
                type="button"
                disabled={camStatus === 'starting'}
                onClick={handleToggleCamera}
                className="mt-1 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
              >
                <Camera className="h-4 w-4" />
                {camStatus === 'denied' || camStatus === 'unavailable' ? 'Coba Nyalakan Lagi' : 'Nyalakan Kamera'}
              </button>
            </div>
          )}

          {/* Badge Status Visual Bawah */}
          <div
            aria-live="polite"
            className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl bg-brand-950/85 px-3.5 py-2 text-xs text-white backdrop-blur-md"
          >
            <span className="flex min-w-0 items-center gap-2 font-medium">
              {banner.kind === 'processing' ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-brand-200" />
              ) : (
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    isRecording
                      ? 'anim-rec bg-rec'
                      : isCameraActive && tracking.ready
                        ? 'bg-emerald-400'
                        : 'bg-stone-400'
                  }`}
                />
              )}
              <span className="truncate">{statusLabel}</span>
            </span>
            {isCameraActive && (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/12 px-2.5 py-1 text-[11px] font-semibold transition hover:bg-white/22"
              >
                <RotateCcw className="h-3 w-3" />
                Ulangi
              </button>
            )}
          </div>
        </div>

        {/* Kartu Hasil / Konfirmasi / Penolakan (3 Tingkat Keyakinan ADR-004) */}
        <div aria-live="polite" className="min-h-[72px]">
          {banner.kind === 'idle' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white/80 px-4 py-3 text-xs text-muted">
              <span>
                <strong className="text-brand-900">Tips akurasi:</strong> Pastikan pencahayaan cukup serta kedua bahu dan tangan masuk ke frame kamera.
              </span>
              <span className="whitespace-nowrap font-semibold text-brand-700">
                ≥85% terima · 60–84% konfirmasi
              </span>
            </div>
          )}

          {banner.kind === 'processing' && (
            <div className="flex items-center gap-2.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-600" />
              <span>
                Menganalisis sekuens landmark dengan model BiLSTM…
                {banner.queued > 0 ? ` (${banner.queued} kata menunggu)` : ''}
              </span>
            </div>
          )}

          {banner.kind === 'accepted' && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-ok-soft px-4 py-3 text-sm text-ok-ink">
              <div>
                <span className="font-semibold">Diterima otomatis:</span>{' '}
                <strong className="text-brand-950">{banner.text}</strong>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-bold text-ok-ink">
                {Math.round(banner.confidence * 100)}% yakin
              </span>
            </div>
          )}

          {banner.kind === 'confirm' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <div>
                <p className="text-xs font-semibold text-amber-800">
                  Maksudmu kata ini? · Keyakinan {Math.round(banner.result.confidence * 100)}%
                </p>
                <p className="text-base font-extrabold text-brand-950">{banner.result.phraseText}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  Ya, tambahkan
                </button>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
                >
                  Ulangi
                </button>
              </div>
            </div>
          )}

          {banner.kind === 'rejected' && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm text-brand-900">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-muted" />
                <span>
                  <strong>Isyarat belum dikenali.</strong> Pastikan bahu & tangan terlihat jelas, lalu coba lagi.
                </span>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 rounded-lg border border-line bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
              >
                Coba lagi
              </button>
            </div>
          )}

          {banner.kind === 'error' && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-rec-soft px-4 py-3 text-sm text-red-900">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rec" />
                <span>{banner.message}</span>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Kolom Hasil Terjemahan Teks */}
      <div className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-xs lg:col-span-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-brand-900">Hasil Terjemahan Teks</h2>
            <p className="text-xs text-muted">Kata yang diterima tersusun otomatis di sini.</p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-full border border-line bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
            {words.length} kata
          </span>
        </div>

        <div className="min-h-[210px] flex-1 rounded-xl border border-line bg-tint/60 p-4">
          {words.length === 0 ? (
            <div className="flex h-full flex-col justify-between gap-4">
              <p className="text-sm leading-relaxed text-muted">
                Belum ada hasil. Nyalakan kamera dan peragakan salah satu dari 43 kosakata BISINDO terlatih.
              </p>
              <div className="rounded-lg border border-dashed border-line bg-white/80 p-3 text-xs text-muted">
                <p className="font-semibold text-brand-800">Cara cepat memulai:</p>
                <ol className="mt-1 list-inside list-decimal space-y-0.5">
                  <li>Klik <strong>Nyalakan Kamera</strong> pada panel kiri.</li>
                  <li>Posisikan badan bagian atas hingga bahu terlihat.</li>
                  <li>Angkat tangan dan peragakan isyarat BISINDO.</li>
                </ol>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className={`font-semibold leading-relaxed text-brand-950 ${CAPTION_TEXT_CLASS[settings.captionSize]}`}>
                {fullText}
              </p>
              <div className="flex flex-wrap gap-1.5 border-t border-line pt-3">
                {words.map((w, idx) => (
                  <span
                    key={`${w}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 py-1 pl-2.5 pr-1.5 text-xs font-semibold text-brand-800"
                  >
                    {w}
                    <button
                      type="button"
                      onClick={() => setWords((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Hapus kata ${w}`}
                      className="rounded p-0.5 text-brand-400 transition hover:bg-brand-100 hover:text-brand-800"
                    >
                      <X className="h-3 w-3" />
                    </button>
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
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-900 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-40"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Tersalin!' : 'Salin Teks'}
          </button>
          <button
            type="button"
            disabled={words.length === 0}
            onClick={() => setWords((prev) => prev.slice(0, -1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-50 disabled:opacity-40"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-50 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Bersihkan
          </button>
        </div>

        {onSendToSign && words.length > 0 && (
          <button
            type="button"
            onClick={() => onSendToSign(fullText)}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Peragakan ulang di Teks → Isyarat
          </button>
        )}
      </div>
    </div>
  );
}
