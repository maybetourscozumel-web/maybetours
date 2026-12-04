"use client";

import { useState } from "react";
import { X, Mail, MessageCircle, Loader2, Check } from "lucide-react";
import { formatDate, formatMXN, cn } from "@/lib/utils";
import { formatPrice, isCurrency, tourTotalPrice } from "@/lib/currency";

const MARINA_MAPS_LINK = "https://maps.app.goo.gl/VbeEBJxoXXLdxRJr8";

export type BookingDetail = {
  id: string;
  date: string;
  partySize: number;
  customerName: string;
  email: string;
  phone: string;
  totalPriceMXN: number;
  currency: string;
  status: string;
  paymentStatus: string;
  source: string;
  notes: string | null;
  departureTime: string | null;
  arrivalMethod: string | null;
  arrivalDetails: string | null;
  allAboardTime: string | null;
  tour: {
    name: string;
    slug: string;
    departureTimes: string;
    meetingPoint: string;
    priceMXN: number;
    priceType: string;
  };
};

const STATUS_OPTIONS = ["PENDING_PAYMENT", "CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"];
const PAYMENT_LABELS: Record<string, string> = {
  UNPAID: "Unpaid",
  PAID_ONLINE: "Paid online",
  PAID_MANUAL: "Paid manually",
  REFUNDED: "Refunded",
};
const ARRIVAL_LABELS: Record<string, string> = {
  FERRY: "Ferry (Playa del Carmen/Cancún)",
  CRUISE: "Cruise ship",
  HOTEL: "Staying in Cozumel (hotel)",
  OTHER: "Other",
};

function buildReminderMessage(b: BookingDetail): string {
  const firstName = b.customerName.trim().split(/\s+/)[0] || b.customerName;
  const when = b.departureTime ? `${formatDate(b.date)} a las ${b.departureTime}` : formatDate(b.date);
  return [
    `Hola ${firstName}! \u{1F44B} Somos May-Be Tours Cozumel, una empresa familiar.`,
    "",
    `Te escribimos para confirmar tu paseo "${b.tour.name}" el ${when}.`,
    "",
    `Por favor llega unos 30 minutos antes de tu salida a la Marina Cozumel ASIPONA:`,
    MARINA_MAPS_LINK,
    "",
    `\u{1F30A} ¡Nos vemos pronto!`,
  ].join("\n");
}

function phoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export default function BookingDetailModal({
  booking,
  onClose,
  onStatusChange,
}: {
  booking: BookingDetail;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
}) {
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminderText, setReminderText] = useState(() => buildReminderMessage(booking));

  async function resendConfirmation() {
    setResendState("sending");
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}/resend-confirmation`, {
        method: "POST",
      });
      setResendState(res.ok ? "sent" : "error");
    } catch {
      setResendState("error");
    }
  }

  const digits = phoneDigits(booking.phone);
  const whatsappHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(reminderText)}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="border-border-soft bg-surface w-full max-w-lg rounded-2xl border p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-brand-yellow text-xs font-bold uppercase tracking-wide">
              {booking.tour.name}
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-white">{booking.customerName}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <Field label="Date">{formatDate(booking.date)}</Field>
          <Field label="Departure time">{booking.departureTime ?? "Not set"}</Field>
          <Field label="Party size">
            {booking.partySize} {booking.partySize === 1 ? "person" : "people"}
          </Field>
          <Field label="Total">
            {formatMXN(booking.totalPriceMXN)}
            {isCurrency(booking.currency) && booking.currency === "USD" && (
              <span className="ml-1.5 text-xs font-normal text-white/40">
                (charged {formatPrice(tourTotalPrice(booking.tour, booking.partySize, "USD"), "USD")})
              </span>
            )}
          </Field>
          <Field label="Email">
            <a href={`mailto:${booking.email}`} className="hover:text-white">
              {booking.email}
            </a>
          </Field>
          <Field label="Phone">
            <a href={`tel:${booking.phone}`} className="hover:text-white">
              {booking.phone}
            </a>
          </Field>
          <Field label="Payment status">{PAYMENT_LABELS[booking.paymentStatus] ?? booking.paymentStatus}</Field>
          <Field label="Source">{booking.source}</Field>
          <Field label="Arriving by">
            {booking.arrivalMethod ? ARRIVAL_LABELS[booking.arrivalMethod] ?? booking.arrivalMethod : "Not provided"}
          </Field>
          {booking.arrivalDetails && <Field label="Arrival details">{booking.arrivalDetails}</Field>}
          {booking.allAboardTime && <Field label="All-aboard time">{booking.allAboardTime}</Field>}
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/40">
            Status
          </label>
          <select
            value={booking.status}
            onChange={(e) => onStatusChange(booking.id, e.target.value)}
            className="border-border-strong w-full rounded-lg border bg-white/5 px-3 py-2 text-sm text-white"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {booking.notes && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/40">Notes</p>
            <p className="mt-1 text-sm text-white/70">{booking.notes}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={resendConfirmation}
            disabled={resendState === "sending"}
            className={cn(
              "border-border-strong flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/5",
              resendState === "sending" && "cursor-not-allowed opacity-60"
            )}
          >
            {resendState === "sending" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : resendState === "sent" ? (
              <Check className="text-brand-ocean h-4 w-4" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
            {resendState === "sent" ? "Confirmation resent" : "Reenviar confirmación"}
          </button>

          <button
            type="button"
            onClick={() => setReminderOpen((o) => !o)}
            className="border-border-strong flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/5"
          >
            <MessageCircle className="h-4 w-4 text-[#25D366]" />
            Enviar recordatorio
          </button>
        </div>

        {resendState === "error" && (
          <p className="text-brand-red-light mt-2 text-xs font-semibold">
            Couldn&apos;t resend the email. Check that Resend is configured and try again.
          </p>
        )}

        {reminderOpen && (
          <div className="mt-4 rounded-xl bg-white/5 p-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-white/40">
              Mensaje personal (editable antes de enviar)
            </label>
            <textarea
              value={reminderText}
              onChange={(e) => setReminderText(e.target.value)}
              rows={7}
              className="border-border-strong w-full rounded-lg border bg-white/5 px-3 py-2 text-sm text-white outline-none"
            />
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-95"
              >
                <MessageCircle className="h-4 w-4" />
                Abrir en WhatsApp
              </a>
            ) : (
              <p className="text-brand-red-light mt-2 text-xs font-semibold">
                This booking has no usable phone number.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-white/40">{label}</p>
      <p className="mt-0.5 font-medium text-white">{children}</p>
    </div>
  );
}
