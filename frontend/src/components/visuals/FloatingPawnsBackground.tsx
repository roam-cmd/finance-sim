import { memo, type CSSProperties } from 'react';
import type { PersonaType } from '../../types/game';
import { SculptedPawn3D } from '../game/SculptedPawn3D';
import { DetailedPawn3D } from './DetailedPawn3D';

type DriftPattern = 'up-right' | 'up-left' | 'down-right' | 'right' | 'left';

interface FloatingPawnConfig {
  id: string;
  persona: PersonaType;
  left: string;
  restY: string;
  scale: number;
  opacity: number;
  tiltX: number;
  tiltY: number;
  drift: DriftPattern;
  driftDuration: number;
  driftProgress: number;
  swayDuration: number;
  spinDuration: number;
  reverse: boolean;
  delay: number;
  visibility: string;
}

const DRIFT_CLASS_MAP: Record<DriftPattern, string> = {
  'up-right': 'animate-bg-pawn-drift-up-right',
  'up-left': 'animate-bg-pawn-drift-up-left',
  'down-right': 'animate-bg-pawn-drift-down-right',
  right: 'animate-bg-pawn-drift-right',
  left: 'animate-bg-pawn-drift-left',
};

const FLOATING_PAWNS: FloatingPawnConfig[] = [
  // Giant Foreground Tier (fastest parallax drift)
  {
    id: 'fg-giant-left',
    persona: 'fresh_graduate',
    left: '9%',
    restY: '25vh',
    scale: 3.15,
    opacity: 1,
    tiltX: 64,
    tiltY: -10,
    drift: 'up-right',
    driftDuration: 32,
    driftProgress: 0.68,
    swayDuration: 9.2,
    spinDuration: 18,
    reverse: false,
    delay: -2.1,
    visibility: 'hidden sm:block',
  },
  {
    id: 'fam-giant-right',
    persona: 'family',
    left: '90%',
    restY: '74vh',
    scale: 3.35,
    opacity: 1,
    tiltX: 65,
    tiltY: 11,
    drift: 'up-left',
    driftDuration: 36,
    driftProgress: 0.31,
    swayDuration: 10.4,
    spinDuration: 20,
    reverse: true,
    delay: -3.9,
    visibility: 'hidden sm:block',
  },

  // Medium Mid-Ground Tier
  {
    id: 'fl-mid-left-bot',
    persona: 'freelancer',
    left: '14%',
    restY: '78vh',
    scale: 1.8,
    opacity: 0.68,
    tiltX: 65,
    tiltY: 9,
    drift: 'up-left',
    driftDuration: 42,
    driftProgress: 0.24,
    swayDuration: 11.2,
    spinDuration: 22,
    reverse: true,
    delay: -4.5,
    visibility: 'hidden sm:block',
  },
  {
    id: 'ds-mid-right-top',
    persona: 'debt_survivor',
    left: '87%',
    restY: '21vh',
    scale: 1.9,
    opacity: 0.7,
    tiltX: 63,
    tiltY: -9,
    drift: 'down-right',
    driftDuration: 45,
    driftProgress: 0.28,
    swayDuration: 10.8,
    spinDuration: 21,
    reverse: false,
    delay: -1.4,
    visibility: 'hidden sm:block',
  },
  {
    id: 'ds-mid-left',
    persona: 'debt_survivor',
    left: '23%',
    restY: '51vh',
    scale: 1.35,
    opacity: 0.54,
    tiltX: 61,
    tiltY: 7,
    drift: 'down-right',
    driftDuration: 48,
    driftProgress: 0.52,
    swayDuration: 12.1,
    spinDuration: 25,
    reverse: false,
    delay: -6.1,
    visibility: 'hidden lg:block',
  },
  {
    id: 'fg-mid-right',
    persona: 'fresh_graduate',
    left: '77%',
    restY: '46vh',
    scale: 1.4,
    opacity: 0.56,
    tiltX: 62,
    tiltY: -8,
    drift: 'up-right',
    driftDuration: 44,
    driftProgress: 0.56,
    swayDuration: 11.6,
    spinDuration: 24,
    reverse: true,
    delay: -5.2,
    visibility: 'hidden lg:block',
  },

  // Tiny Far-Distance Tier (slowest parallax drift)
  {
    id: 'fam-far-left-top',
    persona: 'family',
    left: '26%',
    restY: '14vh',
    scale: 0.65,
    opacity: 0.32,
    tiltX: 59,
    tiltY: -6,
    drift: 'up-right',
    driftDuration: 56,
    driftProgress: 0.84,
    swayDuration: 13.0,
    spinDuration: 32,
    reverse: false,
    delay: -8.0,
    visibility: 'hidden xl:block',
  },
  {
    id: 'fl-far-left-upper',
    persona: 'freelancer',
    left: '18%',
    restY: '36vh',
    scale: 0.48,
    opacity: 0.24,
    tiltX: 58,
    tiltY: 6,
    drift: 'up-left',
    driftDuration: 62,
    driftProgress: 0.61,
    swayDuration: 13.8,
    spinDuration: 36,
    reverse: true,
    delay: -11.3,
    visibility: 'hidden md:block',
  },
  {
    id: 'fg-far-left-low',
    persona: 'fresh_graduate',
    left: '27%',
    restY: '84vh',
    scale: 0.56,
    opacity: 0.28,
    tiltX: 60,
    tiltY: -5,
    drift: 'up-right',
    driftDuration: 58,
    driftProgress: 0.14,
    swayDuration: 12.6,
    spinDuration: 34,
    reverse: false,
    delay: -2.8,
    visibility: 'hidden xl:block',
  },
  {
    id: 'fl-far-right-top',
    persona: 'freelancer',
    left: '73%',
    restY: '15vh',
    scale: 0.62,
    opacity: 0.3,
    tiltX: 59,
    tiltY: 7,
    drift: 'down-right',
    driftDuration: 60,
    driftProgress: 0.22,
    swayDuration: 13.4,
    spinDuration: 33,
    reverse: true,
    delay: -9.4,
    visibility: 'hidden xl:block',
  },
  {
    id: 'fam-far-right-mid',
    persona: 'family',
    left: '84%',
    restY: '56vh',
    scale: 0.46,
    opacity: 0.22,
    tiltX: 58,
    tiltY: -6,
    drift: 'up-left',
    driftDuration: 66,
    driftProgress: 0.44,
    swayDuration: 14.0,
    spinDuration: 38,
    reverse: false,
    delay: -7.1,
    visibility: 'hidden md:block',
  },
  {
    id: 'ds-far-right-low',
    persona: 'debt_survivor',
    left: '72%',
    restY: '86vh',
    scale: 0.7,
    opacity: 0.34,
    tiltX: 61,
    tiltY: 8,
    drift: 'up-right',
    driftDuration: 54,
    driftProgress: 0.12,
    swayDuration: 12.2,
    spinDuration: 30,
    reverse: true,
    delay: -4.9,
    visibility: 'hidden xl:block',
  },

  // Horizontal Cross-Viewport Drifters (pass cleanly behind the z-10 auth card)
  {
    id: 'fl-horiz-right-mid',
    persona: 'freelancer',
    left: '16vw',
    restY: '32vh',
    scale: 2.15,
    opacity: 0.78,
    tiltX: 64,
    tiltY: 8,
    drift: 'right',
    driftDuration: 40,
    driftProgress: 0.18,
    swayDuration: 10.6,
    spinDuration: 21,
    reverse: false,
    delay: -3.2,
    visibility: 'hidden sm:block',
  },
  {
    id: 'fg-horiz-left-low',
    persona: 'fresh_graduate',
    left: '82vw',
    restY: '68vh',
    scale: 1.55,
    opacity: 0.62,
    tiltX: 62,
    tiltY: -9,
    drift: 'left',
    driftDuration: 46,
    driftProgress: 0.28,
    swayDuration: 11.4,
    spinDuration: 23,
    reverse: true,
    delay: -5.8,
    visibility: 'hidden sm:block',
  },
  {
    id: 'ds-horiz-right-far',
    persona: 'debt_survivor',
    left: '28vw',
    restY: '16vh',
    scale: 0.68,
    opacity: 0.34,
    tiltX: 59,
    tiltY: 6,
    drift: 'right',
    driftDuration: 62,
    driftProgress: 0.65,
    swayDuration: 13.2,
    spinDuration: 33,
    reverse: false,
    delay: -7.4,
    visibility: 'hidden md:block',
  },
  {
    id: 'fam-horiz-left-far',
    persona: 'family',
    left: '74vw',
    restY: '86vh',
    scale: 0.58,
    opacity: 0.28,
    tiltX: 58,
    tiltY: -7,
    drift: 'left',
    driftDuration: 68,
    driftProgress: 0.42,
    swayDuration: 13.6,
    spinDuration: 35,
    reverse: true,
    delay: -9.1,
    visibility: 'hidden md:block',
  },
];

const SORTED_FLOATING_PAWNS = [...FLOATING_PAWNS].sort(
  (a, b) => a.scale - b.scale,
);

/**
 * Renders decorative 3D gameplay pawns drifting continuously across foreground, mid-ground, and far-distance depth tiers.
 */
export const FloatingPawnsBackground = memo(function FloatingPawnsBackground() {
  return (
    <div
      className="pointer-events-none select-none absolute inset-0 z-0 isolate overflow-hidden"
      aria-hidden="true"
    >
      {SORTED_FLOATING_PAWNS.map((pawn) => {
        const isHorizontal = pawn.drift === 'right' || pawn.drift === 'left';
        const anchorStyle: CSSProperties & {
          '--pawn-rest-x'?: string;
          '--pawn-rest-y'?: string;
        } = {
          left: isHorizontal ? 0 : pawn.left,
          top: isHorizontal ? pawn.restY : 0,
          opacity: pawn.opacity,
          zIndex: Math.round(pawn.scale * 100),
          perspective: pawn.scale > 2.2 ? '1100px' : '900px',
          animationDuration: `${pawn.driftDuration}s`,
          animationDelay: `${-(pawn.driftProgress * pawn.driftDuration)}s`,
          ...(isHorizontal
            ? { '--pawn-rest-x': pawn.left }
            : { '--pawn-rest-y': pawn.restY }),
        };

        return (
          <div
            key={pawn.id}
            className={`absolute ${DRIFT_CLASS_MAP[pawn.drift]} ${pawn.visibility}`}
            style={anchorStyle}
          >
            <div
              className="iso-preserve-3d animate-bg-pawn-sway"
              style={{
                animationDuration: `${pawn.swayDuration}s`,
                animationDelay: `${pawn.delay}s`,
              }}
            >
              <div
                className="iso-preserve-3d"
                style={{
                  transform: `scale3d(${pawn.scale}, ${pawn.scale}, ${pawn.scale}) rotateX(${pawn.tiltX}deg) rotateY(${pawn.tiltY}deg)`,
                }}
              >
                <span
                  className="pointer-events-none absolute left-1/2 top-1/2 w-9 h-9 rounded-full border border-dashed border-brass/35"
                  style={{
                    transform: 'translate(-50%, -50%) translateZ(-28px)',
                  }}
                />
                {pawn.scale >= 0.85 && (
                  <span
                    className="pointer-events-none absolute left-1/2 top-1/2 w-6 h-6 rounded-full border border-brass/25"
                    style={{
                      transform: 'translate(-50%, -50%) translateZ(-28px)',
                    }}
                  />
                )}
                <div
                  className={`iso-preserve-3d ${
                    pawn.reverse
                      ? 'animate-bg-pawn-spin-reverse'
                      : 'animate-bg-pawn-spin'
                  }`}
                  style={{
                    animationDuration: `${pawn.spinDuration}s`,
                    animationDelay: `${pawn.delay}s`,
                  }}
                >
                  {pawn.scale >= 0.85 ? (
                    <DetailedPawn3D persona={pawn.persona} />
                  ) : (
                    <SculptedPawn3D
                      persona={pawn.persona}
                      isHuman={false}
                      showShadow={false}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
});
