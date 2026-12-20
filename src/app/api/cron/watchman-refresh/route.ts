import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/db";
import { authorizeCron, runWatchmanRefresh } from "@/lib/watchman-refresh";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!authorizeCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const catalog = await getCatalog();
    const summary = await runWatchmanRefresh(catalog.listings);
    return NextResponse.json({
      ok: true,
      ...summary,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Watchman refresh failed",
      },
      { status: 500 },
    );
  }
}
