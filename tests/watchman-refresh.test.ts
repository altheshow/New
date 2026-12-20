import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { GET as refreshGet } from "../src/app/api/cron/watchman-refresh/route";
import { MCP_TOOLS } from "../src/lib/mcp-tools";
import { listingStanding, priceValidUntil } from "../src/lib/stamp";
import type { Listing } from "../src/lib/types";
import { authorizeCron, selectRefreshBatch } from "../src/lib/watchman-refresh";

function listing(partial: Partial<Listing> & Pick<Listing, "id" | "name">): Listing {
  return {
    price: 10,
    currency: "USD",
    home_store: "Example",
    home_url: "https://example.com/p",
    shelf: "health",
    watchman_stamp: {
      status: "verified",
      verified_at: "2026-12-19T00:00:00Z",
      checked_against: "Example",
    },
    ...partial,
  };
}

describe("cron auth guard", () => {
  it("fails closed with 401 when CRON_SECRET is missing or the bearer token is wrong", async () => {
    const previous = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    const missing = await refreshGet(new Request("http://localhost/api/cron/watchman-refresh"));
    expect(missing.status).toBe(401);

    process.env.CRON_SECRET = "test-cron-secret";
    const invalid = await refreshGet(
      new Request("http://localhost/api/cron/watchman-refresh", {
        headers: { authorization: "Bearer wrong" },
      }),
    );
    expect(invalid.status).toBe(401);
    expect(authorizeCron(new Request("http://localhost", { headers: { authorization: "Bearer test-cron-secret" } }))).toBe(
      true,
    );
    if (previous == null) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previous;
  });
});

describe("batch prioritization", () => {
  it("puts lapsed listings first, then the oldest stamps", () => {
    const now = Date.parse("2026-12-20T12:00:00Z");
    const batch = selectRefreshBatch(
      [
        listing({
          id: "fresh",
          name: "Fresh",
          watchman_stamp: { status: "verified", verified_at: "2026-12-20T10:00:00Z", checked_against: "Example" },
        }),
        listing({
          id: "old",
          name: "Old",
          watchman_stamp: { status: "verified", verified_at: "2026-12-14T10:00:00Z", checked_against: "Example" },
        }),
        listing({
          id: "lapsed",
          name: "Lapsed",
          watchman_stamp: { status: "verified", verified_at: "2026-12-01T10:00:00Z", checked_against: "Example" },
        }),
      ],
      now,
      2,
    );
    expect(batch.map((item) => item.id)).toEqual(["lapsed", "old"]);
  });
});

describe("168-hour freshness", () => {
  it("marks a stamp older than 168 hours as lapsed and omits priceValidUntil", () => {
    const now = Date.parse("2026-12-20T12:00:00Z");
    const fresh = listing({
      id: "fresh",
      name: "Fresh",
      watchman_stamp: { status: "verified", verified_at: "2026-12-19T12:00:00Z", checked_against: "Example" },
    });
    const stale = listing({
      id: "stale",
      name: "Stale",
      watchman_stamp: { status: "verified", verified_at: "2026-12-12T11:00:00Z", checked_against: "Example" },
    });
    expect(listingStanding(fresh, now)).toBe("verified");
    expect(priceValidUntil(fresh, now)).toBe("2026-12-26T12:00:00.000Z");
    expect(listingStanding(stale, now)).toBe("lapsed");
    expect(priceValidUntil(stale, now)).toBeNull();
  });
});

describe("public brand surfaces", () => {
  it("does not mention Nova, Sky, or Guardian Tools on public app surfaces", () => {
    const files = [
      "src/app/page.tsx",
      "src/app/layout.tsx",
      "src/app/connect/page.tsx",
      "src/app/llms.txt/route.ts",
      "src/app/feed.json/route.ts",
      "src/app/api/mcp/route.ts",
      "src/app/api/mcp/server-card/route.ts",
      "src/components/SiteFooter.tsx",
      "public/.well-known/mcp.json",
      "public/.well-known/ai-catalog.json",
      "public/robots.txt",
    ];
    const forbidden = [/\bNova\b/, /\bSky\b/, /Guardian Tools/, /guardian-tools/, /GuardianTools/];
    for (const file of files) {
      const text = readFileSync(path.join(process.cwd(), file), "utf8");
      for (const pattern of forbidden) {
        expect(text, `${file} matched ${pattern}`).not.toMatch(pattern);
      }
    }
    const mcp = JSON.parse(readFileSync(path.join(process.cwd(), "public/.well-known/mcp.json"), "utf8")) as {
      tools: string[];
    };
    expect(mcp.tools).toEqual(MCP_TOOLS.map((tool) => tool.name));
  });
});
