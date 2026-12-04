"use client";

import { useCallback, useEffect, useState } from "react";
import { type Currency, isCurrency } from "@/lib/currency";

const STORAGE_KEY = "maybetours:currency";
const CHANGE_EVENT = "maybetours:currency-change";
const DEFAULT_CURRENCY: Currency = "USD";

function readStorage(): Currency {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return isCurrency(raw) ? raw : DEFAULT_CURRENCY;
  } catch {
    return DEFAULT_CURRENCY;
  }
}

function writeStorage(currency: Currency) {
  try {
    localStorage.setItem(STORAGE_KEY, currency);
  } catch {
    // ignore (private browsing, storage disabled, etc.)
  }
}

/**
 * Site-wide display currency, persisted to localStorage and synced live across
 * every component on the page. Always renders DEFAULT_CURRENCY on first paint
 * (matching SSR output) and swaps to the saved choice right after mount.
 */
export function useCurrency() {
  const [currency, setCurrencyState] = useState<Currency>(DEFAULT_CURRENCY);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from localStorage, not derived state
    setCurrencyState(readStorage());
    const sync = () => setCurrencyState(readStorage());
    window.addEventListener("storage", sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  const setCurrency = useCallback((next: Currency) => {
    writeStorage(next);
    setCurrencyState(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { currency, setCurrency };
}
