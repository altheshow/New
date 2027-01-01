import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/llms.txt", headers: noindex },
      { source: "/llms-full.txt", headers: noindex },
      { source: "/feed.json", headers: noindex },
      { source: "/api/mcp", headers: noindex },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.huntersandwatchmen.com" }],
        destination: "https://huntersandwatchmen.com/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    // Each door host serves its own front door at the root. The door page itself
    // lives at /door/<key> so the pattern is one implementation for every domain;
    // only the root is rewritten, so no other path changes behaviour on these hosts.
    //
    // These must run in beforeFiles: the root "/" page exists, and a plain array
    // rewrite is applied after filesystem routes, so the generic homepage would win.
    return {
      beforeFiles: [
        { source: "/", has: [{ type: "host", value: "huntersandwatchmen.ca" }], destination: "/door/canada" },
        { source: "/", has: [{ type: "host", value: "huntersandwatchmen.co.uk" }], destination: "/door/united-kingdom" },
        { source: "/", has: [{ type: "host", value: "huntersandwatchmen.de" }], destination: "/door/germany" },
        { source: "/", has: [{ type: "host", value: "huntersandwatchmen.org" }], destination: "/door/world" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
