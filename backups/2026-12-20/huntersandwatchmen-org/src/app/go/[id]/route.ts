import { NextResponse } from "next/server";
import { listingById } from "@/lib/wall";
import { recordEvent } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The counted door: every store-bound link on the wall passes through
 * here, so a click is one honest count against the listing — then the
 * visitor is handed straight to the store. Nothing about the visitor
 * is recorded: no address, no headers, no referrer. Counts only.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const listing = listingById(id);
  if (!listing) {
    return NextResponse.redirect(new URL("/", _req.url));
  }
  await recordEvent("click", listing.id);
  return NextResponse.redirect(listing.home_url, 302);
}
