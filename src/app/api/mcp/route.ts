import { NextResponse } from "next/server";
import { handleMcpBody, MCP_CORS_HEADERS } from "@/lib/mcp-server";
import { HOUSE_NAME, PUBLIC_NOTE, siteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: MCP_CORS_HEADERS });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: MCP_CORS_HEADERS });
}

export async function GET() {
  return json({
    name: "hunters-and-watchmen",
    title: HOUSE_NAME,
    transport: "streamable-http",
    endpoint: `${siteUrl()}/api/mcp`,
    protocol: "JSON-RPC MCP",
    note: PUBLIC_NOTE,
    tools: [
      "search_catalog",
      "get_listing",
      "get_product",
      "lookup_catalog",
      "list_shelf",
      "list_categories",
      "list_stores",
      "compare_listings",
      "get_price_history",
      "recent_changes",
      "verify_url",
    ],
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const reply = await handleMcpBody(body, request);
  if (reply == null) return new NextResponse(null, { status: 202, headers: MCP_CORS_HEADERS });
  return json(reply);
}
