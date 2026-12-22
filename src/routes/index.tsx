import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, BadgePercent, CalendarClock, ReceiptText } from "lucide-react";

import { Section } from "@/components/common";
import { HotelCard } from "@/components/hotels/HotelCard";
import { SearchBar } from "@/components/hotels/SearchBar";
import { CITIES, HOTELS } from "@/lib/data/hotels";
import { todayISO } from "@/lib/dates";
import { resolveStay } from "@/lib/stay";
import { useAppState } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Kestrel Stays · Corporate hotel booking for your team" },
      {
        name: "description",
        content:
          "Search negotiated hotel rates in 10 cities, see what is in policy at a glance, and put every stay on one invoice.",
      },
      { property: "og:title", content: "Kestrel Stays · Corporate hotel booking for your team" },
      {
        property: "og:description",
        content:
          "Search negotiated hotel rates in 10 cities, see what is in policy at a glance, and put every stay on one invoice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const POPULAR = [
  "the-larkspur-aldgate",
  "lumen-mitte",
  "harbourline-tanjong",
  "the-kittiwake-midtown",
  "alder-and-vale-zuidas",
  "the-currawong-barangaroo",
];

const BENEFITS = [
  {
    icon: BadgePercent,
    title: "Negotiated rates",
    text: "Corporate rates agreed for Northwind Labs, shown next to the public price on every room.",
  },
  {
    icon: CalendarClock,
    title: "Flexible cancellation",
    text: "Most rooms can be cancelled free of charge until 18:00 the day before check-in.",
  },
  {
    icon: ReceiptText,
    title: "One invoice",
    text: "Stays are billed to the company on a single monthly invoice, tagged by cost center.",
  },
];

function Home() {
  const today = todayISO();
  const stay = resolveStay({}, today);
  const { policy } = useAppState();
  const popular = POPULAR.flatMap((id) => HOTELS.filter((h) => h.id === id));

  return (
    <>
      <section className="relative bg-primary-deep text-primary-foreground">
        <div
          className="absolute inset-0 bg-linear-to-br from-primary-deep via-primary to-primary-deep opacity-90"
          aria-hidden="true"
        />
        <div className="container-page relative pt-16 pb-28 md:pt-24 md:pb-36">
          <p className="text-xs font-semibold tracking-[0.16em] text-sand uppercase">
            Corporate accommodation
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.08] font-semibold text-balance md:text-6xl">
            Work trips, booked in policy and on one invoice.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-primary-foreground/80">
            Find a hotel near the office, see what your travel policy allows before you book, and
            leave the paperwork to us.
          </p>
        </div>
      </section>

      <div className="container-page">
        <SearchBar stay={stay} className="relative z-10 -mt-14 md:-mt-16" />

        <ul className="mt-12 grid gap-5 md:grid-cols-3" data-testid="benefits">
          {BENEFITS.map((benefit) => (
            <li key={benefit.title} className="flex gap-4 rounded-2xl bg-secondary/70 p-6">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-soft">
                <benefit.icon className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">{benefit.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{benefit.text}</p>
              </div>
            </li>
          ))}
        </ul>

        <Section
          className="mt-20"
          title="Popular corporate stays"
          description="Where Northwind Labs teams stay most often, close to each office."
        >
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="popular-stays">
            {popular.map((hotel, index) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                stay={stay}
                policy={policy}
                today={today}
                priority={index < 3}
              />
            ))}
          </div>
        </Section>

        <Section
          className="mt-20"
          title="Browse by city"
          description="Ten cities with a Northwind Labs office and negotiated rates."
        >
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CITIES.map((city) => (
              <li key={city.name}>
                <Link
                  to="/search"
                  search={{ city: city.name }}
                  data-testid={`city-link-${city.name}`}
                  className="group flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium transition-colors hover:border-primary hover:bg-accent"
                >
                  <span>
                    {city.name}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {city.country}
                    </span>
                  </span>
                  <ArrowRight
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}
