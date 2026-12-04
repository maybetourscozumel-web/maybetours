"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BUSINESS } from "@/lib/business";
import { useCurrency } from "@/lib/hooks/useCurrency";
import type { Currency } from "@/lib/currency";

const NAV_LINKS = [
  { href: "/tours", label: "Tours" },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact" },
];

function CurrencySwitcher({ className = "" }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();
  const options: Currency[] = ["USD", "MXN"];
  return (
    <div
      className={`border-border-strong flex items-center rounded-full border bg-white/5 p-0.5 text-xs font-bold ${className}`}
      role="group"
      aria-label="Display currency"
    >
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => setCurrency(opt)}
          aria-pressed={currency === opt}
          className={`rounded-full px-2.5 py-1 transition ${
            currency === opt ? "bg-brand-yellow text-brand-navy" : "text-white/60 hover:text-white"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="border-border-soft bg-background/95 sticky top-0 z-50 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2 sm:px-6">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <Image
            src="/brand/favicon.png"
            alt="May-Be Tours Cozumel"
            width={56}
            height={56}
            className="h-10 w-10 shrink-0 rounded-full object-cover sm:h-14 sm:w-14"
            priority
          />
          <span className="flex flex-col leading-tight">
            <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
              MAY-BE TOURS
            </span>
            <span className="text-brand-yellow text-xs font-medium">Snorkeling · Cozumel</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-brand-yellow text-sm font-semibold text-white/80 transition"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <CurrencySwitcher />
          <a
            href={`https://wa.me/${BUSINESS.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-yellow text-sm font-semibold hover:text-white"
          >
            {BUSINESS.whatsappDisplay}
          </a>
          <Link
            href="/tours"
            className="rounded-full bg-brand-red px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-red/90"
          >
            Book a Tour
          </Link>
        </div>

        <button
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          <span className="relative block h-4 w-6">
            <span
              className={`absolute left-0 top-0 block h-0.5 w-6 bg-white transition ${open ? "translate-y-[7px] rotate-45" : ""}`}
            />
            <span
              className={`absolute left-0 top-[7px] block h-0.5 w-6 bg-white transition ${open ? "opacity-0" : ""}`}
            />
            <span
              className={`absolute left-0 top-[14px] block h-0.5 w-6 bg-white transition ${open ? "-translate-y-[7px] -rotate-45" : ""}`}
            />
          </span>
        </button>
      </div>

      {open && (
        <div className="border-border-soft bg-background border-t px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-4">
            <CurrencySwitcher className="self-start" />
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-base font-semibold text-white"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <a
              href={`https://wa.me/${BUSINESS.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-yellow text-base font-semibold"
            >
              WhatsApp {BUSINESS.whatsappDisplay}
            </a>
            <Link
              href="/tours"
              className="rounded-full bg-brand-red px-5 py-3 text-center text-base font-bold text-white"
              onClick={() => setOpen(false)}
            >
              Book a Tour
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
