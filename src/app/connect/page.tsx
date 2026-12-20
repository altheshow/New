import { MCP_TOOLS } from "@/lib/mcp-tools";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function ConnectPage() {
  const endpoint = `${siteUrl()}/api/mcp`;
  return (
    <article className="prose" style={{ padding: "36px 0" }}>
      <p className="kicker">Hunters & Watchmen</p>
      <h1>Connect your AI</h1>
      <p className="lede">
        A read-only MCP door into the honest catalog. No sign-in, no API key. Every listing points
        home to the store that sells it.
      </p>

      <section className="panel">
        <h2>The endpoint</h2>
        <p>One address is the whole install:</p>
        <pre>{endpoint}</pre>
      </section>

      <section className="panel">
        <h2>Install</h2>
        <p>Claude Code:</p>
        <pre>{`claude mcp add --transport http hunters-and-watchmen ${endpoint}`}</pre>
        <p>Cursor and other HTTP MCP clients:</p>
        <pre>{`{\n  "mcpServers": {\n    "hunters-and-watchmen": {\n      "url": "${endpoint}"\n    }\n  }\n}`}</pre>
      </section>

      <section className="panel">
        <h2>Tools</h2>
        <p>These {MCP_TOOLS.length} tools are live on this deployment. Catalog reads are uncapped. <code>verify_url</code> allows 30 readings an hour from one address.</p>
        <div className="tool-list">
          {MCP_TOOLS.map((tool) => (
            <div className="tool" key={tool.name}>
              <strong>{tool.name}</strong>
              <p className="muted">{tool.description}</p>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
