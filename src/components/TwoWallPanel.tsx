import type { Door } from "@/lib/doors";
import { formatCount, indexWall } from "@/lib/index-wall";

/**
 * The two walls, side by side, each labelled, none blended.
 *
 * Wall one is the shelf: read at a home store, and only this wall carries a stamp.
 * Wall two is the index: machine-fed onto the map, indexed and not verified. The
 * index figure is never added to a verified count, and the panel says so on its face.
 */
export default function TwoWallPanel({
  door,
  localCount,
  worldwideCount,
  shelfVerified,
  shelfLapsed,
  shelfTotal,
}: {
  door: Door;
  localCount: number;
  worldwideCount: number;
  shelfVerified: number;
  shelfLapsed: number;
  shelfTotal: number;
}) {
  const wall = indexWall();

  const wallShelf = (
    <>
      {door.country ? (
        <>
          <div className="stat">
            <b>{formatCount(localCount)}</b>
            <span>{`${door.localNoun === "worldwide" ? "Worldwide" : door.localNoun} listings, the local layer`}</span>
          </div>
          <div className="stat">
            <b>{formatCount(worldwideCount)}</b>
            <span>verified picks, the global fill</span>
          </div>
        </>
      ) : (
        <div className="stat">
          <b>{formatCount(worldwideCount)}</b>
          <span>verified listings, the world shelf</span>
        </div>
      )}
      <div className="stat">
        <b>{formatCount(shelfVerified)}</b>
        <span>verified listings on the whole shelf of {formatCount(shelfTotal)}</span>
      </div>
      <div className="stat">
        <b>{formatCount(shelfLapsed)}</b>
        <span>listings presenting as lapsed</span>
      </div>
    </>
  );

  return (
    <>
      <section className="stats" aria-label="The two walls">
        {wallShelf}
        <div className="stat">
          <b>{wall ? formatCount(wall.records) : "—"}</b>
          <span>
            records on the index — indexed, not verified
            {wall ? ` (as of ${wall.as_of})` : " (figure unavailable)"}
          </span>
        </div>
      </section>
      <p className="muted">
        Every figure above except the last is wall one, the shelf: those prices were read at their
        home stores, and a stamp stands fresh for 7 days (168 hours). The last is wall two, the
        index: machine-fed onto the map, read nowhere, and never counted as proof.
      </p>
    </>
  );
}
