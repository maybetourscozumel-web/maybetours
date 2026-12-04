export type Currency = "USD" | "MXN";

/** Fixed rate — not live, by design (see Fase 1 spec). Revisit manually if pesos move a lot. */
export const MXN_PER_USD = 20;

export function isCurrency(value: unknown): value is Currency {
  return value === "USD" || value === "MXN";
}

export function mxnToUsd(mxn: number): number {
  return Math.round(mxn / MXN_PER_USD);
}

/** Per-unit price (one person, or one boat) in the given currency. */
export function tourUnitPrice(priceMXN: number, currency: Currency): number {
  return currency === "USD" ? mxnToUsd(priceMXN) : priceMXN;
}

/** Full booking total in the given currency — unit price (already rounded) × party size for PER_PERSON tours. */
export function tourTotalPrice(
  tour: { priceMXN: number; priceType: string },
  partySize: number,
  currency: Currency
): number {
  const unit = tourUnitPrice(tour.priceMXN, currency);
  return tour.priceType === "PER_PERSON" ? unit * partySize : unit;
}

export function formatPrice(amount: number, currency: Currency): string {
  const n = amount.toLocaleString("en-US");
  return currency === "USD" ? `$${n} USD` : `MX$${n}`;
}

/** Convenience: format a tour/booking total directly in the given currency. */
export function formatTourTotal(
  tour: { priceMXN: number; priceType: string },
  partySize: number,
  currency: Currency
): string {
  return formatPrice(tourTotalPrice(tour, partySize, currency), currency);
}
