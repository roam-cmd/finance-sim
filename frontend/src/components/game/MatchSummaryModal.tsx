import { Award, Eye, RotateCcw } from 'lucide-react';
import { PERSONA_METADATA } from '../../constants/gameData';
import type { GameSessionResponse } from '../../types/game';
import { formatCurrency } from '../../utils/format';
import { PersonaPawnSvg } from '../PersonaPawnSvg';

interface MatchSummaryModalProps {
  game: GameSessionResponse;
  onInspectBoard: () => void;
  onReturnToLobby: () => void;
}

export function MatchSummaryModal({
  game,
  onInspectBoard,
  onReturnToLobby,
}: MatchSummaryModalProps) {
  const winner = game.players.find((p) => p.id === game.winner_id) ?? null;
  const humanWon = winner !== null && winner.account_id !== null;

  const rankedPlayers = [...game.players].sort((a, b) => {
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return b.net_worth - a.net_worth;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-summary-title"
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl halftone-surface border-2 halftone-border border-brass shadow-2xl p-6 sm:p-8 my-auto text-cream">
        <div className="text-center border-b halftone-border border-cream/20 pb-5 mb-6">
          <div className="inline-flex items-center justify-center w-11 h-11 bg-brass/15 border halftone-border border-brass text-brass mb-3">
            <Award className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="font-dots text-xs font-bold uppercase tracking-[0.2em] text-brass">
            Match #{game.id} · Final Audit
          </p>
          <h2
            id="match-summary-title"
            className="text-3xl font-semibold text-cream mt-1"
          >
            {winner
              ? humanWon
                ? 'Victory — Ledger Balanced'
                : `Winner: Rival · ${PERSONA_METADATA[winner.persona].name}`
              : 'Match Concluded — No Survivors'}
          </h2>
          <p className="text-xs text-muted mt-1">
            Completed after{' '}
            <span className="money font-semibold text-cream">
              {Math.min(game.current_round, game.max_rounds)}
            </span>{' '}
            / {game.max_rounds} rounds
          </p>
          {game.status === 'completed' && (
            <p className="money inline-block mt-2.5 px-3 py-1 border halftone-border border-emerald-accent/55 bg-emerald-deep/20 text-xs font-semibold text-emerald-accent">
              {humanWon
                ? '+$500.00 Winner Payout Credited to Wallet'
                : '+$100.00 Participation Reward Credited to Wallet'}
            </p>
          )}
        </div>

        <div className="overflow-x-auto mb-6">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-cream/20 text-left text-[10px] uppercase tracking-wider text-muted">
                <th className="py-2 pr-2">Rank</th>
                <th className="py-2 px-2">Participant</th>
                <th className="py-2 px-2 text-right">Cash</th>
                <th className="py-2 px-2 text-right">Debt</th>
                <th className="py-2 pl-2 text-right">Net Worth</th>
              </tr>
            </thead>
            <tbody>
              {rankedPlayers.map((p, index) => {
                const isWinner = winner?.id === p.id;
                const isHuman = p.account_id !== null;
                return (
                  <tr
                    key={p.id}
                    className={`border-b border-cream/10 last:border-b-0 ${
                      isWinner ? 'bg-brass/15' : ''
                    }`}
                  >
                    <td className="money py-2.5 pr-2 font-semibold text-muted">
                      #{index + 1}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <PersonaPawnSvg
                          persona={p.persona}
                          className="w-5 h-6 shrink-0"
                        />
                        <span className="font-semibold text-cream">
                          {isHuman ? 'You' : 'Rival'} ·{' '}
                          {PERSONA_METADATA[p.persona].name}
                        </span>
                        {p.bankrupt && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-crimson/20 text-crimson">
                            Bankrupt
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="money py-2.5 px-2 text-right text-emerald-accent">
                      {formatCurrency(p.cash)}
                    </td>
                    <td className="money py-2.5 px-2 text-right text-crimson">
                      {formatCurrency(p.debt)}
                    </td>
                    <td
                      className={`money py-2.5 pl-2 text-right font-bold ${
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

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3">
          <button
            type="button"
            onClick={onInspectBoard}
            className="px-4 py-2.5 border border-cream/25 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-brass transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            Inspect Final Board
          </button>

          <button
            type="button"
            onClick={onReturnToLobby}
            className="px-5 py-2.5 bg-primary text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Return to Player Hub
          </button>
        </div>
      </div>
    </div>
  );
}
