import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Flag,
  Forward,
  HelpCircle,
  PlayCircle,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { gameApi } from '../api/endpoints';
import {
  BalanceSheetHud,
  OpponentsRecapCard,
  PersonalBalanceCard,
  TableLedgerCard,
} from '../components/game/BalanceSheetHud';
import { ExplanationPanelModal } from '../components/game/ExplanationPanelModal';
import { GameBoard } from '../components/game/GameBoard';
import { MatchSummaryModal } from '../components/game/MatchSummaryModal';

const InteractiveTutorialOverlay = lazy(() =>
  import('../components/game/InteractiveTutorialOverlay').then((m) => ({
    default: m.InteractiveTutorialOverlay,
  })),
);
import { StageBanner, type StageBannerData } from '../components/game/StageBanner';
import { ThemeToggle } from '../components/ThemeToggle';
import { TutorialModal } from '../components/TutorialModal';
import {
  DISTRICT_METADATA,
  getEventPreview,
  type EventPolarity,
} from '../constants/gameData';
import { useAuth } from '../context/useAuth';
import type {
  GameSessionResponse,
  Player,
  PlayerActionResponse,
  Tile,
} from '../types/game';
import {
  buildTileMap,
  computeBotRecaps,
  type BotMoveRecap,
} from '../utils/gameLogic';
import {
  playEventSound,
  playNewRoundChime,
  playReplenishChime,
  playTurnSettle,
} from '../utils/sound';
import {
  clearLastGameId,
  getSoundEnabled,
  setLastGameId,
  setSoundEnabled,
} from '../utils/storage';

function estimateMoveAnimMs(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  tileMap: Map<string, Tile>,
): number {
  const fromTile = tileMap.get(`${fromX},${fromY}`);
  const toTile = tileMap.get(`${toX},${toY}`);
  const fromZ = fromTile ? DISTRICT_METADATA[fromTile.district].towerHeight : 0;
  const toZ = toTile ? DISTRICT_METADATA[toTile.district].towerHeight : 0;

  if (toZ < fromZ) {
    const drop = fromZ - toZ;
    return Math.min(1180, Math.max(640, Math.round(580 + drop * 2.8))) + 150;
  }
  if (toZ > fromZ) {
    return 720;
  }
  return 500;
}

export function GamePage() {
  const { id } = useParams<{ id: string }>();
  const gameId = Number.parseInt(id ?? '', 10);
  const navigate = useNavigate();
  const { user, markTutorialSeen } = useAuth();
  const currentUserId = user?.id ?? null;

  const [game, setGame] = useState<GameSessionResponse | null>(null);
  const [displayPlayers, setDisplayPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<PlayerActionResponse | null>(
    null,
  );
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [replayInteractiveTour, setReplayInteractiveTour] = useState(false);
  const mustRunTutorial = user !== null && !user.has_seen_tutorial;
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [isQuitting, setIsQuitting] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState(() => getSoundEnabled());
  const [focusedPlayerId, setFocusedPlayerId] = useState<number | null>(null);
  const [botThinkingPlayerId, setBotThinkingPlayerId] = useState<number | null>(
    null,
  );
  const [botRecaps, setBotRecaps] = useState<BotMoveRecap[]>([]);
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

  const animTimersRef = useRef<number[]>([]);
  const bannerTimerRef = useRef<number | null>(null);

  const clearAnimTimers = useCallback(() => {
    for (const timer of animTimersRef.current) {
      window.clearTimeout(timer);
    }
    animTimersRef.current = [];
  }, []);

  const triggerBanner = useCallback((data: Omit<StageBannerData, 'id'>) => {
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    const id = `${data.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setStageBanner({ ...data, id });
    bannerTimerRef.current = window.setTimeout(() => {
      setStageBanner((curr) => (curr?.id === id ? null : curr));
      bannerTimerRef.current = null;
    }, data.durationMs);
  }, []);

  useEffect(() => {
    return () => {
      clearAnimTimers();
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, [clearAnimTimers]);

  const fetchGame = useCallback(async () => {
    if (!Number.isFinite(gameId) || gameId <= 0) {
      setError('Invalid match ID.');
      setLoading(false);
      return;
    }

    clearAnimTimers();
    setIsBusy(false);
    setBotThinkingPlayerId(null);
    setFocusedPlayerId(null);
    setError(null);
    setLoading(true);
    try {
      const data = await gameApi.getGame(gameId);
      const isParticipant =
        currentUserId !== null &&
        data.players.some((p) => p.account_id === currentUserId);
      if (!isParticipant) {
        clearLastGameId(currentUserId ?? undefined);
        setGame(null);
        setDisplayPlayers([]);
        setError('You do not have access to this match session.');
        return;
      }

      setGame(data);
      setDisplayPlayers(data.players);
      if (data.status === 'active') {
        setLastGameId(currentUserId, data.id);
      } else {
        clearLastGameId(currentUserId);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404 || err.status === 403) {
          clearLastGameId(currentUserId ?? undefined);
        }
        setError(err.detail);
      } else {
        setError('Unable to load match state.');
      }
    } finally {
      setLoading(false);
    }
  }, [clearAnimTimers, currentUserId, gameId]);

  useEffect(() => {
    setLastAction(null);
    setShowLessonModal(false);
    setBotRecaps([]);
    setStageBanner(null);
    setReplenishedTileKeys(new Set());
    setEventFlashTile(null);
    setShowQuitConfirm(false);
    setError(null);
    void fetchGame();
  }, [fetchGame, gameId]);

  const tileMap = useMemo(
    () => (game ? buildTileMap(game.board) : new Map()),
    [game],
  );

  const humanPlayer = useMemo(() => {
    if (!game || currentUserId === null) return null;
    return game.players.find((p) => p.account_id === currentUserId) ?? null;
  }, [currentUserId, game]);

  const activePlayer = game
    ? game.players[game.current_player_index]
    : undefined;
  const isMyTurn =
    humanPlayer !== null &&
    activePlayer !== undefined &&
    activePlayer.id === humanPlayer.id;
  const hasMoved = Boolean(game?.has_moved);
  const canMove =
    game !== null &&
    game.status === 'active' &&
    isMyTurn &&
    !hasMoved &&
    !isBusy;
  const activeThinkingPlayerId =
    botThinkingPlayerId ??
    (game &&
    game.status === 'active' &&
    isMyTurn &&
    !hasMoved &&
    !isBusy &&
    !showLessonModal
      ? (humanPlayer?.id ?? null)
      : null);

  async function handleSelectTile(x: number, y: number) {
    if (!game || !canMove) return;

    setError(null);
    setIsBusy(true);
    clearAnimTimers();

    const prevX = humanPlayer?.x ?? x;
    const prevY = humanPlayer?.y ?? y;
    let deferUnlock = false;

    try {
      const res = await gameApi.submitAction(game.id, {
        target_x: x,
        target_y: y,
      });

      setGame((prev) => {
        if (!prev) return prev;
        const updatedPlayers = prev.players.map((p) =>
          p.id === res.player.id ? res.player : p,
        );
        return {
          ...prev,
          has_moved: true,
          players: updatedPlayers,
        };
      });

      setDisplayPlayers((prev) =>
        prev.map((p) => (p.id === res.player.id ? res.player : p)),
      );
      setFocusedPlayerId(res.player.id);
      setLastAction(res);
      setBotRecaps([]);

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      const animMs = estimateMoveAnimMs(
        prevX,
        prevY,
        res.player.x,
        res.player.y,
        tileMap,
      );

      if (res.event !== null) {
        const hasUp =
          res.event.cash_delta > 0 ||
          res.event.income_delta > 0 ||
          res.event.debt_delta < 0;
        const hasDown = res.event.cash_delta < 0 || res.event.debt_delta > 0;
        const polarity: EventPolarity =
          hasUp && hasDown ? 'tradeoff' : hasDown ? 'hazard' : 'opportunity';

        if (prefersReducedMotion) {
          playEventSound(polarity);
          setShowLessonModal(true);
        } else {
          deferUnlock = true;
          const eventTitle =
            getEventPreview(res.event.event_type)?.title ?? 'District Event';
          const wardLabel = DISTRICT_METADATA[res.district].name;

          const burstTimer = window.setTimeout(() => {
            playEventSound(polarity);
            const flashId = `flash-${Date.now()}`;
            setEventFlashTile({
              id: flashId,
              x: res.player.x,
              y: res.player.y,
              polarity,
            });
            const clearFlashTimer = window.setTimeout(() => {
              setEventFlashTile((curr) => (curr?.id === flashId ? null : curr));
            }, 900);
            animTimersRef.current.push(clearFlashTimer);

            triggerBanner({
              kind: `event_${polarity}`,
              eyebrow: `${wardLabel} · ${
                polarity === 'opportunity'
                  ? 'Opportunity'
                  : polarity === 'hazard'
                    ? 'Hazard'
                    : 'Trade-Off'
              }`,
              title: eventTitle,
              subtitle: 'Opening ledger breakdown…',
              durationMs: 1650,
            });
          }, animMs);
          animTimersRef.current.push(burstTimer);

          const modalTimer = window.setTimeout(() => {
            setStageBanner(null);
            setShowLessonModal(true);
            setIsBusy(false);
          }, animMs + 1600);
          animTimersRef.current.push(modalTimer);
        }
      } else if (!prefersReducedMotion) {
        deferUnlock = true;
        const settleTimer = window.setTimeout(() => {
          setIsBusy(false);
        }, animMs);
        animTimersRef.current.push(settleTimer);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
        if (err.status === 409) {
          void fetchGame();
        }
      } else {
        setError('Move submission failed. Please try again.');
      }
    } finally {
      if (!deferUnlock) {
        setIsBusy(false);
      }
    }
  }

  const handleSelectTileRef = useRef(handleSelectTile);
  handleSelectTileRef.current = handleSelectTile;
  const stableOnSelectTile = useCallback((x: number, y: number) => {
    void handleSelectTileRef.current(x, y);
  }, []);

  async function handleEndTurn() {
    if (!game || isBusy) return;

    setError(null);
    setIsBusy(true);
    clearAnimTimers();

    const prevGame = game;
    const prevPlayers = game.players;

    try {
      const nextGame = await gameApi.advanceTurn(game.id);
      const recaps = computeBotRecaps(
        prevPlayers,
        nextGame.players,
        tileMap,
      );

      setShowLessonModal(false);
      setLastAction(null);
      setBotRecaps(recaps);
      setGame(nextGame);
      playTurnSettle();

      if (nextGame.status === 'completed') {
        setShowSummaryModal(true);
        clearLastGameId(currentUserId ?? undefined);
      }

      const isNewRound = nextGame.current_round > prevGame.current_round;
      const newEventKeys = new Set<string>();
      if (isNewRound) {
        const prevEventMap = new Map(
          prevGame.board.map((t) => [`${t.x},${t.y}`, t.has_event]),
        );
        for (const t of nextGame.board) {
          const key = `${t.x},${t.y}`;
          if (t.has_event && !prevEventMap.get(key)) {
            newEventKeys.add(key);
          }
        }
      }
      const isReplenishRound =
        isNewRound &&
        ((nextGame.current_round - 1) % 5 === 0 || newEventKeys.size > 0);

      const finishTurnAndShowRoundBanner = () => {
        setBotThinkingPlayerId(null);
        setFocusedPlayerId(humanPlayer?.id ?? null);
        setIsBusy(false);

        if (nextGame.status === 'active' && isNewRound) {
          if (isReplenishRound) {
            playReplenishChime();
            const allEventKeys = new Set<string>();
            for (const t of nextGame.board) {
              if (t.has_event) allEventKeys.add(`${t.x},${t.y}`);
            }
            if (allEventKeys.size > 0) {
              setReplenishedTileKeys(allEventKeys);
              const clearReplenishTimer = window.setTimeout(() => {
                setReplenishedTileKeys(new Set());
              }, 3000);
              animTimersRef.current.push(clearReplenishTimer);
            }
            triggerBanner({
              kind: 'replenish',
              eyebrow: `Round ${nextGame.current_round} / ${nextGame.max_rounds} · Cycle Refresh`,
              title: 'Wards Replenished',
              subtitle:
                'Fresh financial events deployed across all 9 districts',
              durationMs: 2600,
            });
          } else {
            playNewRoundChime();
            triggerBanner({
              kind: 'new_round',
              eyebrow: 'City Ledger Advances',
              title: `Round ${nextGame.current_round} / ${nextGame.max_rounds}`,
              subtitle:
                'Turn income & 2% debt interest settled across the table',
              durationMs: 2200,
            });
          }
        }
      };

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;

      const botsToAnimate = recaps.filter(
        (r) => r.fromX !== r.toX || r.fromY !== r.toY,
      );

      if (prefersReducedMotion || botsToAnimate.length === 0) {
        setDisplayPlayers(nextGame.players);
        finishTurnAndShowRoundBanner();
        return;
      }

      const nextById = new Map(nextGame.players.map((p) => [p.id, p]));
      setDisplayPlayers(
        prevPlayers.map((prevP) => {
          const settled = nextById.get(prevP.id);
          if (!settled) return prevP;
          return prevP.account_id !== null ? settled : prevP;
        }),
      );

      // Two-stage choreography per AI bot:
      // Stage A: smoothly rotate camera to front of bot while it thinks (random fast/slow)
      // Stage B: clear thinking bubble & animate bot move; after all bots finish, return to human
      const CAMERA_ROTATE_PRE_MS = 1050;
      let cumulativeDelay = 240;

      botsToAnimate.forEach((recap, idx) => {
        const thinkMs =
          Math.random() < 0.45
            ? 350 + Math.floor(Math.random() * 350)
            : 850 + Math.floor(Math.random() * 850);

        const cameraStageDelay = cumulativeDelay;
        const moveStageDelay = cameraStageDelay + CAMERA_ROTATE_PRE_MS + thinkMs;
        const botAnimMs = estimateMoveAnimMs(
          recap.fromX,
          recap.fromY,
          recap.toX,
          recap.toY,
          tileMap,
        );
        cumulativeDelay = moveStageDelay + botAnimMs + 240;

        const camTimer = window.setTimeout(() => {
          setFocusedPlayerId(recap.playerId);
          setBotThinkingPlayerId(recap.playerId);
        }, cameraStageDelay);
        animTimersRef.current.push(camTimer);

        const moveTimer = window.setTimeout(() => {
          setBotThinkingPlayerId((curr) =>
            curr === recap.playerId ? null : curr,
          );
          const settledBot = nextById.get(recap.playerId);
          if (settledBot) {
            setDisplayPlayers((curr) =>
              curr.map((p) => (p.id === recap.playerId ? settledBot : p)),
            );
          }
        }, moveStageDelay);
        animTimersRef.current.push(moveTimer);

        if (idx === botsToAnimate.length - 1) {
          const settleTimer = window.setTimeout(() => {
            setDisplayPlayers(nextGame.players);
            finishTurnAndShowRoundBanner();
          }, cumulativeDelay);
          animTimersRef.current.push(settleTimer);
        }
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Could not advance turn. Please try again.');
      }
      setBotThinkingPlayerId(null);
      setIsBusy(false);
    }
  }

  function handleReturnToLobby() {
    clearLastGameId(currentUserId ?? undefined);
    navigate('/lobby');
  }

  async function handleConfirmQuit() {
    if (!game || isQuitting) return;
    setError(null);
    setIsQuitting(true);

    try {
      await gameApi.quitGame(game.id);
      clearLastGameId(currentUserId ?? undefined);
      setShowQuitConfirm(false);
      navigate('/lobby', { replace: true });
    } catch (err) {
      setShowQuitConfirm(false);
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Could not abandon match. Please try again.');
      }
    } finally {
      setIsQuitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-canvas bg-halftone-grain text-cream flex items-center justify-center p-6">
        <div className="bg-surface border-2 border-brass/40 px-8 py-6 text-center shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass mb-2">
            Match #{id} · Nine Wards
          </p>
          <p className="font-serif text-lg text-cream">
            Unfolding City Ledger…
          </p>
        </div>
      </main>
    );
  }

  if (!game) {
    return (
      <main className="min-h-screen bg-canvas bg-halftone-grain text-cream flex items-center justify-center p-6">
        <section className="w-full max-w-md bg-surface border-2 border-crimson/50 p-6 shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-crimson mb-2">
            Match Unavailable
          </p>
          <p className="text-sm text-cream/85 mb-5">
            {error ?? 'Could not load this game session.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/lobby')}
            className="px-4 py-2 bg-primary text-on-primary text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Return to Player Hub
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-canvas bg-halftone-grain text-cream">
      {/* Header */}
      <header className="shrink-0 z-30 border-b-2 halftone-border border-cream/25 halftone-header">
        <div className="w-full px-4 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/lobby')}
              className="halftone-btn px-2.5 py-1.5 border halftone-border border-cream/25 bg-surface-raised text-xs font-semibold text-cream hover:border-brass transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Hub
            </button>
            <div>
              <p className="font-dots text-[10px] font-bold uppercase tracking-[0.2em] text-brass">
                Match #{game.id} · Nine Wards
              </p>
              <h1 className="text-lg sm:text-xl font-bold text-cream">
                Round{' '}
                <span className="money">
                  {Math.min(game.current_round, game.max_rounds)}
                </span>{' '}
                <span className="text-muted text-sm font-normal">
                  / {game.max_rounds}
                </span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider border ${
                game.status === 'active'
                  ? 'bg-emerald-deep/25 text-emerald-accent border-emerald-accent/45'
                  : 'bg-brass/15 text-brass border-brass/40'
              }`}
            >
              {game.status}
            </span>

            {game.status === 'completed' && !showSummaryModal && (
              <button
                type="button"
                onClick={() => setShowSummaryModal(true)}
                className="px-3 py-1.5 bg-primary text-on-primary text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                Final Summary
              </button>
            )}

            <ThemeToggle />

            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabledState(next);
                setSoundEnabled(next);
              }}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundEnabled ? 'Sound On' : 'Sound Muted'}
              className="halftone-btn p-2 border halftone-border border-cream/25 bg-surface-raised text-cream hover:border-brass hover:text-brass transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setReplayInteractiveTour(true)}
              aria-label="Play Interactive 3D Gameplay Tour"
              className="px-2.5 py-1.5 border border-brass/50 bg-surface-raised text-xs font-semibold text-brass hover:bg-brass/15 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Tour</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              aria-label="Open How to Play tutorial"
              className="px-2.5 py-1.5 border border-cream/20 bg-surface-raised text-xs font-semibold text-cream hover:border-brass hover:text-brass transition-colors flex items-center gap-1 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Tutorial</span>
            </button>

            <button
              type="button"
              disabled={game.status !== 'active' || isBusy || isQuitting}
              onClick={() => setShowQuitConfirm(true)}
              title="Abandon this match"
              aria-label="Quit Match"
              className="halftone-btn px-2.5 py-1.5 border halftone-border border-crimson/55 bg-surface text-xs font-semibold text-crimson hover:bg-crimson/15 transition-colors disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Quit</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void fetchGame()}
              aria-label="Refresh match state"
              className="p-2 border border-cream/20 bg-surface-raised text-muted hover:text-cream hover:border-brass transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport Widescreen Playfield */}
      <main className="relative flex-1 flex flex-col lg:block lg:overflow-hidden">
        {error && (
          <div
            role="alert"
            className="mx-4 mt-3 lg:mx-0 lg:mt-0 lg:absolute lg:top-16 lg:left-1/2 lg:-translate-x-1/2 lg:z-30 lg:max-w-md halftone-panel border-2 border-crimson/70 px-4 py-2 text-xs font-medium text-crimson shadow-lg"
          >
            {error}
          </div>
        )}

        {/* Edge-to-Edge Board Stage */}
        <div className="w-full h-[64vh] min-h-[500px] lg:h-full lg:w-full">
          <GameBoard
            gameId={game.id}
            tileMap={tileMap}
            displayPlayers={displayPlayers}
            humanPlayer={humanPlayer}
            focusedPlayerId={focusedPlayerId}
            thinkingPlayerId={activeThinkingPlayerId}
            canMove={canMove}
            isBusy={isBusy}
            isFreshMatch={game.current_round === 1 && !hasMoved}
            replenishedTileKeys={replenishedTileKeys}
            eventFlashTile={eventFlashTile}
            onSelectTile={stableOnSelectTile}
          />
        </div>

        {game.status === 'abandoned' && (
          <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md">
            <div className="halftone-panel backdrop-blur-sm border-2 halftone-border border-crimson/65 px-4 py-3 flex items-center justify-between gap-3 shadow-xl">
              <div className="text-xs">
                <p className="font-dots text-[10px] font-bold uppercase tracking-[0.16em] text-crimson">
                  Match Abandoned
                </p>
                <p className="text-cream/90 mt-0.5">
                  This match has been closed and can no longer be played.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReturnToLobby}
                className="halftone-btn shrink-0 px-3 py-2 bg-primary border border-brass text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors cursor-pointer"
              >
                Return to Hub
              </button>
            </div>
          </div>
        )}

        {/* Unified Bottom-Center Turn Control Dock */}
        {game.status === 'active' &&
          isMyTurn &&
          hasMoved &&
          !isBusy &&
          !showLessonModal && (
            <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-2xl">
              <div className="animate-cta-pop halftone-panel backdrop-blur-sm border-2 halftone-border border-emerald-accent shadow-[0_0_28px_rgba(76,214,160,0.38)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-dots text-[10px] font-bold uppercase tracking-[0.18em] text-brass">
                      Turn Control
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 border bg-emerald-deep/30 text-emerald-accent border-emerald-accent/45">
                      Step 2 · Ready to Settle
                    </span>
                  </div>
                  <p className="text-xs text-cream/90 flex items-start gap-1.5">
                    <CheckCircle2
                      className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-accent"
                      aria-hidden="true"
                    />
                    <span>
                      {lastAction && lastAction.event === null ? (
                        <>
                          Safe transit in{' '}
                          <strong>
                            {DISTRICT_METADATA[lastAction.district].name}
                          </strong>{' '}
                          — no financial event triggered. Click{' '}
                          <strong>End Turn</strong> to collect income and settle.
                        </>
                      ) : lastAction?.event ? (
                        <>
                          Resolved{' '}
                          <strong>
                            {getEventPreview(lastAction.event.event_type)
                              ?.title ?? 'District Event'}
                          </strong>{' '}
                          in{' '}
                          <strong>
                            {DISTRICT_METADATA[lastAction.district].name}
                          </strong>{' '}
                          — click <strong>End Turn</strong> to collect income and
                          settle.
                        </>
                      ) : (
                        <>
                          Click <strong>End Turn</strong> to collect income and
                          settle.
                        </>
                      )}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {lastAction?.event && (
                    <button
                      type="button"
                      onClick={() => setShowLessonModal(true)}
                      className="px-3 py-2 border border-brass text-brass text-xs font-semibold uppercase tracking-wider hover:bg-brass/15 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      View Last Lesson
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleEndTurn()}
                    className="px-5 py-2 bg-emerald-deep text-on-primary border border-emerald-accent text-xs font-bold uppercase tracking-wider hover:bg-emerald-accent hover:text-on-primary transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    End Turn
                    <Forward className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}

        {game.status === 'active' &&
          isMyTurn &&
          !hasMoved &&
          !isBusy &&
          !showLessonModal && (
            <div className="hidden lg:block fixed bottom-12 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <div className="halftone-panel backdrop-blur-xs border halftone-border border-cream/30 px-3.5 py-1.5 flex items-center gap-2.5 text-xs shadow-lg">
                <span className="font-dots text-[10px] font-bold uppercase tracking-[0.18em] text-brass">
                  Turn Control
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 border bg-canvas text-cream border-cream/20">
                  Step 1 · Select Tile (1 Step)
                </span>
                <span className="text-muted text-[11px]">
                  Click any highlighted adjacent tile on the board to move.
                </span>
              </div>
            </div>
          )}

        {game.status === 'active' &&
          isBusy &&
          !showLessonModal &&
          !stageBanner && (
            <div className="hidden lg:block fixed bottom-12 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <div className="halftone-panel backdrop-blur-xs border halftone-border border-brass/50 px-3.5 py-1.5 flex items-center gap-2.5 text-[11px] font-dots font-bold uppercase tracking-[0.16em] text-brass shadow-lg">
                <span>Turn Control</span>
                <span className="px-2 py-0.5 border border-brass/35 bg-brass/15">
                  {botThinkingPlayerId !== null
                    ? 'Rival Thinking…'
                    : 'Settling Turn…'}
                </span>
              </div>
            </div>
          )}

        {/* Desktop Left Floating HUD Rail: Personal Balance Sheet + Opponents Recap */}
        <div className="hidden lg:flex pointer-events-none absolute top-3 left-3 bottom-16 z-20 w-76 xl:w-84 flex-col gap-3">
          <div className="pointer-events-auto">
            <PersonalBalanceCard humanPlayer={humanPlayer} tileMap={tileMap} />
          </div>
          <div className="pointer-events-auto">
            <OpponentsRecapCard botRecaps={botRecaps} />
          </div>
        </div>

        {/* Desktop Right Floating HUD Rail: Table Ledger */}
        <div className="hidden lg:flex pointer-events-none absolute top-3 right-3 z-20 w-80 xl:w-[22rem] flex-col gap-3">
          <div className="pointer-events-auto">
            <TableLedgerCard game={game} activePlayer={activePlayer} />
          </div>
        </div>

        {/* Mobile / Tablet Stacked HUD */}
        <div className="lg:hidden px-4 py-4">
          <BalanceSheetHud
            game={game}
            humanPlayer={humanPlayer}
            tileMap={tileMap}
            hasMoved={hasMoved}
            isBusy={isBusy}
            lastAction={lastAction}
            botRecaps={botRecaps}
            onEndTurn={() => void handleEndTurn()}
            onOpenLastLesson={() => setShowLessonModal(true)}
          />
        </div>
      </main>

      {showLessonModal && lastAction?.event && (
        <ExplanationPanelModal
          event={lastAction.event}
          district={lastAction.district}
          isAdvancing={isBusy}
          onEndTurn={() => void handleEndTurn()}
          onInspectBoard={() => setShowLessonModal(false)}
        />
      )}

      {game.status === 'completed' && showSummaryModal && (
        <MatchSummaryModal
          game={game}
          onInspectBoard={() => setShowSummaryModal(false)}
          onReturnToLobby={handleReturnToLobby}
        />
      )}

      {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}

      {(mustRunTutorial || replayInteractiveTour) && (
        <Suspense fallback={null}>
          <InteractiveTutorialOverlay
            mandatory={mustRunTutorial}
            onComplete={async () => {
              if (mustRunTutorial) {
                await markTutorialSeen();
              }
              setReplayInteractiveTour(false);
            }}
            onExit={
              mustRunTutorial ? undefined : () => setReplayInteractiveTour(false)
            }
          />
        </Suspense>
      )}

      <StageBanner banner={stageBanner} />

      {showQuitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quit-confirm-title"
          className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md halftone-surface border-2 halftone-border border-crimson/70 shadow-2xl p-6 text-cream">
            <p className="font-dots text-[11px] font-bold uppercase tracking-[0.2em] text-crimson mb-1">
              Abandon Match #{game.id}
            </p>
            <h2
              id="quit-confirm-title"
              className="text-xl font-bold text-cream mb-2"
            >
              Quit this match?
            </h2>
            <p className="text-xs sm:text-sm text-muted leading-relaxed mb-5">
              Abandoning ends the match immediately and awards{' '}
              <strong className="text-cream">0 Wallet tokens</strong>. Completed
              matches award +100 participation tokens or +500 for winning.
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isQuitting}
                onClick={() => setShowQuitConfirm(false)}
                className="halftone-btn px-4 py-2 border halftone-border border-cream/25 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-brass transition-colors cursor-pointer"
              >
                Keep Playing
              </button>
              <button
                type="button"
                disabled={isQuitting}
                onClick={() => void handleConfirmQuit()}
                className="halftone-btn px-4 py-2 bg-crimson text-on-primary text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
              >
                {isQuitting ? 'Quitting…' : 'Confirm Quit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
