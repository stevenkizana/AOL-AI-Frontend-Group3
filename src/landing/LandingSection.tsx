import { ArrowUp, BookOpen, CheckCircle2, Eye, Hand, ShieldCheck, Users } from 'lucide-react';
import { VOCABULARY } from '@/data/vocabulary';

type Props = {
  onTryWord: (word: string) => void;
};

export function LandingSection({ onTryWord }: Props) {
  return (
    <div className="border-t border-stone-200 bg-white">
      {/* Tentang & Latar Belakang */}
      <section id="tentang" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">
              Smart Inclusive Gesture Navigator for Learners &amp; Youth
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Jembatan Komunikasi Dua Arah untuk Pelajar Tuli dan Masyarakat Dengar
            </h2>
            <p className="text-sm leading-relaxed text-stone-600 sm:text-base">
              Tidak semua orang memahami bahasa isyarat BISINDO yang digunakan sehari-hari oleh penyandang disabilitas
              Tuli. Sebaliknya, bagi banyak penyandang Tuli, bahasa isyarat adalah bahasa pertama secara alami sehingga
              bahasa lisan maupun teks sering menjadi hambatan komunikasi.
            </p>
            <p className="text-sm leading-relaxed text-stone-600 sm:text-base">
              <strong>SIGNLY</strong> hadir langsung di browser tanpa pendaftaran akun agar pelajar di seluruh jenjang
              (<strong>SD, SMP, SMA, hingga Perguruan Tinggi</strong>) dapat berkomunikasi dan bersosialisasi dua arah
              secara lancar.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-5">
              <Hand className="mb-3 h-6 w-6 text-orange-500" />
              <h3 className="text-sm font-bold text-stone-900">Isyarat → Teks</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                Kamera menangkap landmark tangan &amp; pose tubuh atas secara on-device, mendukung mode satu kata maupun
                beberapa kata berurutan.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-5">
              <Eye className="mb-3 h-6 w-6 text-orange-500" />
              <h3 className="text-sm font-bold text-stone-900">Teks → Animasi Skeleton</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                Ketik pesan Bahasa Indonesia dan lihat peragaan skeleton BISINDO asli. Kata di luar 43 kosakata ditandai
                jujur &ldquo;belum tersedia&rdquo;.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-5">
              <ShieldCheck className="mb-3 h-6 w-6 text-orange-500" />
              <h3 className="text-sm font-bold text-stone-900">Privasi Tanpa Simpan Video</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                Video tidak pernah keluar dari perangkat Anda. Tanpa login, tanpa database, dan koordinat langsung
                dibuang setelah hasil diterima.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-5">
              <Users className="mb-3 h-6 w-6 text-orange-500" />
              <h3 className="text-sm font-bold text-stone-900">SD hingga Perguruan Tinggi</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                Dirancang untuk ruang kelas, diskusi kelompok, dan interaksi sehari-hari pelajar Tuli bersama teman,
                guru, serta dosen.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cara Kerja & 3 Tingkat Keyakinan */}
      <section id="cara-kerja" className="border-t border-stone-200 bg-stone-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold text-stone-900">Transparansi 3 Tingkat Keyakinan AI</h2>
            <p className="text-sm text-stone-600">
              AI membantu mengenali 43 kosakata BISINDO yang telah divalidasi untuk membantu komunikasi dua arah.
              Sistem tidak pernah memaksakan tebakan saat ragu.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5">
              <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                ≥ 85% · Diterima
              </span>
              <h3 className="mt-3 text-base font-bold text-stone-900">Langsung Masuk Teks</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                Isyarat dikenali dengan keyakinan tinggi dan otomatis ditambahkan ke kotak hasil terjemahan.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-white p-5">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                60% – 84% · Konfirmasi
              </span>
              <h3 className="mt-3 text-base font-bold text-stone-900">&ldquo;Maksudmu kata ini?&rdquo;</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                Sistem meminta persetujuan pengguna sebelum menambahkan kata agar mencegah salah paham dalam percakapan.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-300 bg-white p-5">
              <span className="inline-block rounded-full bg-stone-200 px-3 py-1 text-xs font-bold text-stone-800">
                &lt; 60% / Ditolak · Jujur
              </span>
              <h3 className="mt-3 text-base font-bold text-stone-900">Isyarat Belum Dikenali</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                Gerakan di luar 43 kosakata atau tidak jelas akan ditolak secara jujur tanpa menebak paksa.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Daftar 43 Kosakata Terlatih */}
      <section id="kosakata" className="border-t border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-600">
                <BookOpen className="h-3.5 w-3.5" />
                Dataset WL-BISINDO
              </p>
              <h2 className="text-2xl font-bold text-stone-900">
                {VOCABULARY.length} Kosakata BISINDO Terlatih
              </h2>
              <p className="text-sm text-stone-600">
                Klik kata mana saja di bawah ini untuk langsung melihat peragaan animasi skeleton-nya di bagian atas.
              </p>
            </div>
            <a
              href="#penerjemah"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              Kembali ke Penerjemah
            </a>
          </div>

          <div className="flex flex-wrap gap-2">
            {VOCABULARY.map((item) => (
              <button
                key={item.phraseId}
                type="button"
                onClick={() => onTryWord(item.text)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 transition hover:border-orange-400 hover:bg-orange-50 hover:text-orange-950"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                {item.text}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-stone-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-stone-500 sm:flex-row sm:px-6 sm:text-left">
          <p className="font-semibold text-stone-800">
            SIGNLY — Smart Inclusive Gesture Navigator for Learners &amp; Youth
          </p>
          <p>AI membantu mengenali 43 kosakata BISINDO yang telah divalidasi untuk membantu komunikasi dua arah.</p>
        </div>
      </footer>
    </div>
  );
}
