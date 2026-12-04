"use client";

import { useEffect } from "react";
import { trackViewItem } from "@/lib/analytics";

export default function ViewItemTracker({
  tourName,
  tourSlug,
  priceMXN,
}: {
  tourName: string;
  tourSlug: string;
  priceMXN: number;
}) {
  useEffect(() => {
    trackViewItem({ tourName, tourSlug, priceMXN });
  }, [tourName, tourSlug, priceMXN]);

  return null;
}
