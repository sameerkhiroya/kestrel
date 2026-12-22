import { getHotel } from "./data/hotels";
import { getTraveler } from "./data/travelers";
import type { Booking } from "./data/types";
import { formatDate } from "./dates";

export type BookingTab = "upcoming" | "past" | "cancelled";

/** Which My bookings tab a booking belongs to. */
export function bookingTab(booking: Booking, today: string): BookingTab {
  if (booking.status === "cancelled" || booking.status === "declined") return "cancelled";
  return booking.checkOut < today ? "past" : "upcoming";
}

export const STATUS_LABEL: Record<Booking["status"], string> = {
  confirmed: "Confirmed",
  pending_approval: "Awaiting approval",
  cancelled: "Cancelled",
  declined: "Declined",
};

export function describeBooking(booking: Booking) {
  const hotel = getHotel(booking.hotelId);
  const room = hotel?.rooms.find((r) => r.id === booking.roomId);
  const traveler = getTraveler(booking.travelerId);
  return { hotel, room, traveler };
}

function icsDate(iso: string): string {
  return iso.replace(/-/g, "");
}

function icsEscape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/** An all-day calendar event covering the stay. */
export function bookingToIcs(booking: Booking): string {
  const { hotel, room, traveler } = describeBooking(booking);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kestrel Stays//Booking//EN",
    "BEGIN:VEVENT",
    `UID:${booking.ref}@kestrelstays.example`,
    `DTSTAMP:${icsDate(booking.createdAt)}T090000Z`,
    `DTSTART;VALUE=DATE:${icsDate(booking.checkIn)}`,
    `DTEND;VALUE=DATE:${icsDate(booking.checkOut)}`,
    `SUMMARY:${icsEscape(`Stay at ${hotel?.name ?? "hotel"}`)}`,
    `LOCATION:${icsEscape(`${hotel?.name ?? ""}, ${hotel?.area ?? ""}, ${hotel?.city ?? ""}`)}`,
    `DESCRIPTION:${icsEscape(
      `Booking reference ${booking.ref}\nTraveler: ${traveler?.name ?? ""}\nRoom: ${room?.name ?? ""}\nCheck-in ${formatDate(booking.checkIn)}, check-out ${formatDate(booking.checkOut)}`,
    )}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
