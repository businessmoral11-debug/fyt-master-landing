import { useEffect, useState } from "react";
import { STEP_PLANS, STEP_SIZES, PLATFORM_OPTIONS, getEntry, checkoutUrl, refundLine, planFlag, type StepId, type PlanId, type PlatformId, type PricingEntry } from "@/app/data/pricing";
import { CM_CODE, CM_COUNTDOWN_TO, CM_OFF, CM_FLASH, NO_PROMO, cmGetFor } from "@/app/data/cybermonday";
import { NY_ON } from "@/app/data/newyear";
import { NewYearAboveTable } from "@/app/newyear/NewYear";

function useLeft(end: string) {
  const endMs = Date.parse(end);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const d = Math.max(0, Math.floor((endMs - now) / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return { live: d > 0, h: p(Math.floor(d / 3600)), m: p(Math.floor((d % 3600) / 60)), s: p(d % 60) };
}
import imgMT from "@/assets/live-site/platform-logos/match-trader.png";
import imgP5 from "@/assets/live-site/platform-logos/platform-5-clear.png";
const LOGO: Record<string, string> = { "match-trader": imgMT, "platform-5": imgP5 };

const money = (n: number) => "$" + (n % 1 ? n.toFixed(2) : String(n));
const MODES: { id: StepId; name: string; sub: string; tag?: string }[] = [
  { id: "1-Step", name: "1-Step", sub: "One phase", tag: "Recommended" },
  { id: "2-Step", name: "2-Step", sub: "Two phases" },
  { id: "Instant", name: "Instant", sub: "No evaluation", tag: "Popular" },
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
.xp-card ul{list-style:none;margin:14px 0 8px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;font-size:13.5px;line-height:1.45;color:#4a5265}
.xp-card li{padding-left:26px;position:relative}
.xp-card li::before{content:"";position:absolute;left:0;top:3px;width:16px;height:16px;border-radius:50%;background:#4F93FE;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' d='M8 0a8 8 0 100 16A8 8 0 008 0zm3.9 5.9L7 11.1 4.1 8.3l1-1L7 9.1l3.9-4.2z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill-rule='evenodd' d='M8 0a8 8 0 100 16A8 8 0 008 0zm3.9 5.9L7 11.1 4.1 8.3l1-1L7 9.1l3.9-4.2z'/%3E%3C/svg%3E") center/contain no-repeat}
.xp-card li b{color:#05070d;font-weight:600}
.xp-card li.xp-gift{color:#7a5200}.xp-card li.xp-gift::before{background:#e0a92a}
.xp-go{margin-top:auto;display:flex;align-items:center;justify-content:center;height:54px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;transition:transform .18s}
.xp-go:hover{transform:translateY(-2px)}
.xp-hot .xp-go{background:linear-gradient(180deg,#ffe9a8,#e9c46a);color:#1a1405;box-shadow:0 16px 40px -14px rgba(233,196,106,.95)}
.xp-card:not(.xp-hot) .xp-go{border:1.5px solid #05070d;color:#05070d}
.xp-foot{margin-top:18px;text-align:center;font-size:13px;color:#4a5265}
@media(max-width:720px){.xp-sizes{grid-template-columns:repeat(3,1fr)!important}.xp-sizes button{height:40px}.xp-card ul{grid-template-columns:1fr}.xp-mode button{padding:9px 4px}.xp-row{flex-wrap:wrap;gap:6px}.xp-seg button{padding:0 10px;font-size:12.5px;height:32px}}
.xp-rib{display:flex;justify-content:center;margin-bottom:14px}
.xp-rib span{display:inline-flex;flex-wrap:wrap;justify-content:center;text-align:center;align-items:center;gap:6px 10px;padding:7px 8px 7px 14px;border-radius:999px;background:linear-gradient(90deg,#fff7e0,#fff);border:1px solid #F2D58A;font-size:13px;color:#5a4300;box-shadow:0 10px 24px -16px rgba(200,150,30,.8)}
.xp-rib b{font-weight:700;color:#7a5200}
.xp-spots{display:flex;justify-content:center;align-items:center;gap:8px;width:max-content;margin:0 auto 10px;padding:6px 14px;border-radius:999px;background:#fdecea;color:#b42318;font-size:14px;font-weight:600;letter-spacing:.01em}
.xp-spots b{font-weight:700;font-variant-numeric:tabular-nums}
.xp-spots i{width:8px;height:8px;border-radius:50%;background:#d23b2b;box-shadow:0 0 0 0 rgba(210,59,43,.5);animation:xpPulse 1.6s infinite}
@keyframes xpPulse{0%{box-shadow:0 0 0 0 rgba(210,59,43,.5)}70%{box-shadow:0 0 0 8px rgba(210,59,43,0)}100%{box-shadow:0 0 0 0 rgba(210,59,43,0)}}

.xp-flash span{gap:6px 9px}
.xp-was50{color:#9a8a6a;font-weight:600;text-decoration-thickness:2px;text-decoration-color:#d23b2b}
.xp-24{font-style:normal;font-weight:600;font-size:12px;color:#b42318;background:#fdecea;border-radius:999px;padding:3px 9px}
.xp-cd{display:inline-flex;align-items:center;gap:3px;font-weight:700;font-variant-numeric:tabular-nums;color:#b42318}
.xp-cd em{font-style:normal;min-width:28px;text-align:center;padding:3px 5px;border-radius:7px;background:#d23b2b;color:#fff;font-size:13px}

.xp-rib button{border:1px dashed #d9a93a;background:#fffaf0;border-radius:999px;padding:4px 10px;font:700 12px inherit;font-family:inherit;letter-spacing:.12em;color:#7a5200;cursor:pointer}
.xp-acc{margin-top:16px;padding:12px;border-radius:16px;background:#F6F8FC;border:1px solid #E6EAF1}
.xp-acc-l{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#4a5265;margin-bottom:8px}
.xp-chips{display:flex;align-items:center;gap:8px}
.xp-chip{flex:1;text-align:center;border-radius:12px;padding:9px 4px 7px;background:#fff;border:1px solid #DFE3EA}
.xp-chip b{display:block;font-size:20px;font-weight:700;letter-spacing:-.02em;color:#05070d;line-height:1.1}
.xp-chip small{font-size:10.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#4a5265}
.xp-chip.xp-free{background:linear-gradient(180deg,#FFF6DA,#fff);border-color:#F2D58A}
.xp-chip.xp-free small{color:#a06d00}
.xp-plus{font-size:18px;font-weight:600;color:#c79a2e}
.xp-more{display:flex;align-items:center;gap:6px;margin:2px auto 16px;border:0;background:none;color:#1560ff;font:600 13.5px inherit;font-family:inherit;cursor:pointer}
.xp-more i{font-style:normal;transition:transform .2s}.xp-more[aria-expanded=true] i{transform:rotate(180deg)}
.xp-seg button{display:inline-flex;align-items:center;gap:7px}
.xp-nc{white-space:nowrap;font-style:normal;font-size:10px;font-weight:700;letter-spacing:.04em;padding:3px 7px;border-radius:999px;background:linear-gradient(180deg,#FFF1BF,#E9C46A);color:#5a3d00}
.xp-pl{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:#05070d}
.xp-pl img{width:16px;height:16px;object-fit:contain}
.xp-seg button[aria-pressed=true] .xp-pl{background:#1c2433}
.xp-mode{margin-top:14px}
.xp-mode button{position:relative}
.xp-tag{position:absolute;top:-11px;left:50%;transform:translateX(-50%);white-space:nowrap;font-style:normal;font-size:9.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:3px 8px;border-radius:999px;background:#05070d;color:#fff;box-shadow:0 4px 10px -4px rgba(0,0,0,.4)}
.xp-tag-hot{background:linear-gradient(180deg,#FFF1BF,#E9C46A);color:#5a3d00}
`;

type B = { t: React.ReactNode };
function rules(step: StepId, plan: PlanId, e: PricingEntry): { key: B[]; rest: B[] } {
  const key: B[] = [];
  if (step === "Instant") key.push({ t: <><b>No evaluation</b>, trade funded straight away</> });
  else key.push({ t: <>Target <b>{e.p1}</b>{step === "2-Step" && e.p2 ? <> then <b>{e.p2}</b></> : null}</> });
  if (planFlag(plan)) key.push({ t: <><b>No consistency rule</b></> });
  key.push({ t: <>Profit split <b>{e.split}</b></> });
  const rest: B[] = [];
  rest.push({ t: <>Max drawdown <b>{e.maxOverall}</b></> });
  if (e.maxDaily && e.maxDaily !== "N/A") rest.push({ t: <>Daily drawdown <b>{e.maxDaily}</b></> });
  if (e.time) rest.push({ t: e.time === "None" ? <><b>No time limit</b></> : <>Time limit <b>{e.time}</b></> });
  if (e.minDays) rest.push({ t: e.minDays === "None" ? <><b>No minimum trading days</b></> : <>Min trading days <b>{e.minDays}</b></> });
  if (e.payout) rest.push({ t: <>Payouts <b>{e.payout}</b></> });
  if (step !== "Instant") rest.push({ t: <>{refundLine(plan)}</> });
  return { key, rest };
}

/** Christmas pricing table (test), in the same style as the FYT 7 landing page table. */
export function XmasPricing() {
  const [step, setStep] = useState<StepId>("2-Step");
  // During the 24-hour 60% flash: 200K 2-Step Pro pre-selected, then back to 100K.
  const [size, setSize] = useState(() => (Date.now() < Date.parse(CM_FLASH.end) ? 200000 : 100000));
  const [platform, setPlatform] = useState<PlatformId>("match-trader");
  const [plan, setPlan] = useState<PlanId>("prime");
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const left = useLeft(CM_FLASH.end);
  const sale = useLeft(CM_COUNTDOWN_TO);
  const copy = () => { try { void navigator.clipboard.writeText(CM_CODE); } catch { /* ignore */ } setCopied(true); window.setTimeout(() => setCopied(false), 1500); };
  const sizes = STEP_SIZES[step];
  const sz = sizes.includes(size) ? size : sizes[sizes.length > 3 ? 3 : 0];
  const get = cmGetFor(sz);
  const plans = STEP_PLANS[step];
  const planId = plans.some((p) => p.id === plan) ? plan : plans[0].id;
  return (
    <section id="challenge" className="xp w-full shrink-0 scroll-mt-[108px] lg:scroll-mt-[142px]">
      <style>{CSS}</style>
      {!NY_ON && !NO_PROMO && <div aria-hidden="true" className="xp-lights" />}
      {NY_ON && <NewYearAboveTable />}
      <div className="xp-in">
        {NY_ON || NO_PROMO ? null : left.live ? (
          <div className="xp-rib xp-flash"><span>&#127876; <s className="xp-was50">{CM_FLASH.prevOff}%</s> <b>{CM_OFF}% off</b> + <b>Buy 1, Get 3</b> <i className="xp-24">24 hours only</i><span className="xp-cd" role="timer" aria-label="Offer countdown"><em>{left.h}</em>:<em>{left.m}</em>:<em>{left.s}</em></span><button type="button" onClick={copy}>{copied ? "COPIED" : CM_CODE}</button></span></div>
        ) : (
          <>
          {sale.live && <div className="xp-spots" role="timer" aria-label="Offer countdown"><i aria-hidden="true" /><span>Offer ends in <b>{sale.h}h {sale.m}m {sale.s}s</b></span></div>}
          <div className="xp-rib"><span>&#127876; Christmas: <b>{CM_OFF}% off</b> + <b>Buy 1, Get 3</b> + <b>6% instant cashback</b><button type="button" onClick={copy}>{copied ? "COPIED" : CM_CODE}</button></span></div>
          </>
        )}
        <h2>Pick your size.</h2>
        <div className="xp-mode" role="group" aria-label="Model">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={step === m.id} onClick={() => setStep(m.id)}>{m.tag && <em className={"xp-tag" + (m.tag === "Popular" ? " xp-tag-hot" : "")}>{m.tag}</em>}<b>{m.name}</b><span>{m.sub}</span></button>
          ))}
        </div>
        <div className="xp-sizes" role="group" aria-label="Account size" style={{ gridTemplateColumns: `repeat(${sizes.length},1fr)` }}>
          {sizes.map((s) => (
            <button key={s} type="button" aria-pressed={sz === s} onClick={() => setSize(s)}>{s / 1000}K</button>
          ))}
        </div>
        <div className="xp-row">
          <div className="xp-seg" role="group" aria-label="Plan">
            {plans.map((p) => <button key={p.id} type="button" aria-pressed={planId === p.id} onClick={() => setPlan(p.id)}>{p.label}{planFlag(p.id) && <em className="xp-nc">No consistency</em>}</button>)}
          </div>
          <div className="xp-seg" role="group" aria-label="Platform">
            {PLATFORM_OPTIONS.map((p) => <button key={p.id} type="button" aria-pressed={platform === p.id} onClick={() => setPlatform(p.id)}><span className="xp-pl"><img src={LOGO[p.id]} alt="" /></span>{p.label}</button>)}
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
                <div className="xp-top"><div className="xp-k">{pl.label}{planFlag(pl.id) ? " · No consistency" : ""} &middot; {sz / 1000}K</div></div>
                <div className="xp-pr"><div className="xp-big">{money(e.priceNew)}{!NO_PROMO && <small>today</small>}</div>{!NO_PROMO && <div className="xp-was"><s>{money(e.priceOld)}</s><em className="xp-off">{CM_OFF}% off</em></div>}</div>
                {!NO_PROMO && <div className="xp-acc">
                  <div className="xp-acc-l">You get {get} accounts instantly</div>
                  <div className="xp-chips">
                    {Array.from({ length: get }).map((_, k) => (
                      <span key={k} style={{ display: "contents" }}>
                        {k > 0 && <span className="xp-plus">+</span>}
                        <span className={"xp-chip" + (k > 0 ? " xp-free" : "")}><b>{sz / 1000}K</b><small>{k === 0 ? "Paid" : "Free"}</small></span>
                      </span>
                    ))}
                  </div>
                </div>}
                <ul>{r.key.map((x, k) => <li key={k}>{x.t}</li>)}{open && r.rest.map((x, k) => <li key={"r" + k}>{x.t}</li>)}</ul>
                <button type="button" className="xp-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide rules" : "View all rules"} <i>&#8964;</i></button>
                <a className="xp-go" href={checkoutUrl(e.productId)}>{NO_PROMO ? "Get" : "Claim"} {sz / 1000}K for {money(e.priceNew)}</a>
              </div>
            );
          })()}
        </div>
        {!NO_PROMO && <p className="xp-foot">Code {CM_CODE} is applied at checkout.</p>}
      </div>
    </section>
  );
}
