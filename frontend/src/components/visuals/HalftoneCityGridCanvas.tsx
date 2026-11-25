import { useEffect, useRef } from 'react';
import { DISTRICT_METADATA } from '../../constants/gameData';
import { useTheme } from '../../context/useTheme';
import type { DistrictType } from '../../types/game';

export interface CityGridHoverInfo {
  x: number;
  y: number;
  district: DistrictType;
  isMonument: boolean;
}

interface HalftoneCityGridCanvasProps {
  className?: string;
  onHoverTile?: (info: CityGridHoverInfo | null) => void;
}

const DISTRICT_GRID: DistrictType[][] = [
  ['university', 'residential', 'bank'],
  ['market', 'city_center', 'office'],
  ['slums', 'hospital', 'investment'],
];

const SEALED_EVENT_TILES = new Set([
  '0,0',
  '2,1',
  '3,0',
  '5,2',
  '6,0',
  '8,2',
  '0,4',
  '2,5',
  '3,3',
  '5,4',
  '6,3',
  '7,5',
  '1,6',
  '2,8',
  '4,8',
  '6,7',
  '8,6',
]);

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

export function HalftoneCityGridCanvas({
  className = '',
  onHoverTile,
}: HalftoneCityGridCanvasProps) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onHoverRef = useRef(onHoverTile);
  onHoverRef.current = onHoverTile;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isLight = theme === 'light';
    const palette = isLight
      ? {
          ambient: 'rgba(51, 104, 160, 0.16)',
          monumentCenter: 'rgba(51, 104, 160, 0.96)',
          hover: 'rgba(16, 38, 66, 0.95)',
          stepEvent: 'rgba(51, 104, 160, 0.95)',
          stepMove: 'rgba(22, 122, 85, 0.88)',
          divider: 'rgba(51, 104, 160, 0.55)',
          baseAlpha: 0.42,
          monumentAlpha: 0.68,
          eventAlpha: 0.9,
        }
      : {
          ambient: 'rgba(252, 241, 208, 0.11)',
          monumentCenter: 'rgba(244, 216, 138, 0.96)',
          hover: 'rgba(252, 241, 208, 0.96)',
          stepEvent: 'rgba(244, 216, 138, 0.95)',
          stepMove: 'rgba(76, 214, 160, 0.88)',
          divider: 'rgba(244, 216, 138, 0.6)',
          baseAlpha: 0.34,
          monumentAlpha: 0.62,
          eventAlpha: 0.88,
        };

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let width = 0;
    let height = 0;
    let hoveredCell: { x: number; y: number } | null = null;
    let rafId = 0;
    let isPageHidden = document.hidden;

    function getBoardGeometry() {
      const pad = 18;
      const size = Math.max(180, Math.min(width, height) - pad * 2);
      const startX = (width - size) / 2;
      const startY = (height - size) / 2;
      const cell = size / 9;
      return { size, startX, startY, cell };
    }

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 260);
      height = Math.max(rect.height, 260);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(time: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const { size, startX, startY, cell } = getBoardGeometry();
      const pulse = prefersReducedMotion
        ? 0.5
        : (Math.sin(time * 0.0025) + 1) * 0.5;

      // Ambient halftone margin screen
      const bgStep = 10;
      ctx.fillStyle = palette.ambient;
      for (let py = bgStep / 2; py < height; py += bgStep) {
        for (let px = bgStep / 2; px < width; px += bgStep) {
          if (
            px >= startX - 4 &&
            px <= startX + size + 4 &&
            py >= startY - 4 &&
            py <= startY + size + 4
          ) {
            continue;
          }
          ctx.beginPath();
          ctx.arc(px, py, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 9x9 Halftone City Grid
      for (let gy = 0; gy < 9; gy += 1) {
        for (let gx = 0; gx < 9; gx += 1) {
          const district =
            DISTRICT_GRID[Math.floor(gy / 3)][Math.floor(gx / 3)];
          const [dr, dg, db] = hexToRgb(
            DISTRICT_METADATA[district].badgeColor,
          );
          const isMonument = gx % 3 === 1 && gy % 3 === 1;
          const isEvent = !isMonument && SEALED_EVENT_TILES.has(`${gx},${gy}`);

          const cellX = startX + gx * cell;
          const cellY = startY + gy * cell;

          let isHovered = false;
          let isInOneStepRange = false;
          if (hoveredCell) {
            isHovered = hoveredCell.x === gx && hoveredCell.y === gy;
            const dist = Math.max(
              Math.abs(hoveredCell.x - gx),
              Math.abs(hoveredCell.y - gy),
            );
            isInOneStepRange = !isMonument && dist === 1;
          }

          // Cell halftone dot matrix (3x3 dots per cell)
          const sub = cell / 3;
          for (let sy = 0; sy < 3; sy += 1) {
            for (let sx = 0; sx < 3; sx += 1) {
              const dotX = cellX + (sx + 0.5) * sub;
              const dotY = cellY + (sy + 0.5) * sub;
              const isCenterDot = sx === 1 && sy === 1;

              let r = Math.max(0.85, cell * 0.045);
              let fill = `rgba(${dr}, ${dg}, ${db}, ${palette.baseAlpha})`;

              if (isMonument) {
                r = isCenterDot
                  ? cell * (0.14 + pulse * 0.03)
                  : cell * 0.07;
                fill = isCenterDot
                  ? palette.monumentCenter
                  : `rgba(${dr}, ${dg}, ${db}, ${palette.monumentAlpha})`;
              } else if (isHovered) {
                r = cell * 0.11;
                fill = palette.hover;
              } else if (isInOneStepRange) {
                r = isCenterDot ? cell * 0.12 : cell * 0.085;
                fill =
                  isEvent && isCenterDot
                    ? palette.stepEvent
                    : palette.stepMove;
              } else if (isEvent && isCenterDot) {
                r = cell * 0.105;
                fill = `rgba(${dr}, ${dg}, ${db}, ${palette.eventAlpha})`;
              }

              ctx.fillStyle = fill;
              ctx.beginPath();
              ctx.arc(dotX, dotY, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Sector divider dots (3x3 district boundaries)
      ctx.fillStyle = palette.divider;
      for (const idx of [3, 6]) {
        const vx = startX + idx * cell;
        const hy = startY + idx * cell;
        for (let step = 2; step < size; step += 6) {
          ctx.beginPath();
          ctx.arc(vx, startY + step, 1.05, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(startX + step, hy, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion && !isPageHidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    }

    function handlePointerMove(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const { size, startX, startY, cell } = getBoardGeometry();

      if (
        px >= startX &&
        px < startX + size &&
        py >= startY &&
        py < startY + size
      ) {
        const gx = Math.min(8, Math.max(0, Math.floor((px - startX) / cell)));
        const gy = Math.min(8, Math.max(0, Math.floor((py - startY) / cell)));
        if (!hoveredCell || hoveredCell.x !== gx || hoveredCell.y !== gy) {
          hoveredCell = { x: gx, y: gy };
          const district =
            DISTRICT_GRID[Math.floor(gy / 3)][Math.floor(gx / 3)];
          onHoverRef.current?.({
            x: gx,
            y: gy,
            district,
            isMonument: gx % 3 === 1 && gy % 3 === 1,
          });
          if (prefersReducedMotion) draw(0);
        }
      } else if (hoveredCell !== null) {
        hoveredCell = null;
        onHoverRef.current?.(null);
        if (prefersReducedMotion) draw(0);
      }
    }

    function handlePointerLeave() {
      if (hoveredCell !== null) {
        hoveredCell = null;
        onHoverRef.current?.(null);
        if (prefersReducedMotion) draw(0);
      }
    }

    function handleVisibilityChange() {
      isPageHidden = document.hidden;
      if (isPageHidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!prefersReducedMotion && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    }

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion || isPageHidden) draw(0);
    });
    observer.observe(canvas);

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (prefersReducedMotion || isPageHidden) {
      draw(0);
    } else {
      rafId = window.requestAnimationFrame(draw);
    }

    return () => {
      observer.disconnect();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`w-full h-full block cursor-crosshair ${className}`}
    />
  );
}
