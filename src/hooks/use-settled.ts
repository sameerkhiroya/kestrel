import { useEffect, useState } from "react";

/**
 * False right after `key` changes and true shortly after, so a list can show a
 * brief skeleton while results for a new search are prepared.
 */
export function useSettled(key: string, delayMs = 350): boolean {
  const [settledKey, setSettledKey] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettledKey(key), delayMs);
    return () => window.clearTimeout(timer);
  }, [key, delayMs]);
  return settledKey === key;
}
