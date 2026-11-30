import { memo } from 'react';
import type { PersonaType } from '../../types/game';
import { Prism3D } from '../game/Prism3D';

interface DetailedPawn3DProps {
  persona: PersonaType;
}

interface DetailedPawnPalette {
  primary: string;
  deep: string;
  accent: string;
  inlay: string;
}

const DETAILED_PAWN_PALETTES: Record<PersonaType, DetailedPawnPalette> = {
  fresh_graduate: {
    primary: '#2D6A4F',
    deep: '#1D4735',
    accent: '#E6C36A',
    inlay: '#FCF1D0',
  },
  family: {
    primary: '#A46A34',
    deep: '#6E4520',
    accent: '#F2EFE9',
    inlay: '#E6C36A',
  },
  freelancer: {
    primary: '#C44549',
    deep: '#852B2F',
    accent: '#F2EFE9',
    inlay: '#E6C36A',
  },
  debt_survivor: {
    primary: '#4E547A',
    deep: '#333754',
    accent: '#E6C36A',
    inlay: '#D8DEEE',
  },
};

const PILASTER_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-5.6, -5.6],
  [5.6, -5.6],
  [-5.6, 5.6],
  [5.6, 5.6],
];

const MERLON_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-5.0, -5.0],
  [5.0, -5.0],
  [-5.0, 5.0],
  [5.0, 5.0],
];

/**
 * Architectural Staunton-inspired 3D pawn for the LoginPage background.
 */
export const DetailedPawn3D = memo(function DetailedPawn3D({
  persona,
}: DetailedPawn3DProps) {
  const { primary, deep, accent, inlay } = DETAILED_PAWN_PALETTES[persona];

  return (
    <div className="pointer-events-none relative w-1 h-1 iso-preserve-3d">
      {/* 1. Stepped & Chamfered Plinth Base (z: 0 -> 8.2) */}
      <Prism3D
        width={24}
        depth={24}
        height={2.2}
        zBase={0}
        color={deep}
        borderColor={accent}
      />
      <Prism3D
        width={21}
        depth={21}
        height={2.6}
        zBase={2.2}
        color={primary}
        borderColor={accent}
      />
      <Prism3D
        width={18.5}
        depth={18.5}
        height={1.4}
        zBase={4.8}
        color={accent}
        borderColor={deep}
        rotateZDeg={45}
      />
      <Prism3D
        width={16.5}
        depth={16.5}
        height={2.0}
        zBase={6.2}
        color={deep}
        borderColor={accent}
      />

      {/* 2. Tapered & Fluted Column (z: 8.2 -> 23.2) */}
      <Prism3D
        width={13}
        depth={13}
        height={6.0}
        zBase={8.2}
        color={primary}
        borderColor={accent}
      />
      {PILASTER_OFFSETS.map(([xOffset, yOffset]) => (
        <Prism3D
          key={`pilaster-${xOffset}-${yOffset}`}
          width={2.4}
          depth={2.4}
          height={11.5}
          xOffset={xOffset}
          yOffset={yOffset}
          zBase={8.2}
          color={deep}
          borderColor={accent}
        />
      ))}
      <Prism3D
        width={12.4}
        depth={12.4}
        height={1.5}
        zBase={14.2}
        color={accent}
        borderColor={deep}
      />
      <Prism3D
        width={10}
        depth={10}
        height={7.5}
        zBase={15.7}
        color={primary}
        borderColor={accent}
      />
      <Prism3D
        width={10.5}
        depth={10.5}
        height={3.6}
        zBase={17.6}
        color={deep}
        borderColor={accent}
        rotateZDeg={45}
      />

      {/* 3. Turned Collar & Neck (z: 23.2 -> 29.8) */}
      <Prism3D
        width={8.8}
        depth={8.8}
        height={2.0}
        zBase={23.2}
        color={deep}
        borderColor={accent}
      />
      <Prism3D
        width={16.5}
        depth={16.5}
        height={2.0}
        zBase={25.2}
        color={accent}
        borderColor={deep}
      />
      <Prism3D
        width={14.5}
        depth={14.5}
        height={1.6}
        zBase={26.0}
        color={inlay}
        borderColor={deep}
        rotateZDeg={45}
      />
      <Prism3D
        width={9.6}
        depth={9.6}
        height={2.2}
        zBase={27.6}
        color={deep}
        borderColor={accent}
      />

      {/* 4. Faceted Sculpted Head (z: 29.8 -> 39.2) */}
      <Prism3D
        width={10.8}
        depth={10.8}
        height={2.2}
        zBase={29.8}
        color={primary}
        borderColor={accent}
        rotateZDeg={45}
      />
      <Prism3D
        width={12}
        depth={12}
        height={5.8}
        zBase={31.6}
        color={primary}
        borderColor={accent}
      />
      <Prism3D
        width={9.8}
        depth={9.8}
        height={1.8}
        zBase={37.4}
        color={deep}
        borderColor={accent}
      />

      {/* 5. Refined Persona-Specific Architectural Crowns (z: 39.2 -> 48) */}
      {persona === 'fresh_graduate' && (
        <>
          <Prism3D
            width={11}
            depth={11}
            height={1.8}
            zBase={39.2}
            color={deep}
            borderColor={accent}
          />
          <Prism3D
            width={18}
            depth={18}
            height={2.2}
            zBase={41.0}
            color={primary}
            topColor={deep}
            borderColor={accent}
            rotateZDeg={45}
          />
          <Prism3D
            width={3.6}
            depth={3.6}
            height={1.6}
            zBase={43.2}
            color={accent}
            borderColor={deep}
            rotateZDeg={45}
          />
          <Prism3D
            width={1.8}
            depth={1.8}
            height={5.2}
            xOffset={7.6}
            yOffset={0}
            zBase={36.2}
            color={accent}
            borderColor={deep}
          />
          <Prism3D
            width={2.6}
            depth={2.6}
            height={2.2}
            xOffset={7.6}
            yOffset={0}
            zBase={34.0}
            color={inlay}
            borderColor={deep}
          />
        </>
      )}

      {persona === 'family' && (
        <>
          <Prism3D
            width={15.5}
            depth={14.5}
            height={2.0}
            zBase={39.2}
            color={accent}
            borderColor={deep}
          />
          <Prism3D
            width={13.5}
            depth={12}
            height={2.4}
            zBase={41.2}
            color={primary}
            borderColor={accent}
          />
          <Prism3D
            width={10}
            depth={8.8}
            height={2.2}
            zBase={43.6}
            color={primary}
            borderColor={accent}
          />
          <Prism3D
            width={7.6}
            depth={3.6}
            height={1.8}
            zBase={45.8}
            color={inlay}
            borderColor={deep}
          />
          <Prism3D
            width={2.8}
            depth={2.8}
            height={5.6}
            xOffset={4.2}
            yOffset={-2.6}
            zBase={41.2}
            color={deep}
            borderColor={accent}
          />
        </>
      )}

      {persona === 'freelancer' && (
        <>
          <Prism3D
            width={12}
            depth={8.5}
            height={1.8}
            zBase={39.2}
            color={deep}
            borderColor={accent}
          />
          <Prism3D
            width={16}
            depth={4.2}
            height={4.4}
            zBase={41.0}
            color={accent}
            borderColor={deep}
          />
          <Prism3D
            width={3.6}
            depth={5.8}
            height={3.2}
            xOffset={-5.8}
            zBase={39.2}
            color={primary}
            borderColor={accent}
          />
          <Prism3D
            width={3.6}
            depth={5.8}
            height={3.2}
            xOffset={5.8}
            zBase={39.2}
            color={primary}
            borderColor={accent}
          />
          <Prism3D
            width={4.2}
            depth={3.2}
            height={3.4}
            zBase={45.4}
            color={inlay}
            borderColor={deep}
          />
        </>
      )}

      {persona === 'debt_survivor' && (
        <>
          <Prism3D
            width={14.5}
            depth={14.5}
            height={2.4}
            zBase={39.2}
            color={deep}
            borderColor={accent}
          />
          <Prism3D
            width={8.5}
            depth={8.5}
            height={2.6}
            zBase={41.6}
            color={primary}
            borderColor={accent}
          />
          {MERLON_OFFSETS.map(([xOffset, yOffset]) => (
            <Prism3D
              key={`merlon-${xOffset}-${yOffset}`}
              width={3.6}
              depth={3.6}
              height={3.8}
              xOffset={xOffset}
              yOffset={yOffset}
              zBase={41.6}
              color={accent}
              borderColor={deep}
            />
          ))}
        </>
      )}
    </div>
  );
});
