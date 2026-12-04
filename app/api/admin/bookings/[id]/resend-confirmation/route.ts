import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendBookingConfirmationEmail } from "@/lib/email";
import { formatDate } from "@/lib/utils";
import { formatTourTotal, isCurrency } from "@/lib/currency";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const booking = await prisma.booking.findUnique({ where: { id }, include: { tour: true } });
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const currency = isCurrency(booking.currency) ? booking.currency : "MXN";

  await sendBookingConfirmationEmail({
    to: booking.email,
    customerName: booking.customerName,
    tourName: booking.tour.name,
    date: formatDate(booking.date),
    partySize: booking.partySize,
    totalDisplay: formatTourTotal(booking.tour, booking.partySize, currency),
    bookingId: booking.id,
    departureTime: booking.departureTime ?? undefined,
  });

  return NextResponse.json({ ok: true });
}
