import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { NineWardsLogo } from './NineWardsLogo';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-canvas bg-halftone-grain text-cream flex items-center justify-center p-6">
        <div className="halftone-surface border-2 halftone-border border-brass/50 px-8 py-6 text-center shadow-lg">
          <div className="flex items-center justify-center gap-2 font-dots text-xs font-bold uppercase tracking-[0.2em] text-brass mb-2">
            <NineWardsLogo className="w-5 h-5 shrink-0" />
            <span>Nine Wards</span>
          </div>
          <p className="font-dots text-lg text-cream">
            Verifying Ledger Credentials…
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    const nextPath = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(nextPath)}`}
        replace
      />
    );
  }

  return <>{children}</>;
}
