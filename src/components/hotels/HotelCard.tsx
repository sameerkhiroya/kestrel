import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import { HotelPhoto, PolicyBadge, Stars } from "@/components/common";
import { cityTier, lowestRoom } from "@/lib/data/hotels";
import type { Hotel, Policy } from "@/lib/data/types";
import { money } from "@/lib/format";
import { hotelCover } from "@/lib/images";
import { evaluatePolicy } from "@/lib/policy";
import { stayToSearch, type Stay } from "@/lib/stay";

/** Policy verdict for one room of a hotel on the given stay. */
export function roomVerdict(
  policy: Policy,
  hotel: Hotel,
  room: Hotel["rooms"][number],
  stay: Stay,
  today: string,
) {
  return evaluatePolicy(policy, {
    nightlyRate: room.corporateRate,
    cityTier: cityTier(hotel.city),
    stars: hotel.stars,
    chain: hotel.chain,
    freeCancellation: room.freeCancellation,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    today,
  });
}

export function HotelCard({
  hotel,
  stay,
  policy,
  today,
  priority = false,
}: {
  hotel: Hotel;
  stay: Stay;
  policy: Policy;
  today: string;
  priority?: boolean;
}) {
  const room = lowestRoom(hotel);
  const verdict = roomVerdict(policy, hotel, room, stay, today);
  return (
    <Link
      to="/hotels/$hotelId"
      params={{ hotelId: hotel.id }}
      search={stayToSearch(stay)}
      data-testid={`hotel-card-${hotel.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
    >
      <HotelPhoto image={hotelCover(hotel)} className="aspect-[3/2]" priority={priority} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Stars count={hotel.stars} />
            <h3 className="mt-1 truncate text-lg font-semibold group-hover:text-primary">
              {hotel.name}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {hotel.area}, {hotel.city}
              </span>
            </p>
          </div>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-3">
          <PolicyBadge inPolicy={verdict.inPolicy} />
          <p className="text-right text-sm text-muted-foreground">
            from{" "}
            <span className="font-display text-xl font-semibold text-foreground">
              {money(room.corporateRate)}
            </span>
            <span className="sr-only"> per night</span>
            <span aria-hidden="true"> / night</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
