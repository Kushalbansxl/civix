"use client";

import "./globals.css";

/**
 * Last-resort boundary for errors in the root layout itself. It replaces the
 * whole document, so it must render <html> and <body> and stay dependency-light.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="grid min-h-svh place-items-center bg-background p-6 font-sans text-foreground">
        <div className="max-w-sm space-y-4 text-center">
          <h1 className="text-xl font-semibold">Roadeport is having trouble</h1>
          <p className="text-sm text-muted-foreground">An unexpected error occurred. Please try again.</p>
          <button
            onClick={() => retry()}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
