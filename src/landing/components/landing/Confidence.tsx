import { useRef, useState } from 'react';
import { AlertCircle, Check, ChevronDown, Hand, RotateCcw } from 'lucide-react';
import { VOCABULARY } from '@/data/vocabulary';
import { gsap, SplitText, useGSAP, MOTION_OK } from '../../lib/gsap';
import { EASE } from '../../animations/tokens';

type ZoneId = 'accepted' | 'pending_confirmation' | 'rejected';

type ZoneMeta = {
  id: ZoneId;
  range: string;
  sampleScore: number;
  title: string;
  desc: string;
  apiAction: ZoneId;
};

const ZONES: ZoneMeta[] = [
  {
    id: 'accepted',
    range: '≥ 85%',
    sampleScore: 92,
    title: 'Langsung diterima',
    desc: 'Kata otomatis ditambahkan ke kotak hasil terjemahan teks.',
    apiAction: 'accepted',
  },
  {
    id: 'pending_confirmation',
    range: '60–84%',
    sampleScore: 73,
    title: 'Dikonfirmasi dulu',
    desc: 'Muncul kartu “Maksudmu kata ini?”. Kata masuk setelah disetujui.',
    apiAction: 'pending_confirmation',
  },
  {
    id: 'rejected',
    range: '< 60%',
    sampleScore: 41,
    title: 'Tidak menebak',
    desc: 'Ditolak jujur tanpa menebak paksa untuk gerakan di luar 43 kosakata.',
    apiAction: 'rejected',
  },
];

function getZone(score: number): ZoneId {
  if (score >= 85) return 'accepted';
  if (score >= 60) return 'pending_confirmation';
  return 'rejected';
}

/**
 * Seksi "Akurasi & Keandalan AI" (SIGNLY):
 * Interactive Threshold Explorer — pengunjung dapat menggeser skala keyakinan 0–100%
 * dan melihat keputusan server serta pratinjau UI SIGNLY berubah secara langsung.
 */
export function Confidence() {
  const root = useRef<HTMLElement>(null);
  const [score, setScore] = useState(92);
  const zone = getZone(score);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // 1. Header masuk halus per baris
        const split = SplitText.create('.js-conf-title', { type: 'lines' });
        const headTl = gsap.timeline({
          scrollTrigger: { trigger: '.js-conf-head', start: 'top 82%', once: true },
        });
        headTl
          .from('.js-conf-eyebrow', { y: 12, autoAlpha: 0, duration: 0.45, ease: EASE.enter })
          .from(split.lines, { yPercent: 38, autoAlpha: 0, stagger: 0.09, duration: 0.72, ease: 'power3.out' }, 0.08)
          .from('.js-conf-lead', { y: 16, autoAlpha: 0, duration: 0.55, ease: 'power3.out' }, 0.22);

        // 2. Dua kartu utama dipicu saat grid kartu masuk viewport (kiri & kanan bertingkat smooth)
        const cardsTl = gsap.timeline({
          scrollTrigger: { trigger: '.js-conf-grid', start: 'top 80%', once: true },
        });
        cardsTl
          .from('.js-conf-card-left', {
            y: 38,
            x: -14,
            scale: 0.985,
            autoAlpha: 0,
            duration: 0.8,
            ease: 'power3.out',
            clearProps: 'opacity,visibility,transform',
          })
          .from(
            '.js-conf-card-right',
            {
              y: 46,
              x: 14,
              scale: 0.985,
              autoAlpha: 0,
              duration: 0.85,
              ease: 'power3.out',
              clearProps: 'opacity,visibility,transform',
            },
            0.14,
          )
          .from(
            '.js-conf-scale',
            {
              scaleX: 0,
              transformOrigin: 'left center',
              duration: 0.85,
              ease: 'power2.out',
              clearProps: 'transform',
            },
            0.28,
          )
          .from(
            '.js-conf-row',
            {
              y: 14,
              opacity: 0,
              stagger: 0.08,
              duration: 0.48,
              ease: 'power2.out',
              clearProps: 'opacity,transform',
            },
            0.34,
          );

        // 3. Disclosure 43 kosakata muncul sendiri saat terscroll
        gsap.from('.js-conf-vocab', {
          y: 24,
          autoAlpha: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'opacity,visibility,transform',
          scrollTrigger: { trigger: '.js-conf-vocab', start: 'top 88%', once: true },
        });

        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <section id="keyakinan" ref={root} className="bg-white py-16 md:py-24">
      <div className="wrap">
        {/* Header Editorial 2 Kolom */}
        <div className="js-conf-head grid gap-6 border-b border-line pb-8 lg:grid-cols-12 lg:items-end lg:pb-10">
          <div className="lg:col-span-7">
            <p className="js-conf-eyebrow text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">
              Akurasi &amp; Keandalan AI
            </p>
            <h2 className="js-conf-title mt-3 text-[clamp(32px,5.4vw,56px)] font-extrabold leading-[1.02] tracking-[-0.045em] text-brand-900">
              Tidak yakin?{' '}
              <span className="text-brand-600">Jangan menebak.</span>
            </h2>
          </div>
          <p className="js-conf-lead max-w-[44ch] text-[14.5px] font-normal leading-[1.65] text-brand-800 lg:col-span-5 lg:justify-self-end">
            Salah paham menghambat percakapan dua arah. Geser skala keyakinan di bawah untuk melihat bagaimana model
            SIGNLY mengambil keputusan sebelum menampilkan teks.
          </p>
        </div>

        {/* Interactive Threshold Explorer (Kiri: Kontrol & Skala | Kanan: Live Preview Produk) */}
        <div className="js-conf-grid mt-8 grid gap-5 lg:mt-10 lg:grid-cols-12 lg:gap-6">
          {/* KIRI (7 kolom): Skala Interaktif 0–100% + Daftar Aturan */}
          <div className="js-conf-card-left flex flex-col justify-between rounded-2xl border border-brand-100 bg-brand-50 p-6 md:p-8 lg:col-span-7">
            <div>
              {/* Header Nilai Keyakinan */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <label htmlFor="confidence-slider" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
                    Simulasi Skor Keyakinan Model
                  </label>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="font-mono text-[42px] font-extrabold leading-none tracking-[-0.04em] text-brand-900 md:text-[52px]">
                      {score}%
                    </span>
                    <span
                      className={`text-[13px] font-bold ${zone === 'accepted'
                          ? 'text-ok-ink'
                          : zone === 'pending_confirmation'
                            ? 'text-brand-600'
                            : 'text-muted'
                        }`}
                    >
                      {zone === 'accepted'
                        ? 'Langsung diterima'
                        : zone === 'pending_confirmation'
                          ? 'Perlu konfirmasi'
                          : 'Ditolak jujur'}
                    </span>
                  </div>
                </div>

                {/* Preset Klik Cepat */}
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold">
                  {ZONES.map((z) => {
                    const active = zone === z.id;
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setScore(z.sampleScore)}
                        className={`rounded-lg px-2.5 py-1.5 transition ${active
                            ? 'bg-brand-600 text-white'
                            : 'border border-brand-200 bg-white text-brand-800 hover:border-brand-400'
                          }`}
                      >
                        {z.range}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Skala Visual 3 Zona + Slider */}
              <div className="mt-6">
                <div className="js-conf-scale relative h-3 w-full overflow-hidden rounded-full bg-white ring-1 ring-brand-200/70">
                  <div className="absolute inset-y-0 left-0 w-[60%] bg-brand-200/60" />
                  <div className="absolute inset-y-0 left-[60%] w-[25%] bg-brand-400/75" />
                  <div className="absolute inset-y-0 left-[85%] right-0 bg-ok/85" />
                  {/* Garis ambang 60% & 85% */}
                  <span className="absolute inset-y-0 left-[60%] w-0.5 bg-white" />
                  <span className="absolute inset-y-0 left-[85%] w-0.5 bg-white" />
                  {/* Indikator posisi aktif */}
                  <span
                    className="absolute top-0 h-full w-1 -translate-x-1/2 bg-brand-950 transition-[left] duration-75"
                    style={{ left: `${score}%` }}
                  />
                </div>

                <input
                  id="confidence-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  aria-label="Geser simulasi skor keyakinan model dari 0 hingga 100 persen"
                  className="signly-seekbar mt-3 w-full cursor-pointer"
                />

                <div className="relative mt-1 flex justify-between font-mono text-[10.5px] font-semibold text-muted">
                  <span>0%</span>
                  <span className="absolute left-[60%] -translate-x-1/2 text-brand-700">60%</span>
                  <span className="absolute left-[85%] -translate-x-1/2 text-ok-ink">85%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            {/* 3 Baris Aturan Editorial (Klik untuk melompat ke zona) */}
            <div className="mt-7 divide-y divide-brand-200/70 border-t border-brand-200/70">
              {ZONES.map((z) => {
                const active = zone === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setScore(z.sampleScore)}
                    className={`js-conf-row flex w-full items-start justify-between gap-4 px-3 py-3.5 text-left transition-colors ${active ? 'bg-white' : 'hover:bg-white/60'
                      }`}
                  >
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`w-16 shrink-0 font-mono text-[13px] font-bold ${active ? 'text-brand-600' : 'text-muted'
                          }`}
                      >
                        {z.range}
                      </span>
                      <div>
                        <p className="text-[14px] font-bold text-brand-900">{z.title}</p>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-brand-800">{z.desc}</p>
                      </div>
                    </div>
                    <span
                      className={`mt-1 size-2 shrink-0 rounded-full ${active ? 'bg-brand-600' : 'bg-brand-200'
                        }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* KANAN (5 kolom): Live Preview Respons Produk SIGNLY */}
          <div className="js-conf-card-right flex flex-col justify-between rounded-2xl bg-brand-950 p-6 text-white md:p-7 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5 text-[11px]">
                <span className="font-semibold uppercase tracking-[0.14em] text-brand-200">
                  Respons Langsung UI
                </span>
                <span className="font-mono text-[11px] text-brand-100">
                  action: &ldquo;{zone}&rdquo;
                </span>
              </div>

              {/* Pratinjau Antarmuka yang Berubah Live Sesuai Slider */}
              <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-brand-200">
                  Tampilan di Layar Pengguna
                </p>

                <div className="mt-3 min-h-[156px] flex flex-col justify-center">
                  {zone === 'accepted' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-950">
                        <div className="text-[13.5px]">
                          <span className="font-bold">Diterima:</span> Selamat pagi
                        </div>
                        <span className="font-mono text-[12px] font-bold text-emerald-800">{score}%</span>
                      </div>
                      <div className="rounded-xl bg-white px-4 py-3 text-brand-900">
                        <p className="text-[10.5px] font-medium text-muted">Kotak Hasil Terjemahan Teks</p>
                        <p className="mt-1 text-[16px] font-bold text-brand-900">Halo Selamat pagi</p>
                      </div>
                    </div>
                  )}

                  {zone === 'pending_confirmation' && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
                      <p className="text-[11px] font-semibold text-amber-800">
                        Maksudmu kata ini? · Keyakinan {score}%
                      </p>
                      <p className="mt-1 text-[18px] font-extrabold text-brand-950">&ldquo;Bingung&rdquo;</p>
                      <div className="mt-4 grid grid-cols-[1.4fr_1fr] gap-2 text-[12px] font-bold">
                        <span className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 py-2 text-white">
                          <Check className="size-3.5" /> Ya, tambahkan
                        </span>
                        <span className="inline-flex items-center justify-center rounded-lg border border-amber-300 bg-white py-2 text-amber-950">
                          Ulangi
                        </span>
                      </div>
                    </div>
                  )}

                  {zone === 'rejected' && (
                    <div className="rounded-xl bg-white p-4 text-brand-900">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-brand-600" />
                        <div>
                          <p className="text-[14px] font-bold text-brand-900">Isyarat belum dikenali</p>
                          <p className="mt-1 text-[12px] leading-relaxed text-brand-800">
                            Skor di bawah 60% atau terdeteksi kelas <code className="font-mono">none</code>. Tidak ada
                            kata yang ditambahkan.
                          </p>
                        </div>
                      </div>
                      <div className="mt-4">
                        <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-900 py-2 text-[12px] font-bold text-white">
                          <RotateCcw className="size-3.5" /> Coba lagi
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Metadata Teknis Singkat */}
            <div className="mt-6 border-t border-white/10 pt-4 text-[12px] leading-relaxed text-brand-200">
              <div className="flex items-center justify-between font-mono text-[11px] text-brand-100">
                <span>POST /api/match/sign</span>
                <span>
                  phrase_id: {zone === 'rejected' ? 'null' : zone === 'accepted' ? '"label_41"' : '"label_35"'}
                </span>
              </div>
              <p className="mt-2 text-brand-200/90">
                Ambang 85% dan 60% ditegakkan di server bersama kelas penolakan <code className="font-mono">none</code>{' '}
                dan gerbang <em>centroid</em>—bukan sekadar aturan tampilan.
              </p>
            </div>
          </div>
        </div>

        {/* Disclosure Ringkas: Daftar Lengkap 43 Kosakata WL-BISINDO */}
        <details
          id="kosakata"
          className="js-conf-vocab group mt-5 overflow-hidden rounded-2xl border border-line bg-white md:mt-6"
        >
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-brand-50/60 [&::-webkit-details-marker]:hidden md:px-6 md:py-5">
            <div className="flex min-w-0 items-center gap-3">
              <Hand className="size-4 shrink-0 text-brand-600" />
              <div>
                <span className="block text-[14.5px] font-bold tracking-[-0.015em] text-brand-900">
                  {VOCABULARY.length} Kosakata BISINDO Terlatih (WL-BISINDO)
                </span>
                <span className="block text-[12px] text-muted">
                  AI membantu mengenali 43 kosakata BISINDO yang telah divalidasi untuk membantu komunikasi dua arah.
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-brand-600">
              <span className="group-open:hidden">Lihat daftar 43 kata</span>
              <span className="hidden group-open:inline">Tutup daftar</span>
              <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" />
            </span>
          </summary>
          <div className="border-t border-line bg-brand-50/40 px-5 py-5 md:px-6">
            <ul className="flex flex-wrap gap-2">
              {VOCABULARY.map((item) => (
                <li
                  key={item.phraseId}
                  className="rounded-lg border border-brand-100 bg-white px-2.5 py-1 text-[12px] font-medium text-brand-900"
                >
                  {item.text}
                </li>
              ))}
            </ul>
          </div>
        </details>
      </div>
    </section>
  );
}
