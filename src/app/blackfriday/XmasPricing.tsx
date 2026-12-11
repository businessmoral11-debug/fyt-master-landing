import { useState } from "react";
import { STEP_PLANS, STEP_SIZES, STEP_LABELS, PLATFORM_OPTIONS, getEntry, checkoutUrl, type StepId, type PlanId, type PlatformId } from "@/app/data/pricing";
import { CM_CODE, CM_OFF, cmGetFor } from "@/app/data/cybermonday";
import { ChristmasStrip } from "./ChristmasStrip";

const GOLD = "#e9c46a";
const money = (n: number) => "$" + (n % 1 ? n.toFixed(2) : String(n));
const STEPS: StepId[] = ["1-Step", "2-Step", "Instant"];

function Seg<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string }[] }) {
  return (
    <div className="inline-flex rounded-full p-[4px]" style={{ background: "rgba(255,255,255,.05)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)" }}>
      {items.map((it) => (
        <button key={it.id} type="button" onClick={() => onChange(it.id)} className="rounded-full px-[16px] py-[8px] text-[13px] transition-colors"
          style={it.id === value ? { background: GOLD, color: "#1a1405", fontWeight: 500 } : { color: "#9aa3b2" }}>{it.label}</button>
      ))}
    </div>
  );
}

/** Clean Christmas pricing table (test): model, plan, platform, then one row per size. */
export function XmasPricing() {
  const [step, setStep] = useState<StepId>("1-Step");
  const [plan, setPlan] = useState<PlanId>("classic");
  const [platform, setPlatform] = useState<PlatformId>("match-trader");
  const plans = STEP_PLANS[step];
  const planId = plans.some((p) => p.id === plan) ? plan : plans[0].id;
  const pickStep = (s: StepId) => { setStep(s); if (!STEP_PLANS[s].some((p) => p.id === plan)) setPlan(STEP_PLANS[s][0].id); };
  const rows = STEP_SIZES[step].map((size) => ({ size, e: getEntry(step, planId, platform, size) })).filter((r) => r.e);
  return (
    <section id="challenge" className="relative w-full shrink-0 scroll-mt-[150px] overflow-clip px-[14px] pb-[70px] pt-[56px]" style={{ background: "radial-gradient(90% 45% at 50% 0%, #0b1a3a 0%, #03060d 70%)", color: "#eef0f6" }}>
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[10px]" style={{ background: "radial-gradient(circle,#ffd86b 0 2.2px,transparent 2.6px) 0 3px/26px 10px repeat-x, radial-gradient(circle,#ff8b7a 0 2.2px,transparent 2.6px) 13px 6px/26px 10px repeat-x, radial-gradient(circle,#7fb8ff 0 2.2px,transparent 2.6px) 6px 3px/52px 10px repeat-x", opacity: 0.85 }} />
      <ChristmasStrip />
      <div className="mx-auto max-w-[760px] text-center">
        <h2 className="text-[34px] font-light leading-[1.1] md:text-[44px]">Pick your <span style={{ color: "#4F93FE" }}>account</span></h2>
        <div className="mt-[22px] flex flex-col items-center gap-[10px]">
          <Seg value={step} onChange={pickStep} items={STEPS.map((s) => ({ id: s, label: STEP_LABELS[s] }))} />
          <div className="flex flex-wrap items-center justify-center gap-[10px]">
            <Seg value={planId} onChange={setPlan} items={plans} />
            <Seg value={platform} onChange={setPlatform} items={PLATFORM_OPTIONS} />
          </div>
        </div>
        <div className="mt-[26px] grid gap-[10px] text-left">
          {rows.map(({ size, e }) => {
            const hot = size === 50000;
            const get = cmGetFor(size);
            return (
              <div key={size} className="relative grid grid-cols-[1fr_auto] items-center gap-x-[14px] gap-y-[10px] rounded-[18px] px-[18px] py-[14px] sm:grid-cols-[1fr_auto_auto]"
                style={{ background: "rgba(255,255,255,.035)", boxShadow: hot ? `inset 0 0 0 1.5px ${GOLD}` : "inset 0 0 0 1px rgba(255,255,255,.09)" }}>
                {hot && <span className="absolute left-[16px] top-[-9px] rounded-full px-[10px] py-[2px] text-[10px] font-medium uppercase tracking-[0.1em]" style={{ background: "#1560FF", color: "#fff" }}>Most popular</span>}
                <div>
                  <div className="text-[24px] font-light leading-none">{size / 1000}K</div>
                  <div className="mt-[6px] text-[12px]" style={{ color: GOLD }}>Buy 1, Get {get} instantly</div>
                </div>
                <div className="text-right">
                  <div className="text-[13px] line-through" style={{ color: "#6f7a90" }}>{money(e!.priceOld)}</div>
                  <div className="text-[24px] font-medium leading-none" style={{ color: "#f6e2a3" }}>{money(e!.priceNew)}</div>
                </div>
                <a href={checkoutUrl(e!.productId)} className="col-span-2 rounded-full px-[22px] py-[11px] text-center text-[14px] font-medium sm:col-span-1" style={{ background: "linear-gradient(180deg,#ffe9a8,#e9c46a)", color: "#1a1405" }}>Claim</a>
              </div>
            );
          })}
        </div>
        <p className="mt-[16px] text-[12px] font-light" style={{ color: "#8e98b0" }}>{CM_OFF}% off with code {CM_CODE}, applied at checkout. First 250 spots, then 40% off.</p>
      </div>
    </section>
  );
}
