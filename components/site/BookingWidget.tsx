"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format, parseISO, addDays } from "date-fns";
import {
  Minus,
  Plus,
  CalendarDays,
  ShieldCheck,
  Lock,
  Star,
  BadgeCheck,
  X,
  ChevronLeft,
  MessageCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BUSINESS } from "@/lib/business";
import { useCurrency } from "@/lib/hooks/useCurrency";
import { formatPrice, tourUnitPrice, tourTotalPrice } from "@/lib/currency";
import { isSlotCruiseSafe } from "@/lib/cruise";
import { trackSelectDate, trackBeginCheckout } from "@/lib/analytics";
import type { DayAvailability } from "@/lib/availability";
import DatePickerCalendar from "./DatePickerCalendar";

type Props = {
  tourId: string;
  tourName: string;
  priceMXN: number;
  priceType: "PER_PERSON" | "FLAT_PER_BOAT";
  maxGroupSize: number;
  durationMinutes: number;
  stripeEnabled: boolean;
  departureTimeSlots: string[];
};

const ARRIVAL_OPTIONS: { value: string; label: string }[] = [
  { value: "FERRY", label: "Ferry (Playa del Carmen / Cancún)" },
  { value: "CRUISE", label: "Cruise ship" },
  { value: "HOTEL", label: "Staying in Cozumel" },
  { value: "OTHER", label: "Other" },
];

const ARRIVAL_DETAILS_PLACEHOLDER: Record<string, string> = {
  FERRY: "Which terminal/ferry? (optional)",
  CRUISE: "Ship name (optional)",
  HOTEL: "Hotel name (optional)",
  OTHER: "Anything that helps us plan (optional)",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldErrors = { name?: string; email?: string; phone?: string };

export default function BookingWidget({
  tourId,
  tourName,
  priceMXN,
  priceType,
  maxGroupSize,
  durationMinutes,
  stripeEnabled,
  departureTimeSlots,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"trip" | "details">("trip");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [date, setDate] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [partySize, setPartySize] = useState(2);
  const [departureTime, setDepartureTime] = useState("");
  const [arrivalMethod, setArrivalMethod] = useState("");
  const [arrivalDetails, setArrivalDetails] = useState("");
  const [allAboardTime, setAllAboardTime] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [quickAvail, setQuickAvail] = useState<Record<string, DayAvailability>>({});
  const { currency } = useCurrency();
  const panelRef = useRef<HTMLDivElement>(null);

  const todayStr = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const tomorrowStr = useMemo(() => format(addDays(new Date(), 1), "yyyy-MM-dd"), []);

  // Preselect the first available departure slot so there's one less tap.
  useEffect(() => {
    if (departureTimeSlots.length > 0 && !departureTime) {
      setDepartureTime(departureTimeSlots[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departureTimeSlots]);

  // Fetch availability for the "Today"/"Tomorrow" quick chips.
  useEffect(() => {
    const months = Array.from(new Set([todayStr.slice(0, 7), tomorrowStr.slice(0, 7)]));
    let cancelled = false;
    months.forEach((month) => {
      fetch(`/api/availability/month?tourId=${tourId}&month=${month}`)
        .then((res) => res.json())
        .then((data: { days: DayAvailability[] }) => {
          if (cancelled) return;
          setQuickAvail((prev) => {
            const next = { ...prev };
            for (const d of data.days) next[d.date] = d;
            return next;
          });
        })
        .catch(() => {});
    });
    return () => {
      cancelled = true;
    };
  }, [tourId, todayStr, tomorrowStr]);

  // Mobile sheet: scroll lock, Escape to close, phone back-button to close, focus trap.
  useEffect(() => {
    if (!sheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.history.pushState({ bookingSheet: true }, "");

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSheetOpen(false);
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    function onPopState() {
      setSheetOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", onPopState);
    panelRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", onPopState);
    };
  }, [sheetOpen]);

  const totalPrice = tourTotalPrice({ priceMXN, priceType }, partySize, currency);
  const unitPrice = tourUnitPrice(priceMXN, currency);
  const notEnoughSpots = date !== "" && remaining !== null && remaining < partySize;
  const cruiseActive = arrivalMethod === "CRUISE" && allAboardTime !== "";
  const slotIsSafe = (slot: string) =>
    !cruiseActive || isSlotCruiseSafe(slot, durationMinutes, allAboardTime);
  const noSafeSlot =
    cruiseActive && departureTimeSlots.length > 0 && !departureTimeSlots.some(slotIsSafe);

  // Drop the selected slot (and pick the first safe one) when it no longer clears the ship's all-aboard time.
  useEffect(() => {
    if (!cruiseActive) return;
    if (departureTime && slotIsSafe(departureTime)) return;
    const firstSafe = departureTimeSlots.find(slotIsSafe);
    setDepartureTime(firstSafe ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cruiseActive, allAboardTime, durationMinutes, departureTimeSlots]);

  function handleSelectDate(value: string, dayRemaining: number) {
    setDate(value);
    setRemaining(dayRemaining);
    setCalendarOpen(false);
    trackSelectDate({ tourSlug: tourId, date: value });
  }

  function pickQuickDate(value: string) {
    const info = quickAvail[value];
    if (!info || info.soldOut || info.blocked) return;
    handleSelectDate(value, info.remaining);
  }

  function adjustPartySize(delta: number) {
    setPartySize((prev) => Math.min(Math.max(prev + delta, 1), maxGroupSize));
  }

  function validateTrip(): string | null {
    if (!date) return "Please choose a date.";
    if (remaining !== null && remaining < partySize)
      return "Not enough spots left on this date for your party size.";
    if (departureTimeSlots.length > 0 && !departureTime) return "Please choose a departure time.";
    if (arrivalMethod === "CRUISE" && !allAboardTime) return "Please enter your ship's all-aboard time.";
    return null;
  }

  function handleContinue() {
    const v = validateTrip();
    setError(v);
    if (v) return;
    setStep("details");
    trackBeginCheckout({ tourName, tourSlug: tourId, value: totalPrice, currency });
  }

  function validateDetails(): boolean {
    const next: FieldErrors = {};
    if (!name.trim()) next.name = "Please enter your full name.";
    if (!email.trim()) next.email = "Please enter your email.";
    else if (!EMAIL_RE.test(email.trim())) next.email = "Please enter a valid email.";
    if (!phone.trim()) next.phone = "Please enter your phone or WhatsApp number.";
    else if (phone.replace(/[^\d]/g, "").length < 7) next.phone = "Please enter a valid phone number.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const tripError = validateTrip();
    if (tripError) {
      setError(tripError);
      setStep("trip");
      return;
    }
    if (!validateDetails()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tourId,
          date,
          partySize,
          name,
          email,
          phone,
          departureTime: departureTime || undefined,
          arrivalMethod: arrivalMethod || undefined,
          arrivalDetails: arrivalDetails || undefined,
          allAboardTime: arrivalMethod === "CRUISE" ? allAboardTime || undefined : undefined,
          currency,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        router.push(`/booking/confirmation?bookingId=${data.bookingId}`);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  function closeSheet() {
    setSheetOpen(false);
  }

  const todayInfo = quickAvail[todayStr];
  const tomorrowInfo = quickAvail[tomorrowStr];

  const panel = (
    <div
      id="booking-panel"
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Booking panel"
      className={cn(
        "flex flex-col gap-4 overflow-y-auto rounded-t-2xl bg-surface p-6 shadow-2xl outline-none transition-transform duration-300",
        "fixed inset-x-0 bottom-0 z-50 h-[90vh]",
        sheetOpen ? "translate-y-0" : "translate-y-full",
        "lg:sticky lg:top-24 lg:h-auto lg:translate-y-0 lg:rounded-2xl lg:border lg:border-border-soft lg:p-6 lg:shadow-lg lg:transition-none"
      )}
    >
      <button
        type="button"
        onClick={closeSheet}
        aria-label="Close booking panel"
        className="border-border-strong absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border text-white/60 lg:hidden"
      >
        <X className="h-4 w-4" />
      </button>

      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-brand-yellow text-2xl font-extrabold">
            {formatPrice(unitPrice, currency)}
          </p>
          <a
            href={BUSINESS.socials.tripadvisor}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs font-semibold text-white/60 hover:text-white"
          >
            <Star className="h-3.5 w-3.5 fill-brand-yellow text-brand-yellow" />
            {BUSINESS.rating.value} on TripAdvisor · {BUSINESS.rating.count}+ reviews
          </a>
        </div>
        <p className="text-sm text-white/50">
          {priceType === "PER_PERSON" ? "per person" : "per private boat"}
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-white/60">
          <BadgeCheck className="text-brand-ocean h-4 w-4 shrink-0" />
          Free cancellation up to 48h before — full refund
        </p>
      </div>

      {step === "trip" ? (
        <>
          <div>
            <label className="mb-1 block text-sm font-semibold text-white">Date</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => pickQuickDate(todayStr)}
                disabled={!todayInfo || todayInfo.soldOut || todayInfo.blocked}
                aria-pressed={date === todayStr}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-30",
                  date === todayStr
                    ? "border-brand-ocean bg-brand-ocean/15 text-white"
                    : "border-border-strong text-white/70 hover:bg-white/5"
                )}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => pickQuickDate(tomorrowStr)}
                disabled={!tomorrowInfo || tomorrowInfo.soldOut || tomorrowInfo.blocked}
                aria-pressed={date === tomorrowStr}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-30",
                  date === tomorrowStr
                    ? "border-brand-ocean bg-brand-ocean/15 text-white"
                    : "border-border-strong text-white/70 hover:bg-white/5"
                )}
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setCalendarOpen((o) => !o)}
                aria-pressed={date !== "" && date !== todayStr && date !== tomorrowStr}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition",
                  date !== "" && date !== todayStr && date !== tomorrowStr
                    ? "border-brand-ocean bg-brand-ocean/15 text-white"
                    : "border-border-strong text-white/70 hover:bg-white/5"
                )}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                {date !== "" && date !== todayStr && date !== tomorrowStr
                  ? format(parseISO(date), "MMM d")
                  : "Pick a date"}
              </button>
            </div>

            {calendarOpen && (
              <div className="relative">
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setCalendarOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute left-0 right-0 top-2 z-20">
                  <DatePickerCalendar
                    tourId={tourId}
                    partySize={partySize}
                    selectedDate={date || null}
                    onSelect={handleSelectDate}
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-white">Party size</label>
            <div className="border-border-strong flex items-center justify-between rounded-lg border bg-white/5 px-3 py-1.5">
              <button
                type="button"
                onClick={() => adjustPartySize(-1)}
                disabled={partySize <= 1}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="Decrease party size"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-base font-bold text-white">
                {partySize} {partySize === 1 ? "person" : "people"}
              </span>
              <button
                type="button"
                onClick={() => adjustPartySize(1)}
                disabled={partySize >= maxGroupSize}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="Increase party size"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <span className="mt-1 block text-xs text-white/40">Max {maxGroupSize} people</span>
          </div>

          {date && remaining !== null && (
            <p
              className={`text-sm font-semibold ${notEnoughSpots ? "text-brand-red-light" : "text-brand-ocean"}`}
            >
              {notEnoughSpots
                ? "Sorry, not enough spots left on this date."
                : remaining <= 5
                  ? `Only ${remaining} spots left on this date`
                  : `${remaining} spots left on this date`}
            </p>
          )}

          <div className="h-px bg-white/10" />

          <div>
            <label className="mb-1 block text-sm font-semibold text-white">
              How are you arriving? <span className="font-normal text-white/40">(optional)</span>
            </label>
            <select
              value={arrivalMethod}
              onChange={(e) => setArrivalMethod(e.target.value)}
              className="border-border-strong focus:border-brand-ocean w-full rounded-lg border bg-white/5 px-3 py-2.5 text-base text-white outline-none"
            >
              <option value="">Prefer not to say</option>
              {ARRIVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {arrivalMethod && (
              <input
                type="text"
                value={arrivalDetails}
                onChange={(e) => setArrivalDetails(e.target.value)}
                placeholder={ARRIVAL_DETAILS_PLACEHOLDER[arrivalMethod]}
                className="border-border-strong focus:border-brand-ocean mt-2 w-full rounded-lg border bg-white/5 px-3 py-2 text-base text-white outline-none placeholder:text-white/30"
              />
            )}
            {arrivalMethod === "CRUISE" && (
              <label className="mt-2 flex flex-col gap-1 text-sm font-semibold text-white">
                All-aboard time
                <input
                  type="time"
                  required
                  value={allAboardTime}
                  onChange={(e) => setAllAboardTime(e.target.value)}
                  className="border-border-strong focus:border-brand-ocean rounded-lg border bg-white/5 px-3 py-2 text-base text-white outline-none"
                />
              </label>
            )}
            <p className="mt-1 text-xs text-white/40">
              Helps us plan pickup logistics and timing — never shared beyond our crew.
            </p>
          </div>

          {departureTimeSlots.length > 0 && (
            <div>
              <label className="mb-1 block text-sm font-semibold text-white">Departure time</label>
              <div className="flex flex-wrap gap-2">
                {departureTimeSlots.map((slot) => {
                  const safe = slotIsSafe(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => safe && setDepartureTime(slot)}
                      disabled={!safe}
                      aria-pressed={departureTime === slot}
                      title={!safe ? "Too close to your all-aboard time" : undefined}
                      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                        !safe
                          ? "border-border-strong cursor-not-allowed text-white/30 line-through"
                          : departureTime === slot
                            ? "border-brand-ocean bg-brand-ocean/15 text-white"
                            : "border-border-strong text-white/70 hover:bg-white/5"
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
              {noSafeSlot && (
                <p className="text-brand-red-light mt-2 text-sm">
                  None of today&apos;s departures leave enough time before your ship leaves. Try a
                  quick ride instead:{" "}
                  <Link href="/tours/jet-ski" className="underline hover:text-white">
                    Jet Ski
                  </Link>{" "}
                  or{" "}
                  <Link href="/tours/banana-boat" className="underline hover:text-white">
                    Banana Boat
                  </Link>
                  .
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-sm">
            <span className="text-white/60">
              {priceType === "PER_PERSON"
                ? `${partySize} × ${formatPrice(unitPrice, currency)}`
                : "Total"}
            </span>
            <span className="text-xl font-extrabold text-white">
              {formatPrice(totalPrice, currency)}
            </span>
          </div>

          {error && <p className="text-brand-red-light text-sm font-semibold">{error}</p>}

          <button
            type="button"
            onClick={handleContinue}
            disabled={notEnoughSpots}
            className="rounded-full bg-brand-red px-6 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-brand-red/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue — {formatPrice(totalPrice, currency)}
          </button>
        </>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          <button
            type="button"
            onClick={() => setStep("trip")}
            className="text-brand-ocean -mt-1 flex items-center gap-1 self-start text-sm font-semibold hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
            Edit trip
          </button>

          <div className="border-border-soft rounded-xl border bg-white/5 p-3 text-sm">
            <p className="font-bold text-white">{tourName}</p>
            <p className="mt-1 text-white/60">
              {date && format(parseISO(date), "EEEE, MMM d, yyyy")}
              {departureTime ? ` · ${departureTime}` : ""} · {partySize}{" "}
              {partySize === 1 ? "person" : "people"}
            </p>
            <p className="mt-1 font-bold text-white">{formatPrice(totalPrice, currency)}</p>
          </div>

          <label className="flex flex-col gap-1 text-sm font-semibold text-white">
            Full name
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border-border-strong focus:border-brand-ocean rounded-lg border bg-white/5 px-3 py-2 text-base text-white outline-none placeholder:text-white/30"
              placeholder="Jane Doe"
            />
            {fieldErrors.name && (
              <span className="text-brand-red-light text-xs font-semibold">{fieldErrors.name}</span>
            )}
          </label>

          <label className="flex flex-col gap-1 text-sm font-semibold text-white">
            Email
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border-border-strong focus:border-brand-ocean rounded-lg border bg-white/5 px-3 py-2 text-base text-white outline-none placeholder:text-white/30"
              placeholder="jane@example.com"
            />
            {fieldErrors.email && (
              <span className="text-brand-red-light text-xs font-semibold">{fieldErrors.email}</span>
            )}
          </label>

          <label className="flex flex-col gap-1 text-sm font-semibold text-white">
            Phone / WhatsApp
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="border-border-strong focus:border-brand-ocean rounded-lg border bg-white/5 px-3 py-2 text-base text-white outline-none placeholder:text-white/30"
              placeholder="+1 555 123 4567"
            />
            {fieldErrors.phone && (
              <span className="text-brand-red-light text-xs font-semibold">{fieldErrors.phone}</span>
            )}
          </label>

          {error && <p className="text-brand-red-light text-sm font-semibold">{error}</p>}

          {!stripeEnabled && (
            <p className="bg-brand-yellow/10 text-brand-yellow rounded-lg px-3 py-2 text-xs">
              Online payments are being set up. Submitting will reserve your spot and our team will
              follow up to confirm payment.
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-brand-red px-6 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-brand-red/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? "Processing…"
              : stripeEnabled
                ? `Pay ${formatPrice(totalPrice, currency)}`
                : "Reserve Now"}
          </button>

          <p className="text-center text-[11px] text-white/40">
            By booking, you agree to our{" "}
            <Link href="/terms" className="text-white/60 underline hover:text-white">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/cancellation-policy" className="text-white/60 underline hover:text-white">
              Cancellation Policy
            </Link>
            .
          </p>

          <div className="flex items-center justify-center gap-4 text-[11px] text-white/40">
            {stripeEnabled && (
              <span className="flex items-center gap-1">
                <Lock className="h-3 w-3" />
                Secure checkout
              </span>
            )}
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              Instant confirmation
            </span>
          </div>
        </form>
      )}
    </div>
  );

  return (
    <div id="book" className="scroll-mt-24">
      {/* Mobile summary bar — opens the bottom sheet instead of repeating the full form inline. */}
      <div
        className={cn(
          "border-border-soft bg-surface-deep/95 fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.3)] backdrop-blur lg:hidden",
          sheetOpen && "hidden"
        )}
      >
        <div className="min-w-0 shrink">
          <p className="truncate text-base font-extrabold text-white">
            {formatPrice(unitPrice, currency)}
          </p>
          <p className="truncate text-[11px] text-white/50">
            {priceType === "PER_PERSON" ? "per person" : "per boat"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href={`https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent(`Hi! I have a question about ${tourName}.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ask us on WhatsApp"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition hover:scale-105"
          >
            <MessageCircle className="h-4 w-4" fill="currentColor" />
          </a>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="whitespace-nowrap rounded-full bg-brand-red px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-red/90"
          >
            Check availability
          </button>
        </div>
      </div>

      {sheetOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={closeSheet}
          aria-hidden="true"
        />
      )}

      {panel}
    </div>
  );
}
