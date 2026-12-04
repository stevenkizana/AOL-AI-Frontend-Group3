import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SettingsProvider } from '@/state/SettingsContext';

const LandingPage = lazy(() => import('@/landing/LandingPage'));
const TranslatorPage = lazy(() => import('@/pages/TranslatorPage'));

/**
 * Router SIGNLY:
 * - `/`    : Full Landing Page (desain awal, tombol Masuk langsung mengarah ke `/app`)
 * - `/app` : Main App SIGNLY (Isyarat -> Teks & Teks -> Animasi Isyarat, tanpa login)
 */
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SettingsProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <ErrorBoundary label="Beranda">
                  <Suspense fallback={null}>
                    <LandingPage />
                  </Suspense>
                </ErrorBoundary>
              }
            />
            <Route
              path="/app"
              element={
                <ErrorBoundary label="SIGNLY">
                  <Suspense fallback={null}>
                    <TranslatorPage />
                  </Suspense>
                </ErrorBoundary>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SettingsProvider>
    </MotionConfig>
  );
}
