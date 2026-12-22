export type CityTier = 1 | 2 | 3;

export interface City {
  name: string;
  country: string;
  tier: CityTier;
  office: string;
}

export interface Room {
  id: string;
  name: string;
  bed: string;
  sizeSqm: number;
  sleeps: number;
  publicRate: number;
  corporateRate: number;
  breakfastIncluded: boolean;
  freeCancellation: boolean;
}

export interface Review {
  author: string;
  role: string;
  score: number;
  text: string;
}

export interface Hotel {
  id: string;
  name: string;
  chain: string;
  city: string;
  country: string;
  area: string;
  stars: number;
  guestScore: number;
  reviewCount: number;
  distanceKm: number;
  description: string;
  breakfast: boolean;
  gym: boolean;
  meetingRooms: boolean;
  amenities: string[];
  rooms: Room[];
  reviews: Review[];
  /** Position on the stylised map, 0-100. */
  mapX: number;
  mapY: number;
  art: number;
}

export interface Traveler {
  id: string;
  name: string;
  title: string;
  department: Department;
  costCenter: string;
  email: string;
}

export type Department = "Engineering" | "Sales" | "Marketing" | "Operations";

export type BookingStatus = "confirmed" | "pending_approval" | "cancelled" | "declined";
export type PaymentMethod = "company_card" | "invoice";

export interface Booking {
  ref: string;
  travelerId: string;
  hotelId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  nightlyRate: number;
  subtotal: number;
  taxes: number;
  total: number;
  costCenter: string;
  projectCode: string;
  purpose: string;
  payment: PaymentMethod;
  status: BookingStatus;
  inPolicy: boolean;
  policyReasons: string[];
  justification?: string;
  decisionComment?: string;
  createdAt: string;
}

export interface Policy {
  /** Nightly corporate rate cap in GBP, per city tier. */
  rateCaps: Record<CityTier, number>;
  preferredChains: string[];
  minAdvanceDays: number;
  maxNights: number;
  enforceAdvanceBooking: boolean;
  allowFiveStar: boolean;
  requirePreferredChain: boolean;
  requireFreeCancellation: boolean;
  requireApproval: boolean;
}
