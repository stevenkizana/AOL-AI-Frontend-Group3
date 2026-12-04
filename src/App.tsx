import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ArrowDown, Camera, Type } from 'lucide-react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SignToTextPanel } from '@/features/sign-to-text/SignToTextPanel';
import { TextToSignPanel } from '@/features/text-to-sign/TextToSignPanel';
import { LandingSection } from '@/landing/LandingSection';
import { fetchHealth, type HealthResponse } from '@/services/matching.service';
import { SettingsProvider } from '@/state/SettingsContext';

type WorkspaceTab = 'sign-to-text' | 'text-to-sign';

/**
 * Halaman utama tunggal SIGNLY (ADR-001).
 * - Langsung terbuka tanpa login ke workspace Isyarat -> Teks (dengan tab Teks -> Animasi Isyarat).
 * - Scroll ke bawah menampilkan Landing Page informasi SIGNLY & daftar 43 kosakata.
 */
export default function App() {
  const [tab, setTab] = useState<WorkspaceTab>('sign-to-text');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [presetText, setPresetText] = useState<string | undefined>(undefined);
  const [presetVersion, setPresetVersion] = useState(0);

  useEffect(() => {
    void fetchHealth().then(setHealth);
  }, []);

  const handleTryWordFromLanding = (word: string) => {
    setTab('text-to-sign');
    setPresetText(word);
    setPresetVersion((v) => v + 1);
    document.getElementById('penerjemah')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <SettingsProvider>
        <div className="min-h-screen bg-stone-50 text-stone-900">
          {/* Header Ringkas */}
          <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <a href="#penerjemah" className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500 text-sm font-black text-white">
                  S
                </span>
                <div>
                  <span className="block text-base font-extrabold leading-none tracking-tight text-stone-900">
                    SIGNLY
                  </span>
                  <span className="hidden text-[11px] text-stone-500 sm:block">
                    Penerjemah BISINDO Dua Arah
                  </span>
                </div>
              </a>

              <nav className="hidden items-center gap-6 text-xs font-semibold text-stone-600 md:flex">
                <a href="#penerjemah" className="hover:text-stone-900">
                  Penerjemah
                </a>
                <a href="#tentang" className="hover:text-stone-900">
                  Tentang SIGNLY
                </a>
                <a href="#cara-kerja" className="hover:text-stone-900">
                  Tingkat Keyakinan
                </a>
                <a href="#kosakata" className="hover:text-stone-900">
                  43 Kosakata
                </a>
              </nav>

              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    health?.modeling === 'loaded'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-stone-100 text-stone-600 border border-stone-200'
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

          {/* Bagian Utama (Above the Fold): Penerjemah Isyarat <-> Teks */}
          <main id="penerjemah" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
                  {tab === 'sign-to-text' ? 'Isyarat BISINDO → Teks' : 'Teks → Animasi Isyarat BISINDO'}
                </h1>
                <p className="text-sm text-stone-600">
                  AI membantu mengenali 43 kosakata BISINDO yang telah divalidasi untuk membantu komunikasi dua arah.
                </p>
              </div>

              {/* Pengalih Mode Dua Arah */}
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

            <div className="mt-10 flex justify-center">
              <a
                href="#tentang"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-600 shadow-xs hover:text-stone-900"
              >
                Gulir ke bawah untuk mengenal SIGNLY
                <ArrowDown className="h-3.5 w-3.5" />
              </a>
            </div>
          </main>

          {/* Bagian Bawah (Scroll Down): Landing Page SIGNLY */}
          <LandingSection onTryWord={handleTryWordFromLanding} />
        </div>
      </SettingsProvider>
    </MotionConfig>
  );
}
