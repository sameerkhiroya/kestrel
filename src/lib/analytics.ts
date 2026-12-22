type TrackProperties = Record<string, string | number | boolean | string[]>;

declare global {
  interface Window {
    pendo?: {
      track?: (event: string, properties?: TrackProperties) => void;
    };
  }
}

/**
 * Sends a Pendo Track Event. Does nothing when the Pendo agent isn't loaded, and never lets a
 * tracking failure break the app.
 */
export function trackEvent(event: string, properties: TrackProperties = {}) {
  if (typeof window === "undefined") return;
  try {
    window.pendo?.track?.(event, properties);
  } catch {
    // Analytics must never interrupt the user's flow.
  }
}
