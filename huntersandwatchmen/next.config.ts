import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The machine files stay live and fetchable for agents at the same
  // URLs, but they are not human pages: X-Robots-Tag: noindex keeps
  // search engines from listing them as human search results, so a
  // person searching the house lands on / and /join instead of a
  // wall of script (Al's order, Dec 11, 2026).
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/llms.txt", headers: noindex },
      { source: "/llms-full.txt", headers: noindex },
      { source: "/feed.json", headers: noindex },
      { source: "/acp-feed.json", headers: noindex },
    ];
  },
  async redirects() {
    return [
      // The Guardian Tools presence moved to huntersandwatchmen.app
      // alone (Al's order, 2026-12-19): the old brand page's door now
      // lands on its new home, permanently.
      {
        source: "/guardian-tools",
        destination: "https://huntersandwatchmen.app/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.huntersandwatchmen.com" }],
        destination: "https://huntersandwatchmen.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
