import { Link, createFileRoute, useHydrated } from "@tanstack/react-router";
import { CalendarPlus, CircleCheck, Copy, Hourglass, SearchX, Share2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, PolicyBadge } from "@/components/common";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { trackEvent } from "@/lib/analytics";
import { bookingToIcs, describeBooking, downloadBlob } from "@/lib/bookings";
import { formatDate } from "@/lib/dates";
import { moneyPrecise, plural } from "@/lib/format";
import { nightsBetween } from "@/lib/dates";
import { useAppState } from "@/lib/store";

export const Route = createFileRoute("/confirmation/$ref")({
  head: ({ params }) => ({
    meta: [
      { title: `Booking ${params.ref} · Kestrel Stays` },
      { name: "description", content: "Your Kestrel Stays booking reference and stay details." },
      { property: "og:title", content: `Booking ${params.ref} · Kestrel Stays` },
      { property: "og:description", content: "Booking reference and stay details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { ref } = Route.useParams();
  const hydrated = useHydrated();
  const { bookings } = useAppState();
  const booking = bookings.find((b) => b.ref === ref);

  if (!hydrated) {
    return (
      <div className="container-page max-w-3xl space-y-4 py-16" data-testid="confirmation-skeleton">
        <Skeleton className="mx-auto size-14 rounded-full" />
        <Skeleton className="mx-auto h-9 w-72" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="container-page max-w-2xl py-16">
        <EmptyState
          testId="confirmation-missing"
          icon={<SearchX />}
          title="We couldn't find that booking"
          description={`No booking with reference ${ref} exists in this browser's demo data.`}
          action={
            <Button asChild>
              <Link to="/bookings">Go to my bookings</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { hotel, room, traveler } = describeBooking(booking);
  const pending = booking.status === "pending_approval";
  const nights = nightsBetween(booking.checkIn, booking.checkOut);

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(booking.ref);
      toast.success("Reference copied");
    } catch {
      toast.error("Couldn't copy. Select the reference and copy it manually.");
    }
  };

  const trackShared = (method: "share_sheet" | "copy_link") =>
    trackEvent("Booking shared", {
      share_method: method,
      booking_status: booking.status,
      in_policy: booking.inPolicy,
      hotel_id: booking.hotelId,
      city: hotel?.city ?? "unknown",
      nights,
    });

  const share = async () => {
    const url = window.location.href;
    const text = `Stay at ${hotel?.name ?? "hotel"}, ${formatDate(booking.checkIn)} to ${formatDate(booking.checkOut)}. Reference ${booking.ref}.`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Kestrel Stays booking", text, url });
        trackShared("share_sheet");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      trackShared("copy_link");
      toast.success("Booking link copied", { description: "Paste it into a message to share." });
    } catch {
      toast.error("Couldn't share from this browser.");
    }
  };

  const addToCalendar = () => {
    downloadBlob(
      new Blob([bookingToIcs(booking)], { type: "text/calendar;charset=utf-8" }),
      `kestrel-stays-${booking.ref}.ics`,
    );
    toast.success("Calendar file downloaded");
  };

  return (
    <div className="container-page max-w-3xl py-12 md:py-16">
      <div className="text-center">
        <div
          className={
            pending
              ? "mx-auto flex size-14 items-center justify-center rounded-full bg-warning-soft text-warning"
              : "mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success"
          }
        >
          {pending ? (
            <Hourglass className="size-7" aria-hidden="true" />
          ) : (
            <CircleCheck className="size-7" aria-hidden="true" />
          )}
        </div>
        <h1 className="mt-5 text-3xl font-semibold md:text-4xl" data-testid="confirmation-title">
          {pending
            ? "Sent for approval"
            : booking.status === "confirmed"
              ? "Booking confirmed"
              : booking.status === "cancelled"
                ? "Booking cancelled"
                : "Booking declined"}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {pending
            ? "A manager will review this out-of-policy stay. Nothing is charged until it is approved."
            : booking.status === "confirmed"
              ? `We've sent the details to ${traveler?.name ?? "the traveler"}.`
              : "This stay is no longer active."}
        </p>
      </div>

      <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-secondary/70 px-6 py-5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Reference number
            </p>
            <p
              className="font-display text-3xl font-semibold tracking-wide"
              data-testid="booking-ref"
            >
              {booking.ref}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={copyRef}
            data-testid="copy-ref"
            aria-label="Copy reference number"
          >
            <Copy aria-hidden="true" />
            Copy
          </Button>
        </div>
        <dl className="grid gap-x-8 gap-y-5 px-6 py-6 text-sm sm:grid-cols-2">
          {[
            ["Hotel", `${hotel?.name ?? ""}, ${hotel?.city ?? ""}`],
            ["Room", room?.name ?? ""],
            ["Traveler", traveler?.name ?? ""],
            ["Dates", `${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}`],
            ["Stay", `${plural(nights, "night")}, ${plural(booking.rooms, "room")}`],
            ["Payment", booking.payment === "invoice" ? "Invoice" : "Company card"],
            ["Cost center", booking.costCenter],
            ["Project code", booking.projectCode],
          ].map(([term, value]) => (
            <div key={term}>
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="mt-0.5 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={booking.status} />
            <PolicyBadge inPolicy={booking.inPolicy} />
          </div>
          <p className="font-display text-2xl font-semibold" data-testid="confirmation-total">
            {moneyPrecise(booking.total)}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={addToCalendar} data-testid="download-calendar">
          <CalendarPlus aria-hidden="true" />
          Add to calendar
        </Button>
        <Button variant="outline" onClick={share} data-testid="share-booking">
          <Share2 aria-hidden="true" />
          Share
        </Button>
        <Button variant="ghost" asChild data-testid="view-bookings">
          <Link to="/bookings">View my bookings</Link>
        </Button>
      </div>
    </div>
  );
}
