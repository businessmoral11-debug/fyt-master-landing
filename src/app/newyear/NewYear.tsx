import { useEffect, useRef } from "react";
import { NY_CODE, NY_COUNTDOWN_TO } from "@/app/data/newyear";
// Look A (party), picked by Tushar on 1 Jan 2027. The same bar is in public/wp-promo/promo-bar.html.
import barHtml from "./ny27-top-bar.html?raw";
import aboveHtml from "./ny27-above-table.html?raw";

/** Puts a paste-in banner on the page. Its scripts are added as real script tags, because they look for the banner next to them. */
function mount(el: HTMLElement, html: string) {
  (window as unknown as { FYT_NY27_CONFIG?: Record<string, unknown> }).FYT_NY27_CONFIG = {
    couponCode: NY_CODE, endDate: NY_COUNTDOWN_TO, ctaUrl: "#challenge",
  };
  el.innerHTML = html;
  el.querySelectorAll("script").forEach((old) => {
    const s = document.createElement("script");
    s.textContent = old.textContent;
    old.replaceWith(s);
  });
}

/** Top bar. It moves itself to the top of the page; the header below reads its height from --fyt-xmas-h. */
export function NewYearBar() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el || el.dataset.ready) return;
    el.dataset.ready = "1";
    document.documentElement.style.setProperty("--fyt-xmas-h", "var(--fyt-ny27-h, 0px)");
    mount(el, barHtml);
  }, []);
  return <div ref={host} style={{ width: "100%" }} />;
}

/** Banner above the pricing table. */
export function NewYearAboveTable() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el || el.dataset.ready) return;
    el.dataset.ready = "1";
    mount(el, aboveHtml);
  }, []);
  return <div ref={host} style={{ width: "100%", maxWidth: 1040, margin: "0 auto", padding: "22px 14px 0", position: "relative" }} />;
}
