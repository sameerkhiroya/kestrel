import { addDays } from "../dates";
import { DEFAULT_POLICY, evaluatePolicy, priceBreakdown } from "../policy";
import { HOTELS, cityTier } from "./hotels";
import { PROJECT_CODES, TRAVELERS, TRIP_PURPOSES } from "./travelers";
import type { Booking, BookingStatus } from "./types";

/** Small deterministic generator so the demo data is identical on server and browser. */
function makeRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeRef(random: () => number): string {
  let out = "KS-";
  for (let i = 0; i < 6; i++) out += REF_CHARS[Math.floor(random() * REF_CHARS.length)] ?? "X";
  return out;
}

const JUSTIFICATIONS = [
  "Only hotel with rooms left within walking distance of the client's office.",
  "Conference venue is in this hotel, so it saves daily transfers.",
  "Late-notice client escalation; cheaper options were sold out.",
  "Team is staying here together for the offsite workshops.",
];

let cache: { today: string; bookings: Booking[] } | undefined;

/** 60 demo bookings laid out around today: 24 past, 18 upcoming, 8 awaiting approval, 10 cancelled or declined. */
export function seedBookings(today: string): Booking[] {
  if (cache?.today === today) return cache.bookings;
  const random = makeRandom(20260121);
  const pick = <T>(items: T[]): T => {
    const item = items[Math.floor(random() * items.length)];
    if (item === undefined) throw new Error("Empty list");
    return item;
  };
  const plan: BookingStatus[] = [
    ...Array<BookingStatus>(24).fill("confirmed"),
    ...Array<BookingStatus>(18).fill("confirmed"),
    ...Array<BookingStatus>(8).fill("pending_approval"),
    ...Array<BookingStatus>(8).fill("cancelled"),
    ...Array<BookingStatus>(2).fill("declined"),
  ];
  const usedRefs = new Set<string>();
  const bookings: Booking[] = plan.map((status, i) => {
    const past = i < 24;
    const nights = 1 + Math.floor(random() * 4);
    // Keep every stay clear of today so the tabs are stable across timezones.
    const checkIn = past
      ? addDays(today, -(8 + Math.floor(random() * 320)))
      : addDays(today, 9 + Math.floor(random() * 55));
    const checkOut = addDays(checkIn, nights);
    const wantsOutOfPolicy = status === "pending_approval" || status === "declined" || i % 9 === 4;

    let hotel = pick(HOTELS);
    let room = pick(hotel.rooms);
    for (let attempt = 0; attempt < 200; attempt++) {
      hotel = pick(HOTELS);
      room = pick(hotel.rooms);
      const verdict = evaluatePolicy(DEFAULT_POLICY, {
        nightlyRate: room.corporateRate,
        cityTier: cityTier(hotel.city),
        stars: hotel.stars,
        chain: hotel.chain,
        freeCancellation: room.freeCancellation,
      });
      if (verdict.inPolicy !== wantsOutOfPolicy) break;
    }
    const verdict = evaluatePolicy(DEFAULT_POLICY, {
      nightlyRate: room.corporateRate,
      cityTier: cityTier(hotel.city),
      stars: hotel.stars,
      chain: hotel.chain,
      freeCancellation: room.freeCancellation,
    });
    const traveler = pick(TRAVELERS);
    let ref = makeRef(random);
    while (usedRefs.has(ref)) ref = makeRef(random);
    usedRefs.add(ref);
    const price = priceBreakdown(room.corporateRate, nights, 1);
    const booking: Booking = {
      ref,
      travelerId: traveler.id,
      hotelId: hotel.id,
      roomId: room.id,
      checkIn,
      checkOut,
      guests: 1,
      rooms: 1,
      nightlyRate: room.corporateRate,
      ...price,
      costCenter: traveler.costCenter,
      projectCode: pick(PROJECT_CODES),
      purpose: pick(TRIP_PURPOSES),
      payment: random() > 0.45 ? "invoice" : "company_card",
      status,
      inPolicy: verdict.inPolicy,
      policyReasons: verdict.reasons,
      createdAt: addDays(checkIn, -(10 + Math.floor(random() * 20))),
    };
    if (!verdict.inPolicy) booking.justification = pick(JUSTIFICATIONS);
    if (status === "declined") {
      booking.decisionComment = "Please pick an in-policy option nearby and rebook.";
    }
    return booking;
  });
  cache = { today, bookings };
  return bookings;
}
