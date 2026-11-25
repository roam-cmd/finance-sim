import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/useTheme';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`halftone-btn px-2.5 py-1.5 border halftone-border border-cream/30 bg-surface-raised text-xs font-semibold uppercase tracking-wider text-cream hover:border-brass hover:text-brass transition-colors inline-flex items-center gap-1.5 cursor-pointer ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
          <span className="font-dots">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
          <span className="font-dots">Dark</span>
        </>
      )}
    </button>
  );
}
