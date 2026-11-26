import {
  AlertTriangle,
  Briefcase,
  Building2,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Store,
  TrendingUp,
} from 'lucide-react';
import type { DistrictType } from '../../types/game';

interface DistrictMonumentIconProps {
  district: DistrictType;
  className?: string;
}

export function DistrictMonumentIcon({
  district,
  className = 'w-4 h-4',
}: DistrictMonumentIconProps) {
  switch (district) {
    case 'university':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'residential':
      return <Home className={className} aria-hidden="true" />;
    case 'bank':
      return <Landmark className={className} aria-hidden="true" />;
    case 'market':
      return <Store className={className} aria-hidden="true" />;
    case 'city_center':
      return <Building2 className={className} aria-hidden="true" />;
    case 'office':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'slums':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'hospital':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'investment':
      return <TrendingUp className={className} aria-hidden="true" />;
  }
}
