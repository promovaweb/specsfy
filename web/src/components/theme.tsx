/** Theme provider: system, light or dark, stored in localStorage, applied as `.dark` on <html>. */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type ThemeChoice = "system" | "light" | "dark";
const STORAGE_KEY = "specsfy.theme";

const ThemeContext = createContext<{ choice: ThemeChoice; resolved: "light" | "dark"; setChoice: (choice: ThemeChoice) => void }>({ choice: "system", resolved: "light", setChoice: () => {} });

function systemDark() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ThemeChoice>(() => {
    const fromUrl = typeof location !== "undefined" ? new URLSearchParams(location.search).get("theme") : null;
    if (fromUrl === "light" || fromUrl === "dark") return fromUrl;
    return ((typeof localStorage !== "undefined" && localStorage.getItem(STORAGE_KEY)) as ThemeChoice) || "system";
  });
  const [system, setSystem] = useState<boolean>(systemDark);
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const listener = () => setSystem(media.matches);
    media?.addEventListener?.("change", listener);
    return () => media?.removeEventListener?.("change", listener);
  }, []);
  const resolved = choice === "system" ? (system ? "dark" : "light") : choice;
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      /* private mode */
    }
  }, [choice, resolved]);
  return <ThemeContext.Provider value={{ choice, resolved, setChoice }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
