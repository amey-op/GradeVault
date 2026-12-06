import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'gv_theme';
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

const resolve = (pref) => (pref === 'dark' || (pref === 'system' && media().matches) ? 'dark' : 'light');

export const ThemeProvider = ({ children }) => {
    const [theme, setThemeState] = useState(() => localStorage.getItem(STORAGE_KEY) || 'system');
    const [resolved, setResolved] = useState(() => resolve(theme));

    useEffect(() => {
        const apply = () => {
            const r = resolve(theme);
            setResolved(r);
            document.documentElement.classList.toggle('dark', r === 'dark');
        };
        apply();
        if (theme !== 'system') return;
        const mq = media();
        mq.addEventListener('change', apply);
        return () => mq.removeEventListener('change', apply);
    }, [theme]);

    const setTheme = (value) => {
        localStorage.setItem(STORAGE_KEY, value);
        // Apply the class right away so colours read during the next render (charts) are already correct.
        document.documentElement.classList.toggle('dark', resolve(value) === 'dark');
        setThemeState(value);
    };

    return <ThemeContext.Provider value={{ theme, resolved, setTheme }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);

// Reads a design token as a CSS colour string, e.g. cssVar('accent', 0.2) -> "rgb(52 211 153 / 0.2)".
export const cssVar = (name, alpha = 1) => {
    const v = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
    return `rgb(${v} / ${alpha})`;
};
