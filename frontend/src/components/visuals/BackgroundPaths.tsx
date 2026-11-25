import { useMemo } from 'react';
import { useTheme } from '../../context/useTheme';

export function BackgroundPaths() {
  const { theme } = useTheme();

  const paths = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const offset = i * 22;
        const d = `M-${320 - i * 8} -${160 + i * 6}C-${320 - i * 8} -${
          160 + i * 6
        } -${240 - i * 6} ${210 - i * 4} ${140 - i * 5} ${320 - offset * 0.4}C${
          520 - i * 5
        } ${430 - offset * 0.3} ${680 - i * 7} ${680 - i * 5} ${
          760 - i * 6
        } ${820 - i * 4}`;

        const isHighlight = i % 7 === 0;
        const isSecondary = i % 5 === 0 && !isHighlight;

        const stroke =
          theme === 'light'
            ? isHighlight
              ? 'rgba(51, 104, 160, 0.24)'
              : isSecondary
                ? 'rgba(102, 163, 191, 0.32)'
                : 'rgba(200, 223, 219, 0.65)'
            : isHighlight
              ? 'rgba(244, 216, 138, 0.24)'
              : isSecondary
                ? 'rgba(34, 57, 111, 0.48)'
                : 'rgba(252, 241, 208, 0.11)';

        return {
          id: i,
          d,
          stroke,
          width: 0.6 + (i % 4) * 0.25,
          duration: 18 + (i % 6) * 3,
        };
      }),
    [theme],
  );

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 696 316"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {paths.map((p) => (
          <path
            key={p.id}
            d={p.d}
            stroke={p.stroke}
            strokeWidth={p.width}
            strokeLinecap="round"
            strokeDasharray="16 10"
          >
            <animate
              attributeName="stroke-dashoffset"
              from="0"
              to="-52"
              dur={`${p.duration}s`}
              repeatCount="indefinite"
            />
          </path>
        ))}
      </svg>
    </div>
  );
}
