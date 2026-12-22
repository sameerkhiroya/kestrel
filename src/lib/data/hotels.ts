import type { City, Hotel, Review, Room } from "./types";

export const CITIES: City[] = [
  { name: "London", country: "United Kingdom", tier: 1, office: "Northwind Labs, Aldgate" },
  { name: "Manchester", country: "United Kingdom", tier: 3, office: "Northwind Labs, Ancoats" },
  { name: "Berlin", country: "Germany", tier: 3, office: "Northwind Labs, Mitte" },
  { name: "Paris", country: "France", tier: 1, office: "Northwind Labs, Sentier" },
  { name: "Amsterdam", country: "Netherlands", tier: 2, office: "Northwind Labs, Zuidas" },
  { name: "New York", country: "United States", tier: 1, office: "Northwind Labs, Midtown" },
  { name: "Chicago", country: "United States", tier: 2, office: "Northwind Labs, The Loop" },
  { name: "Singapore", country: "Singapore", tier: 1, office: "Northwind Labs, Tanjong Pagar" },
  { name: "Sydney", country: "Australia", tier: 2, office: "Northwind Labs, Barangaroo" },
  { name: "Dubai", country: "United Arab Emirates", tier: 2, office: "Northwind Labs, Downtown" },
];

export const CHAINS = [
  "Alder & Vale",
  "Harbourline Hotels",
  "Lumen Collective",
  "Northgate Inns",
  "Meridian House",
  "Saffron Court",
  "Independent",
];

// name, chain, city, area, stars, standard public rate (GBP), distance to office (km), flags: b=breakfast g=gym m=meeting rooms
type Row = [string, string, string, string, number, number, number, string];

const ROWS: Row[] = [
  ["The Larkspur Aldgate", "Alder & Vale", "London", "City of London", 4, 215, 0.6, "bgm"],
  ["Harbourline Canary Reach", "Harbourline Hotels", "London", "Canary Wharf", 4, 189, 4.8, "gm"],
  ["Meridian House Bloomsbury", "Meridian House", "London", "Bloomsbury", 5, 345, 2.9, "bgm"],
  ["Northgate Ancoats", "Northgate Inns", "Manchester", "Ancoats", 3, 98, 0.9, "b"],
  ["The Loom & Lantern", "Independent", "Manchester", "Northern Quarter", 4, 138, 0.4, "bm"],
  ["Saffron Court Deansgate", "Saffron Court", "Manchester", "Deansgate", 4, 172, 1.6, "bgm"],
  ["Lumen Mitte", "Lumen Collective", "Berlin", "Mitte", 4, 128, 0.7, "bgm"],
  ["Haus Kranich", "Independent", "Berlin", "Prenzlauer Berg", 3, 92, 2.4, "b"],
  ["Meridian House Tiergarten", "Meridian House", "Berlin", "Tiergarten", 5, 238, 3.6, "bgm"],
  ["Maison Aubépine", "Independent", "Paris", "Le Marais", 4, 228, 1.3, "b"],
  ["Lumen Rive Gauche", "Lumen Collective", "Paris", "Saint-Germain", 4, 205, 2.7, "gm"],
  ["Saffron Court Opéra", "Saffron Court", "Paris", "Opéra", 5, 365, 0.8, "bgm"],
  ["Harbourline IJ Dock", "Harbourline Hotels", "Amsterdam", "IJ Waterfront", 4, 176, 5.2, "bgm"],
  ["De Zilveren Reiger", "Independent", "Amsterdam", "De Pijp", 3, 132, 1.9, "b"],
  ["Alder & Vale Zuidas", "Alder & Vale", "Amsterdam", "Zuidas", 4, 198, 0.3, "gm"],
  ["The Kittiwake Midtown", "Alder & Vale", "New York", "Midtown East", 4, 248, 0.5, "gm"],
  [
    "Northgate Long Island City",
    "Northgate Inns",
    "New York",
    "Long Island City",
    3,
    165,
    4.1,
    "bg",
  ],
  ["Meridian House Hudson", "Meridian House", "New York", "Hudson Yards", 5, 410, 1.8, "bgm"],
  ["Lumen River North", "Lumen Collective", "Chicago", "River North", 4, 168, 1.2, "bgm"],
  ["The Tallgrass Loop", "Independent", "Chicago", "The Loop", 4, 155, 0.4, "gm"],
  ["Northgate West Loop", "Northgate Inns", "Chicago", "West Loop", 3, 118, 1.7, "b"],
  ["Saffron Court Marina", "Saffron Court", "Singapore", "Marina Bay", 5, 298, 1.4, "bgm"],
  ["Harbourline Tanjong", "Harbourline Hotels", "Singapore", "Tanjong Pagar", 4, 186, 0.3, "bgm"],
  ["Alder & Vale Orchard Row", "Alder & Vale", "Singapore", "Orchard", 4, 214, 3.9, "gm"],
  ["The Currawong Barangaroo", "Independent", "Sydney", "Barangaroo", 4, 192, 0.2, "bm"],
  [
    "Harbourline Circular Wharf",
    "Harbourline Hotels",
    "Sydney",
    "Circular Quay",
    4,
    205,
    1.1,
    "bgm",
  ],
  ["Northgate Surry Hills", "Northgate Inns", "Sydney", "Surry Hills", 3, 124, 2.8, "g"],
  ["Meridian House Creekside", "Meridian House", "Dubai", "Dubai Creek", 5, 265, 6.4, "bgm"],
  ["Lumen Marina Walk", "Lumen Collective", "Dubai", "Dubai Marina", 4, 158, 18.5, "bg"],
  ["Saffron Court Downtown", "Saffron Court", "Dubai", "Downtown", 4, 184, 0.9, "bgm"],
];

const REVIEW_POOL: Omit<Review, "score">[] = [
  {
    author: "Priya N.",
    role: "Product manager",
    text: "Quiet rooms, fast Wi-Fi and a proper desk. Checked in within two minutes after a late flight.",
  },
  {
    author: "Tom H.",
    role: "Account executive",
    text: "Easy walk to the office and the front desk sorted an early breakfast before my client meeting.",
  },
  {
    author: "Elena R.",
    role: "Engineering lead",
    text: "Good blackout curtains and reliable video calls from the room. I would stay here again.",
  },
  {
    author: "Marcus B.",
    role: "Operations analyst",
    text: "The invoice went straight to the company, so no expenses to file. Room was spotless.",
  },
  {
    author: "Aiko S.",
    role: "Design director",
    text: "Calm lobby to work in between meetings and genuinely helpful staff.",
  },
  {
    author: "Daniel O.",
    role: "Sales director",
    text: "Meeting room was ready on time with the screen already set up. Coffee could be better.",
  },
  {
    author: "Sofia L.",
    role: "Marketing manager",
    text: "Comfortable bed, strong shower, and the gym was open early. Exactly what a work trip needs.",
  },
  {
    author: "Rahul K.",
    role: "Solutions engineer",
    text: "Flexible when my dates moved by a day, with no fee. Location is hard to beat.",
  },
];

function slug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildRooms(hotelId: string, base: number, index: number, breakfast: boolean): Room[] {
  const corp = (rate: number, discount: number) => Math.round(rate * discount);
  const exec = Math.round((base * 1.28) / 5) * 5;
  const suite = Math.round((base * 1.75) / 5) * 5;
  return [
    {
      id: `${hotelId}-standard`,
      name: "Standard Queen",
      bed: "1 queen bed",
      sizeSqm: 20 + (index % 4),
      sleeps: 2,
      publicRate: base,
      corporateRate: corp(base, 0.86),
      breakfastIncluded: false,
      freeCancellation: index % 3 !== 1,
    },
    {
      id: `${hotelId}-executive`,
      name: "Executive King",
      bed: "1 king bed",
      sizeSqm: 28 + (index % 5),
      sleeps: 2,
      publicRate: exec,
      corporateRate: corp(exec, 0.84),
      breakfastIncluded: breakfast,
      freeCancellation: true,
    },
    {
      id: `${hotelId}-suite`,
      name: "Studio Suite",
      bed: "1 king bed and sofa bed",
      sizeSqm: 42 + (index % 6) * 2,
      sleeps: 3,
      publicRate: suite,
      corporateRate: corp(suite, 0.85),
      breakfastIncluded: breakfast,
      freeCancellation: true,
    },
  ];
}

const MAP_POINTS: [number, number][] = [
  [58, 40],
  [80, 68],
  [30, 26],
];

export const HOTELS: Hotel[] = ROWS.map((row, index) => {
  const [name, chain, cityName, area, stars, base, distanceKm, flags] = row;
  const city = CITIES.find((c) => c.name === cityName);
  const id = slug(name);
  const breakfast = flags.includes("b");
  const gym = flags.includes("g");
  const meetingRooms = flags.includes("m");
  const point = MAP_POINTS[index % 3] ?? [50, 50];
  const amenities = [
    "Fast Wi-Fi",
    "Work desk in every room",
    "24-hour front desk",
    ...(breakfast ? ["Breakfast"] : []),
    ...(gym ? ["Gym"] : []),
    ...(meetingRooms ? ["Meeting rooms"] : []),
    ...(stars >= 4 ? ["Restaurant and bar", "Laundry service"] : ["Self-service laundry"]),
    ...(stars >= 5 ? ["Spa", "Airport transfers"] : []),
    ...(index % 2 === 0 ? ["Express check-out"] : ["Luggage storage"]),
  ];
  const reviews: Review[] = [0, 1, 2].map((offset) => {
    const pick = REVIEW_POOL[(index * 3 + offset * 5) % REVIEW_POOL.length];
    return {
      author: pick?.author ?? "Guest",
      role: pick?.role ?? "Business traveller",
      text: pick?.text ?? "",
      score: Math.min(10, 8 + ((index + offset * 2) % 5) * 0.4 + (stars - 3) * 0.2),
    };
  });
  return {
    id,
    name,
    chain,
    city: cityName,
    country: city?.country ?? "",
    area,
    stars,
    guestScore: Math.round((7.9 + (stars - 3) * 0.45 + (index % 4) * 0.15) * 10) / 10,
    reviewCount: 140 + ((index * 67) % 520),
    distanceKm,
    description: `${name} is a ${stars}-star stay in ${area}, ${distanceKm} km from the ${cityName} office. Rooms are set up for work trips, with a full-size desk, fast Wi-Fi and quiet glazing, and Northwind Labs travellers get a negotiated corporate rate on every room type.`,
    breakfast,
    gym,
    meetingRooms,
    amenities,
    rooms: buildRooms(id, base, index, breakfast),
    reviews,
    mapX: point[0] + ((index * 7) % 9) - 4,
    mapY: point[1] + ((index * 5) % 9) - 4,
    art: index,
  };
});

export function getHotel(id: string): Hotel | undefined {
  return HOTELS.find((h) => h.id === id);
}

export function getCity(name: string): City | undefined {
  return CITIES.find((c) => c.name === name);
}

export function cityTier(name: string) {
  return getCity(name)?.tier ?? 2;
}

export function lowestRoom(hotel: Hotel): Room {
  const sorted = [...hotel.rooms].sort((a, b) => a.corporateRate - b.corporateRate);
  const first = sorted[0];
  if (!first) throw new Error(`Hotel ${hotel.id} has no rooms`);
  return first;
}

export function cancellationText(room: Room): string {
  return room.freeCancellation
    ? "Free cancellation until 18:00 the day before check-in. After that, the first night is charged."
    : "Non-refundable rate. Cancelling or changing dates forfeits the full amount.";
}
