import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldCheck,
  Type,
  X,
} from 'lucide-react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FlowingLinesBg } from '@/components/ui/FlowingLinesBg';
import { Logo } from '@/landing/components/ui/Logo';
import { VOCABULARY } from '@/data/vocabulary';
import { SignToTextPanel } from '@/features/sign-to-text/SignToTextPanel';
import { TextToSignPanel } from '@/features/text-to-sign/TextToSignPanel';
import { fetchHealth, type HealthResponse } from '@/services/matching.service';
import { useSettings, type CaptionSize } from '@/state/SettingsContext';

type WorkspaceTab = 'sign-to-text' | 'text-to-sign';
type ConnectionStatus = 'checking' | 'online' | 'offline';
type VocabCategory = 'Semua' | 'Sapaan' | 'Kata Tanya' | 'Waktu' | 'Warna' | 'Sehari-hari';

const CATEGORY_MAP: Record<string, Exclude<VocabCategory, 'Semua' | 'Sehari-hari'>> = {
  Halo: 'Sapaan',
  'Apa kabar': 'Sapaan',
  Baik: 'Sapaan',
  Maaf: 'Sapaan',
  'Terima kasih': 'Sapaan',
  'Selamat pagi': 'Sapaan',
  'Selamat siang': 'Sapaan',
  'Selamat sore': 'Sapaan',
  'Selamat malam': 'Sapaan',
  Apa: 'Kata Tanya',
  Siapa: 'Kata Tanya',
  Kapan: 'Kata Tanya',
  'Di mana': 'Kata Tanya',
  Mengapa: 'Kata Tanya',
  Bagaimana: 'Kata Tanya',
  Berapa: 'Kata Tanya',
  Hari: 'Waktu',
  Pagi: 'Waktu',
  Siang: 'Waktu',
  Sore: 'Waktu',
  Malam: 'Waktu',
  Merah: 'Warna',
  Kuning: 'Warna',
  Hijau: 'Warna',
  Hitam: 'Warna',
};

const CATEGORIES: VocabCategory[] = ['Semua', 'Sapaan', 'Kata Tanya', 'Waktu', 'Warna', 'Sehari-hari'];
const CAPTION_CYCLE: CaptionSize[] = ['sm', 'md', 'lg'];
const CAPTION_LABEL: Record<CaptionSize, string> = { sm: 'Kecil', md: 'Sedang', lg: 'Besar' };

/**
 * Halaman utama aplikasi SIGNLY (/app) — tanpa login.
 * Langsung membuka penerjemah Isyarat -> Teks dengan tab Teks -> Animasi Isyarat.
 */
export default function TranslatorPage() {
  const { settings, update } = useSettings();
  const [tab, setTab] = useState<WorkspaceTab>('sign-to-text');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [connStatus, setConnStatus] = useState<ConnectionStatus>('checking');
  const [presetText, setPresetText] = useState<string | undefined>(undefined);
  const [presetVersion, setPresetVersion] = useState(0);
  const [vocabQuery, setVocabQuery] = useState('');
  const [vocabCategory, setVocabCategory] = useState<VocabCategory>('Semua');

  const checkHealth = useCallback(async () => {
    setConnStatus('checking');
    const res = await fetchHealth(1);
    setHealth(res);
    setConnStatus(res?.modeling === 'loaded' ? 'online' : 'offline');
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const handleOpenInTextToSign = useCallback((text: string) => {
    setTab('text-to-sign');
    setPresetText(text);
    setPresetVersion((v) => v + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const cycleCaptionSize = () => {
    const idx = CAPTION_CYCLE.indexOf(settings.captionSize);
    update('captionSize', CAPTION_CYCLE[(idx + 1) % CAPTION_CYCLE.length]);
  };

  const filteredVocabulary = useMemo(() => {
    const q = vocabQuery.trim().toLowerCase();
    return VOCABULARY.filter((item) => {
      const cat: VocabCategory = CATEGORY_MAP[item.text] ?? 'Sehari-hari';
      if (vocabCategory !== 'Semua' && cat !== vocabCategory) return false;
      if (!q) return true;
      return (
        item.text.toLowerCase().includes(q) ||
        item.aliases.some((alias) => alias.toLowerCase().includes(q))
      );
    });
  }, [vocabQuery, vocabCategory]);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-tint text-brand-900">
      <FlowingLinesBg />

      {/* Floating Navbar terpadu dengan Landing Page — tanpa duplikasi tab switcher */}
      <header className="fixed left-1/2 top-3 z-50 w-[min(1160px,calc(100%-24px))] -translate-x-1/2">
        <div className="flex h-14 items-center justify-between gap-2 rounded-2xl border border-line/90 bg-white/88 pl-3.5 pr-2.5 shadow-[0_8px_24px_-14px_rgba(38,28,27,0.18)] backdrop-blur-xl">
          <Link to="/" aria-label="SIGNLY, kembali ke beranda" className="flex shrink-0 items-center">
            <Logo />
          </Link>

          <nav
            aria-label="Navigasi penerjemah"
            className="hidden items-center gap-6 text-[13px] font-semibold text-brand-600 md:flex"
          >
            <Link to="/" className="transition-colors hover:text-brand-900">
              Beranda
            </Link>
            <a href="#kosakata-app" className="transition-colors hover:text-brand-900">
              {VOCABULARY.length} Kosakata
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Akses cepat 43 Kosakata di mobile */}
            <a
              href="#kosakata-app"
              className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 transition hover:bg-brand-50 md:hidden"
            >
              <BookOpen className="h-3.5 w-3.5 text-brand-600" />
              <span>{VOCABULARY.length}</span>
            </a>

            {/* Pengaturan ukuran teks hasil/caption (SettingsContext) */}
            <button
              type="button"
              onClick={cycleCaptionSize}
              title={`Ukuran teks: ${CAPTION_LABEL[settings.captionSize]} (klik untuk ubah)`}
              aria-label={`Ukuran teks ${CAPTION_LABEL[settings.captionSize]}, klik untuk ubah`}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1.5 text-[12px] font-bold text-brand-800 transition hover:border-brand-200 hover:bg-brand-50"
            >
              <span>Aa</span>
              <span className="hidden text-[10px] font-semibold text-muted sm:inline">
                {CAPTION_LABEL[settings.captionSize]}
              </span>
            </button>

            {/* Status koneksi Backend Model (dapat diklik untuk cek ulang saat offline) */}
            {connStatus === 'offline' ? (
              <button
                type="button"
                onClick={() => void checkHealth()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[12px] font-bold text-amber-900 transition hover:bg-amber-100"
                title="Klik untuk mencoba menghubungkan ulang ke server model"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Coba lagi</span>
              </button>
            ) : (
              <span
                title={
                  health?.model_version
                    ? `Model BiLSTM ONNX v${health.model_version} · ${health.vocabulary_size} kosakata`
                    : 'Memeriksa status server model…'
                }
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${
                  connStatus === 'online'
                    ? 'border border-emerald-200 bg-ok-soft text-ok-ink'
                    : 'border border-line bg-white text-muted'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connStatus === 'online' ? 'bg-ok' : 'animate-pulse bg-brand-300'
                  }`}
                />
                {connStatus === 'online' ? 'Model Aktif' : 'Menghubungkan…'}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Penerjemah */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-24 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Penerjemah BISINDO Dua Arah
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-950 sm:text-3xl">
              {tab === 'sign-to-text' ? 'Isyarat BISINDO → Teks' : 'Teks → Animasi Isyarat BISINDO'}
            </h1>
            <p className="max-w-2xl text-sm text-muted">
              AI membantu mengenali {VOCABULARY.length} kosakata BISINDO yang telah divalidasi untuk membantu komunikasi dua arah.
            </p>
          </div>

          {/* Satu-satunya Mode Switcher Utama (responsif penuh di mobile & desktop) */}
          <div
            role="tablist"
            aria-label="Mode penerjemah"
            className="grid w-full grid-cols-2 rounded-2xl border border-line bg-white p-1 shadow-xs md:inline-flex md:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'sign-to-text'}
              onClick={() => setTab('sign-to-text')}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                tab === 'sign-to-text'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-muted hover:text-brand-900'
              }`}
            >
              <Camera className="h-4 w-4 shrink-0" />
              Isyarat → Teks
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'text-to-sign'}
              onClick={() => setTab('text-to-sign')}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                tab === 'text-to-sign'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-muted hover:text-brand-900'
              }`}
            >
              <Type className="h-4 w-4 shrink-0" />
              Teks → Isyarat
            </button>
          </div>
        </div>

        <ErrorBoundary label="Penerjemah SIGNLY">
          {tab === 'sign-to-text' ? (
            <SignToTextPanel onSendToSign={handleOpenInTextToSign} />
          ) : (
            <TextToSignPanel presetText={presetText} presetVersion={presetVersion} />
          )}
        </ErrorBoundary>

        {/* Penjelajah 43 Kosakata Terlatih dengan pencarian & kategori */}
        <section id="kosakata-app" className="mt-10 scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-600">
                <BookOpen className="h-3.5 w-3.5" />
                Dataset WL-BISINDO
              </p>
              <h2 className="text-lg font-extrabold text-brand-950">
                {VOCABULARY.length} Kosakata Terlatih
              </h2>
              <p className="text-xs text-muted">
                Klik kata mana pun untuk langsung melihat peragaan skeleton BISINDO-nya pada mode Teks → Isyarat.
              </p>
            </div>

            {/* Pencarian cepat kata & sinonim */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={vocabQuery}
                onChange={(e) => setVocabQuery(e.target.value)}
                placeholder="Cari kata atau sinonim…"
                aria-label="Cari di 43 kosakata terlatih"
                className="w-full rounded-xl border border-line bg-tint/60 py-2 pl-9 pr-8 text-xs text-brand-950 outline-none transition placeholder:text-muted/70 focus:border-brand-400 focus:bg-white"
              />
              {vocabQuery && (
                <button
                  type="button"
                  onClick={() => setVocabQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:text-brand-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Kategori */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setVocabCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  vocabCategory === cat
                    ? 'bg-brand-900 text-white'
                    : 'border border-line bg-tint/50 text-muted hover:border-brand-200 hover:text-brand-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredVocabulary.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-tint/40 p-4 text-center text-xs text-muted">
              Kata &ldquo;{vocabQuery}&rdquo; belum termasuk dalam {VOCABULARY.length} kosakata BISINDO terlatih.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredVocabulary.map((item) => (
                <button
                  key={item.phraseId}
                  type="button"
                  onClick={() => handleOpenInTextToSign(item.text)}
                  title={
                    item.aliases.length > 0
                      ? `Sinonim: ${item.aliases.join(', ')}`
                      : `Peragakan isyarat "${item.text}"`
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-tint/50 px-3 py-1.5 text-xs font-semibold text-brand-900 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ok" />
                  <span>{item.text}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer ringkas & transparan */}
      <footer className="relative z-10 border-t border-line bg-white/75 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-ok" />
            <span>
              Pemrosesan kamera berjalan <strong>on-device</strong> di browser · Tanpa akun &amp; tanpa penyimpanan video.
            </span>
          </div>
          <div className="flex items-center gap-4 font-semibold text-brand-700">
            <Link to="/" className="transition hover:text-brand-950">
              Kembali ke Beranda
            </Link>
            {health?.model_version && (
              <span className="text-[11px] font-medium text-muted">Model v{health.model_version}</span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
