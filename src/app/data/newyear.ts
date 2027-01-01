/**
 * New Year 2027: 60% off + Buy 1 Get 3 instantly (5K and 10K: Buy 1 Get 2).
 * Same engine as the Christmas offer (cybermonday.ts); this file only holds what is different.
 *
 * NY_MODE
 *  "off"      nobody sees it, the Christmas offer (XMAS, 50%) stays
 *  "preview"  only a browser that opened the site once with ?ny=1 (?ny=off turns it off again)
 *  "live"     everyone from NY_START on (preview browsers see it earlier)
 */
export const NY_MODE: "off" | "preview" | "live" = "live";
/** The code is written only here for the whole landing page. */
export const NY_CODE = "NEWYEAR";
export const NY_OFF = 60;
/** 1 Jan 2027, 12:30 PM Durg time. A page opened before this keeps Christmas until it is reloaded. */
export const NY_START = "2027-01-01T12:30:00+05:30";
/** Timer only: at zero the timer disappears, the offer and the code stay. To extend, move this date. */
export const NY_COUNTDOWN_TO = "2027-01-02T12:30:00+05:30";

function computeOn(): boolean {
  if (NY_MODE === "off" || typeof window === "undefined") return false;
  let preview = false;
  try {
    const v = new URLSearchParams(window.location.search).get("ny");
    if (v === "1") window.localStorage.setItem("fyt_ny_preview", "1");
    if (v === "off") window.localStorage.removeItem("fyt_ny_preview");
    preview = window.localStorage.getItem("fyt_ny_preview") === "1";
  } catch { /* storage blocked */ }
  return preview || (NY_MODE === "live" && Date.now() >= Date.parse(NY_START));
}

/** Decided once per page load. */
export const NY_ON: boolean = computeOn();
