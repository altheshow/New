"use client";

import { useEffect } from "react";

/**
 * One honest count per wall visit: a POST that carries nothing but
 * the fact of the visit — no identity, no fingerprint, no referrer
 * harvest. The count book's whole contents are counts.
 */
export default function ViewBeacon() {
  useEffect(() => {
    try {
      const key = "hw-org-wall-counted";
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Private modes still get their count; the door outranks the book.
    }
    fetch("/api/hit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "view", id: "WALL" }),
      keepalive: true,
    }).catch(() => {});
  }, []);
  return null;
}
