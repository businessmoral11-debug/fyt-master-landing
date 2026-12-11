import { useState } from "react";
import { CM_CODE, CM_OFF } from "@/app/data/cybermonday";

/** One small, clean line above the pricing table: what the Christmas offer is. */
export function ChristmasStrip() {
  const [copied, setCopied] = useState(false);
  const copy = () => { try { void navigator.clipboard.writeText(CM_CODE); } catch { /* ignore */ } setCopied(true); window.setTimeout(() => setCopied(false), 1600); };
  return (
    <div className="mx-auto mb-[18px] w-[calc(100%-28px)] max-w-[700px] overflow-hidden rounded-[20px] px-[18px] py-[12px]"
      style={{ background: "linear-gradient(120deg,rgba(21,96,255,.22),rgba(8,14,32,.9) 55%,rgba(233,196,106,.14))", boxShadow: "inset 0 0 0 1px rgba(233,196,106,.38), 0 18px 50px -28px rgba(21,96,255,.7)" }}
      aria-label={`Christmas offer: ${CM_OFF}% off, buy 1 get 3 accounts instantly`}>
      <div className="flex flex-col items-center justify-between gap-[8px] sm:flex-row sm:gap-[16px]">
        <span className="text-[11px] font-medium uppercase tracking-[0.2em]" style={{ color: "#e9c46a" }}>&#10052; Christmas early at FYT</span>
        <span className="text-[19px] font-light leading-none text-white">Buy <b className="font-semibold">1</b>, Get <b className="font-semibold">3</b> instantly</span>
        <button type="button" onClick={copy} className="flex items-center gap-[8px] rounded-full px-[12px] py-[6px] text-[12px]" style={{ border: "1px dashed rgba(233,196,106,.7)", background: "rgba(233,196,106,.08)", color: "#c7d2e6" }}>
          {CM_OFF}% off <b className="font-semibold tracking-[0.1em]" style={{ color: "#f6e2a3" }}>{CM_CODE}</b>
          <span className="text-[10px]" style={{ color: "#e9c46a" }}>{copied ? "Copied" : "Tap to copy"}</span>
        </button>
      </div>
      <div className="mt-[8px] text-center text-[11px] font-light" style={{ color: "#8e98b0" }}>25K and above: Buy 1, Get 3 &middot; 5K and 10K: Buy 1, Get 2</div>
    </div>
  );
}
