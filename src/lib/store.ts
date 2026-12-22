import { useSyncExternalStore } from "react";

import { trackEvent } from "./analytics";
import { seedBookings } from "./data/bookings";
import type { Booking, Policy } from "./data/types";
import { todayISO } from "./dates";
import { DEFAULT_POLICY } from "./policy";

export interface AppState {
  bookings: Booking[];
  policy: Policy;
}

const STORAGE_KEY = "kestrel-stays:v1";
const listeners = new Set<() => void>();

let seedCache: { today: string; state: AppState } | undefined;
let state: AppState | undefined;

function seedState(): AppState {
  const today = todayISO();
  if (seedCache?.today !== today) {
    seedCache = { today, state: { bookings: seedBookings(today), policy: DEFAULT_POLICY } };
  }
  return seedCache.state;
}

function load(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (Array.isArray(parsed.bookings) && parsed.policy) {
        return { bookings: parsed.bookings, policy: { ...DEFAULT_POLICY, ...parsed.policy } };
      }
    }
  } catch {
    // Unreadable storage falls back to the demo data.
  }
  return seedState();
}

function getSnapshot(): AppState {
  state ??= load();
  return state;
}

function setState(next: AppState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage may be full or blocked; the session still works in memory.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, seedState);
}

export function getAppState(): AppState {
  return typeof window === "undefined" ? seedState() : getSnapshot();
}

export function addBooking(booking: Booking) {
  const current = getSnapshot();
  setState({ ...current, bookings: [booking, ...current.bookings] });
}

export function updateBooking(ref: string, patch: Partial<Booking>) {
  const current = getSnapshot();
  setState({
    ...current,
    bookings: current.bookings.map((b) => (b.ref === ref ? { ...b, ...patch } : b)),
  });
}

export function setPolicy(policy: Policy) {
  setState({ ...getSnapshot(), policy });
}

export function resetDemoData() {
  const previous = getSnapshot();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing stored to clear.
  }
  state = seedState();
  listeners.forEach((listener) => listener());
  // The stored demo state was cleared and reseeded.
  trackEvent("Demo data reset", {
    bookings_before: previous.bookings.length,
    bookings_after: state.bookings.length,
    policy_was_custom: JSON.stringify(previous.policy) !== JSON.stringify(DEFAULT_POLICY),
  });
}
