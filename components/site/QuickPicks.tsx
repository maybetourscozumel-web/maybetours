import Link from "next/link";
import { Zap, Waves, Users, ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

const PICKS: { icon: LucideIcon; title: string; body: string; href: string }[] = [
  {
    icon: Zap,
    title: "Short on time? 20–30 min rides",
    body: "Jet ski or banana boat — back on the pier before your group even misses you.",
    href: "/tours?category=watersport",
  },
  {
    icon: Waves,
    title: "Classic reef snorkel",
    body: "Palancar, Colombia & El Cielo in one trip — our most-booked tour.",
    href: "/tours/cozumel-snorkeling-palancar-colombia-el-cielo",
  },
  {
    icon: Users,
    title: "Private boat for my group",
    body: "Your own captain and guide, no strangers, timed around your day.",
    href: "/tours?category=private",
  },
];

export default function QuickPicks() {
  return (
    <section className="bg-surface-deep py-16 text-white">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="text-center">
          <span className="text-sm font-bold uppercase tracking-wide text-brand-yellow">
            Not sure where to start?
          </span>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Three quick ways in
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {PICKS.map((pick) => (
            <Link
              key={pick.title}
              href={pick.href}
              className="group flex flex-col gap-3 rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 transition hover:bg-white/10 hover:ring-brand-yellow/50"
            >
              <div className="bg-brand-yellow/15 flex h-11 w-11 items-center justify-center rounded-full">
                <pick.icon className="text-brand-yellow h-5 w-5" />
              </div>
              <h3 className="font-bold text-white">{pick.title}</h3>
              <p className="text-sm text-white/60">{pick.body}</p>
              <span className="text-brand-ocean mt-auto flex items-center gap-1 text-sm font-semibold">
                View tours
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
