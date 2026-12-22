import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import {
  BedDouble,
  Building2,
  Check,
  ChevronLeft,
  Coffee,
  MapPin,
  Maximize2,
  Undo2,
  Users,
} from "lucide-react";
import { useState } from "react";

import { HotelPhoto, PolicyBadge, Section, Stars } from "@/components/common";
import { DateField } from "@/components/hotels/DateField";
import { roomVerdict } from "@/components/hotels/HotelCard";
import { Button } from "@/components/ui/button";
import { cancellationText, getHotel } from "@/lib/data/hotels";
import { addDays, todayISO } from "@/lib/dates";
import { money, plural } from "@/lib/format";
import { hotelGallery, roomImage } from "@/lib/images";
import { resolveStay, staySearchSchema, stayToSearch } from "@/lib/stay";
import { useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hotels/$hotelId")({
  validateSearch: staySearchSchema,
  loader: ({ params }) => {
    const hotel = getHotel(params.hotelId);
    if (!hotel) throw notFound();
    return { hotel };
  },
  head: ({ loaderData }) => {
    const hotel = loaderData?.hotel;
    const title = hotel ? `${hotel.name}, ${hotel.city} · Kestrel Stays` : "Hotel · Kestrel Stays";
    const description = hotel
      ? `${hotel.stars}-star stay in ${hotel.area}, ${hotel.distanceKm} km from the ${hotel.city} office. See corporate rates, rooms and cancellation terms.`
      : "Hotel details on Kestrel Stays.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(hotel ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  notFoundComponent: HotelNotFound,
  errorComponent: HotelError,
  component: HotelPage,
});

function HotelNotFound() {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-semibold">We couldn't find that hotel</h1>
      <p className="mt-3 text-muted-foreground">It may have been removed from the programme.</p>
      <Button asChild className="mt-6">
        <Link to="/search">Back to search</Link>
      </Button>
    </div>
  );
}

function HotelError() {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-semibold">This hotel didn't load</h1>
      <Button asChild className="mt-6">
        <Link to="/search">Back to search</Link>
      </Button>
    </div>
  );
}

function HotelPage() {
  const { hotel } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { policy } = useAppState();
  const today = todayISO();
  const stay = resolveStay(search, today);
  const gallery = hotelGallery(hotel);
  const [active, setActive] = useState(0);
  const preferred = policy.preferredChains.includes(hotel.chain);
  const mainImage = gallery[active] ?? gallery[0];

  const setDates = (checkIn: string, checkOut: string) => {
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => ({ ...prev, checkIn, checkOut }),
    });
  };

  return (
    <div className="container-page py-8 md:py-10">
      <Link
        to="/search"
        search={{ city: hotel.city, ...stayToSearch(stay) }}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary"
        data-testid="back-to-results"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Stays in {hotel.city}
      </Link>

      <header className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Stars count={hotel.stars} />
            <span className="text-sm text-muted-foreground">{hotel.chain}</span>
            {preferred ? (
              <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                Preferred chain
              </span>
            ) : null}
          </div>
          <h1
            className="mt-2 text-3xl font-semibold text-balance md:text-5xl"
            data-testid="hotel-name"
          >
            {hotel.name}
          </h1>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden="true" />
              {hotel.area}, {hotel.city}, {hotel.country}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-4" aria-hidden="true" />
              {hotel.distanceKm} km to office
            </span>
          </p>
        </div>
        <p className="text-sm">
          <span className="rounded-md bg-primary px-2 py-1 font-semibold text-primary-foreground">
            {hotel.guestScore.toFixed(1)}
          </span>{" "}
          <span className="text-muted-foreground">{hotel.reviewCount} business stays</span>
        </p>
      </header>

      <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_9rem]" data-testid="gallery">
        {mainImage ? (
          <HotelPhoto
            image={mainImage}
            priority
            className="aspect-[16/10] rounded-2xl md:aspect-[16/9]"
          />
        ) : null}
        <div
          className="grid grid-cols-4 gap-3 md:grid-cols-1"
          role="group"
          aria-label="Gallery photos"
        >
          {gallery.map((image, index) => (
            <button
              key={image.alt}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show photo ${index + 1}: ${image.alt}`}
              aria-pressed={active === index}
              data-testid={`gallery-thumb-${index}`}
              className={cn(
                "cursor-pointer overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-background transition-all",
                active === index ? "ring-primary" : "ring-transparent hover:ring-border",
              )}
            >
              <HotelPhoto
                image={image}
                className="aspect-[3/2] md:aspect-auto md:h-full md:min-h-16"
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-14">
          <Section title="About this stay">
            <p className="max-w-2xl leading-relaxed text-muted-foreground">{hotel.description}</p>
            <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2" data-testid="amenities">
              {hotel.amenities.map((amenity) => (
                <li key={amenity} className="flex items-center gap-2 text-sm">
                  <Check className="size-4 text-primary" aria-hidden="true" />
                  {amenity}
                </li>
              ))}
            </ul>
          </Section>

          <Section
            title="Room types"
            description={`Rates for ${plural(stay.nights, "night")}, ${plural(stay.rooms, "room")}. Corporate rates are negotiated for Northwind Labs.`}
          >
            <div className="space-y-4" data-testid="room-list">
              {hotel.rooms.map((room, index) => {
                const verdict = roomVerdict(policy, hotel, room, stay, today);
                const saving = Math.round((1 - room.corporateRate / room.publicRate) * 100);
                return (
                  <article
                    key={room.id}
                    data-testid={`room-${room.id}`}
                    className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-soft sm:grid-cols-[11rem_minmax(0,1fr)]"
                  >
                    <HotelPhoto
                      image={roomImage(hotel, index)}
                      className="aspect-[3/2] sm:aspect-auto sm:h-full"
                    />
                    <div className="grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_auto]">
                      <div className="min-w-0 space-y-2">
                        <h3 className="text-xl font-semibold">{room.name}</h3>
                        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <li className="inline-flex items-center gap-1.5">
                            <BedDouble className="size-4" aria-hidden="true" />
                            {room.bed}
                          </li>
                          <li className="inline-flex items-center gap-1.5">
                            <Maximize2 className="size-4" aria-hidden="true" />
                            {room.sizeSqm} m²
                          </li>
                          <li className="inline-flex items-center gap-1.5">
                            <Users className="size-4" aria-hidden="true" />
                            Sleeps {room.sleeps}
                          </li>
                        </ul>
                        <ul className="space-y-1 pt-1 text-sm">
                          <li className="flex items-center gap-1.5">
                            <Coffee className="size-4 text-primary" aria-hidden="true" />
                            {room.breakfastIncluded ? "Breakfast included" : "Room only"}
                          </li>
                          <li className="flex items-center gap-1.5">
                            <Undo2 className="size-4 text-primary" aria-hidden="true" />
                            {room.freeCancellation ? "Free cancellation" : "Non-refundable"}
                          </li>
                        </ul>
                        {!verdict.inPolicy ? (
                          <ul
                            className="space-y-0.5 pt-1 text-xs text-warning"
                            data-testid={`room-policy-reasons-${room.id}`}
                          >
                            {verdict.reasons.map((reason) => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                      <div className="flex flex-row items-end justify-between gap-4 border-t border-border pt-4 md:flex-col md:border-t-0 md:border-l md:pt-0 md:pl-5 md:text-right">
                        <div>
                          <PolicyBadge
                            inPolicy={verdict.inPolicy}
                            testId={`room-policy-${room.id}`}
                          />
                          <dl className="mt-3 space-y-0.5 text-sm">
                            <div className="flex justify-between gap-4 text-muted-foreground md:justify-end">
                              <dt>Public rate</dt>
                              <dd>
                                <s>{money(room.publicRate)}</s>
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-4 md:justify-end">
                              <dt className="font-medium">Corporate rate</dt>
                              <dd
                                className="font-display text-2xl font-semibold"
                                data-testid={`room-rate-${room.id}`}
                              >
                                {money(room.corporateRate)}
                              </dd>
                            </div>
                          </dl>
                          <p className="mt-1 text-xs text-success">You save {saving}% per night</p>
                        </div>
                        <Button asChild data-testid={`book-room-${room.id}`}>
                          <Link
                            to="/book/$hotelId/$roomId"
                            params={{ hotelId: hotel.id, roomId: room.id }}
                            search={stayToSearch(stay)}
                          >
                            Book this room
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </Section>

          <Section title="Cancellation policy">
            <div className="grid gap-4 sm:grid-cols-2" data-testid="cancellation-policy">
              <div className="rounded-2xl bg-success-soft p-5">
                <h3 className="font-sans text-sm font-semibold tracking-normal text-success">
                  Flexible rates
                </h3>
                <p className="mt-2 text-sm leading-relaxed">
                  Free cancellation until 18:00 local time the day before check-in. After that, the
                  first night is charged.
                </p>
              </div>
              <div className="rounded-2xl bg-secondary p-5">
                <h3 className="font-sans text-sm font-semibold tracking-normal">
                  Non-refundable rates
                </h3>
                <p className="mt-2 text-sm leading-relaxed">
                  Charged in full at booking. Cancelling or changing dates forfeits the amount paid.
                </p>
              </div>
              <ul className="space-y-1.5 text-sm text-muted-foreground sm:col-span-2">
                {hotel.rooms.map((room) => (
                  <li key={room.id}>
                    <span className="font-medium text-foreground">{room.name}:</span>{" "}
                    {cancellationText(room)}
                  </li>
                ))}
              </ul>
            </div>
          </Section>

          <Section title="What colleagues say" description="Sample reviews for this demo.">
            <ul className="grid gap-4 md:grid-cols-3" data-testid="reviews">
              {hotel.reviews.map((review) => (
                <li key={review.author} className="rounded-2xl border border-border bg-card p-5">
                  <p className="text-sm font-semibold text-primary">
                    {review.score.toFixed(1)} / 10
                  </p>
                  <p className="mt-2 text-sm leading-relaxed">{review.text}</p>
                  <p className="mt-4 text-xs text-muted-foreground">
                    {review.author} · {review.role}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <aside aria-label="Your stay">
          <div className="sticky top-24 space-y-4 rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="font-sans text-base font-semibold tracking-normal">Your stay</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted-foreground uppercase">
                  Check-in
                </p>
                <DateField
                  label="Check-in"
                  value={stay.checkIn}
                  min={today}
                  testId="stay-check-in"
                  onChange={(iso) =>
                    setDates(iso, stay.checkOut <= iso ? addDays(iso, stay.nights) : stay.checkOut)
                  }
                />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted-foreground uppercase">
                  Check-out
                </p>
                <DateField
                  label="Check-out"
                  value={stay.checkOut}
                  min={addDays(stay.checkIn, 1)}
                  testId="stay-check-out"
                  onChange={(iso) => setDates(stay.checkIn, iso)}
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground" data-testid="stay-summary">
              {plural(stay.nights, "night")} · {plural(stay.guests, "guest")} ·{" "}
              {plural(stay.rooms, "room")}
            </p>
            <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              The in-policy badge on each room reflects these dates and the current travel policy.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
