import type { Department, Traveler } from "./types";

export const DEPARTMENTS: Department[] = ["Engineering", "Sales", "Marketing", "Operations"];

export const COST_CENTERS: Record<Department, string> = {
  Engineering: "CC-4100 Engineering",
  Sales: "CC-5200 Sales",
  Marketing: "CC-5600 Marketing",
  Operations: "CC-3300 Operations",
};

export const PROJECT_CODES = [
  "NW-ATLAS",
  "NW-HARBOUR",
  "NW-SUMMIT26",
  "NW-ONBOARD",
  "NW-CLIENT-EU",
  "NW-CLIENT-APAC",
];

export const TRIP_PURPOSES = [
  "Client meeting",
  "Team offsite",
  "Conference",
  "Office visit",
  "Training",
  "Recruiting",
];

const ROWS: [string, string, Department][] = [
  ["Amara Okafor", "Staff Engineer", "Engineering"],
  ["Jonas Lindqvist", "Engineering Manager", "Engineering"],
  ["Mei Tanaka", "Senior Product Designer", "Engineering"],
  ["Callum Reyes", "Enterprise Account Executive", "Sales"],
  ["Ingrid Halvorsen", "Sales Director", "Sales"],
  ["Dev Malhotra", "Solutions Consultant", "Sales"],
  ["Beatriz Coelho", "Head of Brand", "Marketing"],
  ["Owen Fairweather", "Events Lead", "Marketing"],
  ["Nadia Rahman", "Content Strategist", "Marketing"],
  ["Tobias Engel", "Workplace Operations Manager", "Operations"],
  ["Grace Adeyemi", "Finance Business Partner", "Operations"],
  ["Luca Moretti", "People Operations Lead", "Operations"],
];

export const TRAVELERS: Traveler[] = ROWS.map(([name, title, department], i) => ({
  id: `t${i + 1}`,
  name,
  title,
  department,
  costCenter: COST_CENTERS[department],
  email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@northwindlabs.example`,
}));

export function getTraveler(id: string): Traveler | undefined {
  return TRAVELERS.find((t) => t.id === id);
}
