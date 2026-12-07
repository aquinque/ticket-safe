/**
 * Tables: a ticket type a club sells whole to a group (bottle service). It is still one ticket type
 * (kind "table"): one price, one purchase, one QR code for the group, and "people per table" tells
 * buyers its size.
 */

/** The table types clubs sell most; one click names the table, and the name stays editable. */
export const TABLE_TYPES = ["Standard table", "VIP table", "Dance floor table", "DJ booth table", "Backstage table"];

/** "€25.00 per person · 10 tables, up to 60 people in all." */
export function tableSummary(priceCents: number, tables: number, seats: number, symbol: string): string {
  const s = Math.max(1, seats || 1);
  const n = Math.max(0, tables || 0);
  return `${symbol}${(priceCents / 100 / s).toFixed(2)} per person · ${n} table${n === 1 ? "" : "s"}, up to ${n * s} people in all.`;
}
