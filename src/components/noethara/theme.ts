import { useEffect, useState } from "react";

export const themes = [
  { id: "charcoal", label: "Lucid / Charcoal", mode: "Dark" },
  { id: "midnight", label: "Midnight", mode: "Dark" },
  { id: "obsidian", label: "Obsidian", mode: "Dark" },
  { id: "graphite", label: "Graphite", mode: "Dark" },
  { id: "fjord", label: "Fjord", mode: "Dark" },
  { id: "ember", label: "Ember", mode: "Dark" },
  { id: "moss", label: "Moss", mode: "Dark" },
  { id: "paper", label: "Paper", mode: "Light" },
  { id: "sakura", label: "Sakura", mode: "Light" },
] as const;
export type ThemeId = (typeof themes)[number]["id"];

export function useTheme() {
  const [theme, update] = useState<ThemeId>("charcoal");
  useEffect(() => {
    const sync = () => {
      const t = localStorage.getItem("noethara-theme");
      if (themes.some(x => x.id === t)) update(t as ThemeId);
    };
    sync();
    window.addEventListener("noethara-theme-change", sync);
    return () => window.removeEventListener("noethara-theme-change", sync);
  }, []);
  const setTheme = (t: ThemeId) => {
    document.documentElement.dataset["theme"] = t;
    localStorage.setItem("noethara-theme", t);
    update(t);
    window.dispatchEvent(new Event("noethara-theme-change"));
  };
  useEffect(() => { document.documentElement.dataset["theme"] = theme; }, [theme]);
  return [theme, setTheme] as const;
}
