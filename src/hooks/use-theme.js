import { useEffect, useState, useCallback } from "react";
const KEY = "buynest-theme";
function getInitial() {
    if (typeof window === "undefined")
        return "light";
    const stored = window.localStorage.getItem(KEY);
    if (stored === "light" || stored === "dark")
        return stored;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function applyTheme(theme) {
    if (typeof document === "undefined")
        return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
}
export function useTheme() {
    const [theme, setThemeState] = useState("light");
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const t = getInitial();
        setThemeState(t);
        applyTheme(t);
        setMounted(true);
    }, []);
    const setTheme = useCallback((t) => {
        setThemeState(t);
        applyTheme(t);
        try {
            window.localStorage.setItem(KEY, t);
        }
        catch { }
    }, []);
    const toggle = useCallback(() => {
        setTheme(theme === "dark" ? "light" : "dark");
    }, [theme, setTheme]);
    return { theme, setTheme, toggle, mounted };
}
