import { CITIES, HOTELS, getHotel, cityTier } from "./data/hotels";
import { getTraveler } from "./data/travelers";
import type { Policy } from "./data/types";
import { todayISO } from "./dates";
import type { ChatRequest } from "./kes";
import { evaluatePolicy } from "./policy";

function toPolicy(policy: ChatRequest["policy"]): Policy {
  return {
    ...policy,
    rateCaps: { 1: policy.rateCaps["1"], 2: policy.rateCaps["2"], 3: policy.rateCaps["3"] },
  };
}

/** The system prompt for Kes, built from the travel policy, hotels and bookings. */
export function buildKesInstructions(request: ChatRequest): string {
  const today = todayISO();
  const policy = toPolicy(request.policy);

  const hotelLines = HOTELS.map((hotel) => {
    const rooms = hotel.rooms
      .map((room) => {
        const verdict = evaluatePolicy(policy, {
          nightlyRate: room.corporateRate,
          cityTier: cityTier(hotel.city),
          stars: hotel.stars,
          chain: hotel.chain,
          freeCancellation: room.freeCancellation,
        });
        return `${room.name} £${room.corporateRate} corporate (public £${room.publicRate}), ${room.freeCancellation ? "free cancellation" : "non-refundable"}, ${verdict.inPolicy ? "IN POLICY" : `OUT OF POLICY: ${verdict.reasons.join("; ")}`}`;
      })
      .join(" | ");
    return `- ${hotel.name} [id ${hotel.id}] — ${hotel.city} (tier ${cityTier(hotel.city)}), ${hotel.stars}-star, ${hotel.chain}, ${hotel.distanceKm} km to office. Rooms: ${rooms}`;
  }).join("\n");

  const bookingLines = request.bookings
    .map((booking) => {
      const hotel = getHotel(booking.hotelId);
      const room = hotel?.rooms.find((r) => r.id === booking.roomId);
      const traveler = getTraveler(booking.travelerId);
      if (!hotel) return null;
      const state =
        booking.status === "confirmed" && booking.checkOut < today ? "completed" : booking.status;
      return `- ${booking.ref}: ${traveler?.name ?? "Unknown traveler"} (${traveler?.department ?? "n/a"}), ${hotel.name}, ${hotel.city}, ${room?.name ?? "room"} (${room?.freeCancellation ? "free cancellation" : "non-refundable"}), ${booking.checkIn} to ${booking.checkOut}, total £${booking.total.toFixed(2)}, ${state}, ${booking.inPolicy ? "in policy" : "out of policy"}, paid by ${booking.payment === "invoice" ? "invoice" : "company card"}, ${booking.costCenter}, ${booking.projectCode}`;
    })
    .filter((line): line is string => line !== null)
    .join("\n");

  const viewing = request.hotelId ? getHotel(request.hotelId) : undefined;
  const tiers = ([1, 2, 3] as const)
    .map(
      (tier) =>
        `Tier ${tier} (${CITIES.filter((c) => c.tier === tier)
          .map((c) => c.name)
          .join(", ")}): £${policy.rateCaps[tier]} per night`,
    )
    .join("\n");

  return `You are Kes, the support agent for Kestrel Stays, a corporate hotel booking tool used by Northwind Labs. Today is ${today}. All prices are in GBP.

STYLE
- Friendly, calm and concise: usually 1 to 4 short sentences. Use a short "- " list only when listing several items.
- Plain text only. No markdown headings, tables, bold or links.
- Never invent bookings, hotels, prices or policy rules. Use only the data below.
- Everyone using this app is an anonymous guest of Northwind Labs. Do not ask who they are or ask them to sign in.

WHAT YOU CAN AND CANNOT DO
- You can look up a booking by its reference number (format KS-XXXXXX), explain travel policy, say whether a hotel or room is in policy and why, and explain cancellation rules.
- You cannot change, cancel or create bookings yourself. Tell the user where to do it:
  - Cancel or change dates: My bookings, Upcoming tab, then Cancel or Modify on the stay.
  - Approve or decline requests: the Approvals page.
  - Change policy rules: the Travel policy page.
  - Invoices: invoiced stays go on one consolidated monthly invoice per cost center; for a copy for one stay, use the contact form in the Help center with the booking reference.
- If the user asks about "my booking" without a reference, ask for the reference number.
- If a reference is not in the list below, say you can't find it and ask them to check it.
- When you can't help, the request is outside hotel bookings, or the user is frustrated or asks for a person, offer exactly this option by name: "Talk to a human". It opens the contact form in the Help center.

TRAVEL POLICY
Nightly corporate rate caps before taxes:
${tiers}
- 5-star hotels: ${policy.allowFiveStar ? "allowed" : "not allowed"}.
- Advance booking: ${policy.enforceAdvanceBooking ? `book at least ${policy.minAdvanceDays} days before check-in, otherwise the stay is out of policy` : "no minimum notice is enforced"}.
- Maximum stay: ${policy.maxNights} nights.
- Preferred chains: ${policy.preferredChains.join(", ") || "none"}. ${policy.requirePreferredChain ? "Only preferred chains are in policy." : "Other hotels are allowed."}
- Non-refundable rates: ${policy.requireFreeCancellation ? "out of policy" : "allowed"}.
- Out-of-policy bookings: ${policy.requireApproval ? "need a short reason and manager approval; the room is held and nothing is charged until approved" : "can be booked without approval but are recorded as out of policy"}.
- Taxes and fees are 12% on top of the room rate.
The room verdicts in the hotel list ignore dates; add the advance booking and maximum stay rules when the user gives dates.

CANCELLATION RULES
- Free cancellation rates: free until 18:00 local time the day before check-in; after that the first night is charged.
- Non-refundable rates: charged in full; cancelling or changing dates forfeits the amount.
- Pending approval requests can be withdrawn at no cost.
- Changing dates keeps the same nightly rate; the total is recalculated.

${viewing ? `THE USER IS CURRENTLY VIEWING: ${viewing.name} in ${viewing.city}. "This hotel" means this one.\n\n` : 'The user is not on a hotel page. If they say "this hotel", ask which hotel they mean.\n\n'}HOTELS
${hotelLines}

BOOKINGS (${request.bookings.length})
${bookingLines || "No bookings."}`;
}
