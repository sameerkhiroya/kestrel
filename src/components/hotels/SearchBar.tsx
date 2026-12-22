import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CITIES } from "@/lib/data/hotels";
import { addDays, todayISO } from "@/lib/dates";
import type { Stay } from "@/lib/stay";
import { cn } from "@/lib/utils";

import { DateField } from "./DateField";

const ANY_CITY = "any";

function FieldLabel({ children }: { children: string }) {
  return (
    <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </span>
  );
}

export function SearchBar({
  city,
  stay,
  className,
}: {
  city?: string | undefined;
  stay: Stay;
  className?: string;
}) {
  const navigate = useNavigate();
  const [selectedCity, setSelectedCity] = useState(city ?? ANY_CITY);
  const [checkIn, setCheckIn] = useState(stay.checkIn);
  const [checkOut, setCheckOut] = useState(stay.checkOut);
  const [guests, setGuests] = useState(stay.guests);
  const [rooms, setRooms] = useState(stay.rooms);

  useEffect(() => {
    setSelectedCity(city ?? ANY_CITY);
    setCheckIn(stay.checkIn);
    setCheckOut(stay.checkOut);
    setGuests(stay.guests);
    setRooms(stay.rooms);
  }, [city, stay.checkIn, stay.checkOut, stay.guests, stay.rooms]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void navigate({
      to: "/search",
      search: {
        ...(selectedCity === ANY_CITY ? {} : { city: selectedCity }),
        checkIn,
        checkOut,
        guests,
        rooms,
      },
    });
  };

  return (
    <form
      onSubmit={submit}
      data-testid="search-form"
      aria-label="Search hotels"
      className={cn(
        "grid gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_auto] lg:items-end lg:p-5",
        className,
      )}
    >
      <div className="sm:col-span-2 lg:col-span-1">
        <FieldLabel>City</FieldLabel>
        <Select value={selectedCity} onValueChange={setSelectedCity}>
          <SelectTrigger
            className="h-11 w-full bg-card"
            aria-label="City"
            data-testid="search-city"
          >
            <SelectValue>{selectedCity === ANY_CITY ? "Any city" : selectedCity}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_CITY}>Any city</SelectItem>
            {CITIES.map((c) => (
              <SelectItem key={c.name} value={c.name} data-testid={`search-city-${c.name}`}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <FieldLabel>Check-in</FieldLabel>
        <DateField
          label="Check-in"
          value={checkIn}
          min={todayISO()}
          testId="search-check-in"
          onChange={(iso) => {
            setCheckIn(iso);
            if (checkOut <= iso) setCheckOut(addDays(iso, 1));
          }}
        />
      </div>
      <div>
        <FieldLabel>Check-out</FieldLabel>
        <DateField
          label="Check-out"
          value={checkOut}
          min={addDays(checkIn, 1)}
          testId="search-check-out"
          onChange={setCheckOut}
        />
      </div>
      <div>
        <FieldLabel>Guests</FieldLabel>
        <Select value={String(guests)} onValueChange={(v) => setGuests(Number(v))}>
          <SelectTrigger
            className="h-11 w-full bg-card"
            aria-label="Guests"
            data-testid="search-guests"
          >
            <SelectValue>{guests}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {[1, 2, 3, 4].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <FieldLabel>Rooms</FieldLabel>
        <Select value={String(rooms)} onValueChange={(v) => setRooms(Number(v))}>
          <SelectTrigger
            className="h-11 w-full bg-card"
            aria-label="Rooms"
            data-testid="search-rooms"
          >
            <SelectValue>{rooms}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {[1, 2, 3].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button
        type="submit"
        size="lg"
        className="h-11 sm:col-span-2 lg:col-span-1"
        data-testid="search-submit"
      >
        <Search aria-hidden="true" />
        Search stays
      </Button>
    </form>
  );
}
