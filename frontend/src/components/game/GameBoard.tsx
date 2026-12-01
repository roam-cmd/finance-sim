import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  AlertTriangle,
  Box,
  Compass,
  Crosshair,
  Grid2x2,
  Mail,
  Maximize2,
  Plus,
  RotateCcw,
  RotateCw,
  Scale,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DISTRICT_METADATA,
  PERSONA_METADATA,
  getEventPreview,
  type EventPolarity,
  type EventPreviewMeta,
} from '../../constants/gameData';
import type { DistrictType, Player, Tile } from '../../types/game';
import { shadeHex } from '../../utils/color';
import { isValidMoveTarget, isWithinRevealRange } from '../../utils/gameLogic';
import {
  playCameraTick,
  playPawnDrop,
  playPawnLeapDown,
  playPawnMove,
  playTeleportAscend,
} from '../../utils/sound';
import {
  getStoredViewMode,
  getWardLabelsEnabled,
  setStoredViewMode,
  setWardLabelsEnabled,
} from '../../utils/storage';
import { PersonaPawnSvg } from '../PersonaPawnSvg';
import { DistrictMonument3D } from './DistrictMonument3D';
import { DistrictMonumentIcon } from './DistrictMonumentIcon';
import { SculptedPawn3D } from './SculptedPawn3D';

interface GameBoardProps {
  gameId: number;
  tileMap: Map<string, Tile>;
  displayPlayers: Player[];
  humanPlayer: Player | null;
  focusedPlayerId?: number | null;
  thinkingPlayerId?: number | null;
  canMove: boolean;
  isBusy: boolean;
  isFreshMatch?: boolean;
  replenishedTileKeys?: ReadonlySet<string>;
  guidedTargetKey?: string | null;
  eventFlashTile?: {
    id: string;
    x: number;
    y: number;
    polarity: EventPolarity;
  } | null;
  onSelectTile: (x: number, y: number) => void;
}

interface BoardCellProps {
  tile: Tile;
  is3D: boolean;
  showMonumentLabel: boolean;
  isReplenished: boolean;
  isGuidedTarget: boolean;
  hasGuidedTarget: boolean;
  isValidMove: boolean;
  isInRevealRange: boolean;
  isOccupiedByHuman: boolean;
  isInspectedMonument: boolean;
  onSelect: (x: number, y: number) => void;
  onHover: (tile: Tile | null) => void;
  onToggleMonument: (key: string | null) => void;
}

type MoveAnimKind =
  | 'drop'
  | 'hop'
  | 'leap_down'
  | 'teleport_depart'
  | 'teleport_arrive';

interface TeleportBeamFX {
  id: string;
  x: number;
  y: number;
  z: number;
  variant: 'depart' | 'arrive';
}

const SECTOR_LAYOUT: ReadonlyArray<{
  district: DistrictType;
  sectorRow: number;
  sectorCol: number;
}> = [
  { district: 'university', sectorRow: 0, sectorCol: 0 },
  { district: 'residential', sectorRow: 0, sectorCol: 1 },
  { district: 'bank', sectorRow: 0, sectorCol: 2 },
  { district: 'market', sectorRow: 1, sectorCol: 0 },
  { district: 'city_center', sectorRow: 1, sectorCol: 1 },
  { district: 'office', sectorRow: 1, sectorCol: 2 },
  { district: 'slums', sectorRow: 2, sectorCol: 0 },
  { district: 'hospital', sectorRow: 2, sectorCol: 1 },
  { district: 'investment', sectorRow: 2, sectorCol: 2 },
];

const DEFAULT_CAMERA = {
  rotX: 54,
  rotZ: -34,
  followZoom: 0.94,
  overviewZoom: 0.7,
};

function getFrontFacingRotZ(
  x: number,
  y: number,
  fallbackRotZ: number,
): number {
  const dx = x - 4;
  const dy = y - 4;
  if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
    return fallbackRotZ;
  }
  if (dx < -1 && dy > 1) {
    return -34;
  }
  const baseAngle = (Math.atan2(dx, dy) * 180) / Math.PI;
  const isCardinalSector = Math.abs(dx) <= 1 || Math.abs(dy) <= 1;
  return baseAngle + (isCardinalSector ? 16 : 0);
}

function shortestAngleTarget(currentDeg: number, targetDeg: number): number {
  const delta = ((((targetDeg - currentDeg) % 360) + 540) % 360) - 180;
  return currentDeg + delta;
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
  is3D,
  showMonumentLabel,
  isReplenished,
  isGuidedTarget,
  hasGuidedTarget,
  isValidMove,
  isInRevealRange,
  isOccupiedByHuman,
  isInspectedMonument,
  onSelect,
  onHover,
  onToggleMonument,
}: BoardCellProps) {
  const districtMeta = DISTRICT_METADATA[tile.district];
  const localX = tile.x % 3;
  const localY = tile.y % 3;

  const borderClasses = [
    localX < 2 ? 'border-r border-r-cream/20 border-r-dotted' : '',
    localY < 2 ? 'border-b border-b-cream/20 border-b-dotted' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (tile.is_landmark) {
    const key = `${tile.x},${tile.y}`;
    return (
      <div
        className={`relative ${districtMeta.washClass} halftone-tile-wash ${borderClasses} ${
          is3D ? 'iso-preserve-3d' : ''
        } flex flex-col items-center justify-center p-0.5 select-none`}
        onMouseEnter={() => {
          onHover(tile);
          if (!is3D) onToggleMonument(key);
        }}
        onMouseLeave={() => {
          onHover(null);
          if (!is3D) onToggleMonument(null);
        }}
      >
        <button
          type="button"
          onFocus={() => {
            onHover(tile);
            if (!is3D) onToggleMonument(key);
          }}
          onBlur={() => {
            onHover(null);
            if (!is3D) onToggleMonument(null);
          }}
          aria-label={`${districtMeta.name} Monument: ${districtMeta.monumentName}. ${districtMeta.theme} Unsteppable.`}
          className={`w-full h-full flex flex-col items-center border halftone-border border-brass/55 bg-canvas/75 text-cream focus:outline-none focus:ring-2 focus:ring-brass cursor-help ${
            is3D ? 'justify-end pb-0.5' : 'justify-center gap-0.5'
          }`}
        >
          {!is3D && (
            <>
              <span style={{ color: districtMeta.badgeColor }}>
                <DistrictMonumentIcon
                  district={tile.district}
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4"
                />
              </span>
              <span className="hidden sm:block text-[7px] leading-tight font-bold uppercase tracking-tight text-cream/90 text-center px-0.5 truncate max-w-full">
                {districtMeta.name}
              </span>
            </>
          )}
        </button>

        {is3D && (
          <DistrictMonument3D
            district={tile.district}
            showLabel={showMonumentLabel}
          />
        )}

        {!is3D && isInspectedMonument && (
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
            <p className="text-[10px] font-bold uppercase tracking-wider text-brass">
              {districtMeta.name} · Monument
            </p>
            <p className="text-xs font-bold mt-0.5 text-cream">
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
      style={
        isReplenished && tile.has_event
          ? { animationDelay: `${(tile.x + tile.y) * 35}ms` }
          : undefined
      }
      aria-label={`Tile (${tile.x}, ${tile.y}) in ${districtMeta.name}${eventLabel}${
        isValidMove ? ', valid move' : ''
      }`}
      className={`relative ${districtMeta.washClass} halftone-tile-wash ${borderClasses} flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brass ${
        isGuidedTarget
          ? 'animate-guided-tile-beacon cursor-pointer'
          : isValidMove
            ? hasGuidedTarget
              ? 'ring-1 ring-inset ring-emerald-accent/35 cursor-pointer'
              : 'ring-2 ring-inset ring-emerald-accent bg-emerald-deep/25 hover:bg-emerald-deep/45 cursor-pointer'
            : 'cursor-default'
      } ${isOccupiedByHuman ? 'bg-brass/20' : ''} ${
        isReplenished && tile.has_event ? 'animate-tile-replenish' : ''
      }`}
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
            className="inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-xs border halftone-border border-cream/35 bg-canvas/80 text-muted"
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

interface SectorWithTiles {
  district: DistrictType;
  sectorTiles: Tile[];
}

interface BoardSectorsGridProps {
  sectorsWithTiles: SectorWithTiles[];
  is3D: boolean;
  canMove: boolean;
  humanPlayer: Player | null;
  showMonumentLabel: boolean;
  replenishedTileKeys?: ReadonlySet<string>;
  guidedTargetKey: string | null;
  monumentKey: string | null;
  onSelect: (x: number, y: number) => void;
  onHover: (tile: Tile | null) => void;
  onToggleMonument: (key: string | null) => void;
}

const BoardSectorsGrid = memo(function BoardSectorsGrid({
  sectorsWithTiles,
  is3D,
  canMove,
  humanPlayer,
  showMonumentLabel,
  replenishedTileKeys,
  guidedTargetKey,
  monumentKey,
  onSelect,
  onHover,
  onToggleMonument,
}: BoardSectorsGridProps) {
  return (
    <div
      className={`grid grid-cols-3 grid-rows-3 w-full h-full ${
        is3D ? 'iso-preserve-3d' : ''
      }`}
    >
      {sectorsWithTiles.map(({ district, sectorTiles }) => {
        const meta = DISTRICT_METADATA[district];
        const elevation = is3D ? meta.towerHeight : 0;

        return (
          <div
            key={district}
            className={`relative border border-brass/55 ${
              is3D ? 'iso-preserve-3d' : ''
            }`}
          >
            {/* Printed-in-Dots Vertical Cliff Walls (pre-shaded RGB, zero filter) */}
            {is3D && elevation > 0 && (
              <>
                <span
                  aria-hidden="true"
                  style={{
                    height: `${elevation}px`,
                    backgroundColor: shadeHex(meta.badgeColor, 0.88),
                    transformOrigin: 'bottom center',
                    transform: 'rotateX(-90deg)',
                  }}
                  className="pointer-events-none absolute left-0 right-0 bottom-0 halftone-cliff-wall border-t border-brass/55"
                />
                <span
                  aria-hidden="true"
                  style={{
                    height: `${elevation}px`,
                    backgroundColor: shadeHex(meta.badgeColor, 0.54),
                    transformOrigin: 'top center',
                    transform: 'rotateX(90deg)',
                  }}
                  className="pointer-events-none absolute left-0 right-0 top-0 halftone-cliff-wall border-t border-brass/40"
                />
                <span
                  aria-hidden="true"
                  style={{
                    width: `${elevation}px`,
                    backgroundColor: shadeHex(meta.badgeColor, 0.68),
                    transformOrigin: 'right center',
                    transform: 'rotateY(90deg)',
                  }}
                  className="pointer-events-none absolute top-0 bottom-0 right-0 halftone-cliff-wall border-l border-brass/45"
                />
                <span
                  aria-hidden="true"
                  style={{
                    width: `${elevation}px`,
                    backgroundColor: shadeHex(meta.badgeColor, 0.8),
                    transformOrigin: 'left center',
                    transform: 'rotateY(-90deg)',
                  }}
                  className="pointer-events-none absolute top-0 bottom-0 left-0 halftone-cliff-wall border-r border-brass/45"
                />
              </>
            )}

            {/* Elevated 3×3 Rooftop Grid */}
            <div
              style={
                is3D
                  ? {
                      transform: `translateZ(${elevation}px)`,
                      borderColor: meta.badgeColor,
                    }
                  : undefined
              }
              className={`grid grid-cols-3 grid-rows-3 w-full h-full ${
                is3D ? 'border-2 shadow-lg iso-preserve-3d' : ''
              }`}
            >
              {sectorTiles.map((tile) => {
                const key = `${tile.x},${tile.y}`;
                const validMove =
                  canMove &&
                  humanPlayer !== null &&
                  isValidMoveTarget(tile, humanPlayer);
                const inRevealRange =
                  humanPlayer !== null &&
                  isWithinRevealRange(tile, humanPlayer);
                const occupiedByHuman =
                  humanPlayer !== null &&
                  humanPlayer.x === tile.x &&
                  humanPlayer.y === tile.y;

                return (
                  <BoardCell
                    key={key}
                    tile={tile}
                    is3D={is3D}
                    showMonumentLabel={showMonumentLabel}
                    isReplenished={replenishedTileKeys?.has(key) ?? false}
                    isGuidedTarget={guidedTargetKey === key}
                    hasGuidedTarget={guidedTargetKey !== null}
                    isValidMove={validMove}
                    isInRevealRange={inRevealRange}
                    isOccupiedByHuman={occupiedByHuman}
                    isInspectedMonument={monumentKey === key}
                    onSelect={onSelect}
                    onHover={onHover}
                    onToggleMonument={onToggleMonument}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
});

export function GameBoard({
  gameId,
  tileMap,
  displayPlayers,
  humanPlayer,
  focusedPlayerId = null,
  thinkingPlayerId = null,
  canMove,
  isFreshMatch = true,
  replenishedTileKeys,
  guidedTargetKey = null,
  eventFlashTile = null,
  onSelectTile,
}: GameBoardProps) {
  const [hoveredTile, setHoveredTile] = useState<Tile | null>(null);
  const [monumentKey, setMonumentKey] = useState<string | null>(null);

  // 3D Isometric Camera & Follow-Cam state (persisted across reloads)
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(() =>
    getStoredViewMode(),
  );
  const [cameraMode, setCameraMode] = useState<'follow' | 'overview'>('follow');
  const [showWardLabels, setShowWardLabels] = useState<boolean>(() =>
    getWardLabelsEnabled(),
  );
  const isFreshMatchRef = useRef(isFreshMatch);
  isFreshMatchRef.current = isFreshMatch;
  const [rotX, setRotX] = useState(DEFAULT_CAMERA.rotX);
  const [rotZ, setRotZ] = useState(DEFAULT_CAMERA.rotZ);
  const [zoom, setZoom] = useState(DEFAULT_CAMERA.followZoom);
  const [pan2D, setPan2D] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom2D, setZoom2D] = useState(0.88);
  const [isDraggingCam, setIsDraggingCam] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cam2DRef = useRef({ x: 0, y: 0, zoom: 0.88 });

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });
  const suppressClickRef = useRef(false);

  // Pawns are visible by default; only temporarily hidden during an active intro drop-in
  const [hiddenForIntroIds, setHiddenForIntroIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [introFocusId, setIntroFocusId] = useState<number | null>(null);
  const [showSpawnCallouts, setShowSpawnCallouts] = useState(false);
  const [moveAnimById, setMoveAnimById] = useState<Map<number, MoveAnimKind>>(
    () => new Map(),
  );
  const [teleportOverrideById, setTeleportOverrideById] = useState<
    Map<number, { x: number; y: number; z: number }>
  >(() => new Map());
  const [leapingIds, setLeapingIds] = useState<Set<number>>(() => new Set());
  const [ripples, setRipples] = useState<
    Array<{ id: string; x: number; y: number; z: number }>
  >([]);
  const [teleportBeams, setTeleportBeams] = useState<TeleportBeamFX[]>([]);

  const hasPlayers = displayPlayers.length > 0;
  const latestPlayersRef = useRef<Player[]>(displayPlayers);
  latestPlayersRef.current = displayPlayers;

  const prevPosRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const introReadyForGameRef = useRef<number | null>(null);
  const introTimersRef = useRef<number[]>([]);
  const moveTimersRef = useRef<number[]>([]);
  const leapRafsRef = useRef<Map<number, number>>(new Map());
  const leapingIdsRef = useRef<Set<number>>(new Set());
  const pawnAnchorRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const pawnInnerRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const playerOffsetsRef = useRef<Map<number, { offsetX: number; offsetY: number }>>(
    new Map(),
  );
  const cameraWrapperRef = useRef<HTMLDivElement | null>(null);
  const cameraValsRef = useRef({
    rotX: DEFAULT_CAMERA.rotX,
    rotZ: DEFAULT_CAMERA.rotZ,
    zoom: DEFAULT_CAMERA.followZoom,
    panX: 0,
    panY: 0,
    focusZ: 0,
  });
  const dragRafRef = useRef<number | null>(null);

  const cancelIntro = useCallback(() => {
    for (const t of introTimersRef.current) window.clearTimeout(t);
    introTimersRef.current = [];
    setHiddenForIntroIds(new Set());
    setIntroFocusId(null);
    setShowSpawnCallouts(false);
  }, []);

  useEffect(() => {
    const rafMap = leapRafsRef.current;
    const leapSet = leapingIdsRef.current;
    return () => {
      for (const t of moveTimersRef.current) window.clearTimeout(t);
      moveTimersRef.current = [];
      for (const rafId of rafMap.values()) window.cancelAnimationFrame(rafId);
      rafMap.clear();
      leapSet.clear();
      if (dragRafRef.current !== null) {
        window.cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
    };
  }, [gameId]);

  const getTileElevation = useCallback(
    (x: number, y: number): number => {
      const tile = tileMap.get(`${x},${y}`);
      return tile ? DISTRICT_METADATA[tile.district].towerHeight : 0;
    },
    [tileMap],
  );

  const triggerRipple = useCallback(
    (x: number, y: number) => {
      const z = getTileElevation(x, y);
      const key = `${x}-${y}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setRipples((prev) => [...prev, { id: key, x, y, z }]);
      window.setTimeout(() => {
        setRipples((curr) => curr.filter((r) => r.id !== key));
      }, 750);
    },
    [getTileElevation],
  );
  const triggerRippleRef = useRef(triggerRipple);
  triggerRippleRef.current = triggerRipple;

  const spawnTeleportBeam = useCallback(
    (x: number, y: number, z: number, variant: 'depart' | 'arrive') => {
      const key = `${variant}-${x}-${y}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setTeleportBeams((prev) => [...prev, { id: key, x, y, z, variant }]);
      window.setTimeout(() => {
        setTeleportBeams((curr) => curr.filter((b) => b.id !== key));
      }, 780);
    },
    [],
  );

  const startParabolicLeap = useCallback(
    (
      playerId: number,
      fromX: number,
      fromY: number,
      fromZ: number,
      toX: number,
      toY: number,
      toZ: number,
    ) => {
      const existingRaf = leapRafsRef.current.get(playerId);
      if (existingRaf !== undefined) {
        window.cancelAnimationFrame(existingRaf);
        leapRafsRef.current.delete(playerId);
      }

      const drop = Math.max(1, fromZ - toZ);
      const durationMs = Math.min(
        1180,
        Math.max(640, Math.round(580 + drop * 2.8)),
      );
      const landSquashMs = 150;

      const lift = Math.min(68, 28 + drop * 0.24);
      const a = Math.sqrt(lift);
      const b = Math.sqrt(lift + drop);
      const tPeak = a / (a + b);
      const v0 = (2 * lift) / tPeak;
      const halfG = lift / (tPeak * tPeak);

      triggerRipple(fromX, fromY);
      playPawnLeapDown(durationMs / 1000);

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;

      if (prefersReducedMotion) {
        triggerRipple(toX, toY);
        return;
      }

      const startMs = performance.now();
      let landedRippleFired = false;

      if (!leapingIdsRef.current.has(playerId)) {
        leapingIdsRef.current.add(playerId);
        setLeapingIds(new Set(leapingIdsRef.current));
      }

      const finishLeap = () => {
        leapRafsRef.current.delete(playerId);
        const inner = pawnInnerRefs.current.get(playerId);
        if (inner) inner.style.transform = '';
        if (leapingIdsRef.current.has(playerId)) {
          leapingIdsRef.current.delete(playerId);
          setLeapingIds(new Set(leapingIdsRef.current));
        }
        setMoveAnimById((curr) => {
          if (curr.get(playerId) !== 'leap_down') return curr;
          const next = new Map(curr);
          next.delete(playerId);
          return next;
        });
      };

      const step = (now: number) => {
        const elapsed = now - startMs;
        const anchor = pawnAnchorRefs.current.get(playerId);
        const inner = pawnInnerRefs.current.get(playerId);
        const offsets = playerOffsetsRef.current.get(playerId) ?? {
          offsetX: 0,
          offsetY: 0,
        };

        if (elapsed < durationMs) {
          const t = elapsed / durationMs;
          const h = 1 - Math.pow(1 - t, 1.48);
          const x = fromX + (toX - fromX) * h;
          const y = fromY + (toY - fromY) * h;
          const z = Math.max(toZ, fromZ + v0 * t - halfG * t * t);
          const arc = Math.sin(t * Math.PI);
          const scaleZ = 1 + 0.12 * arc;
          const scaleXY = 1 - 0.06 * arc;

          if (anchor) {
            anchor.style.left = `${((x + 0.5) / 9) * 100}%`;
            anchor.style.top = `${((y + 0.5) / 9) * 100}%`;
            anchor.style.transform = `translate(calc(-50% + ${offsets.offsetX}px), calc(-50% + ${offsets.offsetY}px)) translateZ(${z + 1.5}px)`;
          }
          if (inner) {
            inner.style.transform = `scale3d(${scaleXY}, ${scaleXY}, ${scaleZ})`;
          }

          const nextRaf = window.requestAnimationFrame(step);
          leapRafsRef.current.set(playerId, nextRaf);
          return;
        }

        if (!landedRippleFired) {
          landedRippleFired = true;
          triggerRipple(toX, toY);
        }

        if (elapsed < durationMs + landSquashMs) {
          const squash = Math.sin(
            ((elapsed - durationMs) / landSquashMs) * Math.PI,
          );
          if (anchor) {
            anchor.style.left = `${((toX + 0.5) / 9) * 100}%`;
            anchor.style.top = `${((toY + 0.5) / 9) * 100}%`;
            anchor.style.transform = `translate(calc(-50% + ${offsets.offsetX}px), calc(-50% + ${offsets.offsetY}px)) translateZ(${toZ + 1.5}px)`;
          }
          if (inner) {
            inner.style.transform = `scale3d(${1 + 0.2 * squash}, ${1 + 0.2 * squash}, ${1 - 0.24 * squash})`;
          }

          const nextRaf = window.requestAnimationFrame(step);
          leapRafsRef.current.set(playerId, nextRaf);
          return;
        }

        finishLeap();
      };

      const firstRaf = window.requestAnimationFrame(step);
      leapRafsRef.current.set(playerId, firstRaf);
    },
    [triggerRipple],
  );

  // Match-start staggered pawn drop-in tour (runs strictly once per gameId)
  useEffect(() => {
    if (!hasPlayers) return;
    const players = latestPlayersRef.current;

    const posMap = new Map<number, { x: number; y: number }>();
    for (const p of players) {
      posMap.set(p.id, { x: p.x, y: p.y });
    }
    prevPosRef.current = posMap;
    introReadyForGameRef.current = gameId;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (!isFreshMatchRef.current || prefersReducedMotion) {
      setHiddenForIntroIds(new Set());
      setShowSpawnCallouts(false);
      return;
    }

    setHiddenForIntroIds(new Set(players.map((p) => p.id)));
    setShowSpawnCallouts(true);

    const timers: number[] = [];
    players.forEach((p, idx) => {
      const t = window.setTimeout(() => {
        setIntroFocusId(p.id);
        setHiddenForIntroIds((curr) => {
          const next = new Set(curr);
          next.delete(p.id);
          return next;
        });
        setMoveAnimById((curr) => {
          const next = new Map(curr);
          next.set(p.id, 'drop');
          return next;
        });
        const clearDropTimer = window.setTimeout(() => {
          setMoveAnimById((curr) => {
            if (curr.get(p.id) !== 'drop') return curr;
            const next = new Map(curr);
            next.delete(p.id);
            return next;
          });
        }, 580);
        introTimersRef.current.push(clearDropTimer);
        triggerRippleRef.current(p.x, p.y);
        playPawnDrop();
      }, 220 + idx * 580);
      timers.push(t);
    });

    const settleFocusTimer = window.setTimeout(
      () => {
        setIntroFocusId(null);
      },
      220 + players.length * 580 + 500,
    );
    timers.push(settleFocusTimer);

    const hideCalloutTimer = window.setTimeout(
      () => {
        setShowSpawnCallouts(false);
      },
      220 + players.length * 580 + 2100,
    );
    timers.push(hideCalloutTimer);

    introTimersRef.current = timers;

    return () => {
      for (const t of introTimersRef.current) window.clearTimeout(t);
      introTimersRef.current = [];
      setHiddenForIntroIds(new Set());
      setIntroFocusId(null);
      setShowSpawnCallouts(false);
      introReadyForGameRef.current = null;
    };
  }, [gameId, hasPlayers]);

  // Detect any player's (x, y) change after spawn and trigger directional elevation animation
  useEffect(() => {
    if (introReadyForGameRef.current !== gameId) return;

    const movedEvents: Array<{
      player: Player;
      fromX: number;
      fromY: number;
      fromZ: number;
      toZ: number;
      kind: 'hop' | 'leap_down' | 'teleport';
    }> = [];

    for (const p of displayPlayers) {
      const prev = prevPosRef.current.get(p.id);
      if (prev && (prev.x !== p.x || prev.y !== p.y)) {
        const fromZ = getTileElevation(prev.x, prev.y);
        const toZ = getTileElevation(p.x, p.y);
        const kind =
          toZ > fromZ ? 'teleport' : toZ < fromZ ? 'leap_down' : 'hop';
        movedEvents.push({
          player: p,
          fromX: prev.x,
          fromY: prev.y,
          fromZ,
          toZ,
          kind,
        });
      }
      prevPosRef.current.set(p.id, { x: p.x, y: p.y });
    }

    if (movedEvents.length === 0) return;

    cancelIntro();

    for (const ev of movedEvents) {
      if (ev.kind === 'teleport') {
        // Beat 1: hold pawn + camera at departure terrace while bottom beam fires
        setTeleportOverrideById((curr) => {
          const next = new Map(curr);
          next.set(ev.player.id, { x: ev.fromX, y: ev.fromY, z: ev.fromZ });
          return next;
        });
        setMoveAnimById((curr) => {
          const next = new Map(curr);
          next.set(ev.player.id, 'teleport_depart');
          return next;
        });
        spawnTeleportBeam(ev.fromX, ev.fromY, ev.fromZ, 'depart');
        playTeleportAscend();

        // Beat 2: materialize at upper terrace inside arrival light pillar
        const arriveTimer = window.setTimeout(() => {
          setTeleportOverrideById((curr) => {
            const next = new Map(curr);
            next.delete(ev.player.id);
            return next;
          });
          setMoveAnimById((curr) => {
            const next = new Map(curr);
            next.set(ev.player.id, 'teleport_arrive');
            return next;
          });
          spawnTeleportBeam(ev.player.x, ev.player.y, ev.toZ, 'arrive');
        }, 240);
        moveTimersRef.current.push(arriveTimer);

        const clearTimer = window.setTimeout(() => {
          setMoveAnimById((curr) => {
            const next = new Map(curr);
            next.delete(ev.player.id);
            return next;
          });
        }, 700);
        moveTimersRef.current.push(clearTimer);
      } else if (ev.kind === 'leap_down') {
        setMoveAnimById((curr) => {
          const next = new Map(curr);
          next.set(ev.player.id, 'leap_down');
          return next;
        });
        startParabolicLeap(
          ev.player.id,
          ev.fromX,
          ev.fromY,
          ev.fromZ,
          ev.player.x,
          ev.player.y,
          ev.toZ,
        );
      } else {
        setMoveAnimById((curr) => {
          const next = new Map(curr);
          next.set(ev.player.id, 'hop');
          return next;
        });
        const landTimer = window.setTimeout(() => {
          triggerRipple(ev.player.x, ev.player.y);
        }, 180);
        moveTimersRef.current.push(landTimer);
        playPawnMove();

        const clearTimer = window.setTimeout(() => {
          setMoveAnimById((curr) => {
            const next = new Map(curr);
            next.delete(ev.player.id);
            return next;
          });
        }, 480);
        moveTimersRef.current.push(clearTimer);
      }
    }
  }, [
    cancelIntro,
    displayPlayers,
    gameId,
    getTileElevation,
    spawnTeleportBeam,
    startParabolicLeap,
    triggerRipple,
  ]);

  // Auto-orbit Follow-Cam to unobstructed front azimuth when target player changes
  const activeTargetId =
    cameraMode === 'follow'
      ? (introFocusId ?? focusedPlayerId ?? humanPlayer?.id ?? null)
      : null;

  const prevCameraTargetRef = useRef<number | null>(null);
  useEffect(() => {
    if (
      viewMode === '3d' &&
      cameraMode === 'follow' &&
      activeTargetId !== null
    ) {
      const targetPlayer = latestPlayersRef.current.find(
        (p) => p.id === activeTargetId,
      );
      if (targetPlayer) {
        const idealRotZ = getFrontFacingRotZ(
          targetPlayer.x,
          targetPlayer.y,
          DEFAULT_CAMERA.rotZ,
        );
        setRotZ((curr) => shortestAngleTarget(curr, idealRotZ));
      }
      if (
        prevCameraTargetRef.current !== null &&
        prevCameraTargetRef.current !== activeTargetId
      ) {
        playCameraTick();
      }
    }
    prevCameraTargetRef.current = activeTargetId;
  }, [activeTargetId, cameraMode, viewMode]);

  const cameraTarget = useMemo(() => {
    if (cameraMode === 'overview') {
      return { x: 4, y: 4, z: 76 };
    }
    const targetPlayer =
      displayPlayers.find((p) => p.id === activeTargetId) ?? humanPlayer;
    if (!targetPlayer) {
      return { x: 4, y: 4, z: 76 };
    }
    const tpOverride = teleportOverrideById.get(targetPlayer.id);
    if (tpOverride) {
      return tpOverride;
    }
    return {
      x: targetPlayer.x,
      y: targetPlayer.y,
      z: getTileElevation(targetPlayer.x, targetPlayer.y),
    };
  }, [
    activeTargetId,
    cameraMode,
    displayPlayers,
    getTileElevation,
    humanPlayer,
    teleportOverrideById,
  ]);

  const applyCameraStyle = useCallback(() => {
    dragRafRef.current = null;
    const el = cameraWrapperRef.current;
    if (!el) return;
    if (viewMode === '2d') {
      const c2 = cam2DRef.current;
      el.style.transform = `translate3d(${c2.x}px, ${c2.y}px, 0) scale(${c2.zoom})`;
      return;
    }
    const v = cameraValsRef.current;
    el.style.transform = `scale(${v.zoom}) rotateX(${v.rotX}deg) rotateZ(${v.rotZ}deg) translate3d(${v.panX}%, ${v.panY}%, ${-v.focusZ}px)`;
    el.style.setProperty('--cam-rot-x', `${-v.rotX}deg`);
    el.style.setProperty('--cam-rot-z', `${-v.rotZ}deg`);
  }, [viewMode]);

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (viewMode === '3d' && e.button !== 0) return;
    if (viewMode === '2d' && e.button !== 0 && e.button !== 1) return;
    if (viewMode === '2d' && e.button === 1) {
      e.preventDefault();
    }
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
    suppressClickRef.current = false;
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const totalDist = Math.hypot(
      e.clientX - dragRef.current.startX,
      e.clientY - dragRef.current.startY,
    );
    if (!dragRef.current.moved && totalDist > 6) {
      dragRef.current.moved = true;
      suppressClickRef.current = true;
      setIsDraggingCam(true);
    }
    if (dragRef.current.moved) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (viewMode === '2d') {
        cam2DRef.current.x = Math.max(
          -640,
          Math.min(640, cam2DRef.current.x + dx),
        );
        cam2DRef.current.y = Math.max(
          -640,
          Math.min(640, cam2DRef.current.y + dy),
        );
        if (dragRafRef.current === null) {
          dragRafRef.current = window.requestAnimationFrame(applyCameraStyle);
        }
      } else {
        cameraValsRef.current.rotZ += dx * 0.42;
        cameraValsRef.current.rotX = Math.max(
          24,
          Math.min(66, cameraValsRef.current.rotX - dy * 0.35),
        );
        if (dragRafRef.current === null) {
          dragRafRef.current = window.requestAnimationFrame(applyCameraStyle);
        }
        playCameraTick();
      }
    }
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handleStagePointerUp = () => {
    if (!dragRef.current.active) return;
    const hadMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (dragRafRef.current !== null) {
      window.cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
      applyCameraStyle();
    }
    setIsDraggingCam(false);
    if (hadMoved) {
      if (viewMode === '2d') {
        setPan2D({ x: cam2DRef.current.x, y: cam2DRef.current.y });
      } else {
        setRotX(cameraValsRef.current.rotX);
        setRotZ(cameraValsRef.current.rotZ);
      }
    }
    if (suppressClickRef.current) {
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 40);
    }
  };

  const handleStageWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (viewMode === '2d') {
      const stage = stageRef.current;
      const prevZoom = cam2DRef.current.zoom;
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      const nextZoom = Number(
        Math.max(0.45, Math.min(2.4, prevZoom * factor)).toFixed(3),
      );
      if (nextZoom === prevZoom) return;

      let nextX = cam2DRef.current.x;
      let nextY = cam2DRef.current.y;
      if (stage) {
        const rect = stage.getBoundingClientRect();
        const cx = e.clientX - (rect.left + rect.width / 2);
        const cy = e.clientY - (rect.top + rect.height / 2);
        const ratio = nextZoom / prevZoom;
        nextX = Math.max(-640, Math.min(640, cx - (cx - nextX) * ratio));
        nextY = Math.max(-640, Math.min(640, cy - (cy - nextY) * ratio));
      }

      cam2DRef.current = { x: nextX, y: nextY, zoom: nextZoom };
      setZoom2D(nextZoom);
      setPan2D({ x: nextX, y: nextY });
      return;
    }

    const delta = e.deltaY > 0 ? -0.06 : 0.06;
    setZoom((prev) =>
      Number(Math.max(0.58, Math.min(1.35, prev + delta)).toFixed(2)),
    );
  };

  const handleTileClickGuarded = useCallback(
    (x: number, y: number) => {
      if (suppressClickRef.current) return;
      cancelIntro();
      onSelectTile(x, y);
    },
    [cancelIntro, onSelectTile],
  );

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
    const offsetMap = new Map<number, { offsetX: number; offsetY: number }>();
    for (const item of positioned) {
      offsetMap.set(item.player.id, {
        offsetX: item.offsetX,
        offsetY: item.offsetY,
      });
    }
    playerOffsetsRef.current = offsetMap;
    return positioned;
  }, [displayPlayers]);

  const sectorsWithTiles = useMemo<SectorWithTiles[]>(() => {
    return SECTOR_LAYOUT.map(({ district, sectorRow, sectorCol }) => {
      const sectorTiles: Tile[] = [];
      for (let dy = 0; dy < 3; dy += 1) {
        for (let dx = 0; dx < 3; dx += 1) {
          const gx = sectorCol * 3 + dx;
          const gy = sectorRow * 3 + dy;
          const t = tileMap.get(`${gx},${gy}`);
          if (t) sectorTiles.push(t);
        }
      }
      return { district, sectorTiles };
    });
  }, [tileMap]);

  const hoveredPreview =
    hoveredTile &&
    hoveredTile.has_event &&
    humanPlayer !== null &&
    isWithinRevealRange(hoveredTile, humanPlayer)
      ? getEventPreview(hoveredTile.event_type)
      : null;

  const is3D = viewMode === '3d';
  const isAnyPawnMoving =
    moveAnimById.size > 0 ||
    leapingIds.size > 0 ||
    teleportOverrideById.size > 0;
  const showMonumentLabel = showWardLabels && !isAnyPawnMoving;
  const panX = is3D && cameraMode === 'follow' ? (4 - cameraTarget.x) * 7.8 : 0;
  const panY = is3D && cameraMode === 'follow' ? (4 - cameraTarget.y) * 7.8 : 0;
  const focusZ = is3D ? cameraTarget.z * 0.62 : 0;

  useEffect(() => {
    if (!isDraggingCam) {
      cameraValsRef.current = { rotX, rotZ, zoom, panX, panY, focusZ };
      cam2DRef.current = { x: pan2D.x, y: pan2D.y, zoom: zoom2D };
    }
  }, [focusZ, isDraggingCam, pan2D.x, pan2D.y, panX, panY, rotX, rotZ, zoom, zoom2D]);

  const focusHuman2D = useCallback(() => {
    if (!humanPlayer) return;
    const boardEl = cameraWrapperRef.current;
    const baseSize = boardEl ? boardEl.offsetWidth : 640;
    const targetZoom = 1.25;
    const offsetX = (4 - humanPlayer.x) * (baseSize / 9) * targetZoom;
    const offsetY = (4 - humanPlayer.y) * (baseSize / 9) * targetZoom;
    const clampedX = Math.max(-640, Math.min(640, offsetX));
    const clampedY = Math.max(-640, Math.min(640, offsetY));
    cam2DRef.current = { x: clampedX, y: clampedY, zoom: targetZoom };
    setZoom2D(targetZoom);
    setPan2D({ x: clampedX, y: clampedY });
  }, [humanPlayer]);

  return (
    <section
      aria-label="9 by 9 City District Board"
      className="relative w-full h-full min-h-[540px] lg:min-h-0 flex flex-col"
    >
      {/* Floating Camera & View Controls Dock */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1.5rem)] halftone-panel backdrop-blur-xs border halftone-border border-cream/30 shadow-lg px-2 py-1.5 flex flex-wrap items-center justify-center gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playCameraTick();
              setViewMode((m) => {
                const next = m === '3d' ? '2d' : '3d';
                setStoredViewMode(next);
                return next;
              });
            }}
            className="halftone-btn px-2.5 py-1 border halftone-border border-brass/60 bg-canvas/80 text-[11px] font-semibold uppercase tracking-wider text-brass hover:bg-brass/15 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            {is3D ? (
              <>
                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                3D Terraces
              </>
            ) : (
              <>
                <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                2D Flat
              </>
            )}
          </button>

          {is3D && (
            <>
              <button
                type="button"
                onClick={() => {
                  playCameraTick();
                  setCameraMode('follow');
                  setZoom(DEFAULT_CAMERA.followZoom);
                }}
                aria-pressed={cameraMode === 'follow'}
                className={`px-2 py-1 border halftone-border text-[10px] font-semibold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer ${
                  cameraMode === 'follow'
                    ? 'bg-primary text-on-primary border-brass'
                    : 'bg-surface-raised text-cream border-cream/20 hover:border-brass'
                }`}
              >
                <Crosshair className="w-3 h-3" aria-hidden="true" />
                Follow
              </button>

              <button
                type="button"
                onClick={() => {
                  playCameraTick();
                  setCameraMode('overview');
                  setZoom(DEFAULT_CAMERA.overviewZoom);
                }}
                aria-pressed={cameraMode === 'overview'}
                className={`px-2 py-1 border halftone-border text-[10px] font-semibold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer ${
                  cameraMode === 'overview'
                    ? 'bg-primary text-on-primary border-brass'
                    : 'bg-surface-raised text-cream border-cream/20 hover:border-brass'
                }`}
              >
                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                Overview
              </button>

              <button
                type="button"
                onClick={() => {
                  playCameraTick();
                  setShowWardLabels((v) => {
                    const next = !v;
                    setWardLabelsEnabled(next);
                    return next;
                  });
                }}
                aria-pressed={showWardLabels}
                title="Toggle floating 3D ward signs"
                className={`px-2 py-1 border halftone-border text-[10px] font-semibold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer ${
                  showWardLabels
                    ? 'bg-primary text-on-primary border-brass'
                    : 'bg-surface-raised text-cream border-cream/20 hover:border-brass'
                }`}
              >
                <Tag className="w-3 h-3" aria-hidden="true" />
                Labels
              </button>
            </>
          )}
        </div>

        {is3D && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                setRotZ((z) => z - 45);
              }}
              aria-label="Rotate camera left"
              title="Rotate Left 45°"
              className="p-1.5 border halftone-border border-cream/20 bg-surface-raised text-cream hover:border-brass hover:text-brass transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                setRotZ((z) => z + 45);
              }}
              aria-label="Rotate camera right"
              title="Rotate Right 45°"
              className="p-1.5 border halftone-border border-cream/20 bg-surface-raised text-cream hover:border-brass hover:text-brass transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                setZoom((z) => Math.max(0.58, Number((z - 0.1).toFixed(2))));
              }}
              aria-label="Zoom out"
              title="Zoom Out"
              className="p-1.5 border halftone-border border-cream/20 bg-surface-raised text-cream hover:border-brass hover:text-brass transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))));
              }}
              aria-label="Zoom in"
              title="Zoom In"
              className="p-1.5 border halftone-border border-cream/20 bg-surface-raised text-cream hover:border-brass hover:text-brass transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                setRotX(DEFAULT_CAMERA.rotX);
                setRotZ(DEFAULT_CAMERA.rotZ);
                setCameraMode('follow');
                setZoom(DEFAULT_CAMERA.followZoom);
              }}
              aria-label="Reset camera"
              title="Reset Camera"
              className="px-2 py-1 border halftone-border border-cream/20 bg-surface-raised text-[10px] font-semibold uppercase tracking-wider text-muted hover:border-brass hover:text-brass transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Compass className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          </div>
        )}

        {!is3D && (
          <div className="flex items-center gap-1">
            {humanPlayer && (
              <button
                type="button"
                onClick={() => {
                  playCameraTick();
                  focusHuman2D();
                }}
                title="Center on your pawn"
                className="px-2 py-1 border halftone-border border-cream/20 bg-surface-raised text-[10px] font-semibold uppercase tracking-wider text-cream hover:border-brass hover:text-brass transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Crosshair className="w-3 h-3" aria-hidden="true" />
                Center
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                setZoom2D((z) => {
                  const next = Number(Math.max(0.45, z - 0.15).toFixed(2));
                  cam2DRef.current.zoom = next;
                  return next;
                });
              }}
              aria-label="Zoom out 2D board"
              title="Zoom Out"
              className="p-1.5 border halftone-border border-cream/20 bg-surface-raised text-cream hover:border-brass hover:text-brass transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="money text-[10px] font-semibold text-muted w-10 text-center tabular-nums">
              {Math.round(zoom2D * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                setZoom2D((z) => {
                  const next = Number(Math.min(2.4, z + 0.15).toFixed(2));
                  cam2DRef.current.zoom = next;
                  return next;
                });
              }}
              aria-label="Zoom in 2D board"
              title="Zoom In"
              className="p-1.5 border halftone-border border-cream/20 bg-surface-raised text-cream hover:border-brass hover:text-brass transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playCameraTick();
                cam2DRef.current = { x: 0, y: 0, zoom: 0.88 };
                setPan2D({ x: 0, y: 0 });
                setZoom2D(0.88);
              }}
              aria-label="Reset 2D view"
              title="Fit Full Board"
              className="px-2 py-1 border halftone-border border-cream/20 bg-surface-raised text-[10px] font-semibold uppercase tracking-wider text-muted hover:border-brass hover:text-brass transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Compass className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Full-Viewport Open Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        onPointerLeave={handleStagePointerUp}
        onWheel={handleStageWheel}
        style={is3D ? { perspective: '1550px' } : undefined}
        className={`relative w-full flex-1 overflow-hidden flex items-center justify-center select-none ${
          isDraggingCam ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Camera Transform Wrapper */}
        <div
          ref={cameraWrapperRef}
          style={
            is3D
              ? ({
                  transform: `scale(${zoom}) rotateX(${rotX}deg) rotateZ(${rotZ}deg) translate3d(${panX}%, ${panY}%, ${-focusZ}px)`,
                  '--cam-rot-x': `${-rotX}deg`,
                  '--cam-rot-z': `${-rotZ}deg`,
                  transition: isDraggingCam
                    ? 'none'
                    : 'transform 1150ms cubic-bezier(0.25, 0.9, 0.3, 1), --cam-rot-x 1150ms cubic-bezier(0.25, 0.9, 0.3, 1), --cam-rot-z 1150ms cubic-bezier(0.25, 0.9, 0.3, 1)',
                } as CSSProperties)
              : ({
                  transform: `translate3d(${pan2D.x}px, ${pan2D.y}px, 0) scale(${zoom2D})`,
                  transition: isDraggingCam
                    ? 'none'
                    : 'transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1)',
                } as CSSProperties)
          }
          className={`relative ${
            is3D
              ? 'w-[min(76vh,660px)] h-[min(76vh,660px)] max-w-[90vw] max-h-[90vw] iso-preserve-3d iso-camera-stage'
              : 'w-[min(78vh,640px)] h-[min(78vh,640px)] max-w-[92vw] max-h-[92vw]'
          }`}
        >
          {is3D && (
            <div
              aria-hidden="true"
              style={{
                transform: 'translateZ(-12px)',
                background:
                  'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.48) 0%, rgba(0, 0, 0, 0) 74%)',
              }}
              className="pointer-events-none absolute -inset-4"
            />
          )}

          <div
            className={`relative w-full h-full border-2 border-brass/75 bg-canvas/90 ${
              is3D ? 'iso-preserve-3d' : ''
            }`}
          >
            {/* 3×3 Terraced Ward Plateaus */}
            <BoardSectorsGrid
              sectorsWithTiles={sectorsWithTiles}
              is3D={is3D}
              canMove={canMove}
              humanPlayer={humanPlayer}
              showMonumentLabel={showMonumentLabel}
              replenishedTileKeys={replenishedTileKeys}
              guidedTargetKey={guidedTargetKey}
              monumentKey={monumentKey}
              onSelect={handleTileClickGuarded}
              onHover={setHoveredTile}
              onToggleMonument={setMonumentKey}
            />

            {/* Teleportation Light Beams & Double Energy Rings (Low -> High) */}
            <div
              className={`pointer-events-none absolute inset-0 ${
                is3D ? 'iso-preserve-3d' : ''
              }`}
              aria-hidden="true"
            >
              {teleportBeams.map((beam) => (
                <div
                  key={beam.id}
                  style={{
                    left: `${((beam.x + 0.5) / 9) * 100}%`,
                    top: `${((beam.y + 0.5) / 9) * 100}%`,
                    transform: is3D
                      ? `translateZ(${beam.z + 2}px)`
                      : undefined,
                  }}
                  className={`absolute ${is3D ? 'iso-preserve-3d' : ''}`}
                >
                  {/* Surface energy ring burst */}
                  <span className="absolute w-10 h-10 rounded-full border-2 border-emerald-accent shadow-[0_0_16px_rgba(76,214,160,0.85)] animate-teleport-ring" />
                  <span className="absolute w-6 h-6 rounded-full border-2 border-brass shadow-[0_0_14px_rgba(244,216,138,0.85)] animate-teleport-ring" />

                  {/* Intersecting vertical halftone light pillar */}
                  {is3D && (
                    <>
                      <div
                        style={{
                          transform: 'translate(-50%, -100%) rotateX(-90deg)',
                          transformOrigin: 'bottom center',
                        }}
                        className="absolute left-0 top-0 iso-preserve-3d"
                      >
                        <span className="block w-8 h-32 rounded-t-full halftone-teleport-beam animate-teleport-beam origin-bottom" />
                      </div>
                      <div
                        style={{
                          transform:
                            'translate(-50%, -100%) rotateZ(90deg) rotateX(-90deg)',
                          transformOrigin: 'bottom center',
                        }}
                        className="absolute left-0 top-0 iso-preserve-3d"
                      >
                        <span className="block w-8 h-32 rounded-t-full halftone-teleport-beam animate-teleport-beam origin-bottom" />
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Elevated Landing Ring Ripples */}
            <div
              className={`pointer-events-none absolute inset-0 ${
                is3D ? 'iso-preserve-3d' : ''
              }`}
              aria-hidden="true"
            >
              {ripples.map((r) => (
                <span
                  key={r.id}
                  style={{
                    left: `${((r.x + 0.5) / 9) * 100}%`,
                    top: `${((r.y + 0.5) / 9) * 100}%`,
                    transform: is3D ? `translateZ(${r.z + 3}px)` : undefined,
                  }}
                  className="absolute w-8 h-8 rounded-full border-2 border-brass animate-tile-ripple"
                />
              ))}

              {eventFlashTile && (
                <div
                  key={eventFlashTile.id}
                  style={{
                    left: `${((eventFlashTile.x + 0.5) / 9) * 100}%`,
                    top: `${((eventFlashTile.y + 0.5) / 9) * 100}%`,
                    transform: is3D
                      ? `translateZ(${getTileElevation(eventFlashTile.x, eventFlashTile.y) + 4}px)`
                      : undefined,
                  }}
                  className="absolute"
                >
                  <span
                    className={`absolute w-12 h-12 rounded-full border-2 animate-teleport-ring ${
                      eventFlashTile.polarity === 'opportunity'
                        ? 'border-emerald-accent shadow-[0_0_20px_rgba(76,214,160,0.9)]'
                        : eventFlashTile.polarity === 'hazard'
                          ? 'border-crimson shadow-[0_0_20px_rgba(242,107,112,0.9)]'
                          : 'border-brass shadow-[0_0_20px_rgba(244,216,138,0.9)]'
                    }`}
                  />
                  <span
                    className={`absolute w-7 h-7 rounded-full border-2 animate-teleport-ring ${
                      eventFlashTile.polarity === 'opportunity'
                        ? 'border-emerald-accent'
                        : eventFlashTile.polarity === 'hazard'
                          ? 'border-crimson'
                          : 'border-brass'
                    }`}
                  />
                </div>
              )}

              {guidedTargetKey &&
                (() => {
                  const [gxRaw, gyRaw] = guidedTargetKey.split(',');
                  const gx = Number.parseInt(gxRaw ?? '', 10);
                  const gy = Number.parseInt(gyRaw ?? '', 10);
                  if (!Number.isFinite(gx) || !Number.isFinite(gy)) return null;
                  const gz = getTileElevation(gx, gy);

                  return (
                    <div
                      style={{
                        left: `${((gx + 0.5) / 9) * 100}%`,
                        top: `${((gy + 0.5) / 9) * 100}%`,
                        transform: is3D ? `translateZ(${gz + 3}px)` : undefined,
                      }}
                      className={`absolute ${is3D ? 'iso-preserve-3d' : ''}`}
                    >
                      <span className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 border-brass shadow-[0_0_18px_rgba(244,216,138,0.9)] animate-ping" />
                      {is3D && (
                        <div
                          style={{
                            transform:
                              'translate(-50%, -100%) translateZ(26px) rotateZ(var(--cam-rot-z)) rotateX(var(--cam-rot-x)) translateZ(36px)',
                            transformOrigin: 'bottom center',
                          }}
                          className="absolute left-0 top-0 pointer-events-none"
                        >
                          <div className="px-2 py-1 bg-primary text-on-primary border border-brass text-[9px] font-bold uppercase tracking-wider whitespace-nowrap shadow-[0_0_16px_rgba(244,216,138,0.85)] animate-think-bubble">
                            Click ({gx}, {gy})
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
            </div>

            {/* Pawns Overlay Layer (3D Sculpted Figurines in 3D mode, SVG in 2D mode) */}
            <div
              className={`pointer-events-none absolute inset-0 ${
                is3D ? 'iso-preserve-3d' : 'overflow-hidden'
              }`}
              aria-hidden="true"
            >
              {playersWithOffsets.map(({ player, offsetX, offsetY }) => {
                if (hiddenForIntroIds.has(player.id)) return null;

                const isHuman = player.account_id !== null;
                const meta = PERSONA_METADATA[player.persona];
                const moveAnim = moveAnimById.get(player.id);
                const tpOverride = teleportOverrideById.get(player.id);
                const isLeaping = leapingIds.has(player.id);
                const visX = tpOverride ? tpOverride.x : player.x;
                const visY = tpOverride ? tpOverride.y : player.y;

                const tile = tileMap.get(`${Math.round(visX)},${Math.round(visY)}`);
                const wardName = tile
                  ? DISTRICT_METADATA[tile.district].name
                  : '';
                const elev = tile
                  ? DISTRICT_METADATA[tile.district].towerHeight
                  : 0;
                const visZ = tpOverride ? tpOverride.z : elev;

                const isTeleporting =
                  moveAnim === 'teleport_depart' ||
                  moveAnim === 'teleport_arrive';

                if (is3D) {
                  const anim3dClass = isLeaping
                    ? ''
                    : moveAnim === 'leap_down'
                      ? 'animate-pawn-3d-leap-down'
                      : moveAnim === 'teleport_depart'
                        ? 'animate-pawn-3d-teleport-depart'
                        : moveAnim === 'teleport_arrive'
                          ? 'animate-pawn-3d-teleport-arrive'
                          : moveAnim === 'hop'
                            ? 'animate-pawn-3d-hop'
                            : moveAnim === 'drop'
                              ? 'animate-pawn-3d-drop'
                              : '';

                  return (
                    <div
                      key={player.id}
                      ref={(el) => {
                        if (el) pawnAnchorRefs.current.set(player.id, el);
                        else pawnAnchorRefs.current.delete(player.id);
                      }}
                      style={{
                        left: `${((visX + 0.5) / 9) * 100}%`,
                        top: `${((visY + 0.5) / 9) * 100}%`,
                        transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) translateZ(${visZ + 1.5}px)`,
                      }}
                      className={`absolute iso-preserve-3d ${
                        isTeleporting || isLeaping
                          ? 'transition-none'
                          : 'transition-[left,top,transform] duration-500 ease-out'
                      }`}
                      title={`${isHuman ? 'You' : 'Rival'} · ${meta.name}`}
                    >
                      <div
                        ref={(el) => {
                          if (el) pawnInnerRefs.current.set(player.id, el);
                          else pawnInnerRefs.current.delete(player.id);
                        }}
                        className={`iso-preserve-3d ${anim3dClass}`}
                      >
                        <SculptedPawn3D
                          persona={player.persona}
                          isHuman={isHuman}
                          isBankrupt={player.bankrupt}
                          isThinking={thinkingPlayerId === player.id}
                          showCallout={showSpawnCallouts}
                          calloutLabel={`${isHuman ? 'You' : meta.name} · ${wardName}`}
                        />
                      </div>
                    </div>
                  );
                }

                const anim2dClass =
                  moveAnim === 'leap_down'
                    ? 'animate-pawn-leap-down'
                    : isTeleporting
                      ? 'animate-pawn-teleport'
                      : moveAnim === 'hop'
                        ? 'animate-pawn-hop'
                        : 'animate-pawn-drop';

                return (
                  <div
                    key={player.id}
                    style={{
                      left: `${((visX + 0.5) / 9) * 100}%`,
                      top: `${((visY + 0.5) / 9) * 100}%`,
                      transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`,
                      transformOrigin: 'center center',
                    }}
                    className={`absolute flex flex-col items-center ${
                      isTeleporting
                        ? 'transition-none'
                        : 'transition-[left,top,transform] duration-500 ease-out'
                    } ${isHuman ? 'z-20' : 'z-10'} ${
                      player.bankrupt ? 'opacity-35 grayscale' : ''
                    }`}
                    title={`${isHuman ? 'You' : 'Rival'} · ${meta.name}`}
                  >
                    {thinkingPlayerId === player.id && (
                      <div className="flex flex-col items-center mb-0.5 animate-think-bubble">
                        <div className="px-2 py-1 rounded-full bg-surface/95 border border-brass shadow-[0_0_12px_rgba(244,216,138,0.45)] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-brass animate-think-dot-1" />
                          <span className="w-1.5 h-1.5 rounded-full bg-brass animate-think-dot-2" />
                          <span className="w-1.5 h-1.5 rounded-full bg-brass animate-think-dot-3" />
                        </div>
                      </div>
                    )}

                    {showSpawnCallouts && (
                      <span className="mb-1 px-1.5 py-0.5 bg-surface border border-brass text-[9px] font-semibold whitespace-nowrap text-cream shadow-md">
                        {isHuman ? 'You' : meta.name} · {wardName}
                      </span>
                    )}

                    <div className={`flex flex-col items-center ${anim2dClass}`}>
                      <PersonaPawnSvg
                        persona={player.persona}
                        className={
                          isHuman
                            ? 'w-7 h-8 sm:w-8 sm:h-9 drop-shadow-md'
                            : 'w-6 h-7 sm:w-7 sm:h-8 drop-shadow-sm'
                        }
                      />
                      {isHuman && (
                        <span className="-mt-1 px-1 py-px bg-primary text-on-primary border border-brass text-[8px] font-bold uppercase tracking-wider leading-none">
                          You
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Centered Bottom Board Status & Visual Key Bar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1.5rem)] pointer-events-none halftone-panel backdrop-blur-xs border halftone-border border-cream/30 shadow-lg px-3.5 py-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px]">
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
                ? is3D
                  ? 'Click any highlighted square (1 tile away) to move.'
                  : 'Drag to pan · Scroll to zoom · Click a highlighted square to move.'
                : is3D
                  ? 'Drag board to orbit · Hover a tile or Monument to inspect.'
                  : 'Drag to pan · Scroll to zoom · Hover a tile or Monument to inspect.'}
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
