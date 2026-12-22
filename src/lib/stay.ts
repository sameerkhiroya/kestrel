import { z } from "zod";

import { addDays, isISODate, nightsBetween, todayISO } from "./dates";

/** Stay details carried in the URL across search, property and booking pages. */
export const staySearchSchema = z.object({
  checkIn: z.string().optional(),
  checkOut: z.string().optional(),
  guests: z.number().optional(),
  rooms: z.number().optional(),
});

export type StaySearch = z.infer<typeof staySearchSchema>;

export interface Stay {
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  nights: number;
}

const clamp = (n: number | undefined, min: number, max: number, fallback: number) =>
  typeof n === "number" && Number.isFinite(n)
    ? Math.min(max, Math.max(min, Math.round(n)))
    : fallback;

/** Fills in sensible dates (two nights, two weeks out) when the URL has none or they are invalid. */
export function resolveStay(search: StaySearch, today = todayISO()): Stay {
  let checkIn =
    isISODate(search.checkIn) && search.checkIn >= today ? search.checkIn : addDays(today, 14);
  let checkOut = isISODate(search.checkOut) ? search.checkOut : addDays(checkIn, 2);
  if (checkOut <= checkIn) checkOut = addDays(checkIn, 1);
  if (nightsBetween(checkIn, checkOut) > 60) checkOut = addDays(checkIn, 60);
  checkIn = checkIn.slice(0, 10);
  return {
    checkIn,
    checkOut,
    guests: clamp(search.guests, 1, 4, 1),
    rooms: clamp(search.rooms, 1, 3, 1),
    nights: nightsBetween(checkIn, checkOut),
  };
}

export function stayToSearch(stay: Stay): Required<StaySearch> {
  return { checkIn: stay.checkIn, checkOut: stay.checkOut, guests: stay.guests, rooms: stay.rooms };
}
