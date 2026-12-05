import { useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ShieldCheck, Users } from 'lucide-react';
import { SkeletonPlayer } from '@/features/skeleton-animation/SkeletonPlayer';
import haloClipData from '@/features/skeleton-animation/data/label_36.json';
import type { SkeletonClip } from '@/features/skeleton-animation/types';
import { gsap, SplitText, useGSAP, MOTION_OK } from '../../lib/gsap';
import { EASE } from '../../animations/tokens';

/**
 * 21 koordinat titik MediaPipe Hand (tangan terbuka menghadap kamera)
 * untuk visualisasi autentik antarmuka tangkap Isyarat -> Teks.
 */
const MP_HAND_PTS: ReadonlyArray<readonly [number, number]> = [
  [102, 138], // 0: wrist
  [82, 126], [68, 110], [58, 92], [50, 76],       // 1-4: thumb
  [84, 96], [78, 70], [75, 50], [73, 34],         // 5-8: index
  [99, 90], [98, 62], [97, 41], [97, 24],         // 9-12: middle
  [114, 94], [116, 68], [118, 49], [119, 34],     // 13-16: ring
  [128, 102], [134, 82], [138, 67], [142, 54],    // 17-20: pinky
];

const MP_HAND_BONES: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

const FINGERTIPS = new Set([4, 8, 12, 16, 20]);

/**
 * Seksi "Kenapa ini penting" (SIGNLY):
 * Tata letak editorial minimalis dengan dominasi product showcase dua arah pada kartu marun,
 * serta dua kartu pendukung kanan bergaya Swiss-grid tanpa elemen dekoratif berlebihan.
 */
export function Why() {
  const root = useRef<HTMLElement>(null);
  const [skeletonRun, setSkeletonRun] = useState(0);
  const demoClips = useMemo(() => [haloClipData as SkeletonClip], []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const split = SplitText.create('.js-why-title', { type: 'lines' });
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 74%', once: true } });
        tl.from('.js-why-eyebrow', { y: 8, autoAlpha: 0, duration: 0.4, ease: EASE.enter })
          .from(split.lines, { yPercent: 35, autoAlpha: 0, stagger: 0.08, duration: 0.65, ease: EASE.enter }, 0.08)
          .from('.js-why-lead', { y: 14, autoAlpha: 0, duration: 0.5, ease: EASE.enter }, 0.22)
          .from('.js-why-panel', { y: 20, autoAlpha: 0, stagger: 0.1, duration: 0.6, ease: EASE.enter }, 0.3);
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <section id="tentang" ref={root} className="bg-white py-16 md:py-24">
      <div className="wrap">
        {/* Header Editorial 2 Kolom */}
        <div className="grid gap-6 border-b border-line pb-8 lg:grid-cols-12 lg:items-end lg:pb-10">
          <div className="lg:col-span-7">
            <p className="js-why-eyebrow text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">
              Kenapa ini penting
            </p>
            <h2 className="js-why-title mt-3 text-[clamp(30px,4.8vw,52px)] font-extrabold leading-[1.04] tracking-[-0.045em] text-brand-900">
              Komunikasi dua arah seharusnya{' '}
              <span className="text-brand-600">mengalir tanpa batas.</span>
            </h2>
          </div>
          <p className="js-why-lead max-w-[44ch] text-[14.5px] font-normal leading-[1.65] text-brand-800 lg:col-span-5 lg:justify-self-end">
            Tidak semua orang dengar memahami bahasa isyarat BISINDO, sementara bagi banyak penyandang Tuli bahasa
            isyarat adalah bahasa pertama mereka. SIGNLY hadir menjembatani keduanya secara langsung dan setara.
          </p>
        </div>

        {/* Komposisi 2 Kolom: Kiri (Dominant Burgundy Product Showcase) | Kanan (2 Kartu Editorial) */}
        <div className="mt-8 grid gap-5 lg:mt-10 lg:grid-cols-12 lg:gap-6">
          {/* KIRI: Kartu Utama Marun — Product Showcase Dua Arah */}
          <div className="js-why-panel flex flex-col justify-between rounded-2xl bg-brand-600 p-6 text-white md:p-8 lg:col-span-8">
            {/* Header Kartu Ringkas (Sekunder terhadap visual produk) */}
            <div className="grid gap-3 md:grid-cols-12 md:items-end">
              <div className="md:col-span-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-200">
                  Komunikasi Dua Arah · SIGNLY
                </p>
                <h3 className="mt-2 text-[22px] font-bold leading-[1.18] tracking-[-0.025em] text-white md:text-[26px]">
                  Dari isyarat ke teks, dan dari teks kembali ke animasi isyarat.
                </h3>
              </div>
              <p className="text-[13px] leading-[1.55] text-brand-100 md:col-span-4 md:text-right">
                Kamera menangkap 21 titik sendi tangan &amp; pose; balasan teks diperagakan dengan rekaman skeleton asli.
              </p>
            </div>

            {/* DEMONSTRASI VISUAL DOMINAN: A (Isyarat -> Teks) <-> B (Teks -> Animasi Isyarat) */}
            <div className="mt-6 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr] md:gap-4">
              {/* PANEL A: Sign Language -> Text (Camera Landmark Capture Interface) */}
              <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-brand-950/65 p-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-[11px]">
                  <span className="font-semibold tracking-wide text-brand-100">01 · Isyarat → Teks</span>
                  <span className="flex items-center gap-1.5 text-[10.5px] text-brand-200">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Kamera aktif
                  </span>
                </div>

                {/* Viewfinder MediaPipe 21-Keypoint Hand + Upper Pose */}
                <div className="relative my-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-brand-950">
                  {/* Penanda sudut viewfinder yang tenang */}
                  <span className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 border-l border-t border-white/30" />
                  <span className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 border-r border-t border-white/30" />
                  <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-white/30" />
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-white/30" />

                  <svg
                    viewBox="0 0 200 165"
                    className="h-full w-full"
                    role="img"
                    aria-label="Tangkapan kamera dengan 21 titik landmark tangan dan bahu MediaPipe"
                  >
                    {/* Garis referensi bahu (pose normalisasi) */}
                    <line x1="28" y1="150" x2="172" y2="150" stroke="rgba(255,255,255,0.16)" strokeWidth="1" strokeDasharray="3 3" />
                    <circle cx="44" cy="150" r="2.5" fill="rgba(255,255,255,0.35)" />
                    <circle cx="156" cy="150" r="2.5" fill="rgba(255,255,255,0.35)" />

                    {/* Siluet tangan sangat tipis di belakang titik MediaPipe */}
                    <path
                      d="M84 140 L72 118 L52 80 C49 74 55 70 60 75 L76 96 L73 36 C73 30 81 30 82 36 L88 86 L95 26 C95 20 103 20 103 26 L104 86 L115 36 C116 30 124 31 123 37 L116 90 L136 55 C139 50 146 53 143 59 L126 106 L116 140 Z"
                      fill="rgba(250, 242, 235, 0.07)"
                      stroke="rgba(250, 242, 235, 0.16)"
                      strokeWidth="1"
                    />

                    {/* Koneksi tulang 21-landmark MediaPipe */}
                    {MP_HAND_BONES.map(([a, b], i) => (
                      <line
                        key={i}
                        x1={MP_HAND_PTS[a][0]}
                        y1={MP_HAND_PTS[a][1]}
                        x2={MP_HAND_PTS[b][0]}
                        y2={MP_HAND_PTS[b][1]}
                        stroke="#e2b8b6"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    ))}

                    {/* 21 Titik sendi MediaPipe */}
                    {MP_HAND_PTS.map(([x, y], idx) => (
                      <circle
                        key={idx}
                        cx={x}
                        cy={y}
                        r={FINGERTIPS.has(idx) ? 2.8 : idx === 0 ? 3 : 2}
                        fill={FINGERTIPS.has(idx) ? '#ffffff' : '#f3e1db'}
                        stroke="#4f1416"
                        strokeWidth="0.8"
                      />
                    ))}
                  </svg>

                  <span className="absolute bottom-2 left-2.5 font-mono text-[9.5px] tracking-wider text-white/55">
                    21 LANDMARK · POSE
                  </span>
                </div>

                {/* Output Teks Terkalibrasi */}
                <div className="rounded-lg bg-white px-3.5 py-2.5 text-brand-900">
                  <div className="flex items-center justify-between text-[10px] font-medium text-brand-700">
                    <span>Terjemahan Teks</span>
                    <span className="font-mono text-emerald-700">94% · Diterima</span>
                  </div>
                  <p className="mt-0.5 text-[15px] font-bold tracking-[-0.01em] text-brand-900">
                    &ldquo;Terima kasih&rdquo;
                  </p>
                </div>
              </div>

              {/* KONEKTOR DUA ARAH */}
              <div className="flex items-center justify-center py-0.5 md:py-0" aria-hidden="true">
                <div className="flex size-9 items-center justify-center rounded-lg border border-white/20 bg-brand-700 text-brand-100">
                  <ArrowLeftRight className="size-4 rotate-90 md:rotate-0" />
                </div>
              </div>

              {/* PANEL B: Text -> Sign Language (Real SkeletonPlayer Output) */}
              <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-brand-50 p-4 text-brand-900">
                <div className="flex items-center justify-between border-b border-brand-200/70 pb-2.5 text-[11px]">
                  <span className="font-semibold tracking-wide text-brand-700">02 · Teks → Isyarat</span>
                  <span className="text-[10.5px] font-medium text-brand-600">Rekaman BISINDO</span>
                </div>

                {/* Input Teks Singkat */}
                <div className="mt-3 rounded-lg border border-brand-200 bg-white px-3 py-2">
                  <p className="text-[10px] font-medium text-brand-700">Input Teks</p>
                  <p className="text-[13.5px] font-semibold text-brand-900">&ldquo;Halo&rdquo;</p>
                </div>

                {/* Output Animasi Skeleton Asli (WL-BISINDO) */}
                <div className="relative mt-2.5 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-brand-200/80 bg-white">
                  <SkeletonPlayer
                    clips={demoClips}
                    run={skeletonRun}
                    speed={0.95}
                    onDone={() => setSkeletonRun((r) => r + 1)}
                    className="h-full w-full"
                  />
                  <span className="pointer-events-none absolute bottom-2 right-2.5 rounded bg-brand-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                    Halo
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* KANAN: Dua Kartu Pendukung Bergaya Editorial (Asimetris & Tanpa Pill Dekoratif) */}
          <div className="flex flex-col gap-5 lg:col-span-4 lg:gap-6">
            {/* CARD 1: Warm Cream Surface */}
            <article className="js-why-panel flex flex-1 flex-col justify-between rounded-2xl border border-brand-100 bg-brand-50 p-6 md:p-7">
              <div className="flex items-center justify-between border-b border-brand-200/70 pb-3.5 text-[11px]">
                <span className="font-mono font-semibold text-brand-600">01</span>
                <span className="font-semibold tracking-[0.04em] text-brand-700">SD · SMP · SMA · Kuliah</span>
              </div>

              <div className="mt-6">
                <Users className="size-5 stroke-[1.75] text-brand-600" aria-hidden="true" />
                <h3 className="mt-4 text-[19px] font-bold leading-[1.25] tracking-[-0.025em] text-brand-900">
                  Bersosialisasi lancar di setiap jenjang
                </h3>
                <p className="mt-2.5 text-[13.5px] font-normal leading-[1.65] text-brand-800">
                  Membantu pelajar Tuli berkomunikasi dua arah secara mandiri bersama teman sebaya, guru, maupun dosen
                  di kelas dan lingkungan kampus.
                </p>
              </div>
            </article>

            {/* CARD 2: Crisp White Surface with Burgundy Top Hairline */}
            <article className="js-why-panel flex flex-1 flex-col justify-between rounded-2xl border border-line border-t-2 border-t-brand-600 bg-white p-6 md:p-7">
              <div className="flex items-center justify-between border-b border-line pb-3.5 text-[11px]">
                <span className="font-mono font-semibold text-brand-600">02</span>
                <span className="font-semibold tracking-[0.04em] text-brand-700">Tanpa Login · On-Device</span>
              </div>

              <div className="mt-6">
                <ShieldCheck className="size-5 stroke-[1.75] text-brand-600" aria-hidden="true" />
                <h3 className="mt-4 text-[19px] font-bold leading-[1.25] tracking-[-0.025em] text-brand-900">
                  Langsung pakai, privasi kamera terjaga
                </h3>
                <p className="mt-2.5 text-[13.5px] font-normal leading-[1.65] text-brand-800">
                  Tidak perlu membuat akun atau mengisi data pribadi. Kamera diproses langsung di browser dan tidak
                  pernah direkam ataupun disimpan di server.
                </p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
