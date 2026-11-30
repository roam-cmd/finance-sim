import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Forward,
  Lock,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  getEventPreview,
  type EventPolarity,
} from '../../constants/gameData';
import type {
  DistrictType,
  GameSessionResponse,
  OfficeEvent,
  Player,
  Tile,
} from '../../types/game';
import { buildTileMap } from '../../utils/gameLogic';
import {
  playEventSound,
  playNewRoundChime,
  playReplenishChime,
  playTurnSettle,
} from '../../utils/sound';
import { PersonalBalanceCard, TableLedgerCard } from './BalanceSheetHud';
import { ExplanationPanelModal } from './ExplanationPanelModal';
import { GameBoard } from './GameBoard';
import { StageBanner, type StageBannerData } from './StageBanner';

interface InteractiveTutorialOverlayProps {
  mandatory: boolean;
  onComplete: () => Promise<void> | void;
  onExit?: () => void;
}

const DISTRICT_GRID: ReadonlyArray<ReadonlyArray<DistrictType>> = [
  ['university', 'residential', 'bank'],
  ['market', 'city_center', 'office'],
  ['slums', 'hospital', 'investment'],
];

const SANDBOX_EVENTS: Record<string, string> = {
  '0,0': 'university_upskill',
  '2,0': 'university_merit_grant',
  '3,0': 'residential_roommate_sublet',
  '6,0': 'bank_savings_interest',
  '0,3': 'market_side_hustle',
  '3,3': 'city_tax_refund',
  '6,3': 'office_performance_bonus',
  '8,4': 'office_promotion',
  '2,8': 'slums_salvage_flip',
  '4,6': 'hospital_wellness_rebate',
  '6,6': 'investment_dividend',
  '8,8': 'investment_bull_rally',
};

function createTutorialBoard(): Tile[] {
  const tiles: Tile[] = [];
  for (let y = 0; y < 9; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      const district = DISTRICT_GRID[Math.floor(y / 3)][Math.floor(x / 3)];
      const isLandmark = x % 3 === 1 && y % 3 === 1;
      const eventType = isLandmark ? null : (SANDBOX_EVENTS[`${x},${y}`] ?? null);
      tiles.push({
        x,
        y,
        district,
        is_landmark: isLandmark,
        has_event: eventType !== null,
        event_type: eventType,
      });
    }
  }
  return tiles;
}

const TUTORIAL_OFFICE_EVENT: OfficeEvent = {
  event_type: 'office_event',
  role_impact: 'Merit Bonus',
  description:
    'Your Q3 sprint shipped ahead of schedule, earning a $1,000 performance bonus.',
  cash_delta: 1000,
  debt_delta: 0,
  income_delta: 0,
  explanation: {
    title: 'Performance Bonus',
    concept: 'Variable Compensation & Liquidity',
    lesson:
      'One-time merit bonuses boost your liquid cash immediately without increasing your recurring debt obligations.',
    actionable_takeaway:
      'Channel windfalls into high-interest debt payoff or emergency reserves before expanding fixed lifestyle costs.',
  },
};

const STEP_META: ReadonlyArray<{
  badge: string;
  title: string;
  body: string;
}> = [
  {
    badge: 'Tour 1 of 8 · The 9×9 Terraced City',
    title: 'Welcome to Nine Wards',
    body: 'Nine Wards is played across nine 3×3 financial districts. Center monuments are unsteppable landmarks; perimeter envelopes hold financial events. Build the highest Net Worth by Round 20—and never let both Cash and Net Worth fall below $0.',
  },
  {
    badge: 'Tour 2 of 8 · Balance Sheet & Ledger',
    title: 'Track Cash, Debt & Net Worth',
    body: 'Your Personal Balance Sheet (top-left) tracks Liquid Cash, Total Debt, and Net Worth (Cash − Debt). The Table Ledger (top-right) ranks every rival in real time.',
  },
  {
    badge: 'Tour 3 of 8 · Playable Move #1',
    title: 'Orbit Camera & Step Into Office (6, 3)',
    body: 'You move 1 tile per turn. Drag anywhere on the board to orbit the 3D camera, scroll to zoom, or use the top camera dock to inspect the city. Click the glowing beacon tile (6, 3) in Office to leap down and claim your first bonus!',
  },
  {
    badge: 'Tour 4 of 8 · Phase 1 Dispatch',
    title: 'Read the Financial Lesson',
    body: 'Every event opens a Dispatch Bulletin explaining the real-world mechanic and its Cash/Debt impact. Click Inspect Board or End Turn to continue.',
  },
  {
    badge: 'Tour 5 of 8 · Phase 2 Settlement',
    title: 'Click End Turn & Watch Your Rival',
    body: 'Click END TURN below to collect your $1,500 paycheck, apply 2% debt interest, and watch the Rival Freelancer think and teleport up to Investment.',
  },
  {
    badge: 'Tour 6 of 8 · Playable Move #2',
    title: 'Teleport Back Up to City Center (5, 4)',
    body: 'Look for the glowing CLICK (5, 4) beacon in City Center and click it to experience ascending via 3D teleport beam!',
  },
  {
    badge: 'Tour 7 of 8 · 5-Round Replenishment',
    title: 'How Wards Replenish Every 5 Rounds',
    body: 'Triggered event tiles become safe streets once consumed. Every 5 rounds (Rounds 6, 11, and 16), the entire city replenishes—fresh sealed events light up and redeploy across all 9 districts!',
  },
  {
    badge: 'Tour 8 of 8 · Ready to Compete',
    title: 'You Know the Nine Wards!',
    body: 'Scout 1 tile ahead, weigh Opportunities vs. Hazards, settle your ledger every turn, and outlast your rivals across 20 rounds.',
  },
];

export function InteractiveTutorialOverlay({
  mandatory,
  onComplete,
  onExit,
}: InteractiveTutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const [board, setBoard] = useState<Tile[]>(() => createTutorialBoard());
  const [players, setPlayers] = useState<Player[]>(() => [
    {
      id: 1,
      game_id: 0,
      account_id: 1,
      x: 5,
      y: 3,
      cash: 1500,
      debt: 20000,
      net_worth: -18500,
      persona: 'fresh_graduate',
      bankrupt: false,
      income_bonus: 0,
    },
    {
      id: 2,
      game_id: 0,
      account_id: null,
      x: 5,
      y: 6,
      cash: 2500,
      debt: 5000,
      net_worth: -2500,
      persona: 'freelancer',
      bankrupt: false,
      income_bonus: 0,
    },
  ]);

  const [round, setRound] = useState(1);
  const [focusedPlayerId, setFocusedPlayerId] = useState<number | null>(1);
  const [thinkingPlayerId, setThinkingPlayerId] = useState<number | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [showLesson, setShowLesson] = useState(false);
  const [rivalTurnCompleted, setRivalTurnCompleted] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [stageBanner, setStageBanner] = useState<StageBannerData | null>(null);
  const [replenishedTileKeys, setReplenishedTileKeys] = useState<
    ReadonlySet<string>
  >(() => new Set());
  const [eventFlashTile, setEventFlashTile] = useState<{
    id: string;
    x: number;
    y: number;
    polarity: EventPolarity;
  } | null>(null);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const bannerTimerRef = useRef<number | null>(null);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(fn, ms);
    timersRef.current.push(t);
    return t;
  }, []);

  const triggerBanner = useCallback((data: Omit<StageBannerData, 'id'>) => {
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    const id = `tut-${data.kind}-${Date.now()}`;
    setStageBanner({ ...data, id });
    bannerTimerRef.current = window.setTimeout(() => {
      setStageBanner((curr) => (curr?.id === id ? null : curr));
      bannerTimerRef.current = null;
    }, data.durationMs);
  }, []);

  const triggerReplenishWave = useCallback(() => {
    playReplenishChime();
    const allEventKeys = new Set<string>();
    for (const t of board) {
      if (t.has_event) allEventKeys.add(`${t.x},${t.y}`);
    }
    setReplenishedTileKeys(allEventKeys);
    triggerBanner({
      kind: 'replenish',
      eyebrow: 'Every 5 Rounds · Cycle Refresh',
      title: 'Wards Replenished',
      subtitle: 'Fresh events light up across all 9 financial districts',
      durationMs: 2500,
    });
    schedule(() => {
      setReplenishedTileKeys(new Set());
    }, 2800);
  }, [board, schedule, triggerBanner]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers) window.clearTimeout(t);
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  const tileMap = useMemo(() => buildTileMap(board), [board]);
  const humanPlayer = players[0];

  const sandboxGame: GameSessionResponse = useMemo(
    () => ({
      id: 9001,
      status: 'active',
      current_round: round,
      max_rounds: 20,
      current_player_index: 0,
      players,
      board,
      winner_id: null,
      has_moved: hasMoved,
    }),
    [board, hasMoved, players, round],
  );

  const canMoveNow = (step === 2 || step === 5) && !isBusy && !hasMoved;
  const guidedTargetKey = canMoveNow
    ? step === 2
      ? '6,3'
      : '5,4'
    : null;

  function handleSelectTile(x: number, y: number) {
    if (!canMoveNow) return;
    setNudge(null);

    if (step === 2) {
      if (x !== 6 || y !== 3) {
        setNudge(
          'For this tour, click the glowing CLICK (6, 3) tile in Office!',
        );
        return;
      }

      setIsBusy(true);
      setHasMoved(true);
      setThinkingPlayerId(null);
      setPlayers((curr) =>
        curr.map((p) =>
          p.id === 1
            ? {
                ...p,
                x: 6,
                y: 3,
                cash: p.cash + 1000,
                net_worth: p.cash + 1000 - p.debt,
              }
            : p,
        ),
      );
      setBoard((curr) =>
        curr.map((t) =>
          t.x === 6 && t.y === 3
            ? { ...t, has_event: false, event_type: null }
            : t,
        ),
      );

      // Cliff jump City Center (192) -> Office (108): ~820ms
      schedule(() => {
        playEventSound('opportunity');
        setEventFlashTile({
          id: `tut-flash-${Date.now()}`,
          x: 6,
          y: 3,
          polarity: 'opportunity',
        });
        schedule(() => setEventFlashTile(null), 900);

        triggerBanner({
          kind: 'event_opportunity',
          eyebrow: 'Office · Opportunity',
          title:
            getEventPreview('office_performance_bonus')?.title ??
            'Performance Bonus',
          subtitle: '+$1,000 Liquid Cash — Opening Dispatch Bulletin…',
          durationMs: 1450,
        });
      }, 860);

      schedule(() => {
        setStageBanner(null);
        setShowLesson(true);
        setStep(3);
        setIsBusy(false);
      }, 2250);
      return;
    }

    if (step === 5) {
      if (x !== 5 || y !== 4) {
        setNudge(
          'For this tour, click the glowing CLICK (5, 4) tile in City Center!',
        );
        return;
      }

      setIsBusy(true);
      setHasMoved(true);
      setThinkingPlayerId(null);
      setPlayers((curr) =>
        curr.map((p) => (p.id === 1 ? { ...p, x: 5, y: 4 } : p)),
      );

      // Teleport Office (108) -> City Center (192): ~740ms, then enter Tour 7 Replenish showcase!
      schedule(() => {
        setHasMoved(false);
        setIsBusy(false);
        setStep(6);
        triggerReplenishWave();
      }, 920);
    }
  }

  function handleEndTurnStep() {
    if (isBusy) return;
    setStep(4);
    setShowLesson(false);
    setRivalTurnCompleted(false);
    setIsBusy(true);
    setNudge(null);
    playTurnSettle();

    // Apply paycheck (+$1,500) & 2% debt interest (+$400 on $20,000)
    setPlayers((curr) =>
      curr.map((p) => {
        if (p.id !== 1) return p;
        const nextCash = p.cash + 1500;
        const nextDebt = Math.round(p.debt * 1.02);
        return {
          ...p,
          cash: nextCash,
          debt: nextDebt,
          net_worth: nextCash - nextDebt,
        };
      }),
    );

    // Stage A: smoothly rotate & focus on Rival Freelancer while thinking
    schedule(() => {
      setFocusedPlayerId(2);
      setThinkingPlayerId(2);
    }, 350);

    // Stage B: Rival teleports UP from Hospital (74) -> Investment (164)
    schedule(() => {
      setThinkingPlayerId(null);
      setPlayers((curr) =>
        curr.map((p) =>
          p.id === 2
            ? {
                ...p,
                x: 6,
                y: 6,
                cash: p.cash + 2500,
                net_worth: p.cash + 2500 - p.debt,
              }
            : p,
        ),
      );
    }, 1900);

    // Stage C: rotate camera back to human player, advance to Round 2, show New Round banner
    schedule(() => {
      setFocusedPlayerId(1);
      setRound(2);
      setHasMoved(false);
      playNewRoundChime();
      triggerBanner({
        kind: 'new_round',
        eyebrow: 'City Ledger Advances',
        title: 'Round 2 / 20',
        subtitle: '+$1,500 income & 2% debt interest settled across the table',
        durationMs: 2000,
      });
    }, 3000);

    // Pause on Step 4 (Tour 5) with confirmation button instead of auto-advancing
    schedule(() => {
      setIsBusy(false);
      setRivalTurnCompleted(true);
    }, 5050);
  }

  async function handleFinishTour() {
    setCompletionError(null);
    setSavingCompletion(true);
    try {
      await onComplete();
    } catch {
      setCompletionError(
        'Could not save tutorial completion to server. Please try again.',
      );
    } finally {
      setSavingCompletion(false);
    }
  }

  const currentMeta = STEP_META[step];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Nine Wards Gameplay Tutorial"
      className="fixed inset-0 z-50 bg-canvas bg-halftone-grain text-cream flex flex-col overflow-hidden"
    >
      {/* Top Tutorial Masthead */}
      <header className="shrink-0 z-30 border-b-2 halftone-border border-brass/50 halftone-header px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-brass shrink-0" aria-hidden="true" />
          <div>
            <p className="font-dots text-[10px] font-bold uppercase tracking-[0.2em] text-brass">
              {currentMeta.badge}
            </p>
            <h1 className="text-sm sm:text-base font-bold text-cream">
              Interactive Gameplay Tour · Nine Wards
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mandatory ? (
            <span className="px-2.5 py-1 border border-brass/50 bg-canvas/80 text-[10px] font-dots font-bold uppercase tracking-wider text-brass flex items-center gap-1.5">
              <Lock className="w-3 h-3" aria-hidden="true" />
              Required First-Play Tour
            </span>
          ) : (
            <button
              type="button"
              onClick={onExit}
              className="halftone-btn px-3 py-1.5 border halftone-border border-cream/30 bg-surface-raised text-xs font-semibold text-cream hover:border-brass transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Exit Tour
            </button>
          )}
        </div>
      </header>

      {/* Live Interactive 3D Sandbox */}
      <main className="relative flex-1 overflow-hidden">
        <div className="w-full h-full">
          <GameBoard
            gameId={9001}
            tileMap={tileMap}
            displayPlayers={players}
            humanPlayer={humanPlayer}
            focusedPlayerId={focusedPlayerId}
            thinkingPlayerId={thinkingPlayerId}
            canMove={canMoveNow}
            isBusy={isBusy}
            replenishedTileKeys={replenishedTileKeys}
            guidedTargetKey={guidedTargetKey}
            eventFlashTile={eventFlashTile}
            onSelectTile={handleSelectTile}
          />
        </div>

        {/* Highlighted Left Balance Sheet (Step 1 spotlight) */}
        <div
          className={`hidden md:block pointer-events-none absolute top-3 left-3 z-20 w-72 xl:w-80 transition-all ${
            step === 1
              ? 'ring-2 ring-brass shadow-[0_0_28px_rgba(244,216,138,0.45)]'
              : ''
          }`}
        >
          <div className="pointer-events-auto">
            <PersonalBalanceCard humanPlayer={humanPlayer} tileMap={tileMap} />
          </div>
        </div>

        {/* Highlighted Right Table Ledger (Step 1 spotlight) */}
        <div
          className={`hidden md:block pointer-events-none absolute top-3 right-3 z-20 w-72 xl:w-80 transition-all ${
            step === 1
              ? 'ring-2 ring-brass shadow-[0_0_28px_rgba(244,216,138,0.45)]'
              : ''
          }`}
        >
          <div className="pointer-events-auto">
            <TableLedgerCard game={sandboxGame} activePlayer={humanPlayer} />
          </div>
        </div>

        {/* Floating Narrator Guidance Card */}
        {!showLesson && (
          <div className="fixed bottom-28 sm:bottom-16 left-4 z-30 max-w-md w-[calc(100%-2rem)]">
            <div className="halftone-panel backdrop-blur-sm border-2 halftone-border border-brass shadow-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-dots text-[10px] font-bold uppercase tracking-[0.18em] text-brass">
                  {currentMeta.badge}
                </span>
                <span className="money text-[11px] font-semibold text-muted">
                  Round {round} / 20
                </span>
              </div>

              <h2 className="text-lg font-bold text-cream">
                {step === 4 && rivalTurnCompleted
                  ? 'Round 2 Settled — Rival Acted!'
                  : currentMeta.title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-cream/90">
                {step === 4 && rivalTurnCompleted
                  ? 'Round 2 has begun! Your +$1,500 paycheck was added, 2% interest compounded on your debt, and Rival Freelancer thought and teleported up into Investment.'
                  : currentMeta.body}
              </p>

              {step === 6 && (
                <ul className="space-y-1.5 bg-canvas/75 border halftone-border border-emerald-accent/35 p-3 text-xs text-cream/85">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-accent font-bold">•</span>
                    <span>
                      Consumed event tiles turn into safe streets after they
                      trigger.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-accent font-bold">•</span>
                    <span>
                      Every <strong>5 rounds</strong> (Rounds 6, 11, 16), all 9
                      wards light up and redeploy 2–4 fresh events per district.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-accent font-bold">•</span>
                    <span>
                      Tiles with a player standing on them stay safe during a
                      refresh.
                    </span>
                  </li>
                </ul>
              )}

              {nudge && (
                <p className="text-xs font-medium text-brass bg-brass/10 border border-brass/40 px-2.5 py-1.5">
                  {nudge}
                </p>
              )}

              {completionError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-crimson bg-crimson/15 border border-crimson/50 px-2.5 py-1.5"
                >
                  {completionError}
                </p>
              )}

              {step === 0 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="halftone-btn w-full py-2.5 px-4 bg-primary border border-brass text-on-primary text-xs font-bold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  Start Guided Tour
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {step === 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setStep(2);
                    setThinkingPlayerId(1);
                  }}
                  className="halftone-btn w-full py-2.5 px-4 bg-primary border border-brass text-on-primary text-xs font-bold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  Take Your First Move
                  <Compass className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {(step === 2 || step === 5) && (
                <div className="flex items-center gap-2 text-xs text-emerald-accent font-semibold">
                  <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {step === 2
                      ? 'Orbit if needed, then click the glowing (6, 3) tile in Office…'
                      : 'Click the glowing CLICK (5, 4) tile in City Center…'}
                  </span>
                </div>
              )}

              {step === 4 && rivalTurnCompleted && (
                <button
                  type="button"
                  onClick={() => {
                    setRivalTurnCompleted(false);
                    setStep(5);
                    setThinkingPlayerId(1);
                  }}
                  className="halftone-btn w-full py-2.5 px-4 bg-primary border border-brass text-on-primary text-xs font-bold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  Got It — Continue to Tour 6
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {step === 6 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={triggerReplenishWave}
                    className="halftone-btn px-3 py-2.5 border halftone-border border-emerald-accent/60 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-emerald-accent hover:bg-emerald-deep/25 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Replay Wave
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(7)}
                    className="halftone-btn flex-1 py-2.5 px-4 bg-primary border border-brass text-on-primary text-xs font-bold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Got It — Final Step
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {step === 7 && (
                <button
                  type="button"
                  disabled={savingCompletion}
                  onClick={() => void handleFinishTour()}
                  className="halftone-btn w-full py-2.5 px-4 bg-emerald-deep border border-emerald-accent text-on-primary text-xs font-bold uppercase tracking-wider hover:bg-emerald-accent hover:text-on-primary transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  {savingCompletion
                    ? 'Saving Progress…'
                    : 'Finish Tutorial & Start Playing'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 4: Bottom-Center End Turn Action Bar */}
        {step === 4 && !rivalTurnCompleted && !showLesson && !isBusy && (
          <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl">
            <div className="animate-cta-pop halftone-panel backdrop-blur-sm border-2 halftone-border border-emerald-accent shadow-[0_0_28px_rgba(76,214,160,0.4)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-dots text-[10px] font-bold uppercase tracking-[0.18em] text-brass">
                    Turn Control
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 border bg-emerald-deep/30 text-emerald-accent border-emerald-accent/45">
                    Step 2 · Ready to Settle
                  </span>
                </div>
                <p className="text-xs text-cream/90 flex items-center gap-1.5">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-emerald-accent shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Click <strong>End Turn</strong> to collect paycheck, apply 2%
                    debt interest, and watch your rival act.
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowLesson(true)}
                  className="px-2.5 py-2 border border-brass text-brass text-xs font-semibold uppercase tracking-wider hover:bg-brass/15 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Lesson
                </button>
                <button
                  type="button"
                  onClick={handleEndTurnStep}
                  className="px-5 py-2 bg-emerald-deep text-on-primary border border-emerald-accent text-xs font-bold uppercase tracking-wider hover:bg-emerald-accent hover:text-on-primary transition-colors flex items-center gap-2 cursor-pointer"
                >
                  End Turn
                  <Forward className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {showLesson && (
        <ExplanationPanelModal
          event={TUTORIAL_OFFICE_EVENT}
          district="office"
          isAdvancing={isBusy}
          onEndTurn={handleEndTurnStep}
          onInspectBoard={() => {
            setShowLesson(false);
            setStep(4);
          }}
        />
      )}

      <StageBanner banner={stageBanner} />
    </div>
  );
}
