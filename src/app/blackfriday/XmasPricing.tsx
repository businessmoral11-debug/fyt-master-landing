import { useState } from "react";
import { STEP_PLANS, STEP_SIZES, PLATFORM_OPTIONS, getEntry, checkoutUrl, refundLine, planFlag, type StepId, type PlanId, type PlatformId, type PricingEntry } from "@/app/data/pricing";
import { CM_CODE, CM_OFF, cmGetFor } from "@/app/data/cybermonday";

const money = (n: number) => "$" + (n % 1 ? n.toFixed(2) : String(n));
const MODES: { id: StepId; name: string; sub: string }[] = [
  { id: "1-Step", name: "One-Step", sub: "One phase" },
  { id: "2-Step", name: "Two-Step", sub: "Two phases" },
  { id: "Instant", name: "Instant", sub: "No evaluation" },
];

const CSS = `
.xp{background:radial-gradient(90% 45% at 50% 0%,#0b1a3a 0%,#03060d 70%);color:#eef0f6;position:relative;overflow:clip}
.xp-lights{position:absolute;left:0;right:0;top:0;height:12px;opacity:.9;background:radial-gradient(circle,#ffd86b 0 2.3px,transparent 2.7px) 0 4px/26px 12px repeat-x,radial-gradient(circle,#ff8b7a 0 2.3px,transparent 2.7px) 13px 7px/26px 12px repeat-x,radial-gradient(circle,#7fb8ff 0 2.3px,transparent 2.7px) 6px 4px/52px 12px repeat-x}
.xp-in{max-width:620px;margin:0 auto;padding:40px 14px 48px}
.xp h2{text-align:center;font-size:clamp(28px,4.6vw,42px);font-weight:300;letter-spacing:-.01em;margin:0 0 16px}
.xp-rib{display:flex;justify-content:center;margin-bottom:14px}
.xp-rib span{display:inline-flex;align-items:center;gap:10px;padding:7px 8px 7px 14px;border-radius:999px;background:linear-gradient(90deg,rgba(233,196,106,.16),rgba(233,196,106,.04));border:1px solid rgba(233,196,106,.45);font-size:13px;color:#e8dcc0}
.xp-rib b{font-weight:600;color:#f6e2a3}
.xp-rib button{border:1px dashed rgba(233,196,106,.7);background:rgba(233,196,106,.08);border-radius:999px;padding:4px 10px;font:700 12px inherit;font-family:inherit;letter-spacing:.12em;color:#f6e2a3;cursor:pointer}
.xp-mode{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:520px;margin:0 auto 12px;padding:6px;border-radius:20px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}
.xp-mode button{appearance:none;border:0;background:transparent;border-radius:15px;padding:11px 6px;cursor:pointer;font-family:inherit;display:flex;flex-direction:column;align-items:center;gap:3px;color:#8e98b0}
.xp-mode b{font-size:14px;font-weight:600;color:#eef0f6}.xp-mode span{font-size:11px}
.xp-mode button[aria-pressed=true]{background:linear-gradient(90deg,#0b52f0,#4f93fe);box-shadow:0 12px 26px -12px rgba(21,96,255,.9)}
.xp-mode button[aria-pressed=true] b,.xp-mode button[aria-pressed=true] span{color:#fff}
.xp-sizes{display:grid;gap:6px;max-width:560px;margin:0 auto;padding:6px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}
.xp-sizes button{height:46px;border:0;border-radius:11px;background:none;color:#9aa3b2;font:700 14px inherit;font-family:inherit;cursor:pointer}
.xp-sizes button[aria-pressed=true]{background:#fff;color:#05070d}
.xp-row{display:flex;justify-content:center;gap:8px;margin-top:10px;flex-wrap:wrap}
.xp-seg{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}
.xp-seg button{height:34px;padding:0 14px;border:0;border-radius:999px;background:none;color:#9aa3b2;font:600 13px inherit;font-family:inherit;cursor:pointer}
.xp-seg button[aria-pressed=true]{background:#fff;color:#05070d}
.xp-grid{margin-top:16px}
.xp-card{position:relative;border-radius:24px;padding:22px 22px 20px;display:flex;flex-direction:column;border:1px solid #4F93FE;box-shadow:0 0 0 1px rgba(79,147,254,.5),0 40px 80px -40px rgba(21,96,255,.85);background:linear-gradient(180deg,rgba(21,96,255,.16),rgba(255,255,255,.03) 55%)}
.xp-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.xp-k{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#7fb2ff}
.xp-pr{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-top:10px}
.xp-big{font-size:clamp(40px,6vw,50px);font-weight:700;letter-spacing:-.03em;line-height:1;white-space:nowrap;color:#fff}
.xp-big small{font-size:14px;font-weight:400;letter-spacing:0;color:#9aa3b2;margin-left:6px}
.xp-was{margin-bottom:4px;display:flex;align-items:center;gap:10px;font-size:14px;color:#6f7a90}
.xp-off{font-style:normal;font-size:12px;font-weight:700;letter-spacing:.04em;color:#1a1405;background:linear-gradient(180deg,#ffe9a8,#e9c46a);border-radius:999px;padding:5px 11px}
.xp-acc{margin-top:16px;padding:12px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}
.xp-acc-l{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#9aa3b2;margin-bottom:8px}
.xp-chips{display:flex;align-items:center;gap:8px}
.xp-chip{flex:1;text-align:center;border-radius:12px;padding:9px 4px 7px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14)}
.xp-chip b{display:block;font-size:20px;font-weight:600;letter-spacing:-.02em;color:#fff;line-height:1.1}
.xp-chip small{font-size:10.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#9aa3b2}
.xp-chip.xp-free{background:linear-gradient(180deg,rgba(233,196,106,.2),rgba(233,196,106,.05));border-color:rgba(233,196,106,.55)}
.xp-chip.xp-free b{color:#f6e2a3}.xp-chip.xp-free small{color:#e9c46a}
.xp-plus{font-size:18px;font-weight:600;color:#e9c46a}
.xp-card ul{list-style:none;margin:14px 0 8px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;font-size:13.5px;line-height:1.45;color:#aab3c5}
.xp-card li{padding-left:26px;position:relative}
.xp-card li::before{content:"";position:absolute;left:0;top:3px;width:16px;height:16px;border-radius:50%;background:#4F93FE;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' d='M8 0a8 8 0 100 16A8 8 0 008 0zm3.9 5.9L7 11.1 4.1 8.3l1-1L7 9.1l3.9-4.2z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' d='M8 0a8 8 0 100 16A8 8 0 008 0zm3.9 5.9L7 11.1 4.1 8.3l1-1L7 9.1l3.9-4.2z'/%3E%3C/svg%3E") center/contain no-repeat}
.xp-card li b{color:#fff;font-weight:600}
.xp-more{display:flex;align-items:center;gap:6px;margin:2px auto 16px;border:0;background:none;color:#7fb2ff;font:600 13.5px inherit;font-family:inherit;cursor:pointer}
.xp-more i{font-style:normal;transition:transform .2s}.xp-more[aria-expanded=true] i{transform:rotate(180deg)}
.xp-go{margin-top:auto;display:flex;align-items:center;justify-content:center;height:54px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;transition:transform .18s;background:linear-gradient(180deg,#ffe9a8,#e9c46a);color:#1a1405;box-shadow:0 16px 40px -14px rgba(233,196,106,.8)}
.xp-go:hover{transform:translateY(-2px)}
.xp-foot{margin-top:18px;text-align:center;font-size:13px;color:#8e98b0}
@media(max-width:720px){.xp-sizes{grid-template-columns:repeat(3,1fr)!important}.xp-sizes button{height:40px}.xp-card ul{grid-template-columns:1fr}.xp-mode button{padding:9px 4px}.xp-row{flex-wrap:nowrap;gap:6px}.xp-seg button{padding:0 10px;font-size:12.5px;height:32px}}
`;

type B = { t: React.ReactNode };
function rules(step: StepId, plan: PlanId, e: PricingEntry): { key: B[]; rest: B[] } {
  const key: B[] = [];
  if (step === "Instant") key.push({ t: <><b>No evaluation</b>, trade funded straight away</> });
  else key.push({ t: <>Target <b>{e.p1}</b>{step === "2-Step" && e.p2 ? <> then <b>{e.p2}</b></> : null}</> });
  key.push({ t: <>Profit split <b>{e.split}</b></> });
  const rest: B[] = [];
  rest.push({ t: <>Max drawdown <b>{e.maxOverall}</b></> });
  if (e.maxDaily && e.maxDaily !== "N/A") rest.push({ t: <>Daily drawdown <b>{e.maxDaily}</b></> });
  if (e.time) rest.push({ t: e.time === "None" ? <><b>No time limit</b></> : <>Time limit <b>{e.time}</b></> });
  if (e.minDays) rest.push({ t: e.minDays === "None" ? <><b>No minimum trading days</b></> : <>Min trading days <b>{e.minDays}</b></> });
  if (e.payout) rest.push({ t: <>Payouts <b>{e.payout}</b></> });
  if (planFlag(plan)) rest.push({ t: <><b>No consistency rule</b></> });
  rest.push({ t: <>{refundLine(plan)}</> });
  return { key, rest };
}

/** Christmas pricing table (test), in the same style as the FYT 7 landing page table. */
export function XmasPricing() {
  const [step, setStep] = useState<StepId>("1-Step");
  const [size, setSize] = useState(50000);
  const [platform, setPlatform] = useState<PlatformId>("match-trader");
  const [plan, setPlan] = useState<PlanId>("classic");
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = () => { try { void navigator.clipboard.writeText(CM_CODE); } catch { /* ignore */ } setCopied(true); window.setTimeout(() => setCopied(false), 1500); };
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
        <div className="xp-rib"><span>&#127876; Christmas: <b>{CM_OFF}% off</b> + <b>Buy 1, Get 3</b><button type="button" onClick={copy}>{copied ? "COPIED" : CM_CODE}</button></span></div>
        <h2>Pick your size.</h2>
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
            const r = rules(step, pl.id, e);
            return (
              <div className="xp-card xp-hot">
                <div className="xp-top"><div className="xp-k">{pl.label} &middot; {sz / 1000}K</div></div>
                <div className="xp-pr"><div className="xp-big">{money(e.priceNew)}<small>today</small></div><div className="xp-was"><s>{money(e.priceOld)}</s><em className="xp-off">{CM_OFF}% off</em></div></div>
                <div className="xp-acc">
                  <div className="xp-acc-l">You get {get} accounts instantly</div>
                  <div className="xp-chips">
                    {Array.from({ length: get }).map((_, k) => (
                      <span key={k} style={{ display: "contents" }}>
                        {k > 0 && <span className="xp-plus">+</span>}
                        <span className={"xp-chip" + (k > 0 ? " xp-free" : "")}><b>{sz / 1000}K</b><small>{k === 0 ? "Paid" : "Free"}</small></span>
                      </span>
                    ))}
                  </div>
                </div>
                <ul>{r.key.map((x, k) => <li key={k}>{x.t}</li>)}{open && r.rest.map((x, k) => <li key={"r" + k}>{x.t}</li>)}</ul>
                <button type="button" className="xp-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide rules" : "View all rules"} <i>&#8964;</i></button>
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
