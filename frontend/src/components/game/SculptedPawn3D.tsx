import { memo } from 'react';
import { PERSONA_METADATA } from '../../constants/gameData';
import type { PersonaType } from '../../types/game';
import { Prism3D } from './Prism3D';

interface SculptedPawn3DProps {
  persona: PersonaType;
  isHuman: boolean;
  isBankrupt?: boolean;
  isThinking?: boolean;
  showCallout?: boolean;
  calloutLabel?: string;
  showShadow?: boolean;
}

export const SculptedPawn3D = memo(function SculptedPawn3D({
  persona,
  isHuman,
  isBankrupt = false,
  isThinking = false,
  showCallout = false,
  calloutLabel,
  showShadow = true,
}: SculptedPawn3DProps) {
  const meta = PERSONA_METADATA[persona];
  const tokenColor = isBankrupt ? '#5A6170' : meta.tokenColor;
  const tokenAccent = isBankrupt ? '#8C93A2' : meta.tokenAccent;

  const baseW = isHuman ? 24 : 20;
  const baseH = isHuman ? 7 : 6;
  const bodyW = isHuman ? 14 : 12;
  const bodyH = isHuman ? 22 : 18;
  const collarW = isHuman ? 18 : 15;
  const collarH = isHuman ? 4 : 3.5;
  const headW = isHuman ? 12 : 10;
  const headH = isHuman ? 10 : 9;

  const zCollar = baseH + bodyH;
  const zHead = zCollar + collarH;
  const zFinial = zHead + headH;
  const tagZ = isHuman ? 56 : 48;

  return (
    <div className="pointer-events-none relative w-1 h-1 iso-preserve-3d">
      {/* Grounded contact shadow */}
      {showShadow && (
        <span
          style={{
            transform: 'translate(-50%, -50%) translateZ(0.5px)',
          }}
          className={`absolute left-1/2 top-1/2 rounded-full soft-contact-shadow ${
            isHuman ? 'w-8 h-8' : 'w-6 h-6'
          }`}
        />
      )}

      {/* Brass halo ring for player's pawn */}
      {isHuman && (
        <span
          style={{
            transform: 'translate(-50%, -50%) translateZ(1px)',
          }}
          className="absolute left-1/2 top-1/2 w-9 h-9 rounded-full border-2 border-brass/85 shadow-[0_0_14px_rgba(244,216,138,0.7)]"
        />
      )}

      {/* Tier 1: Pedestal Base */}
      <Prism3D
        width={baseW}
        depth={baseW}
        height={baseH}
        zBase={0}
        color={tokenColor}
        borderColor={tokenAccent}
      />

      {/* Tier 2: Halftone Pillar Body */}
      <Prism3D
        width={bodyW}
        depth={bodyW}
        height={bodyH}
        zBase={baseH}
        color={tokenColor}
        borderColor={tokenAccent}
      />

      {/* Tier 3: Accent Collar Band */}
      <Prism3D
        width={collarW}
        depth={collarW}
        height={collarH}
        zBase={zCollar}
        color={tokenAccent}
        borderColor={tokenColor}
      />

      {/* Tier 4: Crown Head Block */}
      <Prism3D
        width={headW}
        depth={headW}
        height={headH}
        zBase={zHead}
        color={tokenColor}
        borderColor={tokenAccent}
      />

      {/* Tier 5: Persona-Distinctive 3D Finial */}
      {persona === 'fresh_graduate' && (
        <Prism3D
          width={isHuman ? 17 : 14}
          depth={isHuman ? 17 : 14}
          height={isHuman ? 3 : 2.5}
          zBase={zFinial}
          color={tokenColor}
          borderColor={tokenAccent}
          rotateZDeg={45}
        />
      )}

      {persona === 'family' && (
        <Prism3D
          width={isHuman ? 14 : 11}
          depth={isHuman ? 14 : 11}
          height={isHuman ? 4 : 3.5}
          zBase={zFinial}
          color={tokenAccent}
          borderColor={tokenColor}
        />
      )}

      {persona === 'freelancer' && (
        <Prism3D
          width={isHuman ? 15 : 12}
          depth={isHuman ? 8 : 6.5}
          height={isHuman ? 4.5 : 3.5}
          zBase={zFinial}
          color={tokenAccent}
          borderColor={tokenColor}
        />
      )}

      {persona === 'debt_survivor' && (
        <Prism3D
          width={isHuman ? 13 : 11}
          depth={isHuman ? 9 : 7.5}
          height={isHuman ? 4.5 : 3.5}
          zBase={zFinial}
          color={tokenAccent}
          borderColor={tokenColor}
        />
      )}

      {/* Billboarded floating thinking emoticon, YOU badge & optional spawn callout */}
      {(isHuman || isThinking || (showCallout && calloutLabel)) && (
        <div
          style={{
            transform: `translate(-50%, -100%) translateZ(${tagZ}px) rotateZ(var(--cam-rot-z)) rotateX(var(--cam-rot-x)) translateZ(44px)`,
            transformOrigin: 'bottom center',
          }}
          className="absolute left-1/2 top-1/2 pt-4 pb-1 px-3 flex flex-col items-center gap-0.5 whitespace-nowrap"
        >
          {isThinking && (
            <div className="flex flex-col items-center mb-0.5 animate-think-bubble">
              <div className="px-2.5 py-1.5 rounded-full bg-surface/95 border border-brass shadow-[0_0_12px_rgba(244,216,138,0.45)] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-brass animate-think-dot-1" />
                <span className="w-1.5 h-1.5 rounded-full bg-brass animate-think-dot-2" />
                <span className="w-1.5 h-1.5 rounded-full bg-brass animate-think-dot-3" />
              </div>
              <span className="w-1.5 h-1.5 rounded-full bg-surface border border-brass/80 mt-0.5" />
              <span className="w-1 h-1 rounded-full bg-brass/80 mt-0.5" />
            </div>
          )}
          {showCallout && calloutLabel && (
            <span className="px-1.5 py-0.5 bg-surface border border-brass text-[9px] font-semibold text-cream shadow-md">
              {calloutLabel}
            </span>
          )}
          {isHuman && (
            <span className="px-1.5 py-px bg-primary text-on-primary border border-brass text-[8px] font-bold uppercase tracking-wider leading-none shadow-md">
              You
            </span>
          )}
        </div>
      )}
    </div>
  );
});
