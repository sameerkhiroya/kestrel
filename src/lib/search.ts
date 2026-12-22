import { z } from "zod";

import { HOTELS, lowestRoom } from "./data/hotels";
import type { Hotel, Room } from "./data/types";
import { staySearchSchema } from "./stay";

export const SORTS = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "distance", label: "Distance to office" },
  { value: "rating", label: "Guest rating" },
] as const;

export const PRICE_MAX = 600;

export const hotelSearchSchema = staySearchSchema.extend({
  city: z.string().optional(),
  sort: z.string().optional(),
  maxPrice: z.number().optional(),
  stars: z.array(z.number()).optional(),
  maxDistance: z.number().optional(),
  breakfast: z.boolean().optional(),
  freeCancel: z.boolean().optional(),
  gym: z.boolean().optional(),
  meeting: z.boolean().optional(),
});

export type HotelSearch = z.infer<typeof hotelSearchSchema>;

export interface SearchResult {
  hotel: Hotel;
  room: Room;
}

/** Applies the filters and sort from the URL to the hotel list. */
export function searchHotels(search: HotelSearch): SearchResult[] {
  const results: SearchResult[] = [];
  for (const hotel of HOTELS) {
    if (search.city && hotel.city !== search.city) continue;
    if (search.stars?.length && !search.stars.includes(hotel.stars)) continue;
    if (search.maxDistance !== undefined && hotel.distanceKm > search.maxDistance) continue;
    if (search.breakfast && !hotel.breakfast) continue;
    if (search.gym && !hotel.gym) continue;
    if (search.meeting && !hotel.meetingRooms) continue;
    const candidates = search.freeCancel
      ? hotel.rooms.filter((r) => r.freeCancellation)
      : hotel.rooms;
    const room = [...candidates].sort((a, b) => a.corporateRate - b.corporateRate)[0];
    if (!room) continue;
    if (search.maxPrice !== undefined && room.corporateRate > search.maxPrice) continue;
    results.push({ hotel, room });
  }
  const sort = search.sort ?? "recommended";
  results.sort((a, b) => {
    switch (sort) {
      case "price-asc":
        return a.room.corporateRate - b.room.corporateRate;
      case "price-desc":
        return b.room.corporateRate - a.room.corporateRate;
      case "distance":
        return a.hotel.distanceKm - b.hotel.distanceKm;
      case "rating":
        return b.hotel.guestScore - a.hotel.guestScore;
      default:
        return (
          b.hotel.guestScore -
          b.hotel.distanceKm * 0.15 -
          (a.hotel.guestScore - a.hotel.distanceKm * 0.15)
        );
    }
  });
  return results;
}

export function activeFilterCount(search: HotelSearch): number {
  return [
    search.maxPrice !== undefined,
    Boolean(search.stars?.length),
    search.maxDistance !== undefined,
    search.breakfast,
    search.freeCancel,
    search.gym,
    search.meeting,
  ].filter(Boolean).length;
}

export { lowestRoom };
