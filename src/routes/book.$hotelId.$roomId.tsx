import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ChevronLeft, CreditCard, ReceiptText, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { HotelPhoto, PolicyBadge } from "@/components/common";
import { Stepper } from "@/components/booking/Stepper";
import { DateField } from "@/components/hotels/DateField";
import { roomVerdict } from "@/components/hotels/HotelCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trackEvent } from "@/lib/analytics";
import { makeRef } from "@/lib/data/bookings";
import { cancellationText, getHotel } from "@/lib/data/hotels";
import {
  COST_CENTERS,
  PROJECT_CODES,
  TRAVELERS,
  TRIP_PURPOSES,
  getTraveler,
} from "@/lib/data/travelers";
import type { Booking, PaymentMethod } from "@/lib/data/types";
import { addDays, formatDate, todayISO } from "@/lib/dates";
import { money, moneyPrecise, plural } from "@/lib/format";
import { roomImage } from "@/lib/images";
import { TAX_RATE, priceBreakdown } from "@/lib/policy";
import { resolveStay, staySearchSchema } from "@/lib/stay";
import { addBooking, useAppState } from "@/lib/store";

const bookSearchSchema = staySearchSchema.extend({ step: z.number().optional() });

export const Route = createFileRoute("/book/$hotelId/$roomId")({
  validateSearch: bookSearchSchema,
  loader: ({ params }) => {
    const hotel = getHotel(params.hotelId);
    const room = hotel?.rooms.find((r) => r.id === params.roomId);
    if (!hotel || !room) throw notFound();
    return { hotel, room, roomIndex: hotel.rooms.indexOf(room) };
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `Book ${loaderData.room.name} at ${loaderData.hotel.name} · Kestrel Stays`
      : "Book a room · Kestrel Stays";
    const description = "Add traveler details, check the stay against travel policy and confirm.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-semibold">That room isn't available</h1>
      <Button asChild className="mt-6">
        <Link to="/search">Back to search</Link>
      </Button>
    </div>
  ),
  errorComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-semibold">The booking page didn't load</h1>
      <Button asChild className="mt-6">
        <Link to="/search">Back to search</Link>
      </Button>
    </div>
  ),
  component: BookPage,
});

interface Draft {
  travelerId: string;
  costCenter: string;
  projectCode: string;
  purpose: string;
  justification: string;
  payment: PaymentMethod;
}

function Field({
  label,
  error,
  children,
  htmlFor,
}: {
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function BookPage() {
  const { hotel, room, roomIndex } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { policy } = useAppState();
  const today = todayISO();
  const stay = resolveStay(search, today);
  const [draft, setDraft] = useState<Draft>({
    travelerId: "",
    costCenter: "",
    projectCode: "",
    purpose: "",
    justification: "",
    payment: "company_card",
  });
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const detailsComplete = Boolean(
    draft.travelerId && draft.costCenter && draft.projectCode && draft.purpose,
  );
  const requested = Math.min(3, Math.max(1, Math.round(search.step ?? 1)));
  // Later steps need the details from step 1, so a deep link or reload starts over.
  const step = detailsComplete ? requested : 1;

  const verdict = roomVerdict(policy, hotel, room, stay, today);
  const price = priceBreakdown(room.corporateRate, stay.nights, stay.rooms);
  const publicTotal = room.publicRate * stay.nights * stay.rooms;
  const needsApproval = !verdict.inPolicy && policy.requireApproval;
  const traveler = getTraveler(draft.travelerId);

  const goTo = (next: number) => {
    void navigate({ to: ".", search: (prev) => ({ ...prev, step: next }) });
    window.scrollTo({ top: 0 });
  };
  const setDates = (checkIn: string, checkOut: string) => {
    void navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, checkIn, checkOut }) });
  };
  const update = (patch: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const submitDetails = () => {
    if (!detailsComplete) {
      setShowErrors(true);
      return;
    }
    goTo(2);
  };

  const submitReview = () => {
    if (!verdict.inPolicy && draft.justification.trim().length < 10) {
      setShowErrors(true);
      return;
    }
    goTo(3);
  };

  const confirm = () => {
    setSubmitting(true);
    const booking: Booking = {
      ref: makeRef(Math.random),
      travelerId: draft.travelerId,
      hotelId: hotel.id,
      roomId: room.id,
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      guests: stay.guests,
      rooms: stay.rooms,
      nightlyRate: room.corporateRate,
      ...price,
      costCenter: draft.costCenter,
      projectCode: draft.projectCode,
      purpose: draft.purpose,
      payment: draft.payment,
      status: needsApproval ? "pending_approval" : "confirmed",
      inPolicy: verdict.inPolicy,
      policyReasons: verdict.reasons,
      createdAt: today,
      ...(verdict.inPolicy ? {} : { justification: draft.justification.trim() }),
    };
    addBooking(booking);
    // Booking confirmed: in policy or approval not required. Sent for approval: out of policy.
    trackEvent(needsApproval ? "Booking sent for approval" : "Booking confirmed", {
      hotel_id: hotel.id,
      room_id: room.id,
      city: hotel.city,
      hotel_stars: hotel.stars,
      nights: stay.nights,
      rooms: stay.rooms,
      guests: stay.guests,
      total: booking.total,
      in_policy: booking.inPolicy,
      policy_reason_count: booking.policyReasons.length,
      payment: booking.payment,
      purpose: booking.purpose,
      department: traveler?.department ?? "unknown",
    });
    toast.success(needsApproval ? "Sent for approval" : "Booking confirmed", {
      description: `Reference ${booking.ref}`,
    });
    void navigate({ to: "/confirmation/$ref", params: { ref: booking.ref } });
  };

  const err = (missing: boolean, message: string) => (showErrors && missing ? message : undefined);

  return (
    <div className="container-page py-8 md:py-10">
      <Link
        to="/hotels/$hotelId"
        params={{ hotelId: hotel.id }}
        search={{
          checkIn: stay.checkIn,
          checkOut: stay.checkOut,
          guests: stay.guests,
          rooms: stay.rooms,
        }}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary"
        data-testid="back-to-hotel"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        {hotel.name}
      </Link>
      <h1 className="mt-4 text-3xl font-semibold md:text-4xl">Book your stay</h1>
      <div className="mt-8 max-w-3xl">
        <Stepper current={step} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          {step === 1 ? (
            <section
              aria-labelledby="step-1-title"
              className="space-y-8"
              data-testid="step-panel-1"
            >
              <h2 id="step-1-title" className="text-2xl font-semibold">
                Traveler and stay details
              </h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Traveler" error={err(!draft.travelerId, "Choose who is travelling")}>
                  <Select
                    value={draft.travelerId}
                    onValueChange={(value) => {
                      const picked = getTraveler(value);
                      update({
                        travelerId: value,
                        ...(picked ? { costCenter: picked.costCenter } : {}),
                      });
                    }}
                  >
                    <SelectTrigger
                      className="h-11 bg-card"
                      aria-label="Traveler"
                      data-testid="traveler-select"
                    >
                      <SelectValue placeholder="Choose a traveler" />
                    </SelectTrigger>
                    <SelectContent>
                      {TRAVELERS.map((t) => (
                        <SelectItem key={t.id} value={t.id} data-testid={`traveler-${t.id}`}>
                          {t.name} · {t.department}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Cost center" error={err(!draft.costCenter, "Choose a cost center")}>
                  <Select value={draft.costCenter} onValueChange={(v) => update({ costCenter: v })}>
                    <SelectTrigger
                      className="h-11 bg-card"
                      aria-label="Cost center"
                      data-testid="cost-center-select"
                    >
                      <SelectValue placeholder="Choose a cost center" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(COST_CENTERS).map((cc) => (
                        <SelectItem key={cc} value={cc}>
                          {cc}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field
                  label="Project code"
                  error={err(!draft.projectCode, "Choose a project code")}
                >
                  <Select
                    value={draft.projectCode}
                    onValueChange={(v) => update({ projectCode: v })}
                  >
                    <SelectTrigger
                      className="h-11 bg-card"
                      aria-label="Project code"
                      data-testid="project-code-select"
                    >
                      <SelectValue placeholder="Choose a project code" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROJECT_CODES.map((code) => (
                        <SelectItem key={code} value={code} data-testid={`project-${code}`}>
                          {code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Trip purpose" error={err(!draft.purpose, "Choose a trip purpose")}>
                  <Select value={draft.purpose} onValueChange={(v) => update({ purpose: v })}>
                    <SelectTrigger
                      className="h-11 bg-card"
                      aria-label="Trip purpose"
                      data-testid="purpose-select"
                    >
                      <SelectValue placeholder="Choose a purpose" />
                    </SelectTrigger>
                    <SelectContent>
                      {TRIP_PURPOSES.map((purpose) => (
                        <SelectItem
                          key={purpose}
                          value={purpose}
                          data-testid={`purpose-${purpose}`}
                        >
                          {purpose}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid gap-5 border-t border-border pt-8 sm:grid-cols-2">
                <Field label="Check-in">
                  <DateField
                    label="Check-in"
                    value={stay.checkIn}
                    min={today}
                    testId="book-check-in"
                    onChange={(iso) =>
                      setDates(
                        iso,
                        stay.checkOut <= iso ? addDays(iso, stay.nights) : stay.checkOut,
                      )
                    }
                  />
                </Field>
                <Field label="Check-out">
                  <DateField
                    label="Check-out"
                    value={stay.checkOut}
                    min={addDays(stay.checkIn, 1)}
                    testId="book-check-out"
                    onChange={(iso) => setDates(stay.checkIn, iso)}
                  />
                </Field>
              </div>

              <div className="flex justify-end">
                <Button size="lg" onClick={submitDetails} data-testid="step-1-continue">
                  Continue to review
                </Button>
              </div>
            </section>
          ) : null}

          {step === 2 ? (
            <section
              aria-labelledby="step-2-title"
              className="space-y-8"
              data-testid="step-panel-2"
            >
              <h2 id="step-2-title" className="text-2xl font-semibold">
                Review and policy check
              </h2>

              <dl className="grid gap-x-8 gap-y-4 rounded-2xl border border-border bg-card p-6 text-sm sm:grid-cols-2">
                {[
                  ["Traveler", traveler ? `${traveler.name}, ${traveler.department}` : ""],
                  ["Cost center", draft.costCenter],
                  ["Project code", draft.projectCode],
                  ["Trip purpose", draft.purpose],
                  ["Check-in", formatDate(stay.checkIn)],
                  ["Check-out", formatDate(stay.checkOut)],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-muted-foreground">{term}</dt>
                    <dd className="mt-0.5 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>

              <div
                className="rounded-2xl border border-border bg-card p-6"
                data-testid="price-breakdown"
              >
                <h3 className="font-sans text-base font-semibold tracking-normal">
                  Price breakdown
                </h3>
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt>
                      {money(room.corporateRate)} × {plural(stay.nights, "night")} ×{" "}
                      {plural(stay.rooms, "room")}
                    </dt>
                    <dd data-testid="price-subtotal">{moneyPrecise(price.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 text-muted-foreground">
                    <dt>Taxes and fees ({Math.round(TAX_RATE * 100)}%)</dt>
                    <dd data-testid="price-taxes">{moneyPrecise(price.taxes)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 text-success">
                    <dt>Corporate saving vs. public rate</dt>
                    <dd>−{moneyPrecise(publicTotal - price.subtotal)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3 font-semibold">
                    <dt>Total</dt>
                    <dd className="font-display text-2xl" data-testid="price-total">
                      {moneyPrecise(price.total)}
                    </dd>
                  </div>
                </dl>
              </div>

              {verdict.inPolicy ? (
                <div
                  className="flex gap-3 rounded-2xl bg-success-soft p-5"
                  data-testid="policy-ok"
                  role="status"
                >
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-success">This stay is within travel policy</p>
                    <p className="mt-1 text-sm">
                      No approval needed. You can go straight to payment.
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  className="space-y-4 rounded-2xl bg-warning-soft p-5"
                  data-testid="policy-warning"
                  role="alert"
                >
                  <div className="flex gap-3">
                    <ShieldAlert
                      className="mt-0.5 size-5 shrink-0 text-warning"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-warning">This stay is out of policy</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                        {verdict.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                      <p className="mt-3 text-sm">
                        {needsApproval
                          ? "You can request approval from a manager. The room is held while they decide."
                          : "Approvals are switched off in the travel policy, so you can continue, and the booking is recorded as out of policy."}
                      </p>
                    </div>
                  </div>
                  <Field
                    label="Why is this stay needed?"
                    htmlFor="justification"
                    error={err(
                      draft.justification.trim().length < 10,
                      "Add a short reason (at least 10 characters)",
                    )}
                  >
                    <Textarea
                      id="justification"
                      data-testid="justification-input"
                      className="bg-card"
                      rows={3}
                      maxLength={400}
                      value={draft.justification}
                      onChange={(event) => update({ justification: event.target.value })}
                      placeholder="For example: the client's office is next door and cheaper hotels were full."
                    />
                  </Field>
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => goTo(1)}
                  data-testid="step-2-back"
                >
                  Back
                </Button>
                <Button
                  size="lg"
                  onClick={submitReview}
                  data-testid={needsApproval ? "request-approval" : "step-2-continue"}
                >
                  {needsApproval
                    ? "Request approval"
                    : verdict.inPolicy
                      ? "Continue to payment"
                      : "Continue anyway"}
                </Button>
              </div>
            </section>
          ) : null}

          {step === 3 ? (
            <section
              aria-labelledby="step-3-title"
              className="space-y-8"
              data-testid="step-panel-3"
            >
              <h2 id="step-3-title" className="text-2xl font-semibold">
                {needsApproval ? "Confirm and send for approval" : "Confirm and pay"}
              </h2>
              <RadioGroup
                value={draft.payment}
                onValueChange={(value) => update({ payment: value as PaymentMethod })}
                aria-label="Payment method"
                className="grid gap-4 sm:grid-cols-2"
              >
                {(
                  [
                    {
                      value: "company_card",
                      icon: CreditCard,
                      title: "Company card",
                      text: "Northwind Labs corporate card ending 4821. Charged at confirmation.",
                    },
                    {
                      value: "invoice",
                      icon: ReceiptText,
                      title: "Invoice",
                      text: "Added to the monthly consolidated invoice for your cost center.",
                    },
                  ] as const
                ).map((option) => (
                  <Label
                    key={option.value}
                    htmlFor={`payment-${option.value}`}
                    className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card p-5 font-normal has-data-[state=checked]:border-primary has-data-[state=checked]:bg-accent/50"
                  >
                    <RadioGroupItem
                      id={`payment-${option.value}`}
                      value={option.value}
                      data-testid={`payment-${option.value}`}
                      className="mt-1"
                    />
                    <span>
                      <span className="flex items-center gap-2 font-semibold">
                        <option.icon className="size-4 text-primary" aria-hidden="true" />
                        {option.title}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                        {option.text}
                      </span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>

              <p className="rounded-2xl bg-secondary/70 p-5 text-sm leading-relaxed">
                {needsApproval
                  ? "Nothing is charged until a manager approves. You'll see the request under My bookings and in Approvals."
                  : cancellationText(room)}
              </p>

              <div className="flex flex-wrap justify-between gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => goTo(2)}
                  data-testid="step-3-back"
                >
                  Back
                </Button>
                <Button
                  size="lg"
                  onClick={confirm}
                  disabled={submitting}
                  data-testid="confirm-booking"
                >
                  {needsApproval
                    ? "Send for approval"
                    : `Confirm booking · ${moneyPrecise(price.total)}`}
                </Button>
              </div>
            </section>
          ) : null}
        </div>

        <aside aria-label="Booking summary">
          <div
            className="sticky top-24 overflow-hidden rounded-2xl border border-border bg-card shadow-soft"
            data-testid="booking-summary"
          >
            <HotelPhoto image={roomImage(hotel, roomIndex)} className="aspect-[16/9]" />
            <div className="space-y-3 p-5">
              <div>
                <p className="font-display text-lg font-semibold">{hotel.name}</p>
                <p className="text-sm text-muted-foreground">
                  {room.name} · {hotel.area}, {hotel.city}
                </p>
              </div>
              <PolicyBadge inPolicy={verdict.inPolicy} testId="summary-policy" />
              <dl className="space-y-1.5 border-t border-border pt-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Dates</dt>
                  <dd>
                    {formatDate(stay.checkIn, "d MMM")} – {formatDate(stay.checkOut, "d MMM yyyy")}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Stay</dt>
                  <dd>
                    {plural(stay.nights, "night")}, {plural(stay.rooms, "room")},{" "}
                    {plural(stay.guests, "guest")}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Nightly rate</dt>
                  <dd>{money(room.corporateRate)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3 font-semibold">
                  <dt>Total with taxes</dt>
                  <dd className="font-display text-xl">{moneyPrecise(price.total)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
