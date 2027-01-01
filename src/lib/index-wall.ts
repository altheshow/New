import snapshot from "@/data/index-wall.json";

export type IndexWall = {
  records: number;
  by_currency: Record<string, number>;
  as_of: string;
  source: string;
  note: string;
};

/**
 * The index wall, read from the dated snapshot the index job writes.
 *
 * If the snapshot is absent or malformed, this returns null and the doors print
 * that the figure is unavailable. A door never guesses the size of the map: an
 * absent number is honest, an invented one is not.
 */
export function indexWall(): IndexWall | null {
  const data = snapshot as Partial<IndexWall> | undefined;
  if (!data || typeof data.records !== "number" || !data.as_of) return null;
  return {
    records: data.records,
    by_currency: data.by_currency || {},
    as_of: data.as_of,
    source: data.source || "https://huntersandwatchmen.com/index",
    note:
      data.note ||
      "The size of the map, never of the proof. Indexed, not verified.",
  };
}

export function formatCount(value: number): string {
  return value.toLocaleString("en-CA");
}
