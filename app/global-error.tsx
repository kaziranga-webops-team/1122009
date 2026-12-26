"use client";

import { useEffect } from "react";
import { reloadForNewVersion } from "@/lib/core/newVersion";

/**
 * The last resort, when the frame around every page fails. It replaces the
 * whole document, so none of the site's styles or fonts are here: everything
 * it needs is written in place.
 */
export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => {
    if (!reloadForNewVersion(error)) console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f5e9cf", color: "#1c130c", fontFamily: "system-ui, sans-serif" }}>
        <title>Kaziranga House</title>
        <main style={{ minHeight: "100vh", maxWidth: 560, margin: "0 auto", padding: "0 20px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start" }}>
          <h1 style={{ margin: 0, fontFamily: "Georgia, serif", fontSize: "2rem", lineHeight: 1.2 }}>The site did not open</h1>
          <p style={{ margin: "12px 0 28px", fontSize: "1.1rem", lineHeight: 1.6, color: "#5e4a35" }}>Something went wrong on our side. Loading it again usually works.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ minHeight: 48, padding: "0 22px", border: 0, borderRadius: 8, background: "#0f5e48", color: "#fff", font: "inherit", fontWeight: 700, cursor: "pointer" }}
          >
            Load it again
          </button>
        </main>
      </body>
    </html>
  );
}
