import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

const OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

/**
 * Supports compact segmented switcher (for settings/header) or single cycle button.
 */
export function ThemeSwitcher({ variant = 'segmented', className = '' }) {
  const { theme, setTheme } = useTheme();

  if (variant === 'compact') {
    const nextOrder = { light: 'dark', dark: 'system', system: 'light' };
    const current = OPTIONS.find((o) => o.id === theme) || OPTIONS[2];
    const Icon = current.icon;

    return (
      <button
        type="button"
        onClick={() => setTheme(nextOrder[theme] || 'system')}
        title={`Theme: ${current.label} (click to switch)`}
        aria-label={`Current theme: ${current.label}. Click to switch theme.`}
        className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-border bg-bg text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors duration-fast text-[12.5px] font-medium ${className}`}
      >
        <Icon className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{current.label}</span>
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className={`inline-flex items-center p-0.5 rounded-md border border-border bg-bg-secondary ${className}`}
    >
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-[12.5px] font-medium transition-all duration-fast ${
              active
                ? 'bg-bg text-text shadow-subtle'
                : 'text-text-secondary hover:text-text'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
