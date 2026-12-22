import { format, parseISO } from "date-fns";

/** Today's date as yyyy-mm-dd in UTC, so server and browser agree. */
export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const a = Date.parse(`${checkIn}T00:00:00Z`);
  const b = Date.parse(`${checkOut}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function isISODate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}

export function formatDate(iso: string, pattern = "EEE d MMM yyyy"): string {
  return format(parseISO(iso), pattern);
}

export function formatRange(checkIn: string, checkOut: string): string {
  return `${formatDate(checkIn, "d MMM")} – ${formatDate(checkOut, "d MMM yyyy")}`;
}

/** Local Date -> yyyy-mm-dd without timezone shifts. */
export function dateToISO(d: Date): string {
  return format(d, "yyyy-MM-dd");
}
