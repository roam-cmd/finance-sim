import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Forward,
  Landmark,
  Mail,
  Plus,
  Scale,
  Trophy,
  X,
} from 'lucide-react';
import { authApi } from '../api/endpoints';
import { setHasSeenTutorial } from '../utils/storage';

interface TutorialModalProps {
  onClose: () => void;
}

const TUTORIAL_STEPS = [
  {
    eyebrow: 'Step 1 of 4 · The 9×9 City',
    title: 'Nine Financial Districts',
    icon: Landmark,
    body: 'Assay Coin takes place across a 9×9 city divided into nine 3×3 districts—from University and Bank to Market, Slums, and Investment.',
    bullets: [
      'The center tile of each 3×3 sector is an unsteppable District Monument. Hover or focus it to preview that district’s financial theme.',
      'Perimeter tiles marked with a sealed envelope hold random district events—positive opportunities, costly hazards, or trade-offs.',
    ],
  },
  {
    eyebrow: 'Step 2 of 4 · 1-Step Routing & Scouting',
    title: 'Move 1 Tile, Scout Adjacent Events',
    icon: Compass,
    body: 'Instead of dice luck, you move strictly 1 square per turn into any of the 8 surrounding tiles (including diagonals, excluding Monuments).',
    bullets: [
      'Event tiles within your 1-step range reveal a polarity badge (+ Opportunity, ! Hazard, ± Trade-Off) and title on hover.',
      'Out-of-range events stay sealed until you step closer—rewarding deliberate routing over blind luck.',
    ],
  },
  {
    eyebrow: 'Step 3 of 4 · Two-Phase Turns',
    title: 'Act, Read the Lesson, Then Settle',
    icon: Forward,
    body: 'Each turn has two distinct phases so you always have time to understand the financial mechanics behind what just happened.',
    bullets: [
      'Phase 1 (Move): Landing on an event opens a Dispatch Bulletin explaining the real-world concept and its cash/debt impact.',
      'Phase 2 (End Turn): Click End Turn to collect your paycheck (+ any permanent income bonus), compound unpaid debt by 2%, and let AI rivals act.',
    ],
  },
  {
    eyebrow: 'Step 4 of 4 · Victory & Bankruptcy',
    title: 'Win by Net Worth or Elimination',
    icon: Trophy,
    body: 'Your goal is to build the strongest balance sheet over 20 rounds—not just the biggest pile of cash.',
    bullets: [
      'Round 20 Finish: Highest Net Worth (Liquid Cash minus Total Debt) wins the match.',
      'Sudden Death: If both your Cash and Net Worth fall below $0, you go bankrupt—last survivor standing wins immediately.',
    ],
  },
] as const;

function TutorialVisualStage({ step }: { step: number }) {
  if (step === 0) {
    // Step 1: 3x3 sector grid with pulsing monument + sealed envelopes
    return (
      <div
        aria-hidden="true"
        className="mb-4 border-2 halftone-border border-cream/20 bg-canvas/85 p-3 flex items-center justify-between gap-4"
      >
        <div className="grid grid-cols-3 gap-1 w-28 h-28 shrink-0 border border-brass/50 p-1 bg-surface">
          {Array.from({ length: 9 }).map((_, idx) => {
            const isCenter = idx === 4;
            const isEvent = idx === 0 || idx === 2 || idx === 7;
            return (
              <div
                key={idx}
                className={`flex items-center justify-center border ${
                  isCenter
                    ? 'border-brass bg-brass/20 animate-tutorial-pulse'
                    : isEvent
                      ? 'border-cream/25 bg-surface-raised'
                      : 'border-cream/10 bg-canvas/60'
                }`}
              >
                {isCenter ? (
                  <Landmark className="w-3.5 h-3.5 text-brass" />
                ) : isEvent ? (
                  <Mail className="w-3 h-3 text-cream/75 animate-tutorial-pulse" />
                ) : (
                  <span className="w-1 h-1 rounded-full bg-cream/25" />
                )}
              </div>
            );
          })}
        </div>
        <div className="space-y-1.5 text-[11px] text-muted">
          <p className="font-dots text-xs font-bold text-brass uppercase tracking-wider">
            3×3 Sector Anatomy
          </p>
          <p>
            <span className="text-brass font-semibold">Center:</span>{' '}
            Unsteppable Monument
          </p>
          <p>
            <span className="text-cream font-semibold">Perimeter:</span> Safe
            streets &amp; sealed events
          </p>
        </div>
      </div>
    );
  }

  if (step === 1) {
    // Step 2: 5x5 grid showing 1-step Chebyshev ring + revealed adjacent event polarity
    return (
      <div
        aria-hidden="true"
        className="mb-4 border-2 halftone-border border-cream/20 bg-canvas/85 p-3 flex items-center justify-between gap-4"
      >
        <div className="relative grid grid-cols-5 gap-1 w-32 h-32 shrink-0 border border-cream/20 p-1 bg-surface">
          {Array.from({ length: 25 }).map((_, idx) => {
            const gx = idx % 5;
            const gy = Math.floor(idx / 5);
            const isCenter = gx === 2 && gy === 2;
            const isOneStep =
              !isCenter && Math.max(Math.abs(gx - 2), Math.abs(gy - 2)) === 1;
            const isOpp = gx === 3 && gy === 2;
            const isHazard = gx === 1 && gy === 1;
            const isTradeoff = gx === 2 && gy === 3;
            const isSealedOuter = gx === 4 && gy === 0;

            return (
              <div
                key={idx}
                className={`flex items-center justify-center border text-[9px] ${
                  isCenter
                    ? 'border-brass bg-brass/25'
                    : isOneStep
                      ? 'border-emerald-accent/80 bg-emerald-deep/25'
                      : 'border-cream/10 bg-canvas/70'
                }`}
              >
                {isOpp && (
                  <Plus className="w-3 h-3 text-emerald-accent font-bold" />
                )}
                {isHazard && (
                  <AlertTriangle className="w-3 h-3 text-crimson" />
                )}
                {isTradeoff && <Scale className="w-3 h-3 text-brass" />}
                {isSealedOuter && <Mail className="w-2.5 h-2.5 text-muted" />}
              </div>
            );
          })}
          {/* Animated 1-step pawn indicator */}
          <div className="pointer-events-none absolute top-[40%] left-[40%] w-[20%] h-[20%] flex items-center justify-center animate-tutorial-pawn">
            <span className="w-3 h-3 rounded-full bg-brass border border-canvas shadow" />
          </div>
        </div>

        <div className="space-y-1.5 text-[11px] text-muted">
          <p className="font-dots text-xs font-bold text-emerald-accent uppercase tracking-wider">
            1-Step Scout Ring
          </p>
          <p className="flex items-center gap-1.5">
            <Plus className="w-3 h-3 text-emerald-accent shrink-0" />
            <span>Opportunity</span>
          </p>
          <p className="flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 text-crimson shrink-0" />
            <span>Hazard</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Scale className="w-3 h-3 text-brass shrink-0" />
            <span>Trade-Off · Outer stays sealed</span>
          </p>
        </div>
      </div>
    );
  }

  if (step === 2) {
    // Step 3: Two-phase turn cycle
    return (
      <div
        aria-hidden="true"
        className="mb-4 border-2 halftone-border border-cream/20 bg-canvas/85 p-3"
      >
        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="border p-2.5 animate-tutorial-phase-1">
            <Compass className="w-4 h-4 mx-auto text-emerald-accent mb-1" />
            <p className="font-dots font-bold text-cream">1. Move</p>
            <p className="text-[10px] text-muted">Step 1 tile</p>
          </div>
          <div className="border p-2.5 animate-tutorial-phase-2">
            <BookOpen className="w-4 h-4 mx-auto text-brass mb-1" />
            <p className="font-dots font-bold text-cream">2. Bulletin</p>
            <p className="text-[10px] text-muted">Read concept</p>
          </div>
          <div className="border p-2.5 animate-tutorial-phase-3">
            <Forward className="w-4 h-4 mx-auto text-emerald-accent mb-1" />
            <p className="font-dots font-bold text-cream">3. Settle</p>
            <p className="text-[10px] text-muted">+Income · +2% Debt</p>
          </div>
        </div>
      </div>
    );
  }

  // Step 4: Net Worth Race vs Bankruptcy
  return (
    <div
      aria-hidden="true"
      className="mb-4 border-2 halftone-border border-cream/20 bg-canvas/85 p-3 space-y-2.5 text-[11px]"
    >
      <div className="flex items-center justify-between">
        <span className="font-dots text-emerald-accent font-bold uppercase tracking-wider">
          You · Net Worth Lead
        </span>
        <span className="money text-emerald-accent font-semibold">+$18,400</span>
      </div>
      <div className="h-2.5 w-full bg-surface border border-cream/15 overflow-hidden">
        <div className="h-full w-4/5 bg-emerald-accent halftone-tile-wash animate-tutorial-bar" />
      </div>
      <div className="flex items-center justify-between pt-1">
        <span className="font-dots text-crimson font-bold uppercase tracking-wider">
          Sudden Death Risk
        </span>
        <span className="money text-crimson">Cash &lt; $0 &amp; Net &lt; $0</span>
      </div>
    </div>
  );
}

export function TutorialModal({ onClose }: TutorialModalProps) {
  const [step, setStep] = useState(0);

  function finishAndClose() {
    setHasSeenTutorial();
    authApi.markTutorialSeen().catch(() => {
      // Safe fallback if backend endpoint is not yet deployed
    });
    onClose();
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setHasSeenTutorial();
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const current = TUTORIAL_STEPS[step];
  const Icon = current.icon;
  const isLast = step === TUTORIAL_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg halftone-surface border-2 halftone-border border-brass/75 shadow-2xl p-6 sm:p-7 my-auto text-cream">
        <div className="flex items-start justify-between gap-4 border-b halftone-border border-cream/20 pb-3 mb-4">
          <div>
            <p className="font-dots text-[11px] font-bold uppercase tracking-[0.2em] text-brass">
              {current.eyebrow}
            </p>
            <h2
              id="tutorial-modal-title"
              className="text-xl sm:text-2xl font-bold text-cream mt-1 flex items-center gap-2"
            >
              <Icon className="w-5 h-5 text-emerald-accent" aria-hidden="true" />
              {current.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={finishAndClose}
            aria-label="Close tutorial"
            className="p-1.5 text-muted hover:text-cream border halftone-border border-cream/20 hover:border-cream/50 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <TutorialVisualStage step={step} />

        <p className="text-sm leading-relaxed text-cream/90 mb-4">
          {current.body}
        </p>

        <ul className="space-y-2.5 mb-6 bg-canvas/75 border halftone-border border-cream/15 p-4 text-xs sm:text-sm text-cream/85">
          {current.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2">
              <span className="text-brass font-bold mt-0.5">•</span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-3 pt-3 border-t halftone-border border-cream/20">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {TUTORIAL_STEPS.map((s, idx) => (
              <span
                key={s.title}
                className={`h-1.5 transition-all ${
                  idx === step ? 'w-6 bg-brass' : 'w-2 bg-cream/25'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="halftone-btn px-3 py-2 border halftone-border border-cream/25 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-cream/50 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={finishAndClose}
                className="halftone-btn px-4 py-2 bg-primary border border-primary-hover text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors cursor-pointer"
              >
                Got It — Let&apos;s Play
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="halftone-btn px-4 py-2 bg-primary border border-primary-hover text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center gap-1 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
