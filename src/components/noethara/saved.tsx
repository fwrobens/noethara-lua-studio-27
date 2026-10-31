import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const STORAGE_KEY = "noethara-saved-scripts-v1";
const Ctx = createContext<{ saved: Set<string>; toggle: (id: string) => void } | null>(null);

export function SavedProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Set<string>>(new Set(["t0", "t2"]));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setSaved(new Set(parsed.filter((id): id is string => typeof id === "string" && id.length < 300)));
        }
      }
    } catch (error) {
      console.warn("Could not read saved scripts", error);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...saved]));
    } catch (error) {
      console.warn("Could not store saved scripts", error);
    }
  }, [saved, hydrated]);

  const toggle = (id: string) =>
    setSaved((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return <Ctx.Provider value={{ saved, toggle }}>{children}</Ctx.Provider>;
}
export function useSaved() {
  const value = useContext(Ctx);
  if (!value) throw new Error("SavedProvider missing");
  return value;
}
