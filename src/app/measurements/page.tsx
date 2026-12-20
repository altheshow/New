export default function MeasurementsPage() {
  return (
    <article className="prose" style={{ padding: "36px 0" }}>
      <p className="kicker">Citation Watch</p>
      <h1>Measurements</h1>
      <p className="lede">
        How accurately answer engines cite this catalog — measured under our own standard, published
        with dates, including the rounds that scored poorly.
      </p>
      <section className="panel">
        <h2>CW-2026-12-09-001 · standing measurement</h2>
        <p>Pickup 26.0% — 26 citations in 100 answers. Accuracy 53.3% — 16 of 30 claims judged TRUE.</p>
        <p className="muted">Run Wednesday, December 9, 2026, under Suite v1.1 and Citation Watch v1.0. Pickup and accuracy always stand together.</p>
      </section>
      <section className="panel">
        <h2>CW-2026-12-06-002 · baseline</h2>
        <p>Pickup 16.5% — 13 citations in 79 answers. Accuracy 69.6% — 16 of 23 claims judged TRUE.</p>
        <p className="muted">The baseline stays on the record after later runs. A method that hides its bad rounds is marketing, not measurement.</p>
      </section>
      <section className="panel">
        <h2>CW-2026-12-08-001 · blocked</h2>
        <p>Not measured. This attempt contributes no numbers, and the standing measurement does not move.</p>
      </section>
    </article>
  );
}
