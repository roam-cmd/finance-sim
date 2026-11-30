import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Coins,
  HelpCircle,
  Lock,
  LogOut,
  Play,
  PlayCircle,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { authApi, gameApi, storeApi, walletApi } from '../api/endpoints';
import { NineWardsLogo } from '../components/NineWardsLogo';
import { PersonaPawnSvg } from '../components/PersonaPawnSvg';
import { ThemeToggle } from '../components/ThemeToggle';
import { TutorialModal } from '../components/TutorialModal';

const InteractiveTutorialOverlay = lazy(() =>
  import('../components/game/InteractiveTutorialOverlay').then((m) => ({
    default: m.InteractiveTutorialOverlay,
  })),
);
import { PERSONA_METADATA } from '../constants/gameData';
import { useAuth } from '../context/useAuth';
import type { PersonaType } from '../types/game';
import type { StoreItemResponse } from '../types/store';
import { formatCurrency } from '../utils/format';
import {
  clearLastGameId,
  getLastGameId,
  setLastGameId,
} from '../utils/storage';

type HubTab = 'play' | 'personas' | 'store';

const PERSONA_ORDER: PersonaType[] = [
  'fresh_graduate',
  'freelancer',
  'family',
  'debt_survivor',
];

export function LobbyPage() {
  const { user, logout, markTutorialSeen } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<HubTab>('play');
  const [showTutorial, setShowTutorial] = useState(false);
  const [replayInteractiveTour, setReplayInteractiveTour] = useState(false);
  const mustRunTutorial = user !== null && !user.has_seen_tutorial;
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileOpen) return;
    function handlePointerDown(e: globalThis.MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  const [ownedPersonas, setOwnedPersonas] = useState<PersonaType[]>([
    'fresh_graduate',
  ]);
  const [personasLoading, setPersonasLoading] = useState(true);
  const [selectedPersona, setSelectedPersona] =
    useState<PersonaType>('fresh_graduate');
  const [totalPlayers, setTotalPlayers] = useState<number>(2);
  const [lastGameId, setLastGameIdState] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [storeItems, setStoreItems] = useState<StoreItemResponse[]>([]);
  const [storeLoading, setStoreLoading] = useState(true);
  const [purchasingPersona, setPurchasingPersona] =
    useState<PersonaType | null>(null);
  const [storeMessage, setStoreMessage] = useState<string | null>(null);
  const [storeError, setStoreError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    authApi
      .getOwnedPersonas()
      .then((res) => {
        if (!active) return;
        const owned =
          res.personas.length > 0
            ? res.personas
            : (['fresh_graduate'] as PersonaType[]);
        setOwnedPersonas(owned);
        if (!owned.includes(selectedPersona)) {
          setSelectedPersona(owned[0]);
        }
      })
      .catch(() => {
        if (active) {
          setOwnedPersonas(['fresh_graduate']);
        }
      })
      .finally(() => {
        if (active) setPersonasLoading(false);
      });

    storeApi
      .getCatalog()
      .then((catalog) => {
        if (!active) return;
        setWalletBalance(catalog.balance);
        setStoreItems(catalog.items);
      })
      .catch(() => {
        walletApi
          .getMyWallet()
          .then((w) => {
            if (active) setWalletBalance(w.balance);
          })
          .catch(() => {
            // Wallet endpoint optional if unavailable
          });
      })
      .finally(() => {
        if (active) setStoreLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const accountId = user?.id ?? null;
    if (accountId === null) {
      setLastGameIdState(null);
      return;
    }

    const candidateId = getLastGameId(accountId);
    if (candidateId === null) {
      setLastGameIdState(null);
      return;
    }

    let active = true;
    gameApi
      .getGame(candidateId)
      .then((game) => {
        if (!active) return;
        const isParticipant = game.players.some(
          (p) => p.account_id === accountId,
        );
        if (game.status === 'active' && isParticipant) {
          setLastGameIdState(game.id);
        } else {
          clearLastGameId(accountId);
          setLastGameIdState(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
          clearLastGameId(accountId);
        }
        setLastGameIdState(null);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  async function handlePurchasePersona(persona: PersonaType) {
    setStoreError(null);
    setStoreMessage(null);
    setPurchasingPersona(persona);

    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `store-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    try {
      const res = await storeApi.purchasePersona(
        { persona_to_buy: persona },
        idempotencyKey,
      );
      setWalletBalance(res.new_balance);
      setStoreItems((prev) =>
        prev.map((item) =>
          item.persona === res.bought_persona ? { ...item, owned: true } : item,
        ),
      );
      setOwnedPersonas((prev) =>
        prev.includes(res.bought_persona) ? prev : [...prev, res.bought_persona],
      );
      setStoreMessage(
        `${PERSONA_METADATA[res.bought_persona].name} unlocked for ${formatCurrency(res.amount)}!`,
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setStoreError(err.detail);
      } else {
        setStoreError('Purchase failed. Please try again.');
      }
    } finally {
      setPurchasingPersona(null);
    }
  }

  async function handleStartMatch() {
    setError(null);
    setStarting(true);

    try {
      const game = await gameApi.createGame({
        persona: selectedPersona,
        total_players: totalPlayers,
      });
      if (user) {
        setLastGameId(user.id, game.id);
      }
      navigate(`/game/${game.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setError(
            'You have not unlocked this persona yet. Select an unlocked persona to start.',
          );
        } else {
          setError(err.detail);
        }
      } else {
        setError('Could not start the match. Please try again.');
      }
    } finally {
      setStarting(false);
    }
  }

  function handleClearLastGame() {
    clearLastGameId(user?.id);
    setLastGameIdState(null);
  }

  async function handleSignOut() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-canvas bg-halftone-grain text-cream">
      {/* Masthead & Hub Navigation */}
      <header className="border-b-2 halftone-border border-cream/25 halftone-header">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-cream hover:text-brass transition-colors"
          >
            <NineWardsLogo className="w-7 h-7 shrink-0" />
            <div>
              <p className="font-dots text-[10px] font-bold uppercase tracking-[0.2em] text-brass">
                Player Hub · 9×9 Urban Ledger
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-cream">
                Nine Wards
              </h1>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {walletBalance !== null && (
              <div
                title="Persistent Wallet Balance (Outer Loop)"
                className="px-2.5 py-1.5 border halftone-border border-brass/50 bg-canvas/80 flex items-center gap-1.5 text-xs"
              >
                <Coins className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                <span className="money font-bold text-cream">
                  {formatCurrency(walletBalance)}
                </span>
              </div>
            )}

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setReplayInteractiveTour(true)}
              className="halftone-btn px-3 py-2 border halftone-border border-brass/50 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-brass hover:bg-brass/15 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Play Tour
            </button>

            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              className="halftone-btn px-3 py-2 border halftone-border border-cream/25 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-brass hover:text-brass transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              How to Play
            </button>

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((v) => !v)}
                className="halftone-btn px-2.5 py-1.5 border halftone-border border-cream/25 bg-surface-raised hover:border-brass transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span className="font-dots w-6 h-6 flex items-center justify-center bg-primary border border-brass/60 text-xs font-bold text-on-primary uppercase">
                  {(user?.username?.[0] ?? 'P').toUpperCase()}
                </span>
                <span className="text-xs font-semibold text-cream max-w-[120px] truncate">
                  {user?.username ?? 'Player'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-muted transition-transform ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-56 halftone-surface border-2 halftone-border border-brass/60 shadow-2xl z-30 p-3 space-y-2.5"
                >
                  <div className="border-b halftone-border border-cream/20 pb-2">
                    <p className="font-dots text-[10px] font-bold uppercase tracking-wider text-brass">
                      Signed In
                    </p>
                    <p className="text-xs font-semibold text-cream truncate mt-0.5">
                      {user?.username ?? 'Player'}
                    </p>
                    {user?.email && (
                      <p className="text-[11px] text-muted truncate">
                        {user.email}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      void handleSignOut();
                    }}
                    className="halftone-btn w-full px-3 py-2 border halftone-border border-crimson/40 bg-canvas/70 text-xs font-semibold uppercase tracking-wider text-crimson hover:bg-crimson/15 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3-Tab Sub-Navigation */}
        <nav
          aria-label="Player Hub sections"
          className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center gap-1 border-t border-cream/10"
        >
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'play'
                ? 'border-brass text-brass'
                : 'border-transparent text-muted hover:text-cream'
            }`}
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Play Match
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('personas')}
            className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'personas'
                ? 'border-brass text-brass'
                : 'border-transparent text-muted hover:text-cream'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Personas &amp; Cosmetics
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'store'
                ? 'border-brass text-brass'
                : 'border-transparent text-muted hover:text-cream'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            Store
          </button>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* TAB 1: PLAY MATCH */}
        {activeTab === 'play' && (
          <div className="space-y-6">
            {lastGameId !== null && (
              <section
                aria-label="Resume Active Match"
                className="bg-surface border-2 border-brass/70 px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-md"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
                    Match In Progress
                  </p>
                  <p className="font-serif text-lg font-semibold text-cream">
                    Saved Ledger Found — Match #{lastGameId}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleClearLastGame}
                    className="px-3 py-2 border border-cream/20 text-xs font-medium text-muted hover:text-cream hover:border-cream/40 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/game/${lastGameId}`)}
                    className="px-4 py-2 bg-primary text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    Resume Match #{lastGameId}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </section>
            )}

            <section className="bg-surface border border-cream/20 p-6 shadow-md space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-cream/15 pb-3">
                <div>
                  <h2 className="text-xl font-semibold text-cream">
                    Launch a New Match
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Select from your unlocked personas and choose table size.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('personas')}
                  className="text-xs font-semibold text-brass hover:text-brass-light cursor-pointer"
                >
                  Inspect All Personas →
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="border border-crimson/60 bg-crimson/15 px-3.5 py-2.5 text-xs font-medium text-crimson"
                >
                  {error}
                </div>
              )}

              {/* Quick Persona Picker */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Active Persona
                  </span>
                  {personasLoading && (
                    <span className="text-[11px] text-muted">
                      Checking unlocks…
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PERSONA_ORDER.map((personaId) => {
                    const meta = PERSONA_METADATA[personaId];
                    const isOwned = ownedPersonas.includes(personaId);
                    const isSelected = selectedPersona === personaId;

                    return (
                      <button
                        key={personaId}
                        type="button"
                        disabled={!isOwned}
                        onClick={() => {
                          if (isOwned) {
                            setSelectedPersona(personaId);
                            setError(null);
                          }
                        }}
                        className={`text-left border p-3.5 transition-colors flex items-center justify-between gap-3 ${
                          !isOwned
                            ? 'bg-canvas/40 border-cream/10 opacity-55 cursor-not-allowed'
                            : isSelected
                              ? 'bg-surface-raised border-emerald-accent cursor-pointer'
                              : 'bg-canvas/70 border-cream/15 hover:border-cream/40 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <PersonaPawnSvg
                            persona={personaId}
                            className="w-7 h-8 shrink-0"
                          />
                          <div>
                            <p className="text-sm font-semibold text-cream">
                              {meta.name}
                            </p>
                            <p className="money text-[11px] text-muted">
                              {formatCurrency(meta.startingCash)} ·{' '}
                              {meta.incomeLabel}
                            </p>
                          </div>
                        </div>

                        {isOwned ? (
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              isSelected
                                ? 'text-emerald-accent'
                                : 'text-cream/25'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <Lock
                            className="w-4 h-4 text-muted shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Table Size & Start CTA */}
              <div className="pt-4 border-t border-cream/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-cream flex items-center gap-2">
                    <Users
                      className="w-4 h-4 text-brass"
                      aria-hidden="true"
                    />
                    Table Size
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    1 You ({PERSONA_METADATA[selectedPersona].name}) +{' '}
                    {totalPlayers - 1} AI{' '}
                    {totalPlayers - 1 === 1 ? 'Rival' : 'Rivals'} · 20 Rounds
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="group"
                    aria-label="Total players"
                    className="inline-flex border border-cream/20 bg-canvas p-1"
                  >
                    {[2, 3, 4].map((count) => (
                      <button
                        key={count}
                        type="button"
                        aria-pressed={totalPlayers === count}
                        onClick={() => setTotalPlayers(count)}
                        className={`money px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          totalPlayers === count
                            ? 'bg-primary text-on-primary'
                            : 'text-muted hover:text-cream'
                        }`}
                      >
                        {count} Players
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={starting}
                    onClick={handleStartMatch}
                    className="halftone-btn px-6 py-3 bg-primary border border-primary-hover text-on-primary text-sm font-semibold tracking-wide hover:bg-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {starting ? 'Seeding Board…' : 'Start Match'}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: PERSONAS & COSMETICS */}
        {activeTab === 'personas' && (
          <div className="space-y-8">
            <section aria-labelledby="personas-catalog-heading">
              <div className="border-b border-cream/15 pb-3 mb-5">
                <h2
                  id="personas-catalog-heading"
                  className="text-xl font-semibold text-cream"
                >
                  Financial Personas
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Full starting balance sheets and passive abilities across all
                  4 archetypes.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PERSONA_ORDER.map((personaId) => {
                  const meta = PERSONA_METADATA[personaId];
                  const isOwned = ownedPersonas.includes(personaId);

                  return (
                    <article
                      key={personaId}
                      className={`border p-5 flex flex-col justify-between gap-4 ${
                        isOwned
                          ? 'bg-surface border-emerald-accent/50'
                          : 'bg-surface/60 border-cream/15 opacity-80'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-canvas border border-cream/15">
                              <PersonaPawnSvg persona={personaId} />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-cream">
                                {meta.name}
                              </h3>
                              <p className="text-xs text-muted">
                                {meta.tagline}
                              </p>
                            </div>
                          </div>

                          {isOwned ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-emerald-deep/30 text-emerald-accent border border-emerald-accent/40">
                              <CheckCircle2
                                className="w-3 h-3"
                                aria-hidden="true"
                              />
                              Owned
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-canvas text-muted border border-cream/20">
                              <Lock className="w-3 h-3" aria-hidden="true" />
                              Locked
                            </span>
                          )}
                        </div>

                        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-y border-cream/10 py-3 my-3 text-xs">
                          <div>
                            <dt className="text-[10px] uppercase tracking-wider text-muted">
                              Cash
                            </dt>
                            <dd className="money font-semibold text-emerald-accent mt-0.5">
                              {formatCurrency(meta.startingCash)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] uppercase tracking-wider text-muted">
                              Debt
                            </dt>
                            <dd className="money font-semibold text-crimson mt-0.5">
                              {formatCurrency(meta.startingDebt)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] uppercase tracking-wider text-muted">
                              Net Worth
                            </dt>
                            <dd className="money font-semibold text-cream mt-0.5">
                              {formatCurrency(meta.startingNetWorth)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] uppercase tracking-wider text-muted">
                              Income
                            </dt>
                            <dd className="money font-semibold text-cream mt-0.5">
                              {meta.incomeLabel}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="bg-canvas/70 border border-cream/10 px-3 py-2 text-xs">
                        <span className="font-semibold uppercase tracking-wider text-brass mr-1.5">
                          Passive · {meta.passiveTitle}:
                        </span>
                        <span className="text-cream/85">
                          {meta.passiveDescription}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Cosmetics Preview Section */}
            <section
              aria-labelledby="cosmetics-heading"
              className="bg-surface border border-cream/15 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/15 pb-3 mb-4">
                <div>
                  <h2
                    id="cosmetics-heading"
                    className="text-lg font-semibold text-cream"
                  >
                    Pawn Cosmetics &amp; Board Finishes
                  </h2>
                  <p className="text-xs text-muted">
                    Customize your tabletop token finish across future Outer
                    Loop updates.
                  </p>
                </div>
                <span className="money text-[11px] text-brass border border-brass/40 px-2 py-0.5">
                  1 / 3 EQUIPPED
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="border border-emerald-accent/50 bg-surface-raised p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-accent mb-1">
                    Equipped · Default
                  </p>
                  <p className="font-serif text-base font-semibold text-cream">
                    Archival Brass &amp; Enamel
                  </p>
                  <p className="text-muted mt-1">
                    Standard sculpted crest tokens for every persona.
                  </p>
                </div>

                <div className="border border-cream/10 bg-canvas/50 p-4 opacity-65">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted mb-1">
                    Coming Soon
                  </p>
                  <p className="font-serif text-base font-semibold text-cream">
                    Halftone Press Foil
                  </p>
                  <p className="text-muted mt-1">
                    Dot-matrix monochrome token finish with gold rim.
                  </p>
                </div>

                <div className="border border-cream/10 bg-canvas/50 p-4 opacity-65">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted mb-1">
                    Coming Soon
                  </p>
                  <p className="font-serif text-base font-semibold text-cream">
                    Reserve Emerald Seal
                  </p>
                  <p className="text-muted mt-1">
                    Deep translucent emerald pawn finish.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: LIVE EXCHANGE STORE */}
        {activeTab === 'store' && (
          <section
            aria-labelledby="store-heading"
            className="halftone-surface border-2 halftone-border border-cream/25 p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b halftone-border border-cream/20 pb-4">
              <div>
                <p className="font-dots text-[11px] font-bold uppercase tracking-[0.2em] text-brass">
                  Outer Loop · Persona Unlocks
                </p>
                <h2
                  id="store-heading"
                  className="text-2xl font-bold text-cream mt-1"
                >
                  Nine Wards Exchange
                </h2>
                <p className="text-xs sm:text-sm text-muted mt-1 max-w-xl">
                  Spend match winnings from your persistent Wallet (+500 per
                  win, +100 per completed match) to unlock new Financial
                  Personas.
                </p>
              </div>
              <div className="px-3.5 py-2 border halftone-border border-brass/55 bg-canvas/80 text-right">
                <p className="font-dots text-[10px] font-bold uppercase tracking-wider text-brass">
                  Wallet Balance
                </p>
                <p className="money text-base font-bold text-cream mt-0.5">
                  {walletBalance !== null
                    ? formatCurrency(walletBalance)
                    : storeLoading
                      ? 'Loading…'
                      : '—'}
                </p>
              </div>
            </div>

            {storeMessage && (
              <div
                role="status"
                className="border halftone-border border-emerald-accent/60 bg-emerald-deep/20 px-4 py-2.5 text-xs font-medium text-emerald-accent flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{storeMessage}</span>
              </div>
            )}

            {storeError && (
              <div
                role="alert"
                className="border halftone-border border-crimson/60 bg-crimson/15 px-4 py-2.5 text-xs font-medium text-crimson"
              >
                {storeError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(storeItems.length > 0
                ? storeItems
                : (['freelancer', 'family', 'debt_survivor'] as PersonaType[]).map(
                    (personaId) => ({
                      persona: personaId,
                      price:
                        personaId === 'freelancer'
                          ? 2500
                          : personaId === 'debt_survivor'
                            ? 3000
                            : 4000,
                      owned: ownedPersonas.includes(personaId),
                    }),
                  )
              ).map((item) => {
                const meta = PERSONA_METADATA[item.persona];
                const isOwned =
                  item.owned || ownedPersonas.includes(item.persona);
                const canAfford =
                  walletBalance !== null && walletBalance >= item.price;
                const isBuyingThis = purchasingPersona === item.persona;

                return (
                  <div
                    key={item.persona}
                    className="border-2 halftone-border border-cream/20 bg-canvas/75 p-4 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <PersonaPawnSvg
                            persona={item.persona}
                            className="w-8 h-9 shrink-0"
                          />
                          <div>
                            <p className="font-dots text-base font-bold text-cream">
                              {meta.name}
                            </p>
                            <p className="text-[11px] text-brass font-semibold">
                              {meta.passiveTitle}
                            </p>
                          </div>
                        </div>
                        <span className="money text-xs font-bold px-2 py-0.5 border halftone-border border-brass/50 bg-surface text-brass">
                          {formatCurrency(item.price)}
                        </span>
                      </div>

                      <p className="text-xs text-muted leading-relaxed">
                        {meta.passiveDescription}
                      </p>
                    </div>

                    {isOwned ? (
                      <div className="w-full py-2 border halftone-border border-emerald-accent/50 bg-emerald-deep/20 text-xs font-semibold uppercase tracking-wider text-emerald-accent flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Unlocked
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          purchasingPersona !== null ||
                          storeLoading ||
                          !canAfford
                        }
                        onClick={() => void handlePurchasePersona(item.persona)}
                        className="halftone-btn w-full py-2.5 px-3 bg-primary border border-primary-hover text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isBuyingThis
                          ? 'Unlocking…'
                          : !canAfford && walletBalance !== null
                            ? `Need ${formatCurrency(item.price - walletBalance)} More`
                            : `Unlock · ${formatCurrency(item.price)}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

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
    </div>
  );
}
