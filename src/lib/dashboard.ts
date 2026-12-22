import { getHotel } from "./data/hotels";
import { DEPARTMENTS, getTraveler } from "./data/travelers";
import type { Booking } from "./data/types";
import { nightsBetween } from "./dates";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface DashboardStats {
  stays: number;
  totalSpend: number;
  complianceRate: number;
  inPolicyCount: number;
  outOfPolicyCount: number;
  avgNightly: number;
  avgBenchmark: number;
  spendByMonth: { month: string; spend: number }[];
  spendByDepartment: { department: string; spend: number }[];
  rateByCity: { city: string; rate: number; benchmark: number }[];
  topCities: { city: string; spend: number; stays: number }[];
}

/**
 * Company figures for the 12 months ending this month. Counts confirmed stays only;
 * the benchmark is the public rate of the same rooms.
 */
export function dashboardStats(bookings: Booking[], today: string): DashboardStats {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  const keys: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(year, month - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  const byMonth = new Map(keys.map((key) => [key, 0]));
  const byDepartment = new Map<string, number>(DEPARTMENTS.map((d) => [d, 0]));
  const byCity = new Map<
    string,
    { spend: number; stays: number; nights: number; rate: number; bench: number }
  >();

  let stays = 0;
  let totalSpend = 0;
  let inPolicyCount = 0;
  let nightsTotal = 0;
  let rateTotal = 0;
  let benchTotal = 0;

  for (const booking of bookings) {
    if (booking.status !== "confirmed") continue;
    const key = booking.checkIn.slice(0, 7);
    if (!byMonth.has(key)) continue;
    const hotel = getHotel(booking.hotelId);
    const room = hotel?.rooms.find((r) => r.id === booking.roomId);
    const traveler = getTraveler(booking.travelerId);
    const nights = nightsBetween(booking.checkIn, booking.checkOut) * booking.rooms;
    const benchmark = room?.publicRate ?? booking.nightlyRate;

    stays += 1;
    totalSpend += booking.total;
    if (booking.inPolicy) inPolicyCount += 1;
    nightsTotal += nights;
    rateTotal += booking.nightlyRate * nights;
    benchTotal += benchmark * nights;
    byMonth.set(key, (byMonth.get(key) ?? 0) + booking.total);
    if (traveler) {
      byDepartment.set(
        traveler.department,
        (byDepartment.get(traveler.department) ?? 0) + booking.total,
      );
    }
    if (hotel) {
      const city = byCity.get(hotel.city) ?? { spend: 0, stays: 0, nights: 0, rate: 0, bench: 0 };
      city.spend += booking.total;
      city.stays += 1;
      city.nights += nights;
      city.rate += booking.nightlyRate * nights;
      city.bench += benchmark * nights;
      byCity.set(hotel.city, city);
    }
  }

  const cities = [...byCity.entries()].sort((a, b) => b[1].spend - a[1].spend);
  return {
    stays,
    totalSpend: Math.round(totalSpend),
    complianceRate: stays ? Math.round((inPolicyCount / stays) * 100) : 100,
    inPolicyCount,
    outOfPolicyCount: stays - inPolicyCount,
    avgNightly: nightsTotal ? Math.round(rateTotal / nightsTotal) : 0,
    avgBenchmark: nightsTotal ? Math.round(benchTotal / nightsTotal) : 0,
    spendByMonth: keys.map((key) => ({
      month: `${MONTHS[Number(key.slice(5, 7)) - 1] ?? ""} ${key.slice(2, 4)}`,
      spend: Math.round(byMonth.get(key) ?? 0),
    })),
    spendByDepartment: [...byDepartment.entries()].map(([department, spend]) => ({
      department,
      spend: Math.round(spend),
    })),
    rateByCity: cities.slice(0, 6).map(([city, v]) => ({
      city,
      rate: Math.round(v.rate / v.nights),
      benchmark: Math.round(v.bench / v.nights),
    })),
    topCities: cities
      .slice(0, 5)
      .map(([city, v]) => ({ city, spend: Math.round(v.spend), stays: v.stays })),
  };
}
