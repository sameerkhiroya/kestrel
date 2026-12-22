import { Link } from "@tanstack/react-router";
import { Building2, MapPinned } from "lucide-react";

import { getCity } from "@/lib/data/hotels";
import { money } from "@/lib/format";
import type { SearchResult } from "@/lib/search";
import { stayToSearch, type Stay } from "@/lib/stay";
import { cn } from "@/lib/utils";

/** A stylised map: pins are placed from each hotel's demo coordinates around the office. */
export function MapPanel({
  city,
  results,
  stay,
  highlighted,
  onHover,
  idPrefix,
}: {
  /** Keeps test ids unique: the panel renders once beside the list and once above it on small screens. */
  idPrefix: string;
  city: string | undefined;
  results: SearchResult[];
  stay: Stay;
  highlighted: string | null;
  onHover: (id: string | null) => void;
}) {
  const office = city ? getCity(city)?.office : undefined;

  return (
    <section
      aria-label={city ? `Map of hotels in ${city}` : "Map"}
      data-testid={`${idPrefix}-panel`}
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft"
    >
      <header className="flex items-center gap-2 border-b border-border px-4 py-3 text-sm font-semibold">
        <MapPinned className="size-4 text-primary" aria-hidden="true" />
        {city ? `${city} · ${results.length} on map` : "Map"}
      </header>
      {!city ? (
        <p className="px-5 py-10 text-center text-sm leading-relaxed text-muted-foreground">
          Choose a city in the search bar to see hotels on the map, relative to the office.
        </p>
      ) : (
        <div className="map-surface relative h-64 xl:h-[26rem]">
          <div
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: "50%", top: "52%" }}
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-primary-deep text-primary-foreground shadow-lift ring-4 ring-card/70">
              <Building2 className="size-4" aria-hidden="true" />
            </span>
            <span className="mt-1 rounded bg-card/90 px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap">
              {office ?? "Office"}
            </span>
          </div>
          {results.map(({ hotel, room }) => (
            <Link
              key={hotel.id}
              to="/hotels/$hotelId"
              params={{ hotelId: hotel.id }}
              search={stayToSearch(stay)}
              data-testid={`${idPrefix}-pin-${hotel.id}`}
              aria-label={`${hotel.name}, ${money(room.corporateRate)} per night`}
              onMouseEnter={() => onHover(hotel.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(hotel.id)}
              onBlur={() => onHover(null)}
              style={{ left: `${hotel.mapX}%`, top: `${hotel.mapY}%` }}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-soft transition-all",
                highlighted === hotel.id
                  ? "z-10 scale-110 border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-primary",
              )}
            >
              {money(room.corporateRate)}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
