import { memo, useMemo } from 'react';
import { BookOpen, CheckCircle2, Coins, Forward } from 'lucide-react';
import {
  DISTRICT_METADATA,
  FINANCIAL_TERM_TOOLTIPS,
  PERSONA_METADATA,
} from '../../constants/gameData';
import type {
  GameSessionResponse,
  Player,
  PlayerActionResponse,
  Tile,
} from '../../types/game';
import { formatCurrency, formatSignedCurrency } from '../../utils/format';
import type { BotMoveRecap } from '../../utils/gameLogic';
import { PersonaPawnSvg } from '../PersonaPawnSvg';
import { TermTooltip } from '../TermTooltip';

interface PersonalBalanceCardProps {
  humanPlayer: Player | null;
  tileMap: Map<string, Tile>;
}

export const PersonalBalanceCard = memo(function PersonalBalanceCard({
  humanPlayer,
  tileMap,
}: PersonalBalanceCardProps) {
  if (!humanPlayer) return null;
  const humanMeta = PERSONA_METADATA[humanPlayer.persona];
  const currentTile = tileMap.get(`${humanPlayer.x},${humanPlayer.y}`);

  return (
    <section className="halftone-panel backdrop-blur-xs border-2 halftone-border border-cream/30 p-4 shadow-xl">
      <div className="flex items-center justify-between gap-2.5 border-b halftone-border border-cream/20 pb-2.5 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1 bg-canvas border halftone-border border-cream/20 shrink-0">
            <PersonaPawnSvg
              persona={humanPlayer.persona}
              className="w-7 h-8"
            />
          </div>
          <div className="min-w-0">
            <p className="font-dots text-[9px] font-bold uppercase tracking-[0.18em] text-brass">
              Personal Balance Sheet
            </p>
            <h2 className="text-base font-bold text-cream truncate">
              You · {humanMeta.name}
            </h2>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className="money block text-xs font-semibold text-cream">
            ({humanPlayer.x}, {humanPlayer.y})
          </span>
          <span className="text-[11px] text-muted">
            {currentTile ? DISTRICT_METADATA[currentTile.district].name : ''}
          </span>
        </div>
      </div>

      <dl className="space-y-2 text-xs sm:text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <dt className="text-muted">
            Liquid Cash (Assets)
            <TermTooltip
              label={FINANCIAL_TERM_TOOLTIPS.cash.label}
              explanation={FINANCIAL_TERM_TOOLTIPS.cash.explanation}
            />
          </dt>
          <dd className="money font-semibold text-emerald-accent">
            {formatCurrency(humanPlayer.cash)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <dt className="text-muted">
            Total Debt (Liabilities)
            <TermTooltip
              label={FINANCIAL_TERM_TOOLTIPS.debt.label}
              explanation={FINANCIAL_TERM_TOOLTIPS.debt.explanation}
            />
          </dt>
          <dd className="money font-semibold text-crimson">
            {formatCurrency(humanPlayer.debt)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-2 pt-2 border-t-2 border-double border-cream/25">
          <dt className="font-semibold text-cream">
            Net Worth
            <TermTooltip
              label={FINANCIAL_TERM_TOOLTIPS.netWorth.label}
              explanation={FINANCIAL_TERM_TOOLTIPS.netWorth.explanation}
            />
          </dt>
          <dd
            className={`money font-bold ${
              humanPlayer.net_worth >= 0
                ? 'text-emerald-accent'
                : 'text-crimson'
            }`}
          >
            {formatCurrency(humanPlayer.net_worth)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-2 pt-1.5 border-t border-cream/10 text-xs">
          <dt className="text-muted">
            Turn Income + Bonus
            <TermTooltip
              label={FINANCIAL_TERM_TOOLTIPS.income.label}
              explanation={FINANCIAL_TERM_TOOLTIPS.income.explanation}
            />
          </dt>
          <dd className="money font-medium text-cream text-right">
            {humanMeta.incomeLabel}
            {humanPlayer.income_bonus > 0 && (
              <span className="text-brass font-semibold ml-1.5">
                (+{formatCurrency(humanPlayer.income_bonus)})
              </span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
});

interface TurnControlCardProps {
  game: GameSessionResponse;
  isMyTurn: boolean;
  hasMoved: boolean;
  isBusy: boolean;
  lastAction: PlayerActionResponse | null;
  onEndTurn: () => void;
  onOpenLastLesson: () => void;
}

export const TurnControlCard = memo(function TurnControlCard({
  game,
  isMyTurn,
  hasMoved,
  isBusy,
  lastAction,
  onEndTurn,
  onOpenLastLesson,
}: TurnControlCardProps) {
  return (
    <section className="halftone-panel backdrop-blur-xs border-2 halftone-border border-cream/30 p-4 shadow-xl space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-dots text-[11px] font-bold uppercase tracking-[0.18em] text-brass">
          Turn Control
        </span>
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 border ${
            game.status !== 'active'
              ? 'bg-canvas text-muted border-cream/20'
              : !isMyTurn
                ? 'bg-brass/15 text-brass border-brass/35'
                : hasMoved
                  ? 'bg-emerald-deep/30 text-emerald-accent border-emerald-accent/45'
                  : 'bg-canvas text-cream border-cream/20'
          }`}
        >
          {game.status !== 'active'
            ? 'Match Completed'
            : !isMyTurn
              ? 'Rivals Acting…'
              : hasMoved
                ? 'Step 2 · Ready to Settle'
                : 'Step 1 · Select Tile (1 Step)'}
        </span>
      </div>

      {hasMoved && lastAction && lastAction.event === null && (
        <div className="border border-emerald-accent/40 bg-emerald-deep/15 px-3 py-2 text-xs text-cream flex items-start gap-2">
          <CheckCircle2
            className="w-4 h-4 shrink-0 mt-0.5 text-emerald-accent"
            aria-hidden="true"
          />
          <span>
            Safe transit in{' '}
            <strong>{DISTRICT_METADATA[lastAction.district].name}</strong> — no
            financial event triggered. Click <strong>End Turn</strong> to
            collect income and settle.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {lastAction?.event && (
          <button
            type="button"
            onClick={onOpenLastLesson}
            className="px-3 py-2 border border-brass text-brass text-xs font-semibold uppercase tracking-wider hover:bg-brass/10 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            View Last Lesson
          </button>
        )}

        <button
          type="button"
          disabled={
            !isMyTurn || !hasMoved || isBusy || game.status !== 'active'
          }
          onClick={onEndTurn}
          className="flex-1 px-4 py-2.5 bg-primary text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
        >
          <Forward className="w-4 h-4" aria-hidden="true" />
          {isBusy ? 'Settling Turn…' : 'End Turn'}
        </button>
      </div>
    </section>
  );
});

interface OpponentsRecapCardProps {
  botRecaps: BotMoveRecap[];
}

export const OpponentsRecapCard = memo(function OpponentsRecapCard({
  botRecaps,
}: OpponentsRecapCardProps) {
  if (botRecaps.length === 0) return null;

  return (
    <section
      aria-label="Opponents' Moves Recap"
      className="halftone-panel backdrop-blur-xs border-2 halftone-border border-cream/30 p-3.5 shadow-xl"
    >
      <p className="font-dots text-[10px] font-bold uppercase tracking-[0.18em] text-brass mb-2 flex items-center gap-1.5">
        <Coins className="w-3.5 h-3.5" aria-hidden="true" />
        Opponents&apos; Last Moves
      </p>
      <ul className="space-y-1.5 text-xs max-h-44 overflow-y-auto pr-1">
        {botRecaps.map((recap) => (
          <li
            key={recap.playerId}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/10 last:border-b-0 pb-1.5 last:pb-0"
          >
            <div>
              <span className="font-semibold text-cream">
                Rival · {PERSONA_METADATA[recap.persona].name}
              </span>
              <span className="text-muted ml-1.5">
                → ({recap.toX}, {recap.toY})
                {recap.district
                  ? ` · ${DISTRICT_METADATA[recap.district].name}`
                  : ''}
              </span>
              {recap.becameBankrupt && (
                <span className="ml-1.5 text-[10px] font-bold uppercase text-crimson">
                  Bankrupt
                </span>
              )}
            </div>
            <div className="money flex items-center gap-2">
              <span
                className={
                  recap.cashDelta >= 0
                    ? 'text-emerald-accent font-semibold'
                    : 'text-crimson font-semibold'
                }
              >
                {formatSignedCurrency(recap.cashDelta)}
              </span>
              {recap.debtDelta !== 0 && (
                <span className="text-crimson/85">
                  ({formatSignedCurrency(recap.debtDelta)} debt)
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
});

interface TableLedgerCardProps {
  game: GameSessionResponse;
  activePlayer: Player | undefined;
}

export const TableLedgerCard = memo(function TableLedgerCard({
  game,
  activePlayer,
}: TableLedgerCardProps) {
  const sortedPlayers = useMemo(
    () =>
      [...game.players].sort((a, b) => {
        if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
        return b.net_worth - a.net_worth;
      }),
    [game.players],
  );

  return (
    <section
      aria-label="Table Standings"
      className="halftone-panel backdrop-blur-xs border-2 halftone-border border-cream/30 p-4 shadow-xl"
    >
      <p className="font-dots text-[11px] font-bold uppercase tracking-[0.18em] text-brass mb-2">
        Table Ledger
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-cream/20 text-left text-[10px] uppercase tracking-wider text-muted">
              <th className="py-1.5 pl-1 pr-2 font-semibold">Participant</th>
              <th className="py-1.5 px-2 text-right font-semibold">Cash</th>
              <th className="py-1.5 px-2 text-right font-semibold">Debt</th>
              <th className="py-1.5 pl-2 pr-3 text-right font-semibold">Net</th>
            </tr>
          </thead>
          <tbody>
            {sortedPlayers.map((p) => {
                const isHuman = p.account_id !== null;
                const isActive = activePlayer?.id === p.id;
                const meta = PERSONA_METADATA[p.persona];

                return (
                  <tr
                    key={p.id}
                    className={`border-b border-cream/10 last:border-b-0 ${
                      isActive ? 'bg-surface-raised/70 border-l-2 border-l-brass' : ''
                    } ${p.bankrupt ? 'opacity-45' : ''}`}
                  >
                    <td className="py-1.5 pl-1 pr-2">
                      <div className="flex items-center gap-1.5">
                        <PersonaPawnSvg
                          persona={p.persona}
                          className="w-4 h-5 shrink-0"
                        />
                        <span className="font-medium text-cream">
                          {isHuman ? 'You' : 'Rival'} · {meta.name}
                        </span>
                        {p.bankrupt && (
                          <span className="text-[9px] font-bold uppercase px-1 bg-crimson/20 text-crimson">
                            Out
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="money py-1.5 px-2 text-right whitespace-nowrap text-emerald-accent">
                      {formatCurrency(p.cash)}
                    </td>
                    <td className="money py-1.5 px-2 text-right whitespace-nowrap text-crimson">
                      {formatCurrency(p.debt)}
                    </td>
                    <td
                      className={`money py-1.5 pl-2 pr-3 text-right whitespace-nowrap font-semibold ${
                        p.net_worth >= 0
                          ? 'text-emerald-accent'
                          : 'text-crimson'
                      }`}
                    >
                      {formatCurrency(p.net_worth)}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </section>
  );
});

interface BalanceSheetHudProps {
  game: GameSessionResponse;
  humanPlayer: Player | null;
  tileMap: Map<string, Tile>;
  hasMoved: boolean;
  isBusy: boolean;
  lastAction: PlayerActionResponse | null;
  botRecaps: BotMoveRecap[];
  onEndTurn: () => void;
  onOpenLastLesson: () => void;
}

export function BalanceSheetHud({
  game,
  humanPlayer,
  tileMap,
  hasMoved,
  isBusy,
  lastAction,
  botRecaps,
  onEndTurn,
  onOpenLastLesson,
}: BalanceSheetHudProps) {
  const activePlayer = game.players[game.current_player_index];
  const isMyTurn =
    humanPlayer !== null &&
    activePlayer !== undefined &&
    activePlayer.id === humanPlayer.id;

  return (
    <aside aria-label="Balance Sheet and Turn Ledger" className="space-y-3">
      <PersonalBalanceCard humanPlayer={humanPlayer} tileMap={tileMap} />
      <TurnControlCard
        game={game}
        isMyTurn={isMyTurn}
        hasMoved={hasMoved}
        isBusy={isBusy}
        lastAction={lastAction}
        onEndTurn={onEndTurn}
        onOpenLastLesson={onOpenLastLesson}
      />
      <OpponentsRecapCard botRecaps={botRecaps} />
      <TableLedgerCard game={game} activePlayer={activePlayer} />
    </aside>
  );
}
