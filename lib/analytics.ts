export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

function gtag(...args: unknown[]) {
  if (typeof window !== "undefined" && GA_ID) window.gtag?.(...args);
}

function fbq(...args: unknown[]) {
  if (typeof window !== "undefined" && META_PIXEL_ID) window.fbq?.(...args);
}

export function trackViewItem(params: { tourName: string; tourSlug: string; priceMXN: number }) {
  gtag("event", "view_item", {
    items: [{ item_name: params.tourName, item_id: params.tourSlug }],
    value: params.priceMXN,
    currency: "MXN",
  });
}

export function trackSelectDate(params: { tourSlug: string; date: string }) {
  gtag("event", "select_date", { item_id: params.tourSlug, date: params.date });
}

export function trackBeginCheckout(params: {
  tourName: string;
  tourSlug: string;
  value: number;
  currency: string;
}) {
  gtag("event", "begin_checkout", {
    items: [{ item_name: params.tourName, item_id: params.tourSlug }],
    value: params.value,
    currency: params.currency,
  });
  fbq("track", "InitiateCheckout", { value: params.value, currency: params.currency });
}

/** Call once on the confirmation page — guards against double-firing on refresh. */
export function trackPurchaseOnce(params: { bookingId: string; value: number; currency: string }) {
  if (typeof window === "undefined") return;
  const key = `mt_purchase_tracked:${params.bookingId}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // if sessionStorage is unavailable, fire anyway rather than silently dropping the event
  }
  gtag("event", "purchase", {
    transaction_id: params.bookingId,
    value: params.value,
    currency: params.currency,
  });
  fbq("track", "Purchase", { value: params.value, currency: params.currency });
}

export function trackWhatsAppClick(source: string) {
  gtag("event", "click_whatsapp", { source });
}
