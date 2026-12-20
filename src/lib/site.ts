export const HOUSE_NAME = "Hunters & Watchmen";
export const HOUSE_TAGLINE = "The Honest Catalog";
export const HOUSE_MOTTO = "The guarantee becomes printable.";
export const KEEPER_LINE = "The hunters stock the shelves. The watchmen keep them honest.";
export const HOUSE_KEEPER = "Al Schoffer";
export const CONTACT_EMAIL = "altheshow@gmail.com";
export const HOUSE_FINGERPRINT = "406f1dd30b7c867f";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://huntersandwatchmen.com").replace(/\/$/, "");
}

export const PUBLIC_NOTE =
  "Hunters & Watchmen is a discovery-only catalog: nothing is sold here. Every listing links home to the store that sells it. Prices carry a watchman stamp — the time they were last verified against the home store. A stamp stands fresh for 7 days (168 hours), then presents as lapsed. This catalog searches this shelf only.";
