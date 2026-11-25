import { PERSONA_METADATA } from '../constants/gameData';
import type { PersonaType } from '../types/game';

interface PersonaPawnSvgProps {
  persona: PersonaType;
  className?: string;
}

export function PersonaPawnSvg({
  persona,
  className = 'w-9 h-10',
}: PersonaPawnSvgProps) {
  const { tokenColor, tokenAccent } = PERSONA_METADATA[persona];

  return (
    <svg
      viewBox="0 0 48 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pedestal base */}
      <path
        d="M9 49C9 45.5 13 43.5 16 42.5H32C35 43.5 39 45.5 39 49V52H9V49Z"
        fill={tokenColor}
        stroke={tokenAccent}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Sculpted pawn body */}
      <path
        d="M17.5 42.5C18.5 34.5 19.5 29 18 24.5H30C28.5 29 29.5 34.5 30.5 42.5H17.5Z"
        fill={tokenColor}
        stroke={tokenAccent}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Collar ring */}
      <rect
        x="15.5"
        y="22.5"
        width="17"
        height="3.5"
        rx="1.75"
        fill={tokenAccent}
      />
      {/* Pawn head */}
      <circle
        cx="24"
        cy="15.5"
        r="7"
        fill={tokenColor}
        stroke={tokenAccent}
        strokeWidth="1.75"
      />

      {/* Persona-distinctive crest */}
      {persona === 'fresh_graduate' && (
        <g>
          {/* Mortarboard cap & brass tassel */}
          <polygon
            points="24,4 37,9.5 24,14 11,9.5"
            fill={tokenColor}
            stroke={tokenAccent}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line
            x1="34"
            y1="10.5"
            x2="34"
            y2="17"
            stroke={tokenAccent}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="34" cy="18" r="1.4" fill={tokenAccent} />
        </g>
      )}

      {persona === 'family' && (
        <g>
          {/* Pitched house gable crest */}
          <path
            d="M14 10.5L24 3.5L34 10.5"
            stroke={tokenAccent}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Warm doorway emblem on body */}
          <path
            d="M21.5 39V32.5C21.5 31.1 22.6 30 24 30C25.4 30 26.5 31.1 26.5 32.5V39H21.5Z"
            fill={tokenAccent}
          />
        </g>
      )}

      {persona === 'freelancer' && (
        <g>
          {/* Briefcase / laptop crest on body */}
          <rect
            x="19"
            y="30"
            width="10"
            height="7"
            rx="1.2"
            fill={tokenAccent}
          />
          <path
            d="M22 30V28.5C22 27.9 22.4 27.5 23 27.5H25C25.6 27.5 26 27.9 26 28.5V30"
            stroke={tokenAccent}
            strokeWidth="1.4"
          />
          <line
            x1="19"
            y1="33"
            x2="29"
            y2="33"
            stroke={tokenColor}
            strokeWidth="1.2"
          />
        </g>
      )}

      {persona === 'debt_survivor' && (
        <g>
          {/* Riveted heraldic shield crest */}
          <path
            d="M19.5 29.5H28.5V34.5C28.5 37.5 24 39.8 24 39.8C24 39.8 19.5 37.5 19.5 34.5V29.5Z"
            fill={tokenAccent}
          />
          <line
            x1="24"
            y1="30.5"
            x2="24"
            y2="38.5"
            stroke={tokenColor}
            strokeWidth="1.3"
          />
        </g>
      )}
    </svg>
  );
}
