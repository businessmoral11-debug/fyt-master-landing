import { useState } from "react";
import { STEP_PLANS, STEP_SIZES, PLATFORM_OPTIONS, getEntry, checkoutUrl, refundLine, planFlag, type StepId, type PlanId, type PlatformId, type PricingEntry } from "@/app/data/pricing";
import { CM_CODE, CM_OFF, cmGetFor } from "@/app/data/cybermonday";
import { ChristmasStrip } from "./ChristmasStrip";

const money = (n: number) => "$" + (n % 1 ? n.toFixed(2) : String(n));
const MODES: { id: StepId; name: string; sub: string }[] = [
  { id: "1-Step", name: "One-Step", sub: "One phase" },
  { id: "2-Step", name: "Two-Step", sub: "Two phases" },
  { id: "Instant", name: "Instant", sub: "No evaluation" },
];

const CSS = `
.xp{background:#fff;color:#05070d;position:relative;overflow:clip}
.xp-lights{position:absolute;left:0;right:0;top:0;height:12px;opacity:.9;background:radial-gradient(circle,#e0a92a 0 2.3px,transparent 2.7px) 0 4px/26px 12px repeat-x,radial-gradient(circle,#d8453a 0 2.3px,transparent 2.7px) 13px 7px/26px 12px repeat-x,radial-gradient(circle,#2f7be8 0 2.3px,transparent 2.7px) 6px 4px/52px 12px repeat-x}
.xp-in{max-width:620px;margin:0 auto;padding:40px 14px 48px}
.xp h2{text-align:center;font-size:clamp(28px,4.6vw,42px);font-weight:600;letter-spacing:-.02em;margin:0 0 6px}
.xp-sub{text-align:center;color:#4a5265;font-size:13px;margin-bottom:16px}
.xp-mode{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:520px;margin:0 auto 12px;padding:6px;border-radius:20px;background:#F2F4F8;border:1px solid #DFE3EA}
.xp-mode button{appearance:none;border:0;background:transparent;border-radius:15px;padding:11px 6px;cursor:pointer;font-family:inherit;display:flex;flex-direction:column;align-items:center;gap:3px;color:#4a5265}
.xp-mode b{font-size:14px;font-weight:600;color:#05070d}.xp-mode span{font-size:11px}
.xp-mode button[aria-pressed=true]{background:linear-gradient(90deg,#0b52f0,#4f93fe);box-shadow:0 12px 26px -12px rgba(21,96,255,.8)}
.xp-mode button[aria-pressed=true] b,.xp-mode button[aria-pressed=true] span{color:#fff}
.xp-sizes{display:grid;gap:6px;max-width:560px;margin:0 auto;padding:6px;border-radius:16px;background:#F2F4F8;border:1px solid #DFE3EA}
.xp-sizes button{height:46px;border:0;border-radius:11px;background:none;color:#4a5265;font:700 14px inherit;font-family:inherit;cursor:pointer}
.xp-sizes button[aria-pressed=true]{background:#05070d;color:#fff}
.xp-row{display:flex;justify-content:center;gap:8px;margin-top:10px;flex-wrap:wrap}.xp-seg{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:#F2F4F8;border:1px solid #DFE3EA}.xp-seg button{height:34px;padding:0 14px;border:0;border-radius:999px;background:none;color:#4a5265;font:600 13px inherit;font-family:inherit;cursor:pointer}.xp-seg button[aria-pressed=true]{background:#05070d;color:#fff}
.xp-plat i{font-style:normal;font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#4a5265;margin-right:4px}
.xp-plat button{height:38px;padding:0 16px;border-radius:999px;border:1px solid #DFE3EA;background:#fff;color:#4a5265;font:600 13px inherit;font-family:inherit;cursor:pointer}
.xp-plat button[aria-pressed=true]{background:#05070d;border-color:#05070d;color:#fff}
.xp-grid{margin-top:16px}
.xp-card{position:relative;border-radius:24px;padding:22px 22px 20px;background:#fff;border:1px solid #DFE3EA;display:flex;flex-direction:column}
.xp-hot{border-color:#4F93FE;box-shadow:0 0 0 1px #4F93FE,0 40px 80px -40px rgba(21,96,255,.75);background:linear-gradient(180deg,#EAF2FF,#fff 55%)}
.xp-k{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#4F93FE}
.xp-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.xp-h{font-size:12.5px;color:#4a5265;text-align:right}
.xp-pr{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-top:10px}.xp-big{font-size:clamp(40px,6vw,50px);font-weight:800;letter-spacing:-.04em;line-height:1;white-space:nowrap}
.xp-big small{font-size:14px;font-weight:500;letter-spacing:0;color:#4a5265;margin-left:6px}
.xp-was{margin-bottom:4px;display:flex;align-items:center;gap:10px;font-size:14px;color:#8A93A3}
.xp-was s{color:#8A93A3}
.xp-off{font-style:normal;font-size:12px;font-weight:700;letter-spacing:.04em;color:#7a5200;background:linear-gradient(180deg,#FFF3C9,#FFD98A);border:1px solid #F2B440;border-radius:999px;padding:5px 11px}
.xp-card ul{list-style:none;margin:16px 0 18px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;font-size:13.5px;line-height:1.45;color:#4a5265}
.xp-card li{padding-left:26px;position:relative}
.xp-card li::before{content:"";position:absolute;left:0;top:3px;width:16px;height:16px;border-radius:50%;background:#4F93FE;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' d='M8 0a8 8 0 100 16A8 8 0 008 0zm3.9 5.9L7 11.1 4.1 8.3l1-1L7 9.1l3.9-4.2z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' d='M8 0a8 8 0 100 16A8 8 0 008 0zm3.9 5.9L7 11.1 4.1 8.3l1-1L7 9.1l3.9-4.2z'/%3E%3C/svg%3E") center/contain no-repeat}
.xp-card li b{color:#05070d;font-weight:600}
.xp-card li.xp-gift{color:#7a5200}.xp-card li.xp-gift::before{background:#e0a92a}
.xp-go{margin-top:auto;display:flex;align-items:center;justify-content:center;height:54px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;transition:transform .18s}
.xp-go:hover{transform:translateY(-2px)}
.xp-hot .xp-go{background:linear-gradient(180deg,#ffe9a8,#e9c46a);color:#1a1405;box-shadow:0 16px 40px -14px rgba(233,196,106,.95)}
.xp-card:not(.xp-hot) .xp-go{border:1.5px solid #05070d;color:#05070d}
.xp-foot{margin-top:18px;text-align:center;font-size:13px;color:#4a5265}
@media(max-width:720px){.xp-sizes{grid-template-columns:repeat(3,1fr)!important}.xp-sizes button{height:40px}.xp-card ul{grid-template-columns:1fr}.xp-mode button{padding:9px 4px}.xp-row{flex-wrap:nowrap;gap:6px}.xp-seg button{padding:0 10px;font-size:12.5px;height:32px}}
`;

function bullets(step: StepId, plan: PlanId, e: PricingEntry, get: number): { t: React.ReactNode; gift?: boolean }[] {
  const out: { t: React.ReactNode; gift?: boolean }[] = [{ t: <><b>Buy 1, Get {get}</b> accounts instantly</>, gift: true }];
  if (step === "Instant") out.push({ t: <><b>No evaluation</b>, trade funded straight away</> });
  else out.push({ t: <>Phase 1 target <b>{e.p1}</b>{step === "2-Step" && e.p2 ? <>, phase 2 <b>{e.p2}</b></> : null}</> });
  out.push({ t: <>Max drawdown <b>{e.maxOverall}</b>{e.maxDaily && e.maxDaily !== "N/A" ? <>, daily <b>{e.maxDaily}</b></> : null}</> });
  out.push({ t: <>Profit split <b>{e.split}</b></> });
  if (planFlag(plan)) out.push({ t: <><b>No consistency rule</b></> });
  return out;
}

/** Christmas pricing table (test), in the same style as the FYT 7 landing page table. */
export function XmasPricing() {
  const [step, setStep] = useState<StepId>("1-Step");
  const [size, setSize] = useState(50000);
  const [platform, setPlatform] = useState<PlatformId>("match-trader");
  const [plan, setPlan] = useState<PlanId>("classic");
  const sizes = STEP_SIZES[step];
  const sz = sizes.includes(size) ? size : sizes[sizes.length > 3 ? 3 : 0];
  const get = cmGetFor(sz);
  const plans = STEP_PLANS[step];
  const planId = plans.some((p) => p.id === plan) ? plan : plans[0].id;
  return (
    <section id="challenge" className="xp w-full shrink-0 scroll-mt-[150px]">
      <style>{CSS}</style>
      <div aria-hidden="true" className="xp-lights" />
      <div className="xp-in">
        <ChristmasStrip />
        <h2>Pick your size.</h2>
        <p className="xp-sub">Christmas price shown. Buy 1, Get {get} accounts instantly.</p>
        <div className="xp-mode" role="group" aria-label="Model">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={step === m.id} onClick={() => setStep(m.id)}><b>{m.name}</b><span>{m.sub}</span></button>
          ))}
        </div>
        <div className="xp-sizes" role="group" aria-label="Account size" style={{ gridTemplateColumns: `repeat(${sizes.length},1fr)` }}>
          {sizes.map((s) => (
            <button key={s} type="button" aria-pressed={sz === s} onClick={() => setSize(s)}>{s / 1000}K</button>
          ))}
        </div>
        <div className="xp-row">
          <div className="xp-seg" role="group" aria-label="Plan">
            {plans.map((p) => <button key={p.id} type="button" aria-pressed={planId === p.id} onClick={() => setPlan(p.id)}>{p.label}</button>)}
          </div>
          <div className="xp-seg" role="group" aria-label="Platform">
            {PLATFORM_OPTIONS.map((p) => <button key={p.id} type="button" aria-pressed={platform === p.id} onClick={() => setPlatform(p.id)}>{p.label}</button>)}
          </div>
        </div>
        <div className="xp-grid">
          {(() => {
            const pl = plans.find((x) => x.id === planId)!;
            const e = getEntry(step, pl.id, platform, sz);
            if (!e) return null;
            return (
              <div className="xp-card xp-hot">
                <div className="xp-top"><div className="xp-k">{pl.label}</div><div className="xp-h">{refundLine(pl.id)}</div></div>
                <div className="xp-pr"><div className="xp-big">{money(e.priceNew)}<small>today</small></div><div className="xp-was"><s>{money(e.priceOld)}</s><em className="xp-off">{CM_OFF}% off</em></div></div>
                <ul>{bullets(step, pl.id, e, get).map((b, k) => <li key={k} className={b.gift ? "xp-gift" : undefined}>{b.t}</li>)}</ul>
                <a className="xp-go" href={checkoutUrl(e.productId)}>Claim {sz / 1000}K for {money(e.priceNew)}</a>
              </div>
            );
          })()}
        </div>
        <p className="xp-foot">Code {CM_CODE} is applied at checkout. First 250 spots, then 40% off.</p>
      </div>
    </section>
  );
}
