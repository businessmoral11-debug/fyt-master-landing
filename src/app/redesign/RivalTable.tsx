import { useEffect, useMemo, useRef, useState } from "react";
import imgFytMark from "@/imports/FytLandingPage/c3e1b41ac1a944e4221b3b1465d4e68b855d759f.png";
import { RIVAL_PLANS, type RivalPlan } from "@/app/data/rivalPlans";
import { CM_CODE, CM_OFF, CM_ON } from "@/app/data/cybermonday";

/* FYT 100K 2-Step Prime (MatchTrader) list price; the live promo discount is applied on top. */
const FYT_LIST_100K = 449;
const fytPrice = () => (CM_ON ? Math.round(FYT_LIST_100K * (1 - CM_OFF / 100) * 100) / 100 : FYT_LIST_100K);
const usd = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const pct = (v: number | string) => (typeof v === "number" ? `${v}%` : v);
const norm = (s: string) => s.toLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9]/g, "");

function Dot({ on }: { on: boolean }) {
  return (
    <span className="hidden size-[22px] shrink-0 items-center justify-center rounded-full sm:flex" style={{ background: on ? "linear-gradient(180deg, #4f8cff, #2563eb)" : "#e8ebf2" }}>
      {on ? (
        <svg width="11" height="11" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M11.6662 3.5L5.25017 9.9162L2.3338 6.99975" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      ) : (
        <span className="size-[6px] rounded-full bg-[#9aa3b8]" />
      )}
    </span>
  );
}

function Picker({ value, onChange }: { value: RivalPlan; onChange: (p: RivalPlan) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => {
    const k = norm(q);
    return RIVAL_PLANS.filter((p) => !k || norm(p.name).includes(k) || norm(p.alias || "").includes(k));
  }, [q]);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const off = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => { setQ(""); setOpen((o) => !o); }}
        className="flex w-full items-center justify-between gap-[8px] rounded-[12px] border border-[#dfe5f2] bg-white px-[10px] py-[8px] text-left transition-colors hover:border-[#2563eb] sm:px-[14px] sm:py-[10px]"
      >
        <span className="min-w-0">
          <span className="block truncate text-[12px] font-semibold text-[#111827] sm:text-[15px] lg:text-[16px]">{value.name}</span>
          <span className="hidden truncate text-[11px] font-normal text-[#8b93a7] sm:block">{value.model}</span>
        </span>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}><path d="M4 6l4 4 4-4" stroke="#2563eb" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-[min(300px,82vw)] overflow-hidden rounded-[16px] border border-[#e3e8f3] bg-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)]">
          <div className="border-b border-[#eef1f7] p-[10px]">
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && list[0]) { onChange(list[0]); setOpen(false); } }}
              placeholder="Search a prop firm"
              aria-label="Search a prop firm"
              className="w-full rounded-[10px] bg-[#f4f6fb] px-[12px] py-[9px] text-[14px] text-[#111827] outline-none placeholder:text-[#9aa3b8] focus:ring-2 focus:ring-[#2563eb]/30"
            />
          </div>
          <ul role="listbox" className="max-h-[232px] overflow-auto p-[6px]">
            {list.map((p) => (
              <li key={p.name}>
                <button
                  type="button"
                  role="option"
                  aria-selected={p.name === value.name}
                  onClick={() => { onChange(p); setOpen(false); }}
                  className={`flex w-full items-center justify-between gap-[10px] rounded-[10px] px-[10px] py-[9px] text-left text-[14px] hover:bg-[#f1f5ff] ${p.name === value.name ? "bg-[#eef4ff] font-semibold text-[#1d4ed8]" : "text-[#111827]"}`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="shrink-0 text-[12px] font-normal text-[#8b93a7]">{usd(p.fee)}</span>
                </button>
              </li>
            ))}
            {!list.length && <li className="px-[10px] py-[12px] text-[13px] text-[#8b93a7]">No firm found. Try another name.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export function RivalTable() {
  const [rival, setRival] = useState<RivalPlan>(RIVAL_PLANS[0]);
  const price = fytPrice();
  const save = Math.round((rival.fee - price) * 100) / 100;
  const rows: { k: string; fyt: string; sub?: string; them: string }[] = [
    { k: "$100K challenge price", fyt: usd(price), sub: save > 0 ? `Save ${usd(save)}` : undefined, them: usd(rival.fee) },
    { k: "Free bonus accounts", fyt: CM_ON ? "+2 same size" : "-", them: "-" },
    { k: "Reward split", fyt: "Up to 100%", them: rival.split },
    { k: "Minimum trading days", fyt: "None", them: rival.days },
    { k: "Daily loss limit", fyt: "6%", them: pct(rival.daily) },
    { k: "Max loss", fyt: "10%", them: pct(rival.max) },
    { k: "Phase 1 target", fyt: "10%", them: pct(rival.p1) },
    { k: "Phase 2 target", fyt: "6%", them: pct(rival.p2) },
    { k: "Consistency rule", fyt: "None on Prime", them: "Check firm rules" },
  ];
  const cellPad = "px-[10px] py-[13px] sm:px-[20px] lg:px-[28px] lg:py-[16px]";
  return (
    <div>
      <div className="relative rounded-[26px] bg-white" style={{ border: "1px solid #e6eaf2", boxShadow: "0 50px 100px -60px rgba(30,64,175,0.5)" }}>
        <table className="w-full table-fixed border-collapse" aria-label="FYT compared with another prop firm">
          <colgroup>
            <col className="w-[30%]" />
            <col className="w-[35%]" />
            <col className="w-[35%]" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="rounded-tl-[26px] px-[10px] py-[18px] text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8b93a7] sm:px-[20px] lg:px-[32px] lg:py-[22px] lg:text-[12px]">$100K 2-Step</th>
              <th scope="col" className="px-[10px] py-[18px] text-left sm:px-[20px] lg:px-[28px] lg:py-[22px]" style={{ background: "linear-gradient(180deg, #2563eb, #1d4ed8)" }}>
                <span className="flex items-center gap-[10px]">
                  <span className="hidden size-[30px] items-center justify-center rounded-[9px] bg-[#0b1330] sm:flex">
                    <img src={imgFytMark} alt="" className="h-[18px] w-auto" loading="lazy" decoding="async" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12px] font-semibold text-white sm:text-[15px] lg:text-[17px]">Funding Your Trades</span>
                    <span className="hidden text-[11px] font-normal text-white/75 sm:block">2-Step Prime</span>
                  </span>
                </span>
              </th>
              <th scope="col" className="rounded-tr-[26px] px-[8px] py-[12px] text-left sm:px-[16px] lg:px-[22px]">
                <Picker value={rival} onChange={setRival} />
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.k}>
                <th scope="row" className={`${cellPad} text-left align-middle text-[11px] font-medium leading-[1.35] text-[#0f172a] sm:text-[14px] lg:text-[15px] ${i === rows.length - 1 ? "rounded-bl-[26px]" : ""}`} style={{ borderTop: "1px solid #e6eaf2" }}>{r.k}</th>
                <td className={`${cellPad} align-middle`} style={{ background: i % 2 ? "rgba(37,99,235,0.07)" : "rgba(37,99,235,0.045)", borderTop: "1px solid rgba(37,99,235,0.1)" }}>
                  <span className="flex items-center gap-[8px] sm:gap-[12px]">
                    <Dot on />
                    <span className="min-w-0">
                      <span className={`block font-semibold leading-[1.35] text-[#0b1d4d] ${i === 0 ? "text-[14px] sm:text-[17px] lg:text-[19px]" : "text-[11px] sm:text-[14px] lg:text-[15px]"}`}>{r.fyt}</span>
                      {r.sub && <span className="mt-[3px] inline-block rounded-full bg-[#e7f8ef] px-[8px] py-[2px] text-[10px] font-semibold text-[#15803d] sm:text-[12px]">{r.sub}</span>}
                    </span>
                  </span>
                </td>
                <td className={`${cellPad} align-middle ${i === rows.length - 1 ? "rounded-br-[26px]" : ""}`} style={{ borderTop: "1px solid #e6eaf2" }}>
                  <span className="flex items-center gap-[8px] sm:gap-[12px]">
                    <Dot on={false} />
                    <span className={`leading-[1.35] text-[#6b7280] ${i === 0 ? "text-[14px] font-semibold sm:text-[17px] lg:text-[19px]" : "text-[11px] sm:text-[14px] lg:text-[15px]"}`}>{r.them}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-[14px] text-center text-[12px] leading-[1.6] text-[#8b93a7]">
        FYT price {CM_ON ? `with code ${CM_CODE}, ` : ""}MatchTrader. Other firms: $100K list price before their promo codes and published rules, checked December 2026. Trading is simulated.
      </p>
    </div>
  );
}
