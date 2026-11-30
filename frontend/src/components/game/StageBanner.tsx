import type { CSSProperties } from 'react';
import { AlertTriangle, Plus, RefreshCw, Scale, Sparkles } from 'lucide-react';

export interface StageBannerData {
  id: string;
  kind:
    | 'new_round'
    | 'replenish'
    | 'event_opportunity'
    | 'event_hazard'
    | 'event_tradeoff';
  eyebrow: string;
  title: string;
  subtitle: string;
  durationMs: number;
}

const BANNER_THEME: Record<
  StageBannerData['kind'],
  {
    borderClass: string;
    eyebrowClass: string;
    titleClass: string;
    glowClass: string;
    Icon: typeof Sparkles;
  }
> = {
  new_round: {
    borderClass: 'border-brass',
    eyebrowClass: 'text-brass',
    titleClass: 'text-cream',
    glowClass: 'shadow-[0_0_70px_rgba(244,216,138,0.28)]',
    Icon: Sparkles,
  },
  replenish: {
    borderClass: 'border-emerald-accent',
    eyebrowClass: 'text-emerald-accent',
    titleClass: 'text-brass',
    glowClass: 'shadow-[0_0_80px_rgba(76,214,160,0.34)]',
    Icon: RefreshCw,
  },
  event_opportunity: {
    borderClass: 'border-emerald-accent',
    eyebrowClass: 'text-emerald-accent',
    titleClass: 'text-emerald-accent',
    glowClass: 'shadow-[0_0_80px_rgba(76,214,160,0.34)]',
    Icon: Plus,
  },
  event_hazard: {
    borderClass: 'border-crimson',
    eyebrowClass: 'text-crimson',
    titleClass: 'text-crimson',
    glowClass: 'shadow-[0_0_80px_rgba(242,107,112,0.34)]',
    Icon: AlertTriangle,
  },
  event_tradeoff: {
    borderClass: 'border-brass',
    eyebrowClass: 'text-brass',
    titleClass: 'text-brass',
    glowClass: 'shadow-[0_0_80px_rgba(244,216,138,0.34)]',
    Icon: Scale,
  },
};

export function StageBanner({ banner }: { banner: StageBannerData | null }) {
  if (!banner) return null;

  const theme = BANNER_THEME[banner.kind];
  const { Icon } = theme;
  const style = {
    '--banner-ms': `${banner.durationMs}ms`,
  } as CSSProperties;

  return (
    <div
      aria-live="polite"
      className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center p-4"
    >
      <div
        key={banner.id}
        style={style}
        className={`max-w-2xl w-full halftone-panel backdrop-blur-sm border-y-4 border-x-2 halftone-border ${theme.borderClass} shadow-2xl px-8 py-7 text-center animate-stage-banner`}
      >
        <p
          className={`font-dots text-xs sm:text-sm font-bold uppercase tracking-[0.22em] ${theme.eyebrowClass} flex items-center justify-center gap-2 mb-2`}
        >
          <Icon className="w-4 h-4" aria-hidden="true" />
          {banner.eyebrow}
        </p>
        <h2
          className={`font-dots text-3xl sm:text-5xl font-bold uppercase tracking-wider leading-tight ${theme.titleClass}`}
        >
          {banner.title}
        </h2>
        <p className="text-xs sm:text-sm text-cream/95 mt-2.5 max-w-lg mx-auto">
          {banner.subtitle}
        </p>
      </div>
    </div>
  );
}
