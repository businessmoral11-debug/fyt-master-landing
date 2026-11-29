import { CM_ON } from "@/app/data/cybermonday";


export type PromoItemKind = "code" | "plain" | "crypto" | "live";

export interface PromoItem {
  kind: PromoItemKind;
  label?: string;
  text: string;
  sub?: string;
  code?: string;
}

/** Top-banner benefit lines (deal line is separate so mobile can stack cleanly). */
export const PROMO_BENEFITS: readonly string[] = CM_ON
  ? ["Buy 1 Get 3 Accounts Instantly", "6% Cashback"]
  : ["Buy 4 Get 10 Accounts", "Daily 100K Funded Giveaway"];

/** Deal line shown after benefits on the top banner. */
export const PROMO_DEAL_LINE = CM_ON ? "Cyber Monday: 55% off + 2 Free Accounts" : "Black Friday: 50% off + 1 Free Account";

/** Short deal (no "Dashboard Launch Offer:" label) for the phone banner and floating button. */
export const PROMO_DEAL_SHORT = CM_ON ? "55% off + 2 Free Accounts" : "50% off + 1 Free Account";

/** Offer card next to the pricing table: one big headline plus two short extras. */
export const PROMO_CARD_HEADLINE = CM_ON ? "55% off" : "50% off";
export const PROMO_CARD_EXTRAS: readonly string[] = CM_ON ? ["2 Free Accounts Instantly", "6% Cashback"] : ["1 Free Account Instantly", "Daily 100K Giveaway"];

/** Full banner copy order: deal first, then benefits. */
export const PROMO_BANNER_ITEMS = [PROMO_DEAL_LINE, ...PROMO_BENEFITS];

/** Promo code shown in the top-banner CODE pill (also used at checkout). */
export const PROMO_CODE = CM_ON ? "CYBERMONDAY" : "BLACKFRIDAY";

/** Alternate welcome offer shown on the pricing card (manual code entry). */
export const ALT_PROMO_LABEL = "For new traders";
export const ALT_PROMO_DEAL = "45% off + Instant BOGO";
export const ALT_PROMO_CODE = "WELCOME45";

/** Kept for pricing-panel badge / coupon references. */
export const PROMO_ITEMS: PromoItem[] = [
  CM_ON
    ? { kind: "code", label: "Cyber Monday", text: "55% off + Buy 1 Get 3 Accounts Instantly", code: PROMO_CODE }
    : { kind: "code", label: "Black Friday", text: "50% off + 1 Free Account + Daily 100K Funded Giveaway", code: PROMO_CODE },
];

/** BOGO35 offer (live since 16 Nov 9:45 AM IST, coupon has no end). Front-end countdown: 100 hours from 16 Nov 4:20 PM IST. */
export const PROMO_DEADLINE = "2026-12-01T17:00:00+05:30"; // 10 days from launch (21 Nov 2026)

/** Spots left (not shown while the countdown runs; kept for switching back). Updated by hand from real sales. */
export const PROMO_SPOTS_LEFT = 247;

export interface Countdown {
  days: number;
  hh: string;
  mm: string;
  ss: string;
}

const pad = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

export function formatCountdown(deadlineISO: string, nowMs: number): Countdown {
  const deadlineMs = new Date(deadlineISO).getTime();
  const diff = Math.max(0, deadlineMs - nowMs);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hh: pad(hours), mm: pad(minutes), ss: pad(seconds) };
}

export interface HoursLeft {
  expired: boolean;
  hh: string;
  mm: string;
  ss: string;
}

/** Countdown with days folded into hours (e.g. 51h 16m 05s). */
export function formatHoursLeft(deadlineISO: string, nowMs: number): HoursLeft {
  const diff = Math.max(0, new Date(deadlineISO).getTime() - nowMs);
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { expired: diff === 0, hh: pad(hours), mm: pad(minutes), ss: pad(seconds) };
}
