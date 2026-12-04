"use client";

import { useEffect } from "react";
import { trackWhatsAppClick } from "@/lib/analytics";

/** Fires click_whatsapp for every wa.me link on the site via one delegated listener — no need to wire each link by hand. */
export default function WhatsAppClickTracker() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const link = (e.target as HTMLElement).closest('a[href*="wa.me"]');
      if (link) trackWhatsAppClick(window.location.pathname);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
