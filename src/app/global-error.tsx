"use client";

/**
 * Replaces the whole document when the root layout itself fails, so it can't
 * rely on the app's styles or providers.
 */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          background: "#0b0f14",
          color: "#e6edf3",
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          margin: 0,
          textAlign: "center",
        }}
      >
        <main>
          <h1>TxRadar couldn&apos;t load</h1>
          <p>Something failed on our side. Try again in a moment.</p>
          <button type="button" onClick={reset} style={{ padding: "8px 16px" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
