interface NineWardsLogoProps {
  className?: string;
}

/**
 * Nine Wards brand mark:
 * A 3×3 architectural ward grid with a diamond Civic Center Monument keystone
 * and dotted 1-step routing links, framed inside a press seal.
 */
export function NineWardsLogo({ className = 'w-6 h-6' }: NineWardsLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Outer dotted press frame */}
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        stroke="var(--color-brass)"
        strokeWidth="1.5"
        strokeDasharray="1.5 2.5"
        strokeDashoffset="0.75"
        opacity="0.85"
      />

      {/* 8 outer ward blocks (3×3 perimeter) */}
      <rect x="5" y="5" width="7" height="7" fill="currentColor" opacity="0.9" />
      <rect x="14.5" y="5" width="7" height="7" fill="var(--color-brass)" opacity="0.85" />
      <rect x="24" y="5" width="7" height="7" fill="currentColor" opacity="0.9" />

      <rect x="5" y="14.5" width="7" height="7" fill="var(--color-brass)" opacity="0.85" />
      <rect x="24" y="14.5" width="7" height="7" fill="var(--color-brass)" opacity="0.85" />

      <rect x="5" y="24" width="7" height="7" fill="currentColor" opacity="0.9" />
      <rect x="14.5" y="24" width="7" height="7" fill="var(--color-brass)" opacity="0.85" />
      <rect x="24" y="24" width="7" height="7" fill="currentColor" opacity="0.9" />

      {/* Center Civic Monument Keystone (9th Ward) */}
      <polygon
        points="18,13.5 22.5,18 18,22.5 13.5,18"
        fill="var(--color-emerald-accent)"
      />

      {/* Printed-dot accent nodes inside corner wards */}
      <circle cx="8.5" cy="8.5" r="1.2" fill="var(--color-canvas)" />
      <circle cx="27.5" cy="8.5" r="1.2" fill="var(--color-canvas)" />
      <circle cx="8.5" cy="27.5" r="1.2" fill="var(--color-canvas)" />
      <circle cx="27.5" cy="27.5" r="1.2" fill="var(--color-canvas)" />
    </svg>
  );
}
