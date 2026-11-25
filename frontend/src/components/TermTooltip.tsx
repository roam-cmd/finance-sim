import { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TermTooltipProps {
  label: string;
  explanation: string;
}

export function TermTooltip({ label, explanation }: TermTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex items-center ml-1.5 align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={`Explain ${label}`}
        aria-expanded={open}
        className="text-muted hover:text-brass focus:outline-none focus-visible:text-brass transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute z-40 bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 bg-surface-raised text-cream border border-brass/70 p-2.5 shadow-xl text-left pointer-events-none"
        >
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-brass mb-1">
            {label}
          </span>
          <span className="block text-[11px] leading-snug text-cream/90 font-sans font-normal">
            {explanation}
          </span>
        </span>
      )}
    </span>
  );
}
