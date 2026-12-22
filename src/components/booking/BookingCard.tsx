import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, User } from "lucide-react";
import type { ReactNode } from "react";

import { HotelPhoto, PolicyBadge } from "@/components/common";
import { describeBooking } from "@/lib/bookings";
import type { Booking } from "@/lib/data/types";
import { formatRange, nightsBetween } from "@/lib/dates";
import { moneyPrecise, plural } from "@/lib/format";
import { hotelCover } from "@/lib/images";

import { StatusBadge } from "./StatusBadge";

export function BookingCard({
  booking,
  completed = false,
  actions,
  children,
}: {
  booking: Booking;
  completed?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const { hotel, room, traveler } = describeBooking(booking);
  const nights = nightsBetween(booking.checkIn, booking.checkOut);
  return (
    <article
      data-testid={`booking-${booking.ref}`}
      className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-soft sm:grid-cols-[10rem_minmax(0,1fr)]"
    >
      {hotel ? (
        <HotelPhoto image={hotelCover(hotel)} className="hidden sm:block sm:h-full" />
      ) : (
        <div className="hidden bg-secondary sm:block" />
      )}
      <div className="min-w-0 space-y-4 p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold">
              <Link
                to="/confirmation/$ref"
                params={{ ref: booking.ref }}
                className="hover:text-primary"
                data-testid={`booking-link-${booking.ref}`}
              >
                {hotel?.name ?? "Hotel"}
              </Link>
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {room?.name} · Ref <span className="font-medium text-foreground">{booking.ref}</span>
            </p>
          </div>
          <StatusBadge status={booking.status} completed={completed} />
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden="true" />
            {formatRange(booking.checkIn, booking.checkOut)} · {plural(nights, "night")}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden="true" />
            {hotel?.city}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <User className="size-4" aria-hidden="true" />
            {traveler?.name} · {traveler?.department}
          </li>
        </ul>
        {children}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex items-center gap-3">
            <PolicyBadge inPolicy={booking.inPolicy} />
            <span className="font-semibold">{moneyPrecise(booking.total)}</span>
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </div>
    </article>
  );
}

export function BookingListSkeleton() {
  return (
    <div className="space-y-4" data-testid="booking-skeleton" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl border border-border bg-muted/60" />
      ))}
    </div>
  );
}
