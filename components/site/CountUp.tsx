"use client";

import { useEffect, useRef, useState } from "react";

export default function CountUp({
  target,
  decimals = 0,
  suffix = "",
  prefix = "",
  duration = 1200,
  className,
}: {
  target: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  // Starts at the real final value — so it's correct with no JS, and on first
  // paint before the animation (if any) kicks in; never a bare "0".
  const [value, setValue] = useState(target);
  const [animating, setAnimating] = useState(false);

  // Trigger once the number is on screen — same hardened visibility check
  // as Reveal, so a fast scroll/anchor jump can't skip it and leave it wrong.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function start() {
      setValue(0);
      setAnimating(true);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          start();
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: "200px 0px 200px 0px" }
    );
    observer.observe(el);

    const rect = el.getBoundingClientRect();
    if (rect.bottom > -200 && rect.top < window.innerHeight + 200) {
      start();
      observer.disconnect();
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!animating) return;
    let raf: number;
    const start = performance.now();

    function tick(now: number) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animating, target, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}
