"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "music-search-history";
const MAX_ITEMS = 12;

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setHistory(parsed.filter((item) => typeof item === "string"));
      }
    } catch {
      setHistory([]);
    }
  }, []);

  const persist = useCallback((items: string[]) => {
    setHistory(items);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, []);

  const add = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setHistory((prev) => {
        const next = [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, MAX_ITEMS);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const remove = useCallback(
    (query: string) => {
      setHistory((prev) => {
        const next = prev.filter((item) => item !== query);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const clear = useCallback(() => {
    persist([]);
  }, [persist]);

  return { history, add, remove, clear };
}
