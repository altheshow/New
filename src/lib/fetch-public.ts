import { assertPublicHttpUrl, WATCHMAN_USER_AGENT } from "./verify-url";

const MAX_REDIRECTS = 5;
const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 8_000;

export async function fetchPublicHtml(rawUrl: string): Promise<{ url: string; html: string }> {
  let current = await assertPublicHttpUrl(rawUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(current.toString(), {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
          "User-Agent": WATCHMAN_USER_AGENT,
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) throw new Error("Redirect missing Location header");
        current = await assertPublicHttpUrl(new URL(location, current).toString());
        continue;
      }
      if (!response.ok) throw new Error(`Home page returned HTTP ${response.status}`);
      const buffer = await response.arrayBuffer();
      const html = new TextDecoder("utf-8").decode(buffer.slice(0, MAX_BYTES));
      return { url: current.toString(), html };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Too many redirects");
}
