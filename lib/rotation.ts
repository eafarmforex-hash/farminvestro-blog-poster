// All locales the main site supports (src/i18n/routing.ts), rotated for backlinks.
export const LANGS = ["th", "en", "lo", "vi", "id", "tl", "tr", "ar", "zh"] as const;

// Topic slugs rotated per post. Mix of fund-specific and broad investing
// education, so the blog reads as a genuine finance resource (less spammy)
// rather than one repeated sales theme.
export const TOPICS = [
  // fund-specific
  "what-is-diversified-ea-fund",
  "usdt-custody-safety",
  "forex-ea-risk-management",
  "monthly-performance-reporting",
  "drawdown-control",
  "copy-trading-vs-fund",
  "why-diversify-strategies",
  "automated-trading-basics",
  // general investing education
  "risk-management-for-beginners",
  "dollar-cost-averaging-explained",
  "understanding-stablecoins-usdt",
  "compounding-and-long-term-growth",
  "position-sizing-basics",
  "emotional-discipline-in-investing",
  "diversification-across-asset-classes",
  "how-to-read-fund-performance-reports",
  "liquidity-and-withdrawal-planning",
  "common-investing-mistakes-to-avoid",
  "passive-vs-active-investing",
  "setting-realistic-return-expectations",
] as const;

// Mon/Wed/Fri -> post slot 0/1/2 (UTC weekday).
const SLOT: Record<number, number> = { 1: 0, 3: 1, 5: 2 };
const DAY_MS = 86_400_000;
// A known Monday (2024-01-01 UTC) as the rotation epoch.
const BASE_MON = Math.floor(Date.UTC(2024, 0, 1) / DAY_MS);

export function pickSlot(
  date: Date,
): { lang: string; topic: string; postIndex: number } | null {
  const slot = SLOT[date.getUTCDay()];
  if (slot === undefined) return null;
  const epochDay = Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / DAY_MS,
  );
  const weekIndex = Math.floor((epochDay - BASE_MON) / 7);
  const postIndex = weekIndex * 3 + slot;
  return {
    lang: LANGS[postIndex % LANGS.length],
    topic: TOPICS[postIndex % TOPICS.length],
    postIndex,
  };
}
