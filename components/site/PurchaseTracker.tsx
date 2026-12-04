"use client";

import { useEffect } from "react";
import { trackPurchaseOnce } from "@/lib/analytics";

export default function PurchaseTracker({
  bookingId,
  value,
  currency,
}: {
  bookingId: string;
  value: number;
  currency: string;
}) {
  useEffect(() => {
    trackPurchaseOnce({ bookingId, value, currency });
  }, [bookingId, value, currency]);

  return null;
}
