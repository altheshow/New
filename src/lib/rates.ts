import type { Catalog } from "./types";

export const FILTER_CURRENCIES = ["USD", "CAD", "EUR", "GBP"] as const;
export type FilterCurrency = (typeof FILTER_CURRENCIES)[number];

export function isFilterCurrency(value: string | undefined | null): value is FilterCurrency {
  return FILTER_CURRENCIES.includes((value || "").toUpperCase() as FilterCurrency);
}

export function convertAmount(
  amount: number,
  from: string,
  to: string,
  rates: Catalog["rates"],
): number | null {
  const fromRate = rates[from.toUpperCase()];
  const toRate = rates[to.toUpperCase()];
  if (!fromRate || !toRate) return null;
  const usd = amount / fromRate;
  return Math.round(usd * toRate * 100) / 100;
}

export function convertedPrices(
  amount: number | null,
  currency: string,
  rates: Catalog["rates"],
): Record<FilterCurrency, number | null> {
  const out = { USD: null, CAD: null, EUR: null, GBP: null } as Record<
    FilterCurrency,
    number | null
  >;
  if (amount == null) return out;
  for (const code of FILTER_CURRENCIES) {
    out[code] = convertAmount(amount, currency, code, rates);
  }
  return out;
}
