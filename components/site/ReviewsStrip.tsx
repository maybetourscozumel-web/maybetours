import { Star } from "lucide-react";
import { REVIEWS, type Review } from "@/data/reviews";
import { BUSINESS } from "@/lib/business";

/** Shows up to 3 reviews (tour-specific first, falling back to general ones). Renders nothing until REVIEWS has entries. */
export default function ReviewsStrip({ tourSlug }: { tourSlug?: string }) {
  const specific = tourSlug ? REVIEWS.filter((r) => r.tourSlug === tourSlug) : [];
  const general = REVIEWS.filter((r) => !r.tourSlug);
  const reviews = [...specific, ...general].slice(0, 3);
  if (reviews.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      {reviews.map((review, i) => (
        <ReviewCard key={i} review={review} />
      ))}
      <a
        href={BUSINESS.socials.tripadvisor}
        target="_blank"
        rel="noopener noreferrer"
        className="text-brand-ocean text-sm font-semibold hover:text-white"
      >
        Read all reviews on TripAdvisor →
      </a>
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="border-border-soft bg-surface rounded-xl border p-4">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={
              i < review.rating
                ? "fill-brand-yellow text-brand-yellow h-3.5 w-3.5"
                : "h-3.5 w-3.5 text-white/20"
            }
          />
        ))}
      </div>
      <p className="mt-2 text-sm text-white/80">&ldquo;{review.text}&rdquo;</p>
      <p className="mt-2 text-xs text-white/50">
        {review.name}
        {review.country ? `, ${review.country}` : ""} · {review.source}
      </p>
    </div>
  );
}
