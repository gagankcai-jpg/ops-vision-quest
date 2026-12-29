type Gtag = (command: "event", name: string, params: Record<string, string>) => void;

/** Send a GA4 event. Does nothing while prerendering, or when a visitor blocks analytics. */
export function trackEvent(name: string, params: Record<string, string>) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof gtag === "function") gtag("event", name, params);
}
