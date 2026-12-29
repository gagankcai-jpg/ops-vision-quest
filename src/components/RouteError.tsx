import { useEffect, useState } from "react";
import { useRouteError } from "react-router-dom";

const RETRIED = "ait-reloaded-for";
const RETRY_GAP_MS = 15_000;

/*
  Shown when a page cannot load after a click, usually because a new version was published
  while the visitor had the old one open, or the connection dropped. Every page also exists as
  a complete HTML file, so loading the address afresh nearly always works: try that once, then
  offer a button. Replaces React Router's own screen, which prints a technical error.
*/
export function RouteError() {
  const error = useRouteError();
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    console.error("Page failed to load:", error);
    const url = window.location.href;
    try {
      const [at, lastUrl] = (sessionStorage.getItem(RETRIED) ?? "").split(" ");
      if (lastUrl !== url || Date.now() - Number(at) > RETRY_GAP_MS) {
        sessionStorage.setItem(RETRIED, `${Date.now()} ${url}`);
        window.location.reload();
        return;
      }
    } catch {
      // Storage is blocked, so a retry could loop. Show the message instead.
    }
    setGaveUp(true);
  }, [error]);

  if (!gaveUp) return <div className="min-h-screen bg-background" />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-8">
      <div className="max-w-md text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">This page didn't load</h1>
        <p className="mt-3 text-base text-muted-foreground">Check your connection, then try again.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href={import.meta.env.PROD ? "/market-intelligence/" : "/"}
            className="rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40"
          >
            Go to the homepage
          </a>
        </div>
      </div>
    </main>
  );
}
