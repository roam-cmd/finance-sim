import { memo } from 'react';
import { DISTRICT_METADATA } from '../../constants/gameData';
import type { DistrictType } from '../../types/game';
import { DistrictMonumentIcon } from './DistrictMonumentIcon';
import { Prism3D } from './Prism3D';

interface DistrictMonument3DProps {
  district: DistrictType;
  showLabel: boolean;
}

const CREAM = '#FCF1D0';
const BRASS = '#F4D88A';
const EMERALD = '#4CD6A0';
const CRIMSON = '#F26B70';

const TALL_MONUMENT_DISTRICTS: ReadonlySet<DistrictType> = new Set([
  'city_center',
  'university',
  'office',
  'investment',
]);

export const DistrictMonument3D = memo(function DistrictMonument3D({
  district,
  showLabel,
}: DistrictMonument3DProps) {
  const { badgeColor, name } = DISTRICT_METADATA[district];
  const labelZ = TALL_MONUMENT_DISTRICTS.has(district) ? 46 : 36;

  return (
    <div
      style={{ transform: 'translateZ(1.5px)' }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center iso-preserve-3d"
      aria-hidden="true"
    >
      <div className="relative w-1 h-1 iso-preserve-3d">
        {/* Grounded contact shadow */}
        <span
          style={{ transform: 'translate(-50%, -50%) translateZ(0.5px)' }}
          className="absolute left-1/2 top-1/2 w-8 h-8 rounded-full soft-contact-shadow"
        />

        {district === 'university' && (
          <>
            <Prism3D width={24} depth={24} height={5} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={13} depth={13} height={21} zBase={5} color={badgeColor} borderColor={BRASS} />
            <Prism3D width={15} depth={15} height={5} zBase={26} color={BRASS} borderColor={badgeColor} />
            <Prism3D width={9} depth={9} height={5} zBase={31} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={4} depth={4} height={6} zBase={36} color={CREAM} borderColor={BRASS} />
          </>
        )}

        {district === 'residential' && (
          <>
            <Prism3D width={26} depth={22} height={4} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={22} depth={18} height={12} zBase={4} color={badgeColor} borderColor={BRASS} />
            <Prism3D width={24} depth={18} height={4} zBase={16} color={BRASS} borderColor={badgeColor} />
            <Prism3D width={18} depth={14} height={4} zBase={20} color={BRASS} borderColor={badgeColor} />
            <Prism3D width={12} depth={10} height={4} zBase={24} color={CREAM} borderColor={badgeColor} />
            <Prism3D width={4} depth={4} height={10} xOffset={7} yOffset={-5} zBase={14} color={badgeColor} borderColor={CREAM} />
          </>
        )}

        {district === 'bank' && (
          <>
            <Prism3D width={28} depth={24} height={4} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={13} depth={11} height={13} zBase={4} color={badgeColor} borderColor={BRASS} />
            <Prism3D width={4} depth={4} height={14} xOffset={-9} yOffset={-7} zBase={4} color={CREAM} borderColor={badgeColor} />
            <Prism3D width={4} depth={4} height={14} xOffset={9} yOffset={-7} zBase={4} color={CREAM} borderColor={badgeColor} />
            <Prism3D width={4} depth={4} height={14} xOffset={-9} yOffset={7} zBase={4} color={CREAM} borderColor={badgeColor} />
            <Prism3D width={4} depth={4} height={14} xOffset={9} yOffset={7} zBase={4} color={CREAM} borderColor={badgeColor} />
            <Prism3D width={26} depth={22} height={5} zBase={18} color={badgeColor} borderColor={BRASS} />
            <Prism3D width={16} depth={10} height={4} zBase={23} color={BRASS} borderColor={CREAM} />
          </>
        )}

        {district === 'market' && (
          <>
            <Prism3D width={28} depth={24} height={3} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={7} depth={16} height={10} xOffset={-8} zBase={3} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={7} depth={16} height={10} xOffset={8} zBase={3} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={28} depth={22} height={4} zBase={13} color={BRASS} borderColor={badgeColor} />
            <Prism3D width={12} depth={10} height={6} zBase={17} color={CREAM} borderColor={badgeColor} />
          </>
        )}

        {district === 'city_center' && (
          <>
            <Prism3D width={28} depth={28} height={5} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={21} depth={21} height={12} zBase={5} color={badgeColor} borderColor={BRASS} />
            <Prism3D width={17} depth={17} height={6} zBase={17} color={BRASS} borderColor={badgeColor} />
            <Prism3D width={12} depth={12} height={5} zBase={23} color={CREAM} borderColor={badgeColor} />
            <Prism3D width={7} depth={7} height={4} zBase={28} color={BRASS} borderColor={CREAM} />
            <Prism3D width={3} depth={3} height={10} zBase={32} color={BRASS} borderColor={CREAM} />
          </>
        )}

        {district === 'office' && (
          <>
            <Prism3D width={26} depth={22} height={5} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={13} depth={13} height={26} xOffset={-4} yOffset={-2} zBase={5} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={10} depth={12} height={16} xOffset={7} yOffset={3} zBase={5} color={badgeColor} topColor={BRASS} borderColor={BRASS} />
            <Prism3D width={3} depth={3} height={9} xOffset={-4} yOffset={-2} zBase={31} color={CREAM} borderColor={BRASS} />
          </>
        )}

        {district === 'slums' && (
          <>
            <Prism3D width={22} depth={16} height={9} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={15} depth={13} height={8} xOffset={2} yOffset={-1} zBase={9} color={badgeColor} borderColor={BRASS} rotateZDeg={14} />
            <Prism3D width={4} depth={4} height={12} xOffset={-8} yOffset={5} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={6} depth={6} height={5} xOffset={-8} yOffset={5} zBase={12} color={CRIMSON} borderColor={CREAM} />
          </>
        )}

        {district === 'hospital' && (
          <>
            <Prism3D width={26} depth={26} height={4} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={20} depth={20} height={10} zBase={4} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={20} depth={7} height={9} zBase={14} color={EMERALD} topColor={CREAM} borderColor={CREAM} />
            <Prism3D width={7} depth={20} height={9} zBase={14} color={EMERALD} topColor={CREAM} borderColor={CREAM} />
          </>
        )}

        {district === 'investment' && (
          <>
            <Prism3D width={28} depth={22} height={4} zBase={0} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={6} depth={9} height={10} xOffset={-8} zBase={4} color={badgeColor} borderColor={CREAM} />
            <Prism3D width={6} depth={9} height={19} xOffset={0} zBase={4} color={badgeColor} topColor={BRASS} borderColor={BRASS} />
            <Prism3D width={6} depth={9} height={30} xOffset={8} zBase={4} color={EMERALD} topColor={BRASS} borderColor={CREAM} />
          </>
        )}

        {/* Upright floating halftone ward sign (auto-hides during pawn moves) */}
        <div
          style={{
            transform: `translate(-50%, -100%) translateZ(${labelZ}px) rotateZ(var(--cam-rot-z)) rotateX(var(--cam-rot-x)) translateZ(20px)`,
            transformOrigin: 'bottom center',
          }}
          className="absolute left-1/2 top-1/2 pointer-events-none"
        >
          <div
            style={{ borderColor: badgeColor }}
            className={`px-1.5 py-0.5 bg-surface/95 border-2 halftone-border shadow-lg flex items-center gap-1 whitespace-nowrap transition-opacity duration-200 ${
              showLabel ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span style={{ color: badgeColor }} className="shrink-0">
              <DistrictMonumentIcon district={district} className="w-2.5 h-2.5" />
            </span>
            <span className="font-dots text-[9px] font-bold uppercase tracking-wider text-cream leading-none">
              {name}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
