export type Review = {
  name: string;
  country?: string;
  date: string;
  rating: number; // 1-5
  text: string;
  source: "TripAdvisor" | "Google";
  tourSlug?: string; // omit for a general review shown across all tours
};

// TODO(owner): paste real reviews copied from TripAdvisor/Google here — never invented ones.
// ReviewsStrip simply renders nothing until this has entries.
export const REVIEWS: Review[] = [];
