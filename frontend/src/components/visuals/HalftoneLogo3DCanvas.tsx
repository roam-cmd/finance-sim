import { useEffect, useRef, useState } from 'react';
import { DISTRICT_METADATA } from '../../constants/gameData';
import { useTheme } from '../../context/useTheme';
import type { DistrictType } from '../../types/game';

interface HalftoneLogo3DCanvasProps {
  className?: string;
}

interface DotPoint3D {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  district: DistrictType | null;
  colorRgb: [number, number, number];
  sizeScale: number;
}

interface WardPinAnchor {
  district: DistrictType;
  x: number;
  y: number;
  z: number;
  colorRgb: [number, number, number];
}

interface HoveredPinState {
  district: DistrictType;
  x: number;
  y: number;
  canvasWidth: number;
}

const WARD_GRID: ReadonlyArray<
  ReadonlyArray<{ district: DistrictType; height: number }>
> = [
  [
    { district: 'university', height: 0.62 },
    { district: 'residential', height: 0.42 },
    { district: 'bank', height: 0.78 },
  ],
  [
    { district: 'market', height: 0.54 },
    { district: 'city_center', height: 1.02 },
    { district: 'office', height: 0.84 },
  ],
  [
    { district: 'slums', height: 0.34 },
    { district: 'hospital', height: 0.58 },
    { district: 'investment', height: 0.92 },
  ],
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function buildNineWardsScene(isLight: boolean): {
  points: DotPoint3D[];
  pins: WardPinAnchor[];
} {
  const points: DotPoint3D[] = [];
  const pins: WardPinAnchor[] = [];

  const ringColor: [number, number, number] = isLight
    ? [51, 104, 160]
    : [244, 216, 138];
  const keystoneColor: [number, number, number] = isLight
    ? [19, 107, 74]
    : [76, 214, 160];
  const orbitColor: [number, number, number] = isLight
    ? [13, 34, 61]
    : [252, 241, 208];

  const baseY = -0.36;
  const cellSpacing = 0.68;
  const halfBlock = 0.22;

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const ward = WARD_GRID[row][col];
      const isCenter = row === 1 && col === 1;
      const cx = (col - 1) * cellSpacing;
      const cz = (row - 1) * cellSpacing;
      const topY = baseY + ward.height;
      const rgb = hexToRgb(DISTRICT_METADATA[ward.district].badgeColor);

      // Anchor point for the teardrop map pin floating cleanly above each ward rooftop
      pins.push({
        district: ward.district,
        x: cx,
        y: topY + (isCenter ? 0.32 : 0.14),
        z: cz,
        colorRgb: rgb,
      });

      // Top roof face halftone grid (4×4 dots)
      const gridN = 4;
      for (let gx = 0; gx < gridN; gx += 1) {
        for (let gz = 0; gz < gridN; gz += 1) {
          const tx = -halfBlock + (gx / (gridN - 1)) * halfBlock * 2;
          const tz = -halfBlock + (gz / (gridN - 1)) * halfBlock * 2;
          points.push({
            x: cx + tx,
            y: topY,
            z: cz + tz,
            nx: 0,
            ny: 1,
            nz: 0,
            district: ward.district,
            colorRgb: rgb,
            sizeScale: isCenter ? 1.12 : 1.0,
          });
        }
      }

      // 4 vertical pillar faces sampled in halftone rows
      const heightSteps = Math.max(3, Math.round(ward.height * 6));
      for (let hi = 0; hi < heightSteps; hi += 1) {
        const py = baseY + (hi / heightSteps) * ward.height;
        for (let s = 0; s < 3; s += 1) {
          const offset = -halfBlock + (s / 2) * halfBlock * 2;
          points.push({
            x: cx + offset,
            y: py,
            z: cz + halfBlock,
            nx: 0,
            ny: 0.15,
            nz: 1,
            district: ward.district,
            colorRgb: rgb,
            sizeScale: 0.82,
          });
          points.push({
            x: cx + offset,
            y: py,
            z: cz - halfBlock,
            nx: 0,
            ny: 0.15,
            nz: -1,
            district: ward.district,
            colorRgb: rgb,
            sizeScale: 0.82,
          });
          if (s === 1) {
            points.push({
              x: cx - halfBlock,
              y: py,
              z: cz + offset,
              nx: -1,
              ny: 0.15,
              nz: 0,
              district: ward.district,
              colorRgb: rgb,
              sizeScale: 0.82,
            });
            points.push({
              x: cx + halfBlock,
              y: py,
              z: cz + offset,
              nx: 1,
              ny: 0.15,
              nz: 0,
              district: ward.district,
              colorRgb: rgb,
              sizeScale: 0.82,
            });
          }
        }
      }

      // Subtle diamond spire on City Center
      if (isCenter) {
        for (let ring = 0; ring < 2; ring += 1) {
          const r = 0.12 - ring * 0.05;
          const sy = topY + 0.1 + ring * 0.08;
          const count = ring === 0 ? 6 : 1;
          for (let k = 0; k < count; k += 1) {
            const a = (k / count) * Math.PI * 2;
            points.push({
              x: Math.cos(a) * r,
              y: sy,
              z: Math.sin(a) * r,
              nx: Math.cos(a),
              ny: 0.7,
              nz: Math.sin(a),
              district: ward.district,
              colorRgb: orbitColor,
              sizeScale: 1.05,
            });
          }
        }
      }
    }
  }

  // Outer engraved circular ledger seal base
  for (const radius of [1.26, 1.42]) {
    const count = radius > 1.3 ? 48 : 36;
    for (let i = 0; i < count; i += 1) {
      const theta = (i / count) * Math.PI * 2;
      const isCompassNode = radius > 1.3 && i % 6 === 0;
      points.push({
        x: Math.cos(theta) * radius,
        y: baseY - 0.04,
        z: Math.sin(theta) * radius,
        nx: Math.cos(theta) * 0.4,
        ny: 0.9,
        nz: Math.sin(theta) * 0.4,
        district: null,
        colorRgb: isCompassNode ? keystoneColor : ringColor,
        sizeScale: isCompassNode ? 1.3 : 0.74,
      });
    }
  }

  return { points, pins };
}

/**
 * Draws a crisp teardrop map pin whose tip lands right at (tipX, tipY).
 */
function drawTeardropPin(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  size: number,
  fill: string,
  stroke: string,
  dotColor: string,
  isHovered: boolean,
) {
  const r = size * 0.46;
  const headY = tipY - size * 0.88;

  ctx.save();
  if (isHovered) {
    // Subtle pulsing target halo around pin tip
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(tipX, tipY, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Teardrop silhouette
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.bezierCurveTo(
    tipX - r * 0.95,
    tipY - size * 0.36,
    tipX - r * 1.1,
    headY + r * 0.25,
    tipX - r,
    headY,
  );
  ctx.arc(tipX, headY, r, Math.PI, 0, false);
  ctx.bezierCurveTo(
    tipX + r * 1.1,
    headY + r * 0.25,
    tipX + r * 0.95,
    tipY - size * 0.36,
    tipX,
    tipY,
  );
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = isHovered ? 2 : 1.3;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Inner printed-dot eyelet inside the pin head
  ctx.beginPath();
  ctx.arc(tipX, headY, r * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = dotColor;
  ctx.fill();
  ctx.restore();
}

export function HalftoneLogo3DCanvas({
  className = '',
}: HalftoneLogo3DCanvasProps) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredPin, setHoveredPin] = useState<HoveredPinState | null>(null);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isLight = theme === 'light';
    const { points, pins } = buildNineWardsScene(isLight);
    const ambientDotFill = isLight
      ? 'rgba(51, 104, 160, 0.13)'
      : 'rgba(252, 241, 208, 0.095)';
    const pinStroke = isLight ? '#0D223D' : '#FCF1D0';
    const pinEyelet = isLight ? '#EFECE2' : '#010736';

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let isPageHidden = document.hidden;
    let bgCanvas: HTMLCanvasElement | null = null;
    const projectedDots: Array<{
      sx: number;
      sy: number;
      z: number;
      radius: number;
      alpha: number;
      rgb: [number, number, number];
      highlighted: boolean;
    }> = Array.from({ length: points.length }, () => ({
      sx: 0,
      sy: 0,
      z: 0,
      radius: 0,
      alpha: 0,
      rgb: [0, 0, 0],
      highlighted: false,
    }));

    // Smooth orbit controls (drag to rotate, hover pin pauses auto-spin)
    let rotY = 0.62;
    let rotX = 0.56;
    let velY = 0;
    let velX = 0;
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let isPointerInside = false;
    let activeHoverDistrict: DistrictType | null = null;
    let lastTime = performance.now();

    let projectedPins: Array<{
      district: DistrictType;
      tipX: number;
      tipY: number;
      headY: number;
      z: number;
      size: number;
      rgb: [number, number, number];
    }> = [];

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 260);
      height = Math.max(rect.height, 240);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Pre-render static ambient halftone press screen onto an offscreen canvas
      const offscreen = document.createElement('canvas');
      offscreen.width = Math.floor(width * dpr);
      offscreen.height = Math.floor(height * dpr);
      const offCtx = offscreen.getContext('2d');
      if (offCtx) {
        offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const bgStep = 12;
        offCtx.fillStyle = ambientDotFill;
        for (let py = bgStep / 2; py < height; py += bgStep) {
          for (let px = bgStep / 2; px < width; px += bgStep) {
            offCtx.beginPath();
            offCtx.arc(px, py, 0.8, 0, Math.PI * 2);
            offCtx.fill();
          }
        }
        bgCanvas = offscreen;
      }
    }

    function updateHoveredPinState(
      nextDistrict: DistrictType | null,
      tipX: number,
      headY: number,
    ) {
      if (nextDistrict === null) {
        if (activeHoverDistrict !== null) {
          activeHoverDistrict = null;
          setHoveredPin(null);
        }
        return;
      }
      activeHoverDistrict = nextDistrict;
      setHoveredPin((prev) => {
        if (
          prev &&
          prev.district === nextDistrict &&
          Math.abs(prev.x - tipX) < 1.5 &&
          Math.abs(prev.y - headY) < 1.5
        ) {
          return prev;
        }
        return {
          district: nextDistrict,
          x: tipX,
          y: headY,
          canvasWidth: width,
        };
      });
    }

    function draw(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!isDragging) {
        if (!prefersReducedMotion && activeHoverDistrict === null) {
          // Gentle, readable idle spin (pauses whenever hovering a pin)
          rotY += dt * 0.24;
        }
        // Smooth drag inertia decay
        rotY += velY;
        rotX = Math.max(0.22, Math.min(1.12, rotX + velX));
        velY *= 0.9;
        velX *= 0.9;
        if (Math.abs(velY) < 0.0001) velY = 0;
        if (Math.abs(velX) < 0.0001) velX = 0;
      }

      ctx.clearRect(0, 0, width, height);

      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0, width, height);
      }

      const cx = width * 0.5;
      const cy = height * 0.55;
      const scale = Math.min(width, height) * 0.255;
      const cameraDist = 4.6;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const lx = -0.35;
      const ly = 0.78;
      const lz = 0.52;

      for (let i = 0; i < points.length; i += 1) {
        const p = points[i];
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const y1 = p.y;

        const y2 = y1 * cosX - z1 * sinX;
        const z2 = y1 * sinX + z1 * cosX;
        const x2 = x1;

        const nx1 = p.nx * cosY - p.nz * sinY;
        const nz1 = p.nx * sinY + p.nz * cosY;
        const ny2 = p.ny * cosX - nz1 * sinX;
        const nz2 = p.ny * sinX + nz1 * cosX;

        const perspective = cameraDist / (cameraDist - z2);
        const sx = cx + x2 * scale * perspective;
        const sy = cy - y2 * scale * perspective;

        const ndotl = Math.max(0.24, nx1 * lx + ny2 * ly + nz2 * lz);
        const depthFactor = Math.max(0.45, Math.min(1.35, (z2 + 1.8) / 2.6));
        const highlighted =
          activeHoverDistrict !== null && p.district === activeHoverDistrict;
        const dimmed =
          activeHoverDistrict !== null &&
          p.district !== null &&
          p.district !== activeHoverDistrict;

        const baseDot = Math.max(1.35, scale * 0.032);
        const radius =
          baseDot *
          p.sizeScale *
          perspective *
          (0.58 + ndotl * 0.6) *
          (highlighted ? 1.22 : 1);
        const rawAlpha = Math.min(
          0.98,
          Math.max(0.2, depthFactor * (0.44 + ndotl * 0.56)),
        );
        const alpha = dimmed ? rawAlpha * 0.45 : highlighted ? 1 : rawAlpha;

        const slot = projectedDots[i];
        slot.sx = sx;
        slot.sy = sy;
        slot.z = z2;
        slot.radius = radius;
        slot.alpha = alpha;
        slot.rgb = p.colorRgb;
        slot.highlighted = highlighted;
      }

      projectedDots.sort((a, b) => a.z - b.z);

      for (let i = 0; i < projectedDots.length; i += 1) {
        const d = projectedDots[i];
        ctx.fillStyle = `rgba(${d.rgb[0]}, ${d.rgb[1]}, ${d.rgb[2]}, ${d.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.sx, d.sy, d.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Project the 9 teardrop map pins
      projectedPins = pins.map((pin) => {
        const x1 = pin.x * cosY - pin.z * sinY;
        const z1 = pin.x * sinY + pin.z * cosY;
        const y2 = pin.y * cosX - z1 * sinX;
        const z2 = pin.y * sinX + z1 * cosX;
        const perspective = cameraDist / (cameraDist - z2);
        const tipX = cx + x1 * scale * perspective;
        const tipY = cy - y2 * scale * perspective;
        const size = Math.max(15, Math.min(24, 17 * perspective));
        return {
          district: pin.district,
          tipX,
          tipY,
          headY: tipY - size * 0.88,
          z: z2,
          size,
          rgb: pin.colorRgb,
        };
      });

      // Hit-test pointer against pins (front-most pin wins)
      if (isPointerInside && !isDragging) {
        let bestPin: (typeof projectedPins)[number] | null = null;
        let bestDist = Infinity;
        for (const p of projectedPins) {
          const dist = Math.hypot(pointerX - p.tipX, pointerY - p.headY);
          const hitRadius = p.size * 0.95;
          if (dist <= hitRadius) {
            if (!bestPin || p.z > bestPin.z || (Math.abs(p.z - bestPin.z) < 0.1 && dist < bestDist)) {
              bestPin = p;
              bestDist = dist;
            }
          }
        }
        if (bestPin) {
          updateHoveredPinState(bestPin.district, bestPin.tipX, bestPin.headY);
        } else {
          updateHoveredPinState(null, 0, 0);
        }
      } else if (isDragging) {
        updateHoveredPinState(null, 0, 0);
      }

      // Sort pins back-to-front so closer pins render on top
      projectedPins.sort((a, b) => a.z - b.z);

      for (const p of projectedPins) {
        const isHov = activeHoverDistrict === p.district;
        const drawSize = isHov ? p.size * 1.24 : p.size;
        const fill = `rgb(${p.rgb[0]}, ${p.rgb[1]}, ${p.rgb[2]})`;
        drawTeardropPin(
          ctx,
          p.tipX,
          p.tipY,
          drawSize,
          fill,
          pinStroke,
          pinEyelet,
          isHov,
        );
      }

      if (!prefersReducedMotion && !isPageHidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    }

    function handlePointerDown(e: PointerEvent) {
      if (!canvas) return;
      isDragging = true;
      setIsDraggingUI(true);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      velY = 0;
      velX = 0;
      canvas.setPointerCapture(e.pointerId);
      updateHoveredPinState(null, 0, 0);
    }

    function handlePointerMove(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      isPointerInside = true;

      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        const dRotY = dx * 0.008;
        const dRotX = dy * 0.0065;
        rotY += dRotY;
        rotX = Math.max(0.22, Math.min(1.12, rotX + dRotX));
        velY = dRotY * 0.35;
        velX = dRotX * 0.35;
      }

      if (prefersReducedMotion) {
        draw(performance.now());
      }
    }

    function handlePointerUp(e: PointerEvent) {
      if (!canvas) return;
      if (isDragging) {
        isDragging = false;
        setIsDraggingUI(false);
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      }
    }

    function handlePointerLeave() {
      isPointerInside = false;
      if (!isDragging) {
        updateHoveredPinState(null, 0, 0);
        if (prefersReducedMotion) draw(performance.now());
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
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(draw);
      }
    }

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion || isPageHidden) draw(performance.now());
    });
    observer.observe(canvas);

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (prefersReducedMotion || isPageHidden) {
      draw(performance.now());
    } else {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(draw);
    }

    return () => {
      observer.disconnect();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme]);

  const hoveredMeta = hoveredPin
    ? DISTRICT_METADATA[hoveredPin.district]
    : null;

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      <canvas
        ref={canvasRef}
        aria-label="Interactive spinning 3D printed-dot emblem of the Nine Wards with hoverable district map pins"
        role="img"
        className={`w-full h-full block touch-none ${
          isDraggingUI
            ? 'cursor-grabbing'
            : hoveredPin
              ? 'cursor-pointer'
              : 'cursor-grab'
        }`}
      />

      {hoveredPin && hoveredMeta && (
        <div
          role="tooltip"
          style={{
            left: `${Math.min(
              Math.max(104, hoveredPin.x),
              Math.max(104, hoveredPin.canvasWidth - 104),
            )}px`,
            top: `${hoveredPin.y < 96 ? hoveredPin.y + 26 : hoveredPin.y - 16}px`,
            transform:
              hoveredPin.y < 96
                ? 'translate(-50%, 0)'
                : 'translate(-50%, -100%)',
          }}
          className="pointer-events-none absolute z-20 w-48 halftone-surface border-2 halftone-border border-brass px-3 py-2 shadow-xl text-left"
        >
          <div className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: hoveredMeta.badgeColor }}
            />
            <p className="font-dots text-xs font-bold uppercase tracking-wider text-cream truncate">
              {hoveredMeta.name}
            </p>
          </div>
          <p className="text-[10px] font-semibold text-brass mt-0.5">
            {hoveredMeta.monumentName}
          </p>
          <p className="text-[10px] leading-snug text-muted mt-0.5 line-clamp-2">
            {hoveredMeta.theme}
          </p>
        </div>
      )}
    </div>
  );
}
