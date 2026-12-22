import { createFileRoute } from "@tanstack/react-router";
import { SearchX, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/common";
import { SearchBar } from "@/components/hotels/SearchBar";
import { Filters } from "@/components/search/Filters";
import { MapPanel } from "@/components/search/MapPanel";
import { ResultCard } from "@/components/search/ResultCard";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettled } from "@/hooks/use-settled";
import { formatRange, todayISO } from "@/lib/dates";
import { plural } from "@/lib/format";
import {
  SORTS,
  activeFilterCount,
  hotelSearchSchema,
  searchHotels,
  type HotelSearch,
} from "@/lib/search";
import { resolveStay } from "@/lib/stay";
import { useAppState } from "@/lib/store";

export const Route = createFileRoute("/search")({
  validateSearch: hotelSearchSchema,
  head: () => ({
    meta: [
      { title: "Find stays · Kestrel Stays" },
      {
        name: "description",
        content:
          "Compare corporate hotel rates by price, distance to the office and amenities, with a clear in-policy badge on every rate.",
      },
      { property: "og:title", content: "Find stays · Kestrel Stays" },
      {
        property: "og:description",
        content: "Compare corporate hotel rates with a clear in-policy badge on every rate.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function ResultSkeleton() {
  return (
    <div
      className="grid overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-[11rem_minmax(0,1fr)]"
      data-testid="result-skeleton"
    >
      <Skeleton className="aspect-[3/2] rounded-none sm:aspect-auto sm:h-44" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-8 w-40" />
      </div>
    </div>
  );
}

function SearchPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { policy } = useAppState();
  const today = todayISO();
  const stay = resolveStay(search, today);
  const results = searchHotels(search);
  const settled = useSettled(JSON.stringify(search));
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const filterCount = activeFilterCount(search);

  const patch = (changes: Partial<HotelSearch>) => {
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...changes }), replace: true });
  };
  const clear = () => {
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => ({
        ...(prev.city ? { city: prev.city } : {}),
        ...(prev.sort ? { sort: prev.sort } : {}),
        ...(prev.checkIn ? { checkIn: prev.checkIn } : {}),
        ...(prev.checkOut ? { checkOut: prev.checkOut } : {}),
        ...(prev.guests ? { guests: prev.guests } : {}),
        ...(prev.rooms ? { rooms: prev.rooms } : {}),
      }),
    });
  };

  return (
    <div className="container-page py-8 md:py-10">
      <SearchBar city={search.city} stay={stay} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_19rem]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-24 rounded-2xl border border-border bg-card p-5 shadow-soft">
            <Filters search={search} onChange={patch} onClear={clear} idPrefix="side" />
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="min-w-0">
              <h1
                className="truncate text-2xl font-semibold md:text-3xl"
                data-testid="results-heading"
              >
                {search.city ? `Stays in ${search.city}` : "Stays in all cities"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground" data-testid="results-summary">
                {settled ? plural(results.length, "hotel") : "Searching"} ·{" "}
                {formatRange(stay.checkIn, stay.checkOut)} · {plural(stay.nights, "night")} ·{" "}
                {plural(stay.guests, "guest")}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden" data-testid="open-filters">
                    <SlidersHorizontal aria-hidden="true" />
                    Filters{filterCount ? ` (${filterCount})` : ""}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle className="sr-only">Filters</SheetTitle>
                  </SheetHeader>
                  <div className="px-5 pb-6">
                    <Filters search={search} onChange={patch} onClear={clear} idPrefix="sheet" />
                  </div>
                </SheetContent>
              </Sheet>
              <Select
                value={search.sort ?? "recommended"}
                onValueChange={(value) =>
                  patch({ sort: value === "recommended" ? undefined : value })
                }
              >
                <SelectTrigger
                  className="min-w-0 flex-1 bg-card md:w-52 md:flex-none"
                  aria-label="Sort results"
                  data-testid="sort-select"
                >
                  <SelectValue>
                    {SORTS.find((sort) => sort.value === (search.sort ?? "recommended"))?.label ??
                      "Recommended"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SORTS.map((sort) => (
                    <SelectItem
                      key={sort.value}
                      value={sort.value}
                      data-testid={`sort-${sort.value}`}
                    >
                      {sort.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="xl:hidden">
            <MapPanel
              idPrefix="map-compact"
              city={search.city}
              results={settled ? results : []}
              stay={stay}
              highlighted={highlighted}
              onHover={setHighlighted}
            />
          </div>

          <div className="space-y-4" data-testid="results-list" aria-busy={!settled}>
            {!settled ? (
              <>
                <ResultSkeleton />
                <ResultSkeleton />
                <ResultSkeleton />
              </>
            ) : results.length === 0 ? (
              <EmptyState
                testId="no-results"
                icon={<SearchX />}
                title="No stays match these filters"
                description="Try raising the price limit, widening the distance or removing an amenity."
                action={
                  <Button onClick={clear} data-testid="no-results-clear">
                    Clear filters
                  </Button>
                }
              />
            ) : (
              results.map((result) => (
                <ResultCard
                  key={result.hotel.id}
                  result={result}
                  stay={stay}
                  policy={policy}
                  today={today}
                  highlighted={highlighted === result.hotel.id}
                  onHover={setHighlighted}
                />
              ))
            )}
          </div>
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-24">
            <MapPanel
              idPrefix="map"
              city={search.city}
              results={settled ? results : []}
              stay={stay}
              highlighted={highlighted}
              onHover={setHighlighted}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
