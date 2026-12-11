import { CM_CODE, CM_OFF } from "@/app/data/cybermonday";

/** One small line above the pricing table: what the Christmas offer is. */
export function ChristmasStrip() {
  const toTable = () => document.getElementById("fyt-bf-picker")?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <div className="mx-auto mb-[18px] flex w-[calc(100%-28px)] max-w-[760px] flex-wrap items-center justify-center gap-x-[18px] gap-y-[8px] rounded-[18px] px-[20px] py-[14px] text-center"
      style={{ background: "linear-gradient(180deg,rgba(21,96,255,.18),rgba(21,96,255,.05))", boxShadow: "inset 0 0 0 1px rgba(233,196,106,.35)" }}
      aria-label={`Christmas offer: ${CM_OFF}% off, buy 1 get 3 accounts instantly`}>
      <span className="text-[12px] font-medium uppercase tracking-[0.18em]" style={{ color: "#e9c46a" }}>Christmas early at FYT</span>
      <span className="text-[20px] font-light text-white">Buy <b className="font-semibold">1</b>, Get <b className="font-semibold">3</b> instantly</span>
      <span className="text-[14px] font-light" style={{ color: "#c7d2e6" }}>{CM_OFF}% off with code <b className="font-semibold" style={{ color: "#f6e2a3" }}>{CM_CODE}</b></span>
      <span className="w-full text-[12px] font-light" style={{ color: "#9aa3b2" }}>25K and above: Buy 1, Get 3. 5K and 10K: Buy 1, Get 2.</span>
      <button type="button" onClick={toTable} className="rounded-full px-[16px] py-[7px] text-[13px] font-medium" style={{ background: "#e9c46a", color: "#1a1405" }}>Choose account</button>
      <div id="fyt-bf-picker" />
    </div>
  );
}
