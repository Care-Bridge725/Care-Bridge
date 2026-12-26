import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const THEME_KEY = 'carebridge_theme';
const ThemeContext = createContext(null);

// Keeps track of light / dark mode and saves the choice in localStorage.
export function ThemeProvider({ children }) {
  let savedTheme = 'dark';
  try {
    const fromStorage = localStorage.getItem(THEME_KEY);
    if (fromStorage === 'light' || fromStorage === 'dark') {
      savedTheme = fromStorage;
    }
  } catch (e) {
    savedTheme = 'dark';
  }

  const [theme, setTheme] = useState(savedTheme);

  useEffect(() => {
    const root = document.documentElement;

    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // localStorage may not be available, ignore it.
    }
  }, [theme]);

  const toggleTheme = useCallback(function () {
    setTheme(function (prev) {
      if (prev === 'dark') {
        return 'light';
      }
      return 'dark';
    });
  }, []);

  const value = useMemo(
    () => ({
      theme: theme,
      isDark: theme === 'dark',
      setTheme: setTheme,
      toggleTheme: toggleTheme,
    }),
    [theme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
