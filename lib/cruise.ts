/** How much slack a cruise passenger needs after a tour ends before their ship's all-aboard time. */
export const CRUISE_BUFFER_MINUTES = 90;

/** Parses "10:00 AM" / "2:00 PM" (tour departure slots) or "HH:MM" 24h (the all-aboard time input) into minutes since midnight. */
export function parseTimeToMinutes(value: string): number | null {
  const trimmed = value.trim();
  const ampm = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) {
    let h = parseInt(ampm[1], 10) % 12;
    const m = parseInt(ampm[2], 10);
    if (/pm/i.test(ampm[3])) h += 12;
    return h * 60 + m;
  }
  const h24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (h24) {
    return parseInt(h24[1], 10) * 60 + parseInt(h24[2], 10);
  }
  return null;
}

/**
 * Whether a departure slot leaves enough time before the ship's all-aboard time.
 * Unparseable input never blocks a booking — we only disable a slot when we're sure it's too tight.
 */
export function isSlotCruiseSafe(
  slot: string,
  durationMinutes: number,
  allAboardTime: string,
  bufferMinutes: number = CRUISE_BUFFER_MINUTES
): boolean {
  const start = parseTimeToMinutes(slot);
  const allAboard = parseTimeToMinutes(allAboardTime);
  if (start === null || allAboard === null) return true;
  return start + durationMinutes + bufferMinutes <= allAboard;
}
