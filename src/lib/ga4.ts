declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initializedId: string | null = null;
let lastPath: string | null = null;

export function initGA4(measurementId?: string) {
  const id =
    measurementId ??
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GA_MEASUREMENT_ID ||
      "G-HZSJS3K7EC");
  if (!id || typeof window === "undefined" || initializedId === id) return;

  try {
    window.dataLayer = window.dataLayer || [];
    function gtagCommand() {
      // gtag.js requires the native Arguments object (not an Array) to process queued commands.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    }
    window.gtag = gtagCommand;
    window.gtag("js", new Date());
    window.gtag("config", id, { send_page_view: true });

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);

    initializedId = id;
    lastPath = window.location.pathname;
  } catch {
    // Tracking must never interrupt app startup.
  }
}

export function trackPageView(pathname: string) {
  if (typeof window === "undefined" || !initializedId || pathname === lastPath) return;
  try {
    window.gtag?.("event", "page_view", {
      page_location: window.location.href,
      page_path: pathname,
      page_title: document.title,
    });
    lastPath = pathname;
  } catch {
    // Tracking must never interrupt navigation.
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  if (typeof window === "undefined" || !initializedId) return;
  try {
    window.gtag?.("event", eventName, params ?? {});
  } catch {
    // Tracking must never interrupt user actions.
  }
}
