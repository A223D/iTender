"use client";

import { useEffect } from "react";

// Replaces the root layout on catastrophic errors — must include <html> + <body>.
// The app stylesheet may not load here, so styles are inlined on purpose.
// Colours mirror src/styles/tokens.css (--canvas, --fg, --fg-muted, --line-strong).
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          textAlign: "center",
          padding: "24px",
          background: "#020617",
          fontFamily: "system-ui, sans-serif",
          color: "#FFFFFF",
        }}
      >
        <p style={{ fontSize: "7rem", fontWeight: 700, lineHeight: 1, margin: 0, opacity: 0.12 }}>
          500
        </p>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginTop: "1rem", marginBottom: 0 }}>
          Something went wrong
        </h1>
        <p style={{ fontSize: "0.875rem", color: "#C8CEDE", maxWidth: 360, marginTop: "0.5rem", lineHeight: 1.6 }}>
          A critical error occurred. Please refresh the page or try again.
        </p>
        <div style={{ display: "flex", gap: "12px", marginTop: "2rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "10px 24px",
              borderRadius: 999,
              border: "1px solid #3E4868",
              background: "transparent",
              color: "#C8CEDE",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          <a
            href="/dashboard"
            style={{
              padding: "10px 24px",
              borderRadius: 999,
              background: "#FFFFFF",
              color: "#020617",
              fontSize: "0.875rem",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Go to Dashboard →
          </a>
        </div>
        {error.digest ? (
          <p style={{ marginTop: "2rem", fontFamily: "monospace", fontSize: "0.7rem", opacity: 0.2 }}>
            Error ID: {error.digest}
          </p>
        ) : null}
      </body>
    </html>
  );
}
