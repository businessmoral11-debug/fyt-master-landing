import { useEffect, useState } from "react";
import { NY_CODE, NY_COUNTDOWN_TO, NY_OFF, NY_ON } from "@/app/data/newyear";

/**
 * Cyber Monday (code CYBERMONDAY): 55% off everything + Buy 1 Get 3 Instantly (1 purchased + 2 free).
 * Buy 2 / Buy 3 / Buy 4 bundles are not offered while it runs. Applied automatically at checkout.
 * Keeps: 6% cashback, free first payout on demand (purchased accounts), Instant Prime one-time payment.
 * No free drawdown reset.
 *
 * CM_MODE
 *  "off"      nobody sees it
 *  "preview"  only a browser that opened the site once with ?cm=1 (?cm=off turns it off again)
 *  "live"     everyone between CM_START and CM_END (preview browsers see it any time before CM_END)
 */
/**
 * No promo running (Tushar, 1 Jan 2027): no bar, no code in any link, normal prices everywhere.
 * It ends by itself when the New Year offer starts (newyear.ts).
 */
export const NO_PROMO: boolean = !NY_ON;
export const CM_MODE: "off" | "preview" | "live" = "live";
/** XMAS until the New Year offer starts, then the New Year code. */
export const CM_CODE = NY_ON ? NY_CODE : "XMAS";
/** 24-hour flash: 60% off from 25 Dec 2026 1 PM until 26 Dec 2026 1:10 PM (Durg time), then back to 50% by itself. */
export const CM_FLASH = { prevOff: 50, off: 60, end: "2026-12-26T13:10:00+05:30" };
export const CM_FLASH_ON = Date.now() < Date.parse(CM_FLASH.end);
export const CM_OFF = NY_ON ? NY_OFF : CM_FLASH_ON ? CM_FLASH.off : CM_FLASH.prevOff;
/** Live 30 Nov 2026 12:00 PM IST. Extended on demand by 72 hours: now until 4 Dec 2026 1:00 PM IST (2:30 AM New York). */
export const CM_START = "2026-11-30T12:00:00+05:30";
/**
 * XMAS stays active until Tushar asks to end it (29 Dec 2026). This far date only keeps the site from switching
 * to BOGO35 by itself. To end XMAS: set CM_END to the real time here AND FYT_CO_CM_END in the checkout.
 */
export const CM_END = "2027-12-31T23:59:59+05:30";
/** Timer shown to visitors: 1 Jan 2027, 11:00 AM Durg time. At zero only the timer disappears; the offer stays. */
export const CM_COUNTDOWN_TO = NY_ON ? NY_COUNTDOWN_TO : "2027-01-01T11:00:00+05:30";
/** Shown as "Extended on demand" on the bar and the section above the table. */
export const CM_EXTENDED = true;
/** Length used by the drain bar. */
export const CM_HOURS = 72;
/** Daily 100K giveaway during Cyber Monday: not confirmed yet. */
export const CM_GIVEAWAY = false;
/** Landing section layout: "a" centered, "b" two columns. ?cmv=a / ?cmv=b switches it in preview. */
export const CM_LAYOUT_DEFAULT: "a" | "b" = "a";

export const CM_TIERS = [{ buy: 1, off: CM_OFF, get: 3 }];
/** 25K and above: 2 bonus accounts (Buy 1 Get 3). 5K and 10K: 1 bonus account (Buy 1 Get 2). */
export const CM_BIG_FROM = 25000;
export function cmGetFor(size: number): number { return size > 0 && size < CM_BIG_FROM ? 2 : 3; }
/** Bundle for an account size: during Cyber Monday small sizes get one bonus account less. */
export function sizeTier<T extends { buy: number; get: number }>(t: T, size: number): T {
  return CM_ON ? { ...t, get: t.buy + (cmGetFor(size) - 1) } : t;
}

const PREVIEW_KEY = "fyt_cm_preview";

function readPreview(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("cm") === "1") window.localStorage.setItem(PREVIEW_KEY, "1");
    if (sp.get("cm") === "off") window.localStorage.removeItem(PREVIEW_KEY);
    const v = sp.get("cmv");
    if (v === "a" || v === "b") window.localStorage.setItem("fyt_cm_layout", v);
    return window.localStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return new URLSearchParams(window.location.search).get("cm") === "1";
  }
}

function computeOn(): boolean {
  if (NO_PROMO || CM_MODE === "off" || typeof window === "undefined") return false;
  const now = Date.now();
  const end = new Date(CM_END).getTime();
  if (now >= end) return false;
  if (NY_ON || readPreview()) return true;
  return CM_MODE === "live" && now >= new Date(CM_START).getTime();
}

/** Decided once per page load (prices, codes and links read it while the page is built). */
export const CM_ON: boolean = computeOn();

export function cmLayout(): "a" | "b" {
  try {
    const v = window.localStorage.getItem("fyt_cm_layout");
    if (v === "a" || v === "b") return v;
  } catch { /* storage blocked */ }
  return CM_LAYOUT_DEFAULT;
}

export interface CmClock { on: boolean; left: number; hh: string; mm: string; ss: string; share: number }

/** Live countdown to CM_END. */
export function useCm(): CmClock {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!CM_ON) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = CM_ON ? Math.max(0, new Date(CM_END).getTime() - now) : 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    on: left > 0,
    left,
    hh: pad(Math.floor(left / 3600e3)),
    mm: pad(Math.floor(left / 60e3) % 60),
    ss: pad(Math.floor(left / 1e3) % 60),
    share: Math.min(1, left / (CM_HOURS * 3600e3)),
  };
}
