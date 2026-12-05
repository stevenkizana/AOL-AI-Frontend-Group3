import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { gsap, useGSAP, MOTION_OK } from '../../lib/gsap';
import { EASE } from '../../animations/tokens';
import { APP_URL } from '../../config/links';

const POINTS = [
  {
    icon: Sparkles,
    title: 'Langsung pakai tanpa daftar akun',
    desc: 'Cukup buka tautan SIGNLY di browser, tanpa perlu mengisi email, nomor telepon, maupun password.',
  },
  {
    icon: Globe,
    title: 'Untuk pelajar Tuli & masyarakat dengar',
    desc: 'Mendukung komunikasi dua arah di lingkungan SD, SMP, SMA, hingga Perguruan Tinggi bersama teman, guru, dan dosen.',
  },
  {
    icon: ShieldCheck,
    title: 'Privasi terjaga, tanpa simpan video',
    desc: 'Pelacakan tangan berjalan langsung di browser Anda (on-device). Koordinat langsung dibuang setelah teks tampil.',
  },
];

export function ForEveryone() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } });
        tl.from('.js-public-step', { y: 24, autoAlpha: 0, stagger: 0.12, duration: 0.55, ease: EASE.enter })
          .from('.js-public-card', { y: 30, rotation: 1.5, autoAlpha: 0, duration: 0.7, ease: EASE.enter }, 0.15)
          .from('.js-public-field', { x: -10, autoAlpha: 0, stagger: 0.1, duration: 0.4, ease: EASE.enter }, 0.45);
      });
    },
    { scope: root },
  );

  return (
    <section id="untuk-semua" ref={root} className="py-14 md:py-24">
      <div className="wrap">
        <div className="grid gap-8 overflow-hidden rounded-[28px] bg-brand-50 p-6 md:grid-cols-[1.15fr_0.85fr] md:items-center md:gap-14 md:rounded-[34px] md:p-12">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-brand-600">
              <Users className="size-3.5" />
              Terbuka untuk Semua
            </p>
            <h2 className="mt-4 text-[clamp(32px,6.4vw,54px)] font-extrabold leading-[0.98] tracking-[-0.055em]">
              Siapa pun bisa menggunakan,
              <br />
              <span className="text-brand-600">langsung berkomunikasi.</span>
            </h2>
            <ol className="mt-7 grid gap-5">
              {POINTS.map((s, i) => {
                const PointIcon = s.icon;
                return (
                  <li key={s.title} className="js-public-step flex gap-4">
                    <span className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-brand-600">
                      <PointIcon className="size-5 stroke-[1.8]" />
                      <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-brand-600 text-[10px] font-extrabold text-white">
                        {i + 1}
                      </span>
                    </span>
                    <div>
                      <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">{s.title}</h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-brand-800">{s.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Kartu aksi langsung menuju Main App SIGNLY tanpa login */}
          <div className="js-public-card rounded-[24px] bg-white p-6 shadow-soft md:p-7">
            <h3 className="text-[20px] font-extrabold tracking-[-0.03em] text-brand-950">Mulai Berkomunikasi</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Langsung buka penerjemah SIGNLY di browser. Tersedia mode Isyarat → Teks dan Teks → Animasi Skeleton.
            </p>
            <div aria-hidden="true" className="mt-5 grid gap-2.5">
              <span className="js-public-field flex items-center gap-2.5 rounded-xl border border-line bg-tint/50 px-3.5 py-2.5 text-[12.5px] font-semibold text-brand-800">
                <Globe className="size-4 shrink-0 text-brand-600" />
                <span className="truncate">Tanpa akun · langsung buka di browser</span>
              </span>
              <span className="js-public-field flex items-center gap-2.5 rounded-xl border border-line bg-tint/50 px-3.5 py-2.5 text-[12.5px] font-semibold text-brand-800">
                <ShieldCheck className="size-4 shrink-0 text-ok" />
                <span className="truncate">Privasi terjaga · kamera tidak disimpan</span>
              </span>
            </div>
            <div className="js-public-field mt-5">
              <Link
                to={APP_URL}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_rgba(98,27,29,0.22)] transition hover:bg-brand-800"
              >
                Buka Signly
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
