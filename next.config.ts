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
