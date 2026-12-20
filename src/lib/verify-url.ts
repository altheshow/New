import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type VerifyResult = {
  url: string;
  title: string | null;
  price: number | null;
  currency: string | null;
  availability: string | null;
  source: string | null;
  error?: string;
};

const PRIVATE_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

function isPrivateIp(ip: string): boolean {
  if (ip === "::1" || ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) return true;
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  return (
    a === 10 ||
    a === 127 ||
    a === 0 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

export async function assertPublicHttpsUrl(raw: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("URL must be a valid https:// address");
  }
  if (parsed.protocol !== "https:") throw new Error("Only https:// URLs can be verified");
  if (parsed.username || parsed.password) throw new Error("URLs with credentials are not allowed");
  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("That host cannot be verified");
  }
  if (isIP(host) && isPrivateIp(host)) throw new Error("That host cannot be verified");
  const records = await lookup(host, { all: true });
  if (!records.length || records.some((record) => isPrivateIp(record.address))) {
    throw new Error("That host cannot be verified");
  }
  return parsed;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'");
}

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function typeList(node: Record<string, unknown>): string[] {
  return asArray(node["@type"] as string | string[] | undefined).map((item) => String(item).toLowerCase());
}

function parsePrice(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[^0-9.,-]/g, "").replace(/,(?=\d{3}\b)/g, "");
  const normalized = cleaned.includes(",") && !cleaned.includes(".") ? cleaned.replace(",", ".") : cleaned.replace(/,/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function availabilityToken(value: unknown): string | null {
  if (!value) return null;
  const text = String(value);
  const token = text.split("/").pop() || text;
  return token.replace(/^https?:\/\/schema.org\//i, "") || null;
}

type OfferHit = {
  price: number | null;
  currency: string | null;
  availability: string | null;
  title: string | null;
  source: string;
};

function readOffer(offer: unknown, title: string | null, source: string): OfferHit | null {
  if (!offer || typeof offer !== "object") return null;
  const node = offer as Record<string, unknown>;
  const types = typeList(node);
  if (types.includes("aggregateoffer") || node.lowPrice != null || node.highPrice != null) {
    const price = parsePrice(node.lowPrice ?? node.price ?? node.highPrice);
    return {
      price,
      currency: node.priceCurrency ? String(node.priceCurrency) : null,
      availability: availabilityToken(node.availability),
      title,
      source,
    };
  }
  const nested = asArray(node.offers);
  if (nested.length && node.price == null && node.lowPrice == null) {
    for (const child of nested) {
      const hit = readOffer(child, title, source);
      if (hit?.price != null) return hit;
    }
  }
  const price = parsePrice(node.price ?? node.lowPrice);
  if (price == null && !node.priceCurrency && !node.availability) return null;
  return {
    price,
    currency: node.priceCurrency ? String(node.priceCurrency) : null,
    availability: availabilityToken(node.availability),
    title: (node.name as string) || title,
    source,
  };
}

function walkJsonLd(node: unknown, hits: OfferHit[]): void {
  if (!node) return;
  if (Array.isArray(node)) {
    for (const item of node) walkJsonLd(item, hits);
    return;
  }
  if (typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  if (obj["@graph"]) walkJsonLd(obj["@graph"], hits);

  const types = typeList(obj);
  const title = typeof obj.name === "string" ? obj.name : null;
  const isProduct = types.includes("product") || types.includes("productgroup");

  if (isProduct) {
    for (const offer of asArray(obj.offers)) {
      const hit = readOffer(offer, title, types.includes("productgroup") ? "jsonld-productgroup" : "jsonld-product");
      if (hit) hits.push(hit);
    }
    for (const variant of asArray(obj.hasVariant)) {
      walkJsonLd(variant, hits);
      if (variant && typeof variant === "object") {
        const variantObj = variant as Record<string, unknown>;
        const variantTitle = typeof variantObj.name === "string" ? variantObj.name : title;
        for (const offer of asArray(variantObj.offers)) {
          const hit = readOffer(offer, variantTitle, "jsonld-productgroup");
          if (hit) hits.push(hit);
        }
      }
    }
  }

  for (const [key, value] of Object.entries(obj)) {
    if (key === "offers" || key === "hasVariant" || key === "@graph") continue;
    if (value && typeof value === "object") walkJsonLd(value, hits);
  }
}

function extractJsonLd(html: string): unknown[] {
  const blocks: unknown[] = [];
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html))) {
    const raw = decodeEntities(match[1].trim());
    try {
      blocks.push(JSON.parse(raw));
    } catch {
      // Ignore malformed JSON-LD blocks and keep scanning.
    }
  }
  return blocks;
}

function metaContent(html: string, names: string[]): string | null {
  for (const name of names) {
    const property = new RegExp(
      `<meta[^>]+(?:property|name|itemprop)=["']${name}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i",
    );
    const reverse = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name|itemprop)=["']${name}["'][^>]*>`,
      "i",
    );
    const match = html.match(property) || html.match(reverse);
    if (match?.[1]) return decodeEntities(match[1].trim());
  }
  return null;
}

function titleFromHtml(html: string): string | null {
  return (
    metaContent(html, ["og:title", "twitter:title"]) ||
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ||
    null
  );
}

export function extractProductFromHtml(html: string, url = ""): VerifyResult {
  const hits: OfferHit[] = [];
  for (const block of extractJsonLd(html)) walkJsonLd(block, hits);
  const priced = hits.find((hit) => hit.price != null) || hits[0];

  const ogPrice = parsePrice(
    metaContent(html, ["product:price:amount", "og:price:amount", "og:price:standard_amount", "price"]),
  );
  const ogCurrency = metaContent(html, [
    "product:price:currency",
    "og:price:currency",
    "priceCurrency",
  ]);
  const ogAvailability = availabilityToken(
    metaContent(html, ["product:availability", "og:availability", "availability"]),
  );
  const title = priced?.title || titleFromHtml(html);

  if (priced?.price != null) {
    return {
      url,
      title,
      price: priced.price,
      currency: priced.currency || ogCurrency,
      availability: priced.availability || ogAvailability,
      source: priced.source,
    };
  }

  if (ogPrice != null) {
    return {
      url,
      title,
      price: ogPrice,
      currency: ogCurrency,
      availability: ogAvailability,
      source: "opengraph",
    };
  }

  return {
    url,
    title,
    price: priced?.price ?? null,
    currency: priced?.currency || ogCurrency,
    availability: priced?.availability || ogAvailability,
    source: priced?.source || (title ? "html" : null),
  };
}

export async function verifyUrl(raw: string): Promise<VerifyResult> {
  const parsed = await assertPublicHttpsUrl(raw);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(parsed.toString(), {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        "User-Agent": "HuntersWatchmenVerifier/2.0 (+https://huntersandwatchmen.com)",
      },
    });
    if (!response.ok) {
      return {
        url: parsed.toString(),
        title: null,
        price: null,
        currency: null,
        availability: null,
        source: null,
        error: `Home page returned HTTP ${response.status}`,
      };
    }
    const html = (await response.text()).slice(0, 1_500_000);
    return extractProductFromHtml(html, parsed.toString());
  } catch (error) {
    return {
      url: parsed.toString(),
      title: null,
      price: null,
      currency: null,
      availability: null,
      source: null,
      error: error instanceof Error ? error.message : "The page could not be read",
    };
  } finally {
    clearTimeout(timer);
  }
}
