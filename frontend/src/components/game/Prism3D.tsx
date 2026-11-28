import { memo } from 'react';
import { shadeHex } from '../../utils/color';

export interface Prism3DProps {
  width: number;
  depth: number;
  height: number;
  zBase: number;
  xOffset?: number;
  yOffset?: number;
  color: string;
  topColor?: string;
  borderColor: string;
  rotateZDeg?: number;
}

export const Prism3D = memo(function Prism3D({
  width,
  depth,
  height,
  zBase,
  xOffset = 0,
  yOffset = 0,
  color,
  topColor,
  borderColor,
  rotateZDeg = 0,
}: Prism3DProps) {
  const topBg = shadeHex(topColor ?? color, 1.08);
  const frontBg = shadeHex(color, 0.96);
  const backBg = shadeHex(color, 0.58);
  const rightBg = shadeHex(color, 0.72);
  const leftBg = shadeHex(color, 0.85);

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${depth}px`,
        transform: `translate(calc(-50% + ${xOffset}px), calc(-50% + ${yOffset}px)) translateZ(${zBase}px)${
          rotateZDeg ? ` rotateZ(${rotateZDeg}deg)` : ''
        }`,
      }}
      className="pointer-events-none absolute left-1/2 top-1/2 iso-preserve-3d"
    >
      {/* Top cap */}
      <span
        style={{
          backgroundColor: topBg,
          borderColor,
          transform: `translateZ(${height}px)`,
        }}
        className="absolute inset-0 border halftone-pawn-face"
      />

      {/* Front (+Y) wall */}
      <span
        style={{
          width: `${width}px`,
          height: `${height}px`,
          backgroundColor: frontBg,
          borderColor,
          transformOrigin: 'bottom center',
          transform: 'rotateX(-90deg)',
        }}
        className="absolute left-0 bottom-0 border halftone-pawn-face"
      />

      {/* Back (-Y) wall */}
      <span
        style={{
          width: `${width}px`,
          height: `${height}px`,
          backgroundColor: backBg,
          borderColor,
          transformOrigin: 'top center',
          transform: 'rotateX(90deg)',
        }}
        className="absolute left-0 top-0 border halftone-pawn-face"
      />

      {/* Right (+X) wall */}
      <span
        style={{
          width: `${height}px`,
          height: `${depth}px`,
          backgroundColor: rightBg,
          borderColor,
          transformOrigin: 'right center',
          transform: 'rotateY(90deg)',
        }}
        className="absolute right-0 top-0 border halftone-pawn-face"
      />

      {/* Left (-X) wall */}
      <span
        style={{
          width: `${height}px`,
          height: `${depth}px`,
          backgroundColor: leftBg,
          borderColor,
          transformOrigin: 'left center',
          transform: 'rotateY(-90deg)',
        }}
        className="absolute left-0 top-0 border halftone-pawn-face"
      />
    </div>
  );
});
