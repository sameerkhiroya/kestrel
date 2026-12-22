import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { Check, Inbox, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, PageHeader } from "@/components/common";
import { BookingCard, BookingListSkeleton } from "@/components/booking/BookingCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trackEvent } from "@/lib/analytics";
import { describeBooking } from "@/lib/bookings";
import type { Booking } from "@/lib/data/types";
import { nightsBetween } from "@/lib/dates";
import { plural } from "@/lib/format";
import { updateBooking, useAppState } from "@/lib/store";

export const Route = createFileRoute("/approvals")({
  head: () => ({
    meta: [
      { title: "Approvals · Kestrel Stays" },
      {
        name: "description",
        content: "Review out-of-policy hotel bookings and approve or decline each request.",
      },
      { property: "og:title", content: "Approvals · Kestrel Stays" },
      {
        property: "og:description",
        content: "Review out-of-policy hotel bookings and approve or decline each request.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ApprovalsPage,
});

function ApprovalItem({ booking }: { booking: Booking }) {
  const [comment, setComment] = useState("");
  const { traveler } = describeBooking(booking);
  const commentId = `comment-${booking.ref}`;

  const decide = (approved: boolean) => {
    const trimmed = comment.trim();
    updateBooking(booking.ref, {
      status: approved ? "confirmed" : "declined",
      ...(trimmed ? { decisionComment: trimmed } : {}),
    });
    trackEvent(approved ? "Booking request approved" : "Booking request declined", {
      has_comment: Boolean(trimmed),
      hotel_id: booking.hotelId,
      nights: nightsBetween(booking.checkIn, booking.checkOut),
      total: booking.total,
      policy_reason_count: booking.policyReasons.length,
      has_justification: Boolean(booking.justification),
      department: traveler?.department ?? "unknown",
    });
    const name = traveler?.name ?? "the traveler";
    if (approved)
      toast.success(`Approved ${booking.ref}`, { description: `${name} has been told.` });
    else toast(`Declined ${booking.ref}`, { description: `${name} has been told.` });
  };

  return (
    <li data-testid={`approval-${booking.ref}`}>
      <BookingCard booking={booking}>
        <div className="space-y-3 rounded-xl bg-warning-soft p-4 text-sm">
          <div>
            <p className="font-semibold text-warning">Why it's out of policy</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {booking.policyReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
          {booking.justification ? (
            <p>
              <span className="font-semibold">Traveler's reason:</span> {booking.justification}
            </p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={commentId}>
            Comment for {traveler?.name ?? "the traveler"} (optional)
          </Label>
          <Textarea
            id={commentId}
            data-testid={`approval-comment-${booking.ref}`}
            rows={2}
            maxLength={300}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Add context for your decision"
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => decide(false)}
            data-testid={`decline-${booking.ref}`}
            aria-label={`Decline booking ${booking.ref}`}
          >
            <X aria-hidden="true" />
            Decline
          </Button>
          <Button
            onClick={() => decide(true)}
            data-testid={`approve-${booking.ref}`}
            aria-label={`Approve booking ${booking.ref}`}
          >
            <Check aria-hidden="true" />
            Approve
          </Button>
        </div>
      </BookingCard>
    </li>
  );
}

function ApprovalsPage() {
  const hydrated = useHydrated();
  const { bookings } = useAppState();
  const pending = bookings
    .filter((b) => b.status === "pending_approval")
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  return (
    <div className="container-page py-10 md:py-14">
      <PageHeader
        eyebrow="Manager view"
        title="Approvals"
        description="Out-of-policy bookings waiting for a decision. Rooms are held until you approve or decline."
        actions={
          <p
            className="rounded-full bg-secondary px-4 py-2 text-sm font-medium"
            data-testid="pending-count"
          >
            {plural(pending.length, "request")} pending
          </p>
        }
      />
      <div className="mt-8 max-w-4xl">
        {!hydrated ? (
          <BookingListSkeleton />
        ) : pending.length === 0 ? (
          <EmptyState
            testId="approvals-empty"
            icon={<Inbox />}
            title="You're all caught up"
            description="There are no out-of-policy bookings waiting for approval."
          />
        ) : (
          <ul className="space-y-5" data-testid="approval-queue">
            {pending.map((booking) => (
              <ApprovalItem key={booking.ref} booking={booking} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
