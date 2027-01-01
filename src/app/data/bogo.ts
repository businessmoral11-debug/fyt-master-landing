import { CM_END, CM_ON, NO_PROMO } from "@/app/data/cybermonday";

/**
 * BOGO35 (back after Cyber Monday): 35% off + Buy 1 Get 1 (1 free same-size bonus account)
 * + free drawdown reset + first payout on demand. Applied automatically at checkout.
 * Starts by itself the moment Cyber Monday ends (4 Dec 2026, 1:00 PM IST). No end date.
 * Preview before then: open the site once with ?bogo=1 (?bogo=off turns it off again).
 */
export const BOGO_CODE = "BOGO35";
export const BOGO_OFF = 35;
export const BOGO_START = CM_END;
/** Countdown shown on the bar. Extended by 48 hours on 7 Dec, then 24 hours more on 10 Dec: now 11 Dec 2026, 6:00 PM IST. */
export const BOGO_COUNTDOWN_TO = "2026-12-11T18:00:00+05:30";

function readPreview(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("bogo") === "1") window.localStorage.setItem("fyt_bogo_preview", "1");
    if (sp.get("bogo") === "off") window.localStorage.removeItem("fyt_bogo_preview");
    return window.localStorage.getItem("fyt_bogo_preview") === "1";
  } catch {
    return new URLSearchParams(window.location.search).get("bogo") === "1";
  }
}

function computeOn(): boolean {
  if (NO_PROMO) return false;
  if (typeof window === "undefined") return false;
  if (Date.now() >= new Date(BOGO_START).getTime()) return true;
  return readPreview();
}

/** Decided once per page load. Cyber Monday always wins while it runs (except in a ?bogo=1 preview). */
export const BOGO_ON: boolean = computeOn() && (!CM_ON || readPreview());

/** Pages open when Cyber Monday ends reload once, so they switch to BOGO35 by themselves. */
if (typeof window !== "undefined" && CM_ON && !BOGO_ON) {
  const ms = new Date(BOGO_START).getTime() - Date.now() + 1500;
  if (ms > 0 && ms < 2 ** 31 - 1) {
    window.setTimeout(() => {
      if (!document.hidden) window.location.reload();
      else document.addEventListener("visibilitychange", () => window.location.reload(), { once: true });
    }, ms);
  }
}
