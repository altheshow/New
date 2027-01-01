export type Door = {
  key: string;
  /** The country the door gathers, or null for a door with no local layer. */
  country: string | null;
  host: string;
  label: string;
  /** How the door talks about its own country: "Canadian", "British". */
  localNoun: string;
  lede: string;
  /** The currency the local layer prints, where the door has one. */
  currency: string | null;
};

/**
 * The house's doors. One pattern, one country rule, many front doors — .com is the
 * world door and stands at the root, so it is not listed here.
 */
export const DOORS: Record<string, Door> = {
  canada: {
    key: "canada",
    country: "Canada",
    host: "huntersandwatchmen.ca",
    label: "The Canada Door",
    localNoun: "Canadian",
    lede:
      "The honest catalog, opened from Canada — local first, the world behind it, every price stamped.",
    currency: "CAD",
  },
  "united-kingdom": {
    key: "united-kingdom",
    country: "United Kingdom",
    host: "huntersandwatchmen.co.uk",
    label: "The UK Door",
    localNoun: "British",
    lede:
      "The honest catalog, opened from Britain — local first, the world behind it, every price stamped.",
    currency: "GBP",
  },
  germany: {
    key: "germany",
    country: "Germany",
    host: "huntersandwatchmen.de",
    label: "The Germany Door",
    localNoun: "German",
    lede:
      "The honest catalog, opened from Germany — the road stated plainly, and the whole shelf one tap behind.",
    currency: "EUR",
  },
  world: {
    key: "world",
    country: null,
    host: "huntersandwatchmen.org",
    label: "The World Door",
    localNoun: "worldwide",
    lede:
      "The honest catalog with no national front — the world shelf, every price stamped, nothing borrowed from a country it is not.",
    currency: null,
  },
};

export const DOOR_KEYS = Object.keys(DOORS);

export function doorForCountry(country: string): Door | null {
  const wanted = country.trim().toLowerCase();
  return DOOR_KEYS.map((key) => DOORS[key]).find(
    (door) => door.country && door.country.toLowerCase() === wanted,
  ) || null;
}
