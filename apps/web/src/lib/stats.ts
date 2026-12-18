import { budapestDateParts } from "./format";

const FOUNDING_YEAR = 1879;
const FOUNDING_MMDD = 12_07;

export function yearsSinceFounding(now = new Date()): number {
  const parts = budapestDateParts(now);
  const years = parts.year - FOUNDING_YEAR;
  return parts.month * 100 + parts.day < FOUNDING_MMDD ? years - 1 : years;
}
