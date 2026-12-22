import { Link, createFileRoute, useHydrated } from "@tanstack/react-router";
import { CalendarX2, Luggage } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState, PageHeader } from "@/components/common";
import { BookingCard, BookingListSkeleton } from "@/components/booking/BookingCard";
import { DateField } from "@/components/hotels/DateField";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trackEvent } from "@/lib/analytics";
import { bookingTab, describeBooking, type BookingTab } from "@/lib/bookings";
import type { Booking } from "@/lib/data/types";
import { addDays, formatDate, nightsBetween, todayISO } from "@/lib/dates";
import { moneyPrecise, plural } from "@/lib/format";
import { priceBreakdown } from "@/lib/policy";
import { updateBooking, useAppState } from "@/lib/store";

const TABS: { value: BookingTab; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
];

export const Route = createFileRoute("/bookings")({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "My bookings · Kestrel Stays" },
      {
        name: "description",
        content: "See upcoming, past and cancelled hotel stays, and change or cancel a booking.",
      },
      { property: "og:title", content: "My bookings · Kestrel Stays" },
      {
        property: "og:description",
        content: "Upcoming, past and cancelled hotel stays in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingsPage,
});

function ModifyDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const today = todayISO();
  const [checkIn, setCheckIn] = useState(booking.checkIn);
  const [checkOut, setCheckOut] = useState(booking.checkOut);
  const nights = nightsBetween(checkIn, checkOut);
  const price = priceBreakdown(booking.nightlyRate, nights, booking.rooms);
  const { hotel } = describeBooking(booking);
  const changed = checkIn !== booking.checkIn || checkOut !== booking.checkOut;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-testid="modify-dialog">
        <DialogHeader>
          <DialogTitle>Change dates</DialogTitle>
          <DialogDescription>
            {hotel?.name} · Ref {booking.ref}. The nightly rate of{" "}
            {moneyPrecise(booking.nightlyRate)} stays the same.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-sm font-medium">Check-in</p>
            <DateField
              label="Check-in"
              value={checkIn}
              min={today}
              testId="modify-check-in"
              onChange={(iso) => {
                setCheckIn(iso);
                if (checkOut <= iso) setCheckOut(addDays(iso, Math.max(nights, 1)));
              }}
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">Check-out</p>
            <DateField
              label="Check-out"
              value={checkOut}
              min={addDays(checkIn, 1)}
              testId="modify-check-out"
              onChange={setCheckOut}
            />
          </div>
        </div>
        <p className="rounded-xl bg-secondary/70 p-4 text-sm" data-testid="modify-total">
          {plural(nights, "night")} · new total{" "}
          <span className="font-semibold">{moneyPrecise(price.total)}</span>
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="modify-cancel">
            Keep current dates
          </Button>
          <Button
            disabled={!changed}
            data-testid="modify-save"
            onClick={() => {
              updateBooking(booking.ref, { checkIn, checkOut, ...price });
              trackEvent("Booking dates changed", {
                hotel_id: booking.hotelId,
                booking_status: booking.status,
                nights_before: nightsBetween(booking.checkIn, booking.checkOut),
                nights_after: nights,
                total_before: booking.total,
                total_after: price.total,
                check_in_changed: checkIn !== booking.checkIn,
                check_out_changed: checkOut !== booking.checkOut,
              });
              toast.success("Dates updated", {
                description: `${formatDate(checkIn)} to ${formatDate(checkOut)}`,
              });
              onClose();
            }}
          >
            Save new dates
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CancelDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const { hotel, room } = describeBooking(booking);
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent data-testid="cancel-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
          <AlertDialogDescription>
            {hotel?.name}, {formatDate(booking.checkIn)} to {formatDate(booking.checkOut)}.{" "}
            {booking.status === "pending_approval"
              ? "The approval request is withdrawn and nothing is charged."
              : room?.freeCancellation
                ? "This rate has free cancellation, so nothing is charged."
                : "This is a non-refundable rate, so the full amount is forfeited."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="cancel-dismiss">Keep booking</AlertDialogCancel>
          <AlertDialogAction
            data-testid="cancel-confirm"
            onClick={() => {
              updateBooking(booking.ref, { status: "cancelled" });
              trackEvent("Booking cancelled", {
                hotel_id: booking.hotelId,
                previous_status: booking.status,
                in_policy: booking.inPolicy,
                free_cancellation: room?.freeCancellation ?? false,
                nights: nightsBetween(booking.checkIn, booking.checkOut),
                total: booking.total,
              });
              toast.success("Booking cancelled", { description: `Reference ${booking.ref}` });
              onClose();
            }}
          >
            Cancel booking
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const EMPTY: Record<BookingTab, { title: string; description: string }> = {
  upcoming: {
    title: "No upcoming stays",
    description: "When you book a hotel, it shows up here with its reference number.",
  },
  past: {
    title: "No past stays yet",
    description: "Completed stays are kept here for your records.",
  },
  cancelled: {
    title: "Nothing cancelled",
    description: "Cancelled and declined bookings would be listed here.",
  },
};

function BookingsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const hydrated = useHydrated();
  const { bookings } = useAppState();
  const today = todayISO();
  const tab: BookingTab = TABS.some((t) => t.value === search.tab)
    ? (search.tab as BookingTab)
    : "upcoming";
  const [modifying, setModifying] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  const grouped: Record<BookingTab, Booking[]> = { upcoming: [], past: [], cancelled: [] };
  for (const booking of bookings) grouped[bookingTab(booking, today)].push(booking);
  grouped.upcoming.sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  grouped.past.sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  grouped.cancelled.sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  const list = grouped[tab];

  return (
    <div className="container-page py-10 md:py-14">
      <PageHeader
        eyebrow="Northwind Labs"
        title="My bookings"
        description="Every stay booked for the team. Change dates or cancel an upcoming stay here."
        actions={
          <Button asChild data-testid="new-booking">
            <Link to="/search">Book a stay</Link>
          </Button>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(value) =>
          void navigate({ to: ".", search: value === "upcoming" ? {} : { tab: value } })
        }
        className="mt-8"
      >
        <TabsList aria-label="Booking status">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} data-testid={`tab-${t.value}`}>
              {t.label}
              <span
                className="ml-1.5 text-xs text-muted-foreground"
                data-testid={`tab-count-${t.value}`}
              >
                {grouped[t.value].length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mt-6" role="region" aria-label={`${tab} bookings`} data-testid="booking-list">
        {!hydrated ? (
          <BookingListSkeleton />
        ) : list.length === 0 ? (
          <EmptyState
            testId={`empty-${tab}`}
            icon={tab === "cancelled" ? <CalendarX2 /> : <Luggage />}
            title={EMPTY[tab].title}
            description={EMPTY[tab].description}
            action={
              tab === "upcoming" ? (
                <Button asChild>
                  <Link to="/search">Find a stay</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {list.map((booking) => (
              <BookingCard
                key={booking.ref}
                booking={booking}
                completed={tab === "past"}
                actions={
                  tab === "upcoming" ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setModifying(booking)}
                        data-testid={`modify-${booking.ref}`}
                        aria-label={`Modify booking ${booking.ref}`}
                      >
                        Modify
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setCancelling(booking)}
                        data-testid={`cancel-${booking.ref}`}
                        aria-label={`Cancel booking ${booking.ref}`}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      data-testid={`rebook-${booking.ref}`}
                    >
                      <Link to="/hotels/$hotelId" params={{ hotelId: booking.hotelId }}>
                        Book again
                      </Link>
                    </Button>
                  )
                }
              >
                {booking.status === "declined" && booking.decisionComment ? (
                  <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm">
                    Manager comment: {booking.decisionComment}
                  </p>
                ) : null}
              </BookingCard>
            ))}
          </div>
        )}
      </div>

      {modifying ? <ModifyDialog booking={modifying} onClose={() => setModifying(null)} /> : null}
      {cancelling ? (
        <CancelDialog booking={cancelling} onClose={() => setCancelling(null)} />
      ) : null}
    </div>
  );
}
