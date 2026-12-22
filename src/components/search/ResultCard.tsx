import { Link } from "@tanstack/react-router";
import { Building2, Coffee, Dumbbell, MapPin, Presentation, Undo2 } from "lucide-react";

import { HotelPhoto, PolicyBadge, Stars } from "@/components/common";
import { roomVerdict } from "@/components/hotels/HotelCard";
import { Button } from "@/components/ui/button";
import type { Policy } from "@/lib/data/types";
import { money } from "@/lib/format";
import { hotelCover } from "@/lib/images";
import type { SearchResult } from "@/lib/search";
import { stayToSearch, type Stay } from "@/lib/stay";
import { cn } from "@/lib/utils";

function Chip({ icon: Icon, label }: { icon: typeof Coffee; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

export function ResultCard({
  result,
  stay,
  policy,
  today,
  highlighted,
  onHover,
}: {
  result: SearchResult;
  stay: Stay;
  policy: Policy;
  today: string;
  highlighted: boolean;
  onHover: (id: string | null) => void;
}) {
  const { hotel, room } = result;
  const verdict = roomVerdict(policy, hotel, room, stay, today);
  const preferred = policy.preferredChains.includes(hotel.chain);

  return (
    <article
      data-testid={`result-${hotel.id}`}
      onMouseEnter={() => onHover(hotel.id)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "grid overflow-hidden rounded-2xl border bg-card shadow-soft transition-colors sm:grid-cols-[11rem_minmax(0,1fr)]",
        highlighted ? "border-primary" : "border-border",
      )}
    >
      <HotelPhoto image={hotelCover(hotel)} className="aspect-[3/2] sm:aspect-auto sm:h-full" />
      <div className="@container min-w-0 p-5">
        <div className="grid gap-4 @lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Stars count={hotel.stars} />
              {preferred ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                  Preferred chain
                </span>
              ) : null}
            </div>
            <h3 className="text-xl font-semibold">
              <Link
                to="/hotels/$hotelId"
                params={{ hotelId: hotel.id }}
                search={stayToSearch(stay)}
                className="hover:text-primary"
                data-testid={`result-link-${hotel.id}`}
              >
                {hotel.name}
              </Link>
            </h3>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {hotel.area}, {hotel.city}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="size-3.5" aria-hidden="true" />
                {hotel.distanceKm} km to office
              </span>
            </p>
            <p className="text-sm">
              <span className="rounded-md bg-primary px-1.5 py-0.5 font-semibold text-primary-foreground">
                {hotel.guestScore.toFixed(1)}
              </span>{" "}
              <span className="text-muted-foreground">from {hotel.reviewCount} business stays</span>
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {hotel.breakfast ? <Chip icon={Coffee} label="Breakfast" /> : null}
              {hotel.gym ? <Chip icon={Dumbbell} label="Gym" /> : null}
              {hotel.meetingRooms ? <Chip icon={Presentation} label="Meeting rooms" /> : null}
              {room.freeCancellation ? <Chip icon={Undo2} label="Free cancellation" /> : null}
            </div>
          </div>
          <div className="flex flex-row items-end justify-between gap-3 border-t border-border pt-4 @lg:flex-col @lg:items-end @lg:justify-between @lg:border-t-0 @lg:border-l @lg:pt-0 @lg:pl-5">
            <div className="@lg:text-right">
              <PolicyBadge inPolicy={verdict.inPolicy} testId={`result-policy-${hotel.id}`} />
              <p className="mt-2 text-xs text-muted-foreground">
                {room.name} · public <s>{money(room.publicRate)}</s>
              </p>
              <p
                className="font-display text-2xl font-semibold"
                data-testid={`result-price-${hotel.id}`}
              >
                {money(room.corporateRate)}
                <span className="font-sans text-sm font-normal text-muted-foreground">
                  {" "}
                  / night
                </span>
              </p>
            </div>
            <Button asChild data-testid={`result-view-${hotel.id}`}>
              <Link
                to="/hotels/$hotelId"
                params={{ hotelId: hotel.id }}
                search={stayToSearch(stay)}
              >
                View rooms
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
