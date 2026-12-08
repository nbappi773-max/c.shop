"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

type ThemeContextValue = {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (value: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  preference: "system",
  resolved: "light",
  setPreference: () => {},
});

export const THEME_STORAGE_KEY = "cshop.theme";
export const THEME_COOKIE = "cshop_theme";

function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
}

export function ThemeProvider({
  children,
  initialPreference = "system",
}: {
  children: React.ReactNode;
  initialPreference?: ThemePreference;
}) {
  const [preference, setPreferenceState] = useState<ThemePreference>(initialPreference);
  const [resolved, setResolved] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const stored = (localStorage.getItem(THEME_STORAGE_KEY) as ThemePreference | null) ?? null;
    const current: ThemePreference =
      stored === "light" || stored === "dark" || stored === "system" ? stored : initialPreference;
    setPreferenceState(current);
    const next = current === "system" ? systemTheme() : current;
    setResolved(next);
    applyTheme(next);
  }, [initialPreference]);

  useEffect(() => {
    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const next = systemTheme();
      setResolved(next);
      applyTheme(next);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  const setPreference = useCallback((value: ThemePreference) => {
    setPreferenceState(value);
    const next = value === "system" ? systemTheme() : value;
    setResolved(next);
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      /* storage unavailable */
    }
    document.cookie = `${THEME_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, []);

  const value = useMemo(
    () => ({ preference, resolved, setPreference }),
    [preference, resolved, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Runs before first paint so the correct theme is applied with no flash
 * (FR-PROFILE-02, Section 19 acceptance).
 */
export const themeInitScript = `(function(){try{
var p=null;try{p=localStorage.getItem('${THEME_STORAGE_KEY}');}catch(e){}
if(p!=='light'&&p!=='dark'&&p!=='system'){
  var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]+)/);
  if(m&&(m[1]==='light'||m[1]==='dark'||m[1]==='system'))p=m[1];
}
if(p!=='light'&&p!=='dark'&&p!=='system')p='system';
var r=p==='system'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p;
var el=document.documentElement;el.classList.toggle('dark',r==='dark');el.dataset.theme=r;el.style.colorScheme=r;
}catch(e){}})();`;
