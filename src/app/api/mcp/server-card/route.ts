import { NextResponse } from "next/server";
import { MCP_TOOLS } from "@/lib/mcp-tools";
import { HOUSE_NAME, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const base = siteUrl();
  return NextResponse.json({
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "com.huntersandwatchmen/catalog",
    version: "2.0.0",
    title: HOUSE_NAME,
    description: "The honest catalog for agents: watchman-verified listings, verified price history, and the store directory.",
    websiteUrl: `${base}/connect`,
    remotes: [
      {
        type: "streamable-http",
        url: `${base}/api/mcp`,
        supportedProtocolVersions: ["2025-03-26", "2025-06-18", "2024-11-05"],
      },
    ],
    tools: MCP_TOOLS.map((tool) => tool.name),
  });
}
