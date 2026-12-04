"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { BUSINESS } from "@/lib/business";

export default function WhatsAppButton() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Tour pages have their own booking bar/widget, which already carries a WhatsApp icon —
    // never let this floating button overlap it.
    if (!document.getElementById("book")) return;
    const mq = window.matchMedia("(max-width: 1023px)");

    // Below lg, the booking bar is fixed and always on screen, with its own WhatsApp icon —
    // so the floating button stays hidden the whole time, not just while scrolled to it.
    function syncForMobile() {
      if (mq.matches) setHidden(true);
    }
    syncForMobile();
    mq.addEventListener("change", syncForMobile);

    // At lg+ the widget is a normal sticky sidebar card — hide the floating button only
    // while it's actually in view, so it doesn't sit on top of it.
    const panel = document.getElementById("booking-panel");
    let observer: IntersectionObserver | null = null;
    if (panel) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!mq.matches) setHidden(entry.isIntersecting);
        },
        { threshold: 0 }
      );
      observer.observe(panel);
    }

    return () => {
      mq.removeEventListener("change", syncForMobile);
      observer?.disconnect();
    };
  }, []);

  if (hidden) return null;

  return (
    <a
      href={`https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent("Hi! I have a question about a tour.")}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3.5 text-white shadow-lg shadow-black/25 transition hover:scale-105 hover:shadow-xl"
      aria-label="Chat with us on WhatsApp"
    >
      <MessageCircle className="h-6 w-6 shrink-0" fill="currentColor" />
      <span className="hidden text-sm font-bold sm:inline">WhatsApp</span>
    </a>
  );
}
