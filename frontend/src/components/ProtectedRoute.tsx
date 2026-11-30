import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { NineWardsLogo } from './NineWardsLogo';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading, authError, retryAuth } = useAuth();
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

  if (!user && authError) {
    const nextPath = `${location.pathname}${location.search}`;
    return (
      <main className="min-h-screen bg-canvas bg-halftone-grain text-cream flex items-center justify-center p-6">
        <section className="w-full max-w-md halftone-surface border-2 halftone-border border-brass/60 p-6 text-center shadow-xl space-y-4">
          <p className="font-dots text-xs font-bold uppercase tracking-[0.2em] text-brass">
            Session Check Paused
          </p>
          <p className="text-sm text-cream/90 leading-relaxed">{authError}</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void retryAuth()}
              className="halftone-btn px-4 py-2 bg-primary border border-brass text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors cursor-pointer"
            >
              Retry Connection
            </button>
            <Link
              to={`/login?next=${encodeURIComponent(nextPath)}`}
              className="halftone-btn px-4 py-2 border halftone-border border-cream/25 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-brass transition-colors"
            >
              Sign In
            </Link>
          </div>
        </section>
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
