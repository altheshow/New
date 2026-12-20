"use client";

/** The owner door's way out: destroy the session, then go home. */
export default function OwnerSignOut() {
  async function signOut() {
    try {
      await fetch("/api/owner/sign-out", { method: "POST" });
    } catch {
      // The cookie clears on the next visit either way.
    }
    window.location.href = "/";
  }
  return (
    <button type="button" className="owner-signout" onClick={signOut}>
      Sign out
    </button>
  );
}
