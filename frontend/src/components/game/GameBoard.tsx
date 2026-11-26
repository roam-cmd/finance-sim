import { memo, useMemo, useState } from 'react';
import { AlertTriangle, Mail, Plus, Scale } from 'lucide-react';
import {
  DISTRICT_METADATA,
  PERSONA_METADATA,
  getEventPreview,
  type EventPreviewMeta,
} from '../../constants/gameData';
import type { Player, Tile } from '../../types/game';
import { isValidMoveTarget, isWithinRevealRange } from '../../utils/gameLogic';
import { PersonaPawnSvg } from '../PersonaPawnSvg';
import { DistrictMonumentIcon } from './DistrictMonumentIcon';

interface GameBoardProps {
  tileMap: Map<string, Tile>;
  displayPlayers: Player[];
  humanPlayer: Player | null;
  canMove: boolean;
  isBusy: boolean;
  onSelectTile: (x: number, y: number) => void;
}

interface BoardCellProps {
  tile: Tile;
  isValidMove: boolean;
  isInRevealRange: boolean;
  isOccupiedByHuman: boolean;
  isInspectedMonument: boolean;
  onSelect: (x: number, y: number) => void;
  onHover: (tile: Tile | null) => void;
  onToggleMonument: (key: string | null) => void;
}

function renderRevealedEventBadge(preview: EventPreviewMeta) {
  if (preview.polarity === 'opportunity') {
    return (
      <span
        className="inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-xs border border-emerald-accent/70 bg-emerald-deep/40 text-emerald-accent"
        aria-hidden="true"
      >
        <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.6]" />
      </span>
    );
  }
  if (preview.polarity === 'hazard') {
    return (
      <span
        className="inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-xs border border-crimson/75 bg-crimson/25 text-crimson"
        aria-hidden="true"
      >
        <AlertTriangle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-xs border border-brass/75 bg-brass/20 text-brass"
      aria-hidden="true"
    >
      <Scale className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
    </span>
  );
}

const BoardCell = memo(function BoardCell({
  tile,
  isValidMove,
  isInRevealRange,
  isOccupiedByHuman,
  isInspectedMonument,
  onSelect,
  onHover,
  onToggleMonument,
}: BoardCellProps) {
  const districtMeta = DISTRICT_METADATA[tile.district];
  const isSectorRight = tile.x === 2 || tile.x === 5;
  const isSectorBottom = tile.y === 2 || tile.y === 5;

  const borderClasses = [
    'border-r border-b',
    isSectorRight
      ? 'border-r-2 border-r-brass/70'
      : 'border-r-cream/15 border-r-dotted',
    isSectorBottom
      ? 'border-b-2 border-b-brass/70'
      : 'border-b-cream/15 border-b-dotted',
  ].join(' ');

  if (tile.is_landmark) {
    const key = `${tile.x},${tile.y}`;
    return (
      <div
        className={`relative ${districtMeta.washClass} halftone-tile-wash ${borderClasses} flex flex-col items-center justify-center p-0.5 select-none`}
        onMouseEnter={() => {
          onHover(tile);
          onToggleMonument(key);
        }}
        onMouseLeave={() => {
          onHover(null);
          onToggleMonument(null);
        }}
      >
        <button
          type="button"
          onFocus={() => {
            onHover(tile);
            onToggleMonument(key);
          }}
          onBlur={() => {
            onHover(null);
            onToggleMonument(null);
          }}
          aria-label={`${districtMeta.name} Monument: ${districtMeta.monumentName}. ${districtMeta.theme} Unsteppable.`}
          className="w-full h-full flex flex-col items-center justify-center gap-0.5 border halftone-border border-brass/55 bg-canvas/80 text-cream focus:outline-none focus:ring-2 focus:ring-brass cursor-help"
        >
          <span style={{ color: districtMeta.badgeColor }}>
            <DistrictMonumentIcon
              district={tile.district}
              className="w-3.5 h-3.5 sm:w-4 sm:h-4"
            />
          </span>
          <span className="hidden sm:block font-dots text-[8px] leading-tight font-bold uppercase tracking-tight text-cream/90 text-center px-0.5 truncate max-w-full">
            {districtMeta.name}
          </span>
        </button>

        {isInspectedMonument && (
          <div
            role="tooltip"
            className={`pointer-events-none absolute z-30 w-48 halftone-surface text-cream border-2 halftone-border border-brass p-2.5 shadow-xl text-left ${
              tile.y === 1 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
            } ${
              tile.x === 1
                ? 'left-0'
                : tile.x === 7
                  ? 'right-0'
                  : 'left-1/2 -translate-x-1/2'
            }`}
          >
            <p className="font-dots text-[10px] font-bold uppercase tracking-wider text-brass">
              {districtMeta.name} · Monument
            </p>
            <p className="font-dots text-xs font-bold mt-0.5 text-cream">
              {districtMeta.monumentName}
            </p>
            <p className="text-[11px] leading-snug text-muted mt-1">
              {districtMeta.theme}
            </p>
          </div>
        )}
      </div>
    );
  }

  const revealedPreview =
    tile.has_event && isInRevealRange
      ? getEventPreview(tile.event_type)
      : null;

  const eventLabel = tile.has_event
    ? revealedPreview
      ? `, revealed ${revealedPreview.polarity}: ${revealedPreview.title}`
      : ', sealed event'
    : ', safe street';

  return (
    <button
      type="button"
      disabled={!isValidMove}
      onClick={() => {
        if (isValidMove) onSelect(tile.x, tile.y);
      }}
      onMouseEnter={() => onHover(tile)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(tile)}
      onBlur={() => onHover(null)}
      aria-label={`Tile (${tile.x}, ${tile.y}) in ${districtMeta.name}${eventLabel}${
        isValidMove ? ', valid move' : ''
      }`}
      className={`relative ${districtMeta.washClass} halftone-tile-wash ${borderClasses} flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brass ${
        isValidMove
          ? 'ring-2 ring-inset ring-emerald-accent bg-emerald-deep/25 hover:bg-emerald-deep/45 cursor-pointer'
          : 'cursor-default'
      } ${isOccupiedByHuman ? 'bg-brass/20' : ''}`}
    >
      {tile.x % 3 === 0 && tile.y % 3 === 0 && (
        <span className="money absolute top-0.5 left-0.5 text-[7px] text-cream/35 leading-none pointer-events-none">
          {tile.x},{tile.y}
        </span>
      )}

      {tile.has_event &&
        (revealedPreview ? (
          renderRevealedEventBadge(revealedPreview)
        ) : (
          <span
            className="inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-xs border halftone-border border-current/45 bg-canvas/80"
            style={{ color: districtMeta.badgeColor }}
            aria-hidden="true"
          >
            <Mail className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
          </span>
        ))}
    </button>
  );
});

const STACK_OFFSETS: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: 0, dy: 0 },
  { dx: -10, dy: -6 },
  { dx: 10, dy: -6 },
  { dx: 0, dy: 8 },
];

export function GameBoard({
  tileMap,
  displayPlayers,
  humanPlayer,
  canMove,
  isBusy,
  onSelectTile,
}: GameBoardProps) {
  const [hoveredTile, setHoveredTile] = useState<Tile | null>(null);
  const [monumentKey, setMonumentKey] = useState<string | null>(null);

  const orderedTiles = useMemo(() => {
    const list: Tile[] = [];
    for (let y = 0; y < 9; y += 1) {
      for (let x = 0; x < 9; x += 1) {
        const tile = tileMap.get(`${x},${y}`);
        if (tile) list.push(tile);
      }
    }
    return list;
  }, [tileMap]);

  const playersWithOffsets = useMemo(() => {
    const groups = new Map<string, Player[]>();
    for (const p of displayPlayers) {
      const key = `${p.x},${p.y}`;
      const existing = groups.get(key);
      if (existing) {
        existing.push(p);
      } else {
        groups.set(key, [p]);
      }
    }

    const positioned: Array<{ player: Player; offsetX: number; offsetY: number }> =
      [];
    for (const group of groups.values()) {
      group.forEach((player, idx) => {
        if (group.length === 1) {
          positioned.push({ player, offsetX: 0, offsetY: 0 });
        } else {
          const offset = STACK_OFFSETS[(idx + 1) % STACK_OFFSETS.length];
          positioned.push({
            player,
            offsetX: offset.dx,
            offsetY: offset.dy,
          });
        }
      });
    }
    return positioned;
  }, [displayPlayers]);

  const hoveredPreview =
    hoveredTile &&
    hoveredTile.has_event &&
    humanPlayer !== null &&
    isWithinRevealRange(hoveredTile, humanPlayer)
      ? getEventPreview(hoveredTile.event_type)
      : null;

  return (
    <section
      aria-label="9 by 9 City District Board"
      className="halftone-surface border-2 halftone-border border-cream/25 shadow-lg p-3 sm:p-4"
    >
      {/* Square Board Frame */}
      <div className="relative w-full aspect-square border-2 border-brass/75 bg-canvas">
        <div className="grid grid-cols-9 grid-rows-9 w-full h-full">
          {orderedTiles.map((tile) => {
            const key = `${tile.x},${tile.y}`;
            const validMove =
              canMove &&
              humanPlayer !== null &&
              isValidMoveTarget(tile, humanPlayer);
            const inRevealRange =
              humanPlayer !== null && isWithinRevealRange(tile, humanPlayer);
            const occupiedByHuman =
              humanPlayer !== null &&
              humanPlayer.x === tile.x &&
              humanPlayer.y === tile.y;

            return (
              <BoardCell
                key={key}
                tile={tile}
                isValidMove={validMove}
                isInRevealRange={inRevealRange}
                isOccupiedByHuman={occupiedByHuman}
                isInspectedMonument={monumentKey === key}
                onSelect={onSelectTile}
                onHover={setHoveredTile}
                onToggleMonument={setMonumentKey}
              />
            );
          })}
        </div>

        {/* Sliding Pawn Overlay Layer */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          {playersWithOffsets.map(({ player, offsetX, offsetY }) => {
            const isHuman = player.account_id !== null;
            const meta = PERSONA_METADATA[player.persona];
            return (
              <div
                key={player.id}
                style={{
                  left: `${((player.x + 0.5) / 9) * 100}%`,
                  top: `${((player.y + 0.5) / 9) * 100}%`,
                  transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`,
                }}
                className={`absolute flex flex-col items-center transition-[left,top,transform] duration-400 ease-out ${
                  isHuman ? 'z-20' : 'z-10'
                } ${player.bankrupt ? 'opacity-35 grayscale' : ''}`}
                title={`${isHuman ? 'You' : 'Rival'} · ${meta.name}`}
              >
                <PersonaPawnSvg
                  persona={player.persona}
                  className={
                    isHuman
                      ? 'w-6 h-7 sm:w-7 sm:h-8 drop-shadow-md'
                      : 'w-5 h-6 sm:w-6 sm:h-7 drop-shadow-sm'
                  }
                />
                {isHuman && (
                  <span className="-mt-1 px-1 py-px bg-primary text-on-primary border border-brass text-[8px] font-bold uppercase tracking-wider leading-none">
                    You
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {isBusy && (
          <div className="pointer-events-none absolute inset-0 bg-canvas/25" />
        )}
      </div>

      {/* Board Status & Visual Key */}
      <div className="mt-3 pt-2.5 border-t halftone-border border-cream/20 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="text-cream/85 min-h-4">
          {hoveredTile ? (
            <span>
              <span className="money font-semibold text-brass">
                ({hoveredTile.x}, {hoveredTile.y})
              </span>{' '}
              · {DISTRICT_METADATA[hoveredTile.district].name} ·{' '}
              {hoveredTile.is_landmark ? (
                <span className="text-muted">
                  {DISTRICT_METADATA[hoveredTile.district].monumentName}{' '}
                  (Unsteppable)
                </span>
              ) : hoveredTile.has_event ? (
                hoveredPreview ? (
                  <span
                    className={
                      hoveredPreview.polarity === 'opportunity'
                        ? 'text-emerald-accent font-semibold'
                        : hoveredPreview.polarity === 'hazard'
                          ? 'text-crimson font-semibold'
                          : 'text-brass font-semibold'
                    }
                  >
                    {hoveredPreview.title} (
                    {hoveredPreview.polarity === 'opportunity'
                      ? 'Opportunity'
                      : hoveredPreview.polarity === 'hazard'
                        ? 'Hazard'
                        : 'Trade-Off'}
                    )
                  </span>
                ) : (
                  <span className="text-muted">Sealed Event Tile</span>
                )
              ) : (
                <span className="text-muted">Safe Street</span>
              )}
            </span>
          ) : (
            <span className="text-muted">
              {canMove
                ? 'Click any highlighted square (1 tile away) to move.'
                : 'Hover a tile or District Monument to inspect.'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 border-2 border-emerald-accent bg-emerald-deep/30 inline-block" />
            1-Step
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-accent">
            <Plus className="w-3 h-3" aria-hidden="true" />
            Opportunity
          </span>
          <span className="inline-flex items-center gap-1 text-crimson">
            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
            Hazard
          </span>
          <span className="inline-flex items-center gap-1 text-brass">
            <Scale className="w-3 h-3" aria-hidden="true" />
            Trade-Off
          </span>
          <span className="inline-flex items-center gap-1">
            <Mail className="w-3 h-3 text-muted" aria-hidden="true" />
            Sealed
          </span>
        </div>
      </div>
    </section>
  );
}
