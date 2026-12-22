import { describe, expect, it } from "vitest";

import { DEFAULT_POLICY, evaluatePolicy, priceBreakdown } from "@/lib/policy";

const base = {
  nightlyRate: 180,
  cityTier: 1 as const,
  stars: 4,
  chain: "Alder & Vale",
  freeCancellation: true,
};

describe("travel policy", () => {
  it("accepts a rate at or under the city tier cap", () => {
    expect(evaluatePolicy(DEFAULT_POLICY, { ...base, nightlyRate: 260 }).inPolicy).toBe(true);
  });

  it("flags a rate above the city tier cap", () => {
    const result = evaluatePolicy(DEFAULT_POLICY, { ...base, nightlyRate: 261 });
    expect(result.inPolicy).toBe(false);
    expect(result.reasons).toHaveLength(1);
  });

  it("uses the cap of the hotel's own tier", () => {
    expect(
      evaluatePolicy(DEFAULT_POLICY, { ...base, cityTier: 3, nightlyRate: 180 }).inPolicy,
    ).toBe(false);
  });

  it("flags 5-star hotels unless the policy allows them", () => {
    expect(evaluatePolicy(DEFAULT_POLICY, { ...base, stars: 5 }).inPolicy).toBe(false);
    expect(
      evaluatePolicy({ ...DEFAULT_POLICY, allowFiveStar: true }, { ...base, stars: 5 }).inPolicy,
    ).toBe(true);
  });

  it("flags bookings made with too little notice, only when enforced", () => {
    const dates = { today: "2026-12-21", checkIn: "2026-12-24", checkOut: "2026-12-26" };
    expect(evaluatePolicy(DEFAULT_POLICY, { ...base, ...dates }).inPolicy).toBe(false);
    expect(
      evaluatePolicy({ ...DEFAULT_POLICY, enforceAdvanceBooking: false }, { ...base, ...dates })
        .inPolicy,
    ).toBe(true);
    expect(
      evaluatePolicy(DEFAULT_POLICY, {
        ...base,
        ...dates,
        checkIn: "2026-12-28",
        checkOut: "2026-12-30",
      }).inPolicy,
    ).toBe(true);
  });

  it("flags stays longer than the night limit", () => {
    const result = evaluatePolicy(DEFAULT_POLICY, {
      ...base,
      today: "2026-01-01",
      checkIn: "2026-03-01",
      checkOut: "2026-03-16",
    });
    expect(result.inPolicy).toBe(false);
  });

  it("can require preferred chains and free cancellation", () => {
    const strict = {
      ...DEFAULT_POLICY,
      requirePreferredChain: true,
      requireFreeCancellation: true,
    };
    const result = evaluatePolicy(strict, {
      ...base,
      chain: "Independent",
      freeCancellation: false,
    });
    expect(result.reasons).toHaveLength(2);
  });

  it("adds 12% taxes and fees to the room total", () => {
    expect(priceBreakdown(200, 2, 1)).toEqual({ subtotal: 400, taxes: 48, total: 448 });
  });
});
