import { getCatalog } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CorrectionsPage() {
  const catalog = await getCatalog();
  return (
    <article className="prose" style={{ padding: "36px 0" }}>
      <p className="kicker">In the open</p>
      <h1>Corrections</h1>
      <p className="lede">
        Every correction, pull, and replacement this house has made — dated, with its reason.
      </p>
      {catalog.corrections.map((entry) => (
        <section className="panel" key={`${entry.date}-${entry.kind}-${entry.what.slice(0, 24)}`}>
          <h2>{entry.date} — {entry.kind}</h2>
          {entry.listing_ids.length ? <p className="muted">{entry.listing_ids.join(" · ")}</p> : null}
          <p>{entry.what}</p>
          <p><strong>Why:</strong> {entry.why}</p>
        </section>
      ))}
    </article>
  );
}
