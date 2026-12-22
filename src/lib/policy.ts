import { nightsBetween } from "./dates";
import type { CityTier, Policy } from "./data/types";

export const TAX_RATE = 0.12;

export const DEFAULT_POLICY: Policy = {
  rateCaps: { 1: 260, 2: 200, 3: 160 },
  preferredChains: ["Alder & Vale", "Harbourline Hotels", "Lumen Collective", "Northgate Inns"],
  minAdvanceDays: 7,
  maxNights: 14,
  enforceAdvanceBooking: true,
  allowFiveStar: false,
  requirePreferredChain: false,
  requireFreeCancellation: false,
  requireApproval: true,
};

export interface PolicyInput {
  nightlyRate: number;
  cityTier: CityTier;
  stars: number;
  chain: string;
  freeCancellation: boolean;
  /** Stay dates and today are optional: date rules are skipped without them. */
  checkIn?: string;
  checkOut?: string;
  today?: string;
}

export interface PolicyResult {
  inPolicy: boolean;
  reasons: string[];
}

/** Decides whether a rate is within the company travel policy, and why not. */
export function evaluatePolicy(policy: Policy, input: PolicyInput): PolicyResult {
  const reasons: string[] = [];
  const cap = policy.rateCaps[input.cityTier];

  if (input.nightlyRate > cap) {
    reasons.push(
      `Nightly rate of £${input.nightlyRate} is above the £${cap} cap for tier ${input.cityTier} cities`,
    );
  }
  if (!policy.allowFiveStar && input.stars >= 5) {
    reasons.push("5-star hotels are not allowed");
  }
  if (policy.requirePreferredChain && !policy.preferredChains.includes(input.chain)) {
    reasons.push("Hotel is not part of a preferred chain");
  }
  if (policy.requireFreeCancellation && !input.freeCancellation) {
    reasons.push("Rate does not include free cancellation");
  }
  if (input.checkIn && input.today && policy.enforceAdvanceBooking) {
    const lead = nightsBetween(input.today, input.checkIn);
    if (lead < policy.minAdvanceDays) {
      reasons.push(
        `Booked ${Math.max(lead, 0)} days ahead; policy asks for at least ${policy.minAdvanceDays}`,
      );
    }
  }
  if (input.checkIn && input.checkOut) {
    const nights = nightsBetween(input.checkIn, input.checkOut);
    if (nights > policy.maxNights) {
      reasons.push(`Stay of ${nights} nights is longer than the ${policy.maxNights}-night limit`);
    }
  }

  return { inPolicy: reasons.length === 0, reasons };
}

export function priceBreakdown(nightlyRate: number, nights: number, rooms: number) {
  const subtotal = nightlyRate * nights * rooms;
  const taxes = Math.round(subtotal * TAX_RATE * 100) / 100;
  return { subtotal, taxes, total: Math.round((subtotal + taxes) * 100) / 100 };
}
