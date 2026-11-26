import { useEffect } from 'react';
import { BookOpen, Eye, Forward, Lightbulb } from 'lucide-react';
import { DISTRICT_METADATA } from '../../constants/gameData';
import type { DistrictType, TileEvent } from '../../types/game';
import { formatSignedCurrency } from '../../utils/format';
import { getEventDetailBadge } from '../../utils/gameLogic';

interface ExplanationPanelModalProps {
  event: TileEvent;
  district: DistrictType;
  isAdvancing: boolean;
  onEndTurn: () => void;
  onInspectBoard: () => void;
}

export function ExplanationPanelModal({
  event,
  district,
  isAdvancing,
  onEndTurn,
  onInspectBoard,
}: ExplanationPanelModalProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isAdvancing) {
        onInspectBoard();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdvancing, onInspectBoard]);

  const districtMeta = DISTRICT_METADATA[district];
  const detailBadge = getEventDetailBadge(event);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="explanation-modal-title"
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl halftone-surface border-2 halftone-border border-brass/80 shadow-2xl p-6 sm:p-8 my-auto text-cream">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b halftone-border border-cream/20 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span
              className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-on-primary"
              style={{ backgroundColor: districtMeta.badgeColor }}
            >
              {districtMeta.name} District
            </span>
            <span className="text-xs font-medium text-muted">
              {detailBadge.label}:{' '}
              <strong className="text-cream">{detailBadge.value}</strong>
            </span>
          </div>
          <span className="font-dots text-[11px] font-bold uppercase tracking-[0.18em] text-brass">
            Dispatch Bulletin
          </span>
        </div>

        <h2
          id="explanation-modal-title"
          className="text-2xl font-semibold text-cream mb-2"
        >
          {event.explanation.title}
        </h2>
        <p className="text-sm leading-relaxed text-cream/85 mb-5">
          {event.description}
        </p>

        <div className="grid grid-cols-3 gap-2.5 border border-cream/15 bg-canvas p-3 mb-5 text-center">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted">
              Cash Delta
            </p>
            <p
              className={`money text-sm font-bold mt-0.5 ${
                event.cash_delta > 0
                  ? 'text-emerald-accent'
                  : event.cash_delta < 0
                    ? 'text-crimson'
                    : 'text-muted'
              }`}
            >
              {formatSignedCurrency(event.cash_delta)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted">
              Debt Delta
            </p>
            <p
              className={`money text-sm font-bold mt-0.5 ${
                event.debt_delta > 0
                  ? 'text-crimson'
                  : event.debt_delta < 0
                    ? 'text-emerald-accent'
                    : 'text-muted'
              }`}
            >
              {formatSignedCurrency(event.debt_delta)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted">
              Income / Turn
            </p>
            <p
              className={`money text-sm font-bold mt-0.5 ${
                event.income_delta > 0 ? 'text-brass' : 'text-muted'
              }`}
            >
              {formatSignedCurrency(event.income_delta)}
            </p>
          </div>
        </div>

        <div className="border-l-4 border-brass bg-canvas/70 p-4 space-y-2.5 mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brass flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Concept · {event.explanation.concept}
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-cream/90">
            {event.explanation.lesson}
          </p>
          <div className="pt-2 border-t border-cream/10 flex items-start gap-2 text-xs text-emerald-accent">
            <Lightbulb
              className="w-4 h-4 shrink-0 mt-0.5 text-brass"
              aria-hidden="true"
            />
            <p className="text-cream/90">
              <strong className="text-brass">Takeaway:</strong>{' '}
              {event.explanation.actionable_takeaway}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3">
          <button
            type="button"
            disabled={isAdvancing}
            onClick={onInspectBoard}
            className="px-4 py-2.5 border border-cream/25 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-brass transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            Inspect Board
          </button>

          <button
            type="button"
            disabled={isAdvancing}
            onClick={onEndTurn}
            className="px-5 py-2.5 bg-primary text-on-primary text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            <Forward className="w-4 h-4" aria-hidden="true" />
            {isAdvancing ? 'Settling Turn…' : 'End Turn'}
          </button>
        </div>
      </div>
    </div>
  );
}
