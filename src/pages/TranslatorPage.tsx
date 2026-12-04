import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Camera, CheckCircle2, Type } from 'lucide-react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FlowingLinesBg } from '@/components/ui/FlowingLinesBg';
import { Logo } from '@/landing/components/ui/Logo';
import { VOCABULARY } from '@/data/vocabulary';
import { SignToTextPanel } from '@/features/sign-to-text/SignToTextPanel';
import { TextToSignPanel } from '@/features/text-to-sign/TextToSignPanel';
import { fetchHealth, type HealthResponse } from '@/services/matching.service';

type WorkspaceTab = 'sign-to-text' | 'text-to-sign';

/**
 * Halaman utama aplikasi SIGNLY (/app) — tanpa login.
 * Langsung membuka penerjemah Isyarat -> Teks dengan tab Teks -> Animasi Isyarat.
 */
export default function TranslatorPage() {
  const [tab, setTab] = useState<WorkspaceTab>('sign-to-text');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [presetText, setPresetText] = useState<string | undefined>(undefined);
  const [presetVersion, setPresetVersion] = useState(0);

  useEffect(() => {
    void fetchHealth().then(setHealth);
  }, []);

  const handleTryWord = (word: string) => {
    setTab('text-to-sign');
    setPresetText(word);
    setPresetVersion((v) => v + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-stone-50 text-stone-900">
      <FlowingLinesBg />
      {/* Floating Navbar bergaya Landing Page — klik logo SIGNLY untuk kembali ke beranda (/) */}
      <header className="fixed left-1/2 top-3 z-50 w-[min(1160px,calc(100%-24px))] -translate-x-1/2">
        <div className="flex h-14 items-center justify-between rounded-2xl border border-line/90 bg-white/85 pl-4 pr-2.5 backdrop-blur-xl">
          <Link to="/" aria-label="SIGNLY, kembali ke beranda" className="flex items-center">
            <Logo />
          </Link>

          <nav aria-label="Navigasi penerjemah" className="hidden items-center gap-6 text-[13px] font-semibold text-brand-600 md:flex">
            <button
              type="button"
              onClick={() => setTab('sign-to-text')}
              className={`transition-colors hover:text-brand-900 ${tab === 'sign-to-text' ? 'text-brand-900 underline decoration-2 underline-offset-4' : ''}`}
            >
              Isyarat → Teks
            </button>
            <button
              type="button"
              onClick={() => setTab('text-to-sign')}
              className={`transition-colors hover:text-brand-900 ${tab === 'text-to-sign' ? 'text-brand-900 underline decoration-2 underline-offset-4' : ''}`}
            >
              Teks → Isyarat
            </button>
            <a href="#kosakata-app" className="transition-colors hover:text-brand-900">
              43 Kosakata
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold ${
                health?.modeling === 'loaded'
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border border-line bg-white text-stone-600'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.modeling === 'loaded' ? 'bg-emerald-500' : 'bg-stone-400'
                }`}
              />
              {health?.modeling === 'loaded' ? 'Model Aktif' : 'Menghubungkan…'}
            </span>
          </div>
        </div>
      </header>

      {/* Workspace Penerjemah */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-24 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
              {tab === 'sign-to-text' ? 'Isyarat BISINDO → Teks' : 'Teks → Animasi Isyarat BISINDO'}
            </h1>
            <p className="text-sm text-stone-600">
              AI membantu mengenali 43 kosakata BISINDO yang telah divalidasi untuk membantu komunikasi dua arah.
            </p>
          </div>

          <div className="inline-flex rounded-2xl border border-stone-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab('sign-to-text')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'sign-to-text'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Camera className="h-4 w-4" />
              Isyarat → Teks
            </button>
            <button
              type="button"
              onClick={() => setTab('text-to-sign')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'text-to-sign'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Type className="h-4 w-4" />
              Teks → Isyarat
            </button>
          </div>
        </div>

        <ErrorBoundary label="Penerjemah SIGNLY">
          {tab === 'sign-to-text' ? (
            <SignToTextPanel />
          ) : (
            <TextToSignPanel presetText={presetText} presetVersion={presetVersion} />
          )}
        </ErrorBoundary>

        {/* Daftar cepat 43 kosakata terlatih */}
        <section id="kosakata-app" className="mt-12 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="mb-4 space-y-1">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-600">
              <BookOpen className="h-3.5 w-3.5" />
              Dataset WL-BISINDO
            </p>
            <h2 className="text-lg font-bold text-stone-900">{VOCABULARY.length} Kosakata Terlatih</h2>
            <p className="text-xs text-stone-500">
              Klik salah satu kata untuk langsung memperagakannya pada mode Teks → Isyarat.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {VOCABULARY.map((item) => (
              <button
                key={item.phraseId}
                type="button"
                onClick={() => handleTryWord(item.text)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 transition hover:border-orange-400 hover:bg-orange-50 hover:text-orange-950"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                {item.text}
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
