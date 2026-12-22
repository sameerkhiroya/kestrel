import { z } from "zod";

/** The model Kes runs on, shared by the server route and analytics. */
export const KES_MODEL = "openai/gpt-6.1-sol";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const short = z.string().max(80);

/** What the browser sends to Kes: the conversation plus the current demo data. */
export const chatRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(40),
  hotelId: short.optional(),
  bookings: z
    .array(
      z.object({
        ref: z.string().regex(/^KS-[A-Z0-9]{6}$/),
        travelerId: short,
        hotelId: short,
        roomId: short,
        checkIn: isoDate,
        checkOut: isoDate,
        total: z.number().min(0).max(1_000_000),
        nightlyRate: z.number().min(0).max(100_000),
        status: z.enum(["confirmed", "pending_approval", "cancelled", "declined"]),
        inPolicy: z.boolean(),
        payment: z.enum(["company_card", "invoice"]),
        costCenter: short,
        projectCode: short,
        purpose: short,
      }),
    )
    .max(300),
  policy: z.object({
    rateCaps: z.object({
      "1": z.number().min(0).max(100_000),
      "2": z.number().min(0).max(100_000),
      "3": z.number().min(0).max(100_000),
    }),
    preferredChains: z.array(short).max(20),
    minAdvanceDays: z.number().min(0).max(365),
    maxNights: z.number().min(1).max(365),
    enforceAdvanceBooking: z.boolean(),
    allowFiveStar: z.boolean(),
    requirePreferredChain: z.boolean(),
    requireFreeCancellation: z.boolean(),
    requireApproval: z.boolean(),
  }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** One line of the reply stream. */
export type ChatStreamEvent =
  { type: "delta"; text: string } | { type: "done" } | { type: "error"; message: string };

export const SUGGESTED_QUESTIONS = [
  "Cancel my booking",
  "Is this hotel in policy?",
  "Change my dates",
  "Get an invoice",
];

/**
 * Origins of static copies of the app that may call Kes from the browser.
 * `extra` is a comma-separated list for hosts other than GitHub Pages.
 */
export function allowedChatOrigin(origin: string | null, extra = ""): string | null {
  if (!origin) return null;
  const listed = extra
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (listed.includes(origin)) return origin;
  if (/^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin)) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}
