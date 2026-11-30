import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const LobbyPage = lazy(() =>
  import('./pages/LobbyPage').then((m) => ({ default: m.LobbyPage })),
);
const GamePage = lazy(() =>
  import('./pages/GamePage').then((m) => ({ default: m.GamePage })),
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-canvas bg-halftone-grain text-cream flex items-center justify-center p-6">
      <div className="halftone-surface border-2 halftone-border border-brass/50 px-6 py-4 text-center shadow-lg">
        <p className="font-dots text-xs font-bold uppercase tracking-[0.2em] text-brass">
          Nine Wards
        </p>
        <p className="text-xs text-muted mt-1">Loading…</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/lobby"
              element={
                <ProtectedRoute>
                  <LobbyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/game/:id"
              element={
                <ProtectedRoute>
                  <GamePage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </ThemeProvider>
  );
}
