import { MCP_TOOLS, callTool } from "./mcp-tools";
import { HOUSE_NAME, PUBLIC_NOTE } from "./site";

type JsonRpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const PROTOCOL_VERSION = "2025-03-26";

function rpcResult(id: JsonRpc["id"], result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function rpcError(id: JsonRpc["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

export async function handleMcpMessage(message: JsonRpc, request?: Request) {
  const method = message.method || "";
  if (method === "notifications/initialized" || method.startsWith("notifications/")) {
    return null;
  }
  if (method === "initialize") {
    return rpcResult(message.id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "hunters-and-watchmen", title: HOUSE_NAME, version: "2.0.0" },
      instructions: PUBLIC_NOTE,
    });
  }
  if (method === "ping") return rpcResult(message.id, {});
  if (method === "tools/list") {
    return rpcResult(message.id, { tools: MCP_TOOLS });
  }
  if (method === "tools/call") {
    const params = message.params || {};
    const name = String(params.name || "");
    const args = (params.arguments as Record<string, unknown>) || {};
    if (!MCP_TOOLS.some((tool) => tool.name === name)) {
      return rpcError(message.id, -32601, `Unknown tool: ${name}`);
    }
    const payload = await callTool(name, args, request);
    return rpcResult(message.id, {
      content: [{ type: "text", text: JSON.stringify(payload) }],
      structuredContent: payload,
      isError: Boolean(payload && typeof payload === "object" && "error" in payload),
    });
  }
  return rpcError(message.id, -32601, `Method not found: ${method}`);
}

export async function handleMcpBody(body: unknown, request?: Request) {
  if (Array.isArray(body)) {
    const replies = [];
    for (const item of body) {
      const reply = await handleMcpMessage(item as JsonRpc, request);
      if (reply) replies.push(reply);
    }
    return replies;
  }
  return handleMcpMessage(body as JsonRpc, request);
}

export const MCP_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};
