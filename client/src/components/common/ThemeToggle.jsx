import { useTheme } from '../../context/ThemeContext.jsx';

export default function ThemeToggle({ compact = false }) {
  const { isDark, toggleTheme } = useTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--primary)] transition-colors text-xs font-medium"
      >
        <span className="material-symbols-outlined text-[18px] text-[var(--accent)]">
          {isDark ? 'light_mode' : 'dark_mode'}
        </span>
        <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg bg-[var(--surface-muted)] hover:bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text)] transition-all duration-200"
    >
      <span className="flex items-center gap-2.5 text-xs font-medium">
        <span className="material-symbols-outlined text-[18px] text-[var(--accent)]">
          {isDark ? 'dark_mode' : 'light_mode'}
        </span>
        <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
      </span>
      <span className="w-8 h-4 rounded-full bg-[var(--primary-soft)] border border-[var(--border-strong)] relative flex items-center px-0.5">
        <span
          className={`w-3 h-3 rounded-full bg-[var(--primary)] transition-transform duration-200 ${
            isDark ? 'translate-x-3.5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}
