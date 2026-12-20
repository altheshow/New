import { cookies } from "next/headers";
import { OWNER_COOKIE, destroyOwnerSession } from "@/lib/owner";

// Owner sign-out: the session is destroyed in the store and the
// cookie cleared, so the token stops working everywhere on this
// house, not just in this browser.

export const runtime = "nodejs";

export async function POST() {
  const jar = await cookies();
  await destroyOwnerSession(jar.get(OWNER_COOKIE)?.value);
  jar.delete(OWNER_COOKIE);
  return Response.json({ status: "signed_out" });
}
