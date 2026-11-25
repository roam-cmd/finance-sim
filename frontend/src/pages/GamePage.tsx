import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Flag, HelpCircle, RefreshCw } from 'lucide-react';
import { ApiError } from '../api/client';
import { gameApi } from '../api/endpoints';
import { BalanceSheetHud } from '../components/game/BalanceSheetHud';
import { ExplanationPanelModal } from '../components/game/ExplanationPanelModal';
import { GameBoard } from '../components/game/GameBoard';
import { MatchSummaryModal } from '../components/game/MatchSummaryModal';
import { ThemeToggle } from '../components/ThemeToggle';
import { TutorialModal } from '../components/TutorialModal';
import { useAuth } from '../context/useAuth';
import type {
  GameSessionResponse,
  Player,
  PlayerActionResponse,
} from '../types/game';
import {
  buildTileMap,
  computeBotRecaps,
  type BotMoveRecap,
} from '../utils/gameLogic';
import {
  clearLastGameId,
  getHasSeenTutorial,
  setLastGameId,
} from '../utils/storage';

interface LocationState {
  initialGame?: GameSessionResponse;
}

export function GamePage() {
  const { id } = useParams<{ id: string }>();
  const gameId = Number.parseInt(id ?? '', 10);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const initialState = (location.state as LocationState | null)?.initialGame;

  const [game, setGame] = useState<GameSessionResponse | null>(() =>
    initialState && initialState.id === gameId ? initialState : null,
  );
  const [displayPlayers, setDisplayPlayers] = useState<Player[]>(() =>
    initialState && initialState.id === gameId ? initialState.players : [],
  );
  const [loading, setLoading] = useState<boolean>(
    !(initialState && initialState.id === gameId),
  );
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<PlayerActionResponse | null>(
    null,
  );
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(true);
  const [showTutorial, setShowTutorial] = useState(
    () => !user?.has_seen_tutorial && !getHasSeenTutorial(),
  );
  const [botRecaps, setBotRecaps] = useState<BotMoveRecap[]>([]);

  const animTimersRef = useRef<number[]>([]);

  const clearAnimTimers = useCallback(() => {
    for (const timer of animTimersRef.current) {
      window.clearTimeout(timer);
    }
    animTimersRef.current = [];
  }, []);

  useEffect(() => clearAnimTimers, [clearAnimTimers]);

  const fetchGame = useCallback(async () => {
    if (!Number.isFinite(gameId) || gameId <= 0) {
      setError('Invalid match ID.');
      setLoading(false);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const data = await gameApi.getGame(gameId);
      setGame(data);
      setDisplayPlayers(data.players);
      if (data.status === 'active') {
        setLastGameId(data.id);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Unable to load match state.');
      }
    } finally {
      setLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    if (initialState && initialState.id === gameId) {
      setLastGameId(initialState.id);
      return;
    }
    void fetchGame();
  }, [fetchGame, gameId, initialState]);

  const tileMap = useMemo(
    () => (game ? buildTileMap(game.board) : new Map()),
    [game],
  );

  const humanPlayer = useMemo(() => {
    if (!game) return null;
    return game.players.find((p) => p.account_id !== null) ?? null;
  }, [game]);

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

  async function handleSelectTile(x: number, y: number) {
    if (!game || !canMove) return;

    setError(null);
    setIsBusy(true);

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
      setLastAction(res);
      setBotRecaps([]);

      if (res.event !== null) {
        setShowLessonModal(true);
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
      setIsBusy(false);
    }
  }

  async function handleEndTurn() {
    if (!game || isBusy) return;

    setError(null);
    setIsBusy(true);
    clearAnimTimers();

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

      if (nextGame.status === 'completed') {
        setShowSummaryModal(true);
        clearLastGameId();
      }

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;

      const botsToAnimate = recaps.filter(
        (r) => r.fromX !== r.toX || r.fromY !== r.toY,
      );

      if (prefersReducedMotion || botsToAnimate.length === 0) {
        setDisplayPlayers(nextGame.players);
        setIsBusy(false);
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

      botsToAnimate.forEach((recap, idx) => {
        const timer = window.setTimeout(() => {
          const settledBot = nextById.get(recap.playerId);
          if (settledBot) {
            setDisplayPlayers((curr) =>
              curr.map((p) => (p.id === recap.playerId ? settledBot : p)),
            );
          }
          if (idx === botsToAnimate.length - 1) {
            setDisplayPlayers(nextGame.players);
            setIsBusy(false);
          }
        }, (idx + 1) * 400);
        animTimersRef.current.push(timer);
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Could not advance turn. Please try again.');
      }
      setIsBusy(false);
    }
  }

  function handleReturnToLobby() {
    clearLastGameId();
    navigate('/lobby');
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-canvas bg-halftone-grain text-cream flex items-center justify-center p-6">
        <div className="bg-surface border-2 border-brass/40 px-8 py-6 text-center shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass mb-2">
            Match #{id} · Assay Coin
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
    <div className="min-h-screen bg-canvas bg-halftone-grain text-cream">
      {/* Header */}
      <header className="border-b-2 halftone-border border-cream/25 halftone-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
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
                Match #{game.id} · Assay Coin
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
              onClick={() => setShowTutorial(true)}
              aria-label="Open How to Play tutorial"
              className="px-2.5 py-1.5 border border-cream/20 bg-surface-raised text-xs font-semibold text-cream hover:border-brass hover:text-brass transition-colors flex items-center gap-1 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Tutorial</span>
            </button>

            {/* Placeholder until POST /games/{id}/quit is implemented on backend */}
            <button
              type="button"
              disabled
              title="Quit Match — backend endpoint coming soon"
              aria-label="Quit Match (coming soon)"
              className="px-2.5 py-1.5 border border-crimson/35 bg-surface text-xs font-semibold text-crimson/60 cursor-not-allowed flex items-center gap-1"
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

      {/* Main Spread */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
        {error && (
          <div
            role="alert"
            className="mb-4 border border-crimson/60 bg-crimson/15 px-4 py-2.5 text-xs font-medium text-crimson"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <GameBoard
              tileMap={tileMap}
              displayPlayers={displayPlayers}
              humanPlayer={humanPlayer}
              canMove={canMove}
              isBusy={isBusy}
              onSelectTile={(x, y) => void handleSelectTile(x, y)}
            />
          </div>

          <div className="lg:col-span-5">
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
    </div>
  );
}
