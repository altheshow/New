import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The machine files stay live and fetchable for agents at the same
  // URLs, but they are not human pages: X-Robots-Tag: noindex keeps
  // search engines from listing them as human search results, so a
  // person searching the house lands on the human pages instead of
  // a wall of script (Al's order, Dec 11, 2026).
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/llms.txt", headers: noindex },
      { source: "/llms-full.txt", headers: noindex },
      { source: "/feed.json", headers: noindex },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.huntersandwatchmen.org" }],
        destination: "https://huntersandwatchmen.org/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
