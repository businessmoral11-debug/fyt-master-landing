/**
 * Challenge pricing (model stack): pick 1-Step / 2-Step / Instant at the top,
 * then size, type and platform in one card. BOGO35 or new-trader
 * (WELCOME45) offer, applied automatically through the checkout link.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import imgMatchTraderLogo from "@/assets/live-site/platform-logos/match-trader.png";
import imgPlatform5Logo from "@/assets/live-site/platform-logos/platform-5-clear.png";
import { STEP_PLANS, STEP_SIZES, checkoutUrl, fmtSize, getEntry, type PlanId, type PlatformId, type StepId } from "@/app/data/pricing";
import { ALT_PROMO_CODE, PROMO_CODE, PROMO_DEADLINE } from "@/app/data/promoBanner";
import { SELECT_PLAN_EVENT, writeSavedPlan, type SavedPlan } from "@/app/data/savedPlan";
import { DIWALI_CODE, DIWALI_END, DIWALI_OFF, diwaliBonus, isDiwaliLive } from "@/app/data/diwali";
import { GiftLine } from "@/app/diwali/GiftStrip";
import { BlackFridayOffer } from "@/app/blackfriday/BlackFridayOffer";
import { BlackFridaySummary } from "@/app/blackfriday/BlackFridaySummary";
import { useBfTiers, useFlash } from "@/app/data/flash";
import { CM_OFF, CM_ON, NO_PROMO, sizeTier } from "@/app/data/cybermonday";
import { NY_ON } from "@/app/data/newyear";
import { BOGO_ON } from "@/app/data/bogo";
import { XmasPricing } from "@/app/blackfriday/XmasPricing";
import { HALLOWEEN_CODE, HALLOWEEN_END, HALLOWEEN_OFF, TREATS, TREAT_PICKS, halloweenStage, isHalloweenLive, withHalloween, type TreatId } from "@/app/data/halloween";

const STEPS: StepId[] = ["1-Step", "2-Step", "Instant"];
const PLATFORMS: { id: PlatformId; label: string; logo: string }[] = [
  { id: "match-trader", label: "MatchTrader", logo: imgMatchTraderLogo },
  { id: "platform-5", label: "Platform 5", logo: imgPlatform5Logo },
];
const BLUE = "linear-gradient(180deg,#4f8cff,#2563eb)";
const LINE = "rgba(148,178,255,0.14)";
const MUTED = "#8e98b0";
const SOFT = "#c7d2e6";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";
const EASE = [0.16, 1, 0.3, 1] as const;

/* ------------------------------ offers ----------------------------------- */

type OfferId = "launch" | "welcome" | "halloween" | "diwali";
const OFFERS: Record<OfferId, { off: number; code: string; title: string; extras: string[]; who: string }> = {
  launch: BOGO_ON
    ? { off: 0.35, code: PROMO_CODE, title: "35% OFF", extras: ["+ 1 free account instantly", "+ free drawdown reset", "+ first payout on demand"], who: "Buy 1 Get 1 · Free reset" }
    : CM_ON
    ? { off: CM_OFF / 100, code: PROMO_CODE, title: `${CM_OFF}% OFF`, extras: ["+ 2 free accounts instantly"], who: `${NY_ON ? "New Year" : "Christmas"} · Buy 1 Get 3` }
    : { off: 0.5, code: PROMO_CODE, title: "50% OFF", extras: ["+ 1 free account instantly", "+ daily 100K giveaway entry"], who: "Black Friday · +1 free account" },
  welcome: { off: 0.45, code: ALT_PROMO_CODE, title: "45% OFF", extras: ["+ 1 free account instantly", "+ 5% instant cashback"], who: "Welcome gift" },
  halloween: { off: HALLOWEEN_OFF, code: HALLOWEEN_CODE, title: "45% OFF", extras: ["+ 1 free account instantly", "+ any 2 treats"], who: "Haunted Vault" },
  diwali: { off: DIWALI_OFF, code: DIWALI_CODE, title: "45% OFF", extras: ["+ bonus accounts instantly"], who: "Diwali Special" },
};
/** The 45% welcome gift is paused while Black Friday (50%) runs: it would be a worse deal. */
const WELCOME_ON = BOGO_ON; // back with BOGO35, as before Black Friday
const EMBER = "#ff8a3d";
const EMBER_SOFT = "#ffb47a";
const TREATS_KEY = "fyt_hw_treats_v1";
/** Same-site cookie the checkout reads, so the picked treats reach the order even if a redirect drops the link. */
function writeTreatsCookie(ids: string[]) {
  try {
    document.cookie = ids.length ? `fyt_treats=${ids.join(",")}; path=/; max-age=604800; SameSite=Lax; Secure` : "fyt_treats=; path=/; max-age=0; SameSite=Lax; Secure";
  } catch {
    // ignore
  }
}

function offerPrice(old: number, o: OfferId): number {
  return Math.round(old * (1 - OFFERS[o].off) * 100) / 100;
}

/** Checkout with the chosen code applied. Instant Prime SKUs cannot carry a coupon in the link. */
function offerCheckout(productId: number, o: OfferId): { href: string; auto: boolean } {
  const base = checkoutUrl(productId);
  const code = OFFERS[o].code;
  // The checkout reads ?coupon= (needs the Oct-20 checkout snippet) for both link kinds.
  if (base.includes("add-to-cart")) return { href: `${base}&coupon=${code}`, auto: true };
  if (o === "launch") return { href: base, auto: true };
  return { href: `https://fundingyourtrades.com/checkout-link/?products=${productId}:1&coupon=${code}`, auto: true };
}

/* ------------------------------ shared state ----------------------------- */

/** Featured pick: 200K 1-Step Prime pre-selected until this time, then back to 2-Step 100K. */
const FEATURE_200K_END = Date.parse("2026-11-13T20:00:00+05:30");

function usePick() {
  const feature200k = typeof window !== "undefined" && Date.now() < FEATURE_200K_END;
  const [step, setStepRaw] = useState<StepId>(feature200k ? "1-Step" : "2-Step");
  const [planRaw, setPlan] = useState<PlanId>("prime");
  const [platform, setPlatform] = useState<PlatformId>("match-trader");
  const [qty, setQty] = useState(1);
  const [i, setI] = useState(feature200k ? 5 : 4); // 200K (featured) or 100K on the challenges (5K is first)
  const [giftAt, setGiftAt] = useState<number | null>(() => (typeof window === "undefined" ? null : readGift()));
  const giftValid = giftAt !== null && Date.now() < giftAt + GIFT_MS;
  const [offerRaw, setOffer] = useState<OfferId>(() => (giftValid ? "welcome" : "launch"));
  const halloween = isHalloweenLive();
  const diwali = !halloween && isDiwaliLive();
  const offer: OfferId = halloween ? "halloween" : diwali ? "diwali" : WELCOME_ON && offerRaw === "welcome" && giftValid ? "welcome" : "launch";
  const [treats, setTreatsRaw] = useState<TreatId[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const v = JSON.parse(window.sessionStorage.getItem(TREATS_KEY) || "[]") as string[];
      const ids = v.filter((x): x is TreatId => TREATS.some((t) => t.id === x)).slice(0, TREAT_PICKS);
      if (ids.length) writeTreatsCookie(ids);
      return ids;
    } catch {
      return [];
    }
  });
  const toggleTreat = (id: TreatId) =>
    setTreatsRaw((cur) => {
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= TREAT_PICKS ? [...cur.slice(1), id] : [...cur, id];
      try {
        window.sessionStorage.setItem(TREATS_KEY, JSON.stringify(next));
      } catch {
        // Storage blocked: picks still work for this visit.
      }
      writeTreatsCookie(next);
      return next;
    });
  const unlockGift = () => {
    const now = Date.now();
    try {
      window.localStorage.setItem(GIFT_KEY, String(now));
    } catch {
      // Storage blocked: the gift still works for this visit.
    }
    setGiftAt(now);
  };
  const plans = STEP_PLANS[step];
  const plan: PlanId = plans.some((p) => p.id === planRaw) ? planRaw : "prime";
  const sizes = STEP_SIZES[step];
  const size = sizes[Math.min(i, sizes.length - 1)];
  const entry = getEntry(step, plan, platform, size)!;
  // Black Friday bundle (paid accounts): picked in the summary, carried to the checkout.
  const bfOn = offer === "launch" && !BOGO_ON;
  const BF_TIERS = useBfTiers();
  const flash = useFlash().on;
  const tier = sizeTier(BF_TIERS[Math.min(BF_TIERS.length, Math.max(1, bfOn ? qty : 1)) - 1], size);
  const listTotal = entry.priceOld * tier.buy;
  const price = bfOn ? Math.round(listTotal * (1 - tier.off / 100) * 100) / 100 : offerPrice(entry.priceOld, offer);
  useEffect(() => {
    if (!bfOn) return;
    // Same site as the checkout, so it can open on the bundle picked here.
    try { window.localStorage.setItem("fyt_bf_pick", JSON.stringify({ q: tier.buy, id: entry.productId, t: Date.now() })); } catch { /* storage blocked: checkout opens on Buy 1 */ }
  }, [bfOn, tier.buy, entry.productId]);
  const co0 = halloween ? { href: withHalloween(checkoutUrl(entry.productId), entry.productId, treats), auto: true } : offerCheckout(entry.productId, offer);
  const co1 = bfOn && tier.buy > 1 ? { ...co0, href: `${co0.href}&bf_qty=${tier.buy}` } : co0;
  const co = bfOn && flash ? { ...co1, href: `${co1.href}&flash=1` } : co1;
  return {
    step, plan, platform, i, plans, sizes, size, entry, offer, price, co, halloween, treats, toggleTreat,
    tier, listTotal, setQty,
    save: Math.round((listTotal - price) * 100) / 100,
    setStep: (s: StepId) => { setStepRaw(s); setPlan("prime"); },
    setPlan, setPlatform, setI, setOffer, giftAt, unlockGift,
  };
}
type Pick = ReturnType<typeof usePick>;

function money(n: number): string {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

/** Hours-based countdown (29h 47m 12s reads more urgent than 1d 5h). */
function useCountdown(deadline: string = PROMO_DEADLINE): [string, string][] {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, new Date(deadline).getTime() - now);
  const pad = (n: number) => String(n).padStart(2, "0");
  // Always in hours (76h 12m 05s): reads more urgent than days.
  return [
    [pad(Math.floor(left / 36e5)), "h"],
    [pad(Math.floor(left / 6e4) % 60), "m"],
    [pad(Math.floor(left / 1e3) % 60), "s"],
  ];
}

/* ------------------------------ content ---------------------------------- */

const TYPE_INFO: Record<string, { badge: string; line: string }> = {
  prime: { badge: "No consistency", line: "One big day never holds a reward back" },
  classic: { badge: "News always", line: "News and hedging allowed when funded" },
  plus: { badge: "Fewest rules", line: "Just one 4% max loss" },
};
const INSTANT_PRIME = { badge: "More room", line: "6% max loss, 5 min days" };

/** Key rules for the picked account, spelled out so nobody has to guess what a number means. */
function rules(p: Pick): [string, string][] {
  const e = p.entry;
  const v = (x?: string) => (!x || x === "N/A" ? "None" : x);
  if (p.step === "Instant")
    return [[v(e.profit), "Min. profit for payout"], [v(e.maxDaily), "Daily loss (Static)"], [v(e.maxOverall), "Max loss (Trailing)"], [e.split, "Payout split"]];
  return [
    [p.step === "2-Step" ? `${e.p1} / ${e.p2}` : v(e.p1), p.step === "2-Step" ? "Profit targets" : "Profit target"],
    [v(e.maxDaily), "Daily loss (Static)"],
    [v(e.maxOverall), "Max loss (Static)"],
    [e.split, "Payout split"],
  ];
}

const IC = {
  split: "M3 17l6-6 4 4 8-8M14 7h7v7",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5",
  hedge: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  ea: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  sl: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
  wk: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  check: "M5 12.5l4.5 4.5L19 7.5",
  tag: "M3 12V4h8l10 10-8 8L3 12zM7.5 7.5h.01",
} as const;
type Perk = { d: string; label: string; challengeOnly: boolean };

/** Same lists as the live "Why traders choose this" panel. */
function perks(p: Pick): Perk[] {
  if (p.step === "Instant")
    return [
      { d: IC.wk, label: "Weekend holding", challengeOnly: false },
      { d: IC.cal, label: "Bi-weekly payouts", challengeOnly: false },
    ];
  const prime = p.plan === "prime";
  return [
    { d: IC.news, label: "News trading", challengeOnly: prime },
    { d: IC.hedge, label: "Hedging", challengeOnly: prime },
    { d: IC.ea, label: "EA and copy", challengeOnly: true },
    { d: IC.sl, label: "No SL rule", challengeOnly: false },
    { d: IC.wk, label: "Weekend holding", challengeOnly: false },
  ];
}

/* ------------------------------ atoms ------------------------------------ */

function Svg({ d, size = 18, color = "#93c5fd", w = 1.8 }: { d: string; size?: number; color?: string; w?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={d} />
    </svg>
  );
}

/** Number that rolls when it changes. */
function Roll({ value, className }: { value: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={`relative inline-flex overflow-hidden ${className ?? ""}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} initial={reduce ? false : { y: "70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? { opacity: 0 } : { y: "-70%", opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="tabular inline-block">
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Seg<T extends string>({ items, value, onPick, render, size = 44 }: { items: readonly T[]; value: T; onPick: (v: T) => void; render?: (v: T, on: boolean) => ReactNode; size?: number }) {
  const idx = Math.max(0, items.indexOf(value));
  return (
    <div className="relative grid rounded-full p-[4px]" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))`, background: "rgba(255,255,255,0.04)", border: `1px solid ${LINE}` }}>
      <span aria-hidden="true" className="absolute bottom-[4px] top-[4px] rounded-full transition-[left] duration-300" style={{ left: `calc(4px + ${idx} * (100% - 8px) / ${items.length})`, width: `calc((100% - 8px) / ${items.length})`, background: BLUE, boxShadow: "0 8px 20px -10px rgba(37,99,235,0.9)" }} />
      {items.map((it) => {
        const on = it === value;
        return (
          <button key={it} type="button" aria-pressed={on} onClick={() => onPick(it)} className="relative z-[1] flex cursor-pointer items-center justify-center gap-[6px] rounded-full border-0 bg-transparent text-[14px] font-semibold transition-colors" style={{ height: size, color: on ? "#fff" : MUTED }}>
            {render ? render(it, on) : it}
          </button>
        );
      })}
    </div>
  );
}

function Label({ n, children, right }: { n?: number; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-[8px] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">
        {n !== undefined && <span className="flex size-[18px] items-center justify-center rounded-full text-[10px] text-white" style={{ background: "rgba(59,130,246,0.35)" }}>{n}</span>}
        {children}
      </span>
      {right}
    </div>
  );
}

const TYPE_NOTE: Record<string, string> = {
  "c-prime": "No consistency",
  "i-plus": "Fewest rules",
  "i-prime": "No consistency",
};

function TypeCards({ p }: { p: Pick }) {
  return (
    <div className="grid grid-cols-2 gap-[8px]">
      {p.plans.map((x) => {
        const on = x.id === p.plan;
        const note = TYPE_NOTE[`${p.step === "Instant" ? "i" : "c"}-${x.id}`] ?? "";
        return (
          <button key={x.id} type="button" aria-pressed={on} onClick={() => p.setPlan(x.id)} className="flex h-[58px] cursor-pointer items-center justify-between gap-[8px] rounded-[16px] px-[14px] text-left text-white transition-colors" style={{ border: `1.5px solid ${on ? "#60a5fa" : LINE}`, background: on ? "linear-gradient(180deg, rgba(59,130,246,0.26), rgba(37,99,235,0.06))" : "rgba(255,255,255,0.03)" }}>
            <span className="flex flex-col">
              <span className="text-[16px] font-bold leading-tight">{x.label}</span>
              {note && <span className="text-[11px] font-semibold" style={{ color: x.id === "prime" ? "#86efac" : "#93c5fd" }}>{note}</span>}
            </span>
            <span className="size-[16px] shrink-0 rounded-full" style={{ border: `2px solid ${on ? "#60a5fa" : "#5b6478"}`, background: on ? "#60a5fa" : "transparent", boxShadow: on ? "inset 0 0 0 2px #0b1430" : "none" }} />
          </button>
        );
      })}
    </div>
  );
}

/** Differences only, opened from the "Compare" link next to Type. Tap a column to pick it. */
type Cell = { t: string; good?: boolean };
function CompareTable({ p }: { p: Pick }) {
  const instant = p.step === "Instant";
  const ids = p.plans.map((x) => x.id);
  const names = p.plans.map((x) => x.label);
  const e = ids.map((id) => getEntry(p.step, id, p.platform, p.size)!);
  const v = (x?: string) => (!x || x === "N/A" ? "None" : x);
  const rows: [string, Cell, Cell][] = instant
    ? [
        ["Min. profit for payout", { t: v(e[0].profit) }, { t: v(e[1].profit) }],
        ["Daily loss (Static)", { t: v(e[0].maxDaily) }, { t: v(e[1].maxDaily) }],
        ["Max loss (Trailing)", { t: v(e[0].maxOverall) }, { t: v(e[1].maxOverall) }],
        ["Min. trading days", { t: v(e[0].minDays) }, { t: v(e[1].minDays) }],
      ]
    : [
        ["Consistency rule", { t: "Applies", good: false }, { t: "None", good: true }],
        ["News trading when funded", { t: "Allowed", good: true }, { t: "Challenge only", good: false }],
        ["Hedging when funded", { t: "Allowed", good: true }, { t: "Challenge only", good: false }],
        ["Fee refunded with", { t: "2nd payout" }, { t: "1st payout", good: true }],
      ];
  const href = instant ? "https://fundingyourtrades.com/faq/instant-funding-models-compared/" : "https://fundingyourtrades.com/faq/fyt-classic-vs-fyt-prime/";
  const mark = (c: Cell) =>
    c.good === undefined ? null : c.good ? (
      <span className="flex size-[16px] shrink-0 items-center justify-center rounded-full bg-[#22c55e]"><Svg d={IC.check} size={9} color="#04210f" w={3.4} /></span>
    ) : (
      <span className="flex size-[16px] shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(255,255,255,0.1)" }}><Svg d="M7 7l10 10M17 7L7 17" size={8} color="#c7d2e6" w={3} /></span>
    );
  return (
    <div className="overflow-hidden rounded-[16px]" style={{ background: "rgba(0,0,0,0.25)", border: `1px solid ${LINE}` }}>
      <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-[6px] px-[10px] py-[8px]">
        <span />
        {ids.map((id, k) => {
          const on = id === p.plan;
          return (
            <button key={id} type="button" onClick={() => p.setPlan(id)} aria-pressed={on} className="h-[30px] cursor-pointer rounded-full border-0 text-[12px] font-bold uppercase tracking-[0.08em]" style={{ background: on ? BLUE : "rgba(255,255,255,0.06)", color: on ? "#fff" : SOFT }}>
              {names[k]}
            </button>
          );
        })}
      </div>
      {rows.map(([k, a, b]) => (
        <div key={k} className="grid grid-cols-[1.25fr_1fr_1fr] items-center gap-[6px] px-[12px] py-[9px] text-[12.5px]" style={{ borderTop: "1px solid rgba(148,178,255,0.08)" }}>
          <span style={{ color: SOFT }}>{k}</span>
          {[a, b].map((c, j) => (
            <span key={j} className="flex items-center justify-center gap-[6px] text-center font-semibold leading-tight" style={{ color: ids[j] === p.plan ? "#fff" : MUTED }}>
              {mark(c)}
              {c.t}
            </span>
          ))}
        </div>
      ))}
      <a href={href} target="_blank" rel="noopener noreferrer" className="block px-[12px] py-[9px] text-center text-[12px] font-semibold text-[#93c5fd] no-underline hover:underline" style={{ borderTop: "1px solid rgba(148,178,255,0.08)" }}>
        Full comparison ↗
      </a>
    </div>
  );
}

/** Platform logo + name in the switch (as before, just larger so both logos read clearly). */
function PlatformMark({ id, on }: { id: PlatformId; on: boolean }) {
  const pl = PLATFORMS.find((x) => x.id === id)!;
  return (
    <>
      {/* Logos in their real colours (no white-out), slightly dimmed when not picked. */}
      <img src={pl.logo} alt="" className={`${id === "platform-5" ? "h-[24px]" : "h-[22px]"} w-auto transition-opacity duration-300`} style={{ opacity: on ? 1 : 0.7 }} />
      <span>{pl.label}</span>
    </>
  );
}

function PlatformSeg({ p }: { p: Pick }) {
  return (
    <Seg
      items={PLATFORMS.map((x) => x.id)}
      value={p.platform}
      onPick={p.setPlatform}
      size={52}
      render={(id, on) => <PlatformMark id={id} on={on} />}
    />
  );
}

function CodeLine({ p }: { p: Pick }) {
  const code = OFFERS[p.offer].code;
  const [copied, setCopied] = useState(false);
  if (p.co.auto)
    return (
      <span className="flex items-center justify-center gap-[8px] text-[12.5px]" style={{ color: SOFT }}>
        <span className="flex size-[18px] items-center justify-center rounded-full bg-[#22c55e]"><Svg d={IC.check} size={11} color="#04210f" w={3} /></span>
        Code <b className="text-white" style={{ fontFamily: MONO }}>{code}</b> applied automatically
      </span>
    );
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(code).then(() => setCopied(true)).catch(() => {});
      }}
      className="mx-auto flex cursor-pointer items-center gap-[8px] rounded-full border-0 bg-transparent text-[12.5px]"
      style={{ color: SOFT }}
    >
      Enter <b className="text-white" style={{ fontFamily: MONO }}>{code}</b> at checkout · <span className="text-[#93c5fd]">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

function PerkGrid({ p, cols = 3 }: { p: Pick; cols?: 2 | 3 }) {
  const list = perks(p);
  return (
    <div className={`grid gap-[8px] ${cols === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {list.map((k) =>
        cols === 3 ? (
          <div key={k.label} className="flex flex-col items-center gap-[6px] rounded-[16px] px-[6px] pb-[10px] pt-[12px] text-center" style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(148,178,255,0.1)" }}>
            <span className="relative flex size-[34px] items-center justify-center rounded-[11px]" style={{ background: "rgba(59,130,246,0.14)" }}>
              <Svg d={k.d} />
              <span className="absolute -right-[4px] -top-[4px] flex size-[14px] items-center justify-center rounded-full bg-[#22c55e]"><Svg d={IC.check} size={9} color="#04210f" w={3.2} /></span>
            </span>
            <span className="text-[11.5px] font-semibold leading-[1.2]">{k.label}</span>
            <span className="text-[9px] font-semibold tracking-[0.08em]" style={{ color: k.challengeOnly ? MUTED : "#86efac" }}>{k.challengeOnly ? "IN CHALLENGE" : "ALWAYS"}</span>
          </div>
        ) : (
          <span key={k.label} className="flex items-center gap-[8px] text-[12.5px] font-medium">
            <Svg d={k.d} size={16} color="#4ade80" w={2} />
            <span>
              {k.label}
              {k.challengeOnly && <span style={{ color: MUTED }}> · challenge</span>}
            </span>
          </span>
        ),
      )}
    </div>
  );
}


/** One-row offer switch with a single detail line under it. */
/* ------------------------------ welcome gift ------------------------------ */

const GIFT_KEY = "fyt_welcome_gift_v1";
const GIFT_MS = 24 * 60 * 60 * 1000;

function readGift(): number | null {
  try {
    const v = Number(window.localStorage.getItem(GIFT_KEY) || 0);
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

/** Ticking "hh mm ss" until an absolute time. */
function useLeft(until: number | null): { ms: number; parts: [string, string][] } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [until]);
  const ms = until ? Math.min(GIFT_MS, Math.max(0, until - now)) : 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    ms,
    parts: [
      [pad(Math.floor(ms / 36e5)), "h"],
      [pad(Math.floor(ms / 6e4) % 60), "m"],
      [pad(Math.floor(ms / 1e3) % 60), "s"],
    ],
  };
}

const GiftIcon = "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7Zm0 0c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7Z";

/** Confetti burst from the middle of the screen. */
function Confetti() {
  const pieces = useRef(
    Array.from({ length: 70 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 70 + Math.random() * 0.4;
      const d = 140 + Math.random() * 260;
      return {
        x: Math.cos(a) * d,
        y: Math.sin(a) * d - 120,
        r: Math.random() * 720 - 360,
        c: ["#fde68a", "#f59e0b", "#60a5fa", "#93c5fd", "#4ade80", "#f472b6", "#ffffff"][i % 7],
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 10,
        delay: Math.random() * 0.15,
      };
    }),
  ).current;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[40%] z-[2]">
      {pieces.map((pc, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-[2px]"
          style={{ width: pc.w, height: pc.h, background: pc.c }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: pc.x, y: [0, pc.y, pc.y + 260], rotate: pc.r, opacity: [1, 1, 0] }}
          transition={{ duration: 2.2, delay: pc.delay, ease: [0.12, 0.8, 0.3, 1], times: [0, 0.45, 1] }}
        />
      ))}
    </div>
  );
}

function GiftModal({ p, onClose }: { p: Pick; onClose: () => void }) {
  const reduce = useReducedMotion();
  const opened = p.giftAt !== null;
  const { parts } = useLeft(p.giftAt ? p.giftAt + GIFT_MS : null);
  const [burst, setBurst] = useState(0);
  const [copied, setCopied] = useState(false);
  // No body scroll-lock: on this page locking the body collapses the document
  // and throws the visitor back to the top. The overlay covers the screen anyway.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const unlock = () => {
    p.unlockGift();
    setBurst((b) => b + 1);
  };
  return createPortal(
    <motion.div className="fyt-rd fixed inset-0 z-[2147483100] flex items-center justify-center overscroll-contain p-[16px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Welcome gift">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default border-0 p-0" style={{ background: "rgba(3,6,13,0.78)", backdropFilter: "blur(8px)" }} />
      {burst > 0 && !reduce && <Confetti key={burst} />}
      <motion.div
        className="relative w-full max-w-[400px] overflow-hidden rounded-[28px] px-[22px] pb-[22px] pt-[30px] text-center text-white"
        style={{ background: "radial-gradient(120% 70% at 50% 0%, #1e3a8a 0%, #0a1433 55%, #060c1d 100%)", border: "1px solid rgba(253,230,138,0.35)", boxShadow: "0 60px 120px -40px rgba(245,158,11,0.45), inset 0 1px 0 rgba(255,255,255,0.15)" }}
        initial={reduce ? false : { scale: 0.92, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        <button type="button" onClick={onClose} aria-label="Close gift" className="absolute right-[12px] top-[12px] flex size-[34px] cursor-pointer items-center justify-center rounded-full border-0 text-white" style={{ background: "rgba(255,255,255,0.08)" }}>
          <Svg d="M6 6l12 12M18 6L6 18" size={14} color="#fff" w={2.2} />
        </button>
        <motion.span
          className="mx-auto mb-[16px] flex size-[76px] items-center justify-center rounded-[24px]"
          style={{ background: "linear-gradient(135deg,#fde68a,#f59e0b)", boxShadow: "0 20px 40px -12px rgba(245,158,11,0.8)" }}
          animate={reduce || opened ? undefined : { rotate: [0, -8, 8, -6, 6, 0], scale: [1, 1.04, 1] }}
          transition={reduce || opened ? undefined : { duration: 1.2, repeat: Infinity, repeatDelay: 0.8 }}
        >
          <Svg d={GiftIcon} size={38} color="#1f1300" w={1.8} />
        </motion.span>
        <AnimatePresence mode="wait" initial={false}>
          {!opened ? (
            <motion.div key="closed" exit={{ opacity: 0, y: -10 }} className="flex flex-col items-center gap-[10px]">
              <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#fde68a]">New to FYT?</span>
              <h3 className="m-0 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em]">There's a welcome gift with your name on it.</h3>
              <p className="m-0 text-[14px]" style={{ color: SOFT }}>One tap to reveal it. Once opened, it's yours for 24 hours.</p>
              <button type="button" onClick={unlock} className="mt-[8px] flex h-[58px] w-full cursor-pointer items-center justify-center gap-[10px] rounded-[18px] border-0 text-[17px] font-bold text-[#1f1300]" style={{ background: "linear-gradient(180deg,#fde68a,#f59e0b)", boxShadow: "0 18px 36px -14px rgba(245,158,11,0.9)" }}>
                <Svg d={GiftIcon} size={20} color="#1f1300" w={2} />
                Open my gift
              </button>
            </motion.div>
          ) : (
            <motion.div key="open" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: 0.1 }} className="flex flex-col items-center gap-[12px]">
              <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#86efac]">Gift unlocked</span>
              <span className="text-[54px] font-bold leading-none tracking-[-0.04em]" style={{ background: "linear-gradient(180deg,#fff,#fde68a)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>45% OFF</span>
              <div className="flex flex-col gap-[6px] text-[14px] font-medium">
                {OFFERS.welcome.extras.map((x) => (
                  <span key={x} className="flex items-center justify-center gap-[8px]">
                    <Svg d={IC.check} size={14} color="#4ade80" w={3} />
                    {x}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void navigator.clipboard?.writeText(OFFERS.welcome.code).then(() => setCopied(true)).catch(() => {})}
                className="flex cursor-pointer items-center gap-[8px] rounded-[12px] px-[14px] py-[9px] text-[15px] font-bold tracking-[0.06em] text-white"
                style={{ background: "rgba(255,255,255,0.07)", border: "1.5px dashed rgba(253,230,138,0.6)" }}
              >
                <Svg d={IC.tag} size={14} color="#fde68a" w={2} />
                {OFFERS.welcome.code}
                <span className="text-[11px] font-semibold tracking-normal text-[#fde68a]">{copied ? "Copied" : "Auto-applied"}</span>
              </button>
              <span className="flex items-center gap-[8px] text-[13px] text-[#fecaca]">
                <span className="relative flex size-[7px]">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#ef4444] opacity-60" />
                  <span className="relative size-[7px] rounded-full bg-[#ef4444]" />
                </span>
                Yours for
                <b className="tabular text-white">{parts.map(([v, u]) => `${v}${u}`).join(" ")}</b>
              </span>
              <button type="button" onClick={onClose} className="mt-[6px] flex h-[56px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[18px] border-0 text-[16px] font-bold text-white" style={{ background: BLUE, boxShadow: "0 18px 36px -14px rgba(37,99,235,0.95)" }}>
                Use my gift
                <Svg d="M5 12h14M13 6l6 6-6 6" size={16} color="#fff" w={2.6} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

function OfferSwitch({ p }: { p: Pick }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    if (p.giftAt) {
      p.setOffer("welcome");
      // Land back on the pricing card, not the top of the page.
      window.setTimeout(() => document.getElementById("challenge")?.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
    }
  };
  const gift = useLeft(p.giftAt ? p.giftAt + GIFT_MS : null);
  const giftLive = WELCOME_ON && p.giftAt !== null && gift.ms > 0;
  const giftGone = !WELCOME_ON || (p.giftAt !== null && gift.ms <= 0);
  if (!WELCOME_ON && p.offer === "launch") return null;
  const glass = { background: "linear-gradient(180deg, rgba(255,255,255,0.07), rgba(255,255,255,0.02))", border: "1px solid rgba(255,255,255,0.12)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)" };
  const pill = { background: "linear-gradient(180deg, rgba(255,255,255,0.2), rgba(147,197,253,0.08))", border: "1px solid rgba(255,255,255,0.32)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), 0 14px 30px -14px rgba(59,130,246,0.75)" };
  const welcomeOn = p.offer === "welcome" && giftLive;
  return (
    <div className="flex flex-col gap-[10px]">
      <div className={`relative grid ${giftGone ? "grid-cols-1" : "grid-cols-2"} rounded-[20px] p-[5px]`} role="radiogroup" aria-label="Choose your offer" style={glass}>
        {!giftGone && (
          <span aria-hidden="true" className="absolute bottom-[5px] top-[5px] rounded-[15px] transition-[left] duration-300" style={{ left: welcomeOn ? "50%" : 5, width: "calc(50% - 5px)", ...pill }} />
        )}
        <button type="button" role="radio" aria-checked={!welcomeOn} onClick={() => p.setOffer("launch")} className={`relative z-[1] flex h-[56px] cursor-pointer flex-col items-center justify-center rounded-[15px] border-0 transition-colors ${giftGone ? "" : "bg-transparent"}`} style={{ color: !welcomeOn ? "#fff" : MUTED, ...(giftGone ? pill : {}) }}>
          <span className="text-[18px] font-semibold leading-none tracking-[-0.02em]">{OFFERS.launch.title}</span>
          <span className="mt-[4px] text-[11px] font-medium" style={{ color: !welcomeOn ? "#bfdbfe" : MUTED }}>{OFFERS.launch.who}</span>
        </button>
        {!giftGone &&
          (giftLive ? (
            <button type="button" role="radio" aria-checked={welcomeOn} onClick={() => p.setOffer("welcome")} className="relative z-[1] flex h-[56px] cursor-pointer flex-col items-center justify-center rounded-[15px] border-0 bg-transparent" style={{ color: welcomeOn ? "#fff" : MUTED }}>
              <span className="flex items-center gap-[6px] text-[18px] font-semibold leading-none tracking-[-0.02em]">
                <Svg d={GiftIcon} size={15} color="#fde68a" w={2} />
                45% OFF
              </span>
              <span className="mt-[4px] text-[11px] font-medium" style={{ color: welcomeOn ? "#fde68a" : MUTED }}>1 free account · 5% cashback</span>
            </button>
          ) : (
            <motion.button
              type="button"
              onClick={() => setOpen(true)}
              className="relative z-[1] flex h-[56px] cursor-pointer items-center justify-center gap-[9px] overflow-hidden rounded-[15px] border-0 px-[8px] text-left"
              style={{ background: "linear-gradient(135deg, rgba(253,230,138,0.18), rgba(245,158,11,0.08))", boxShadow: "inset 0 0 0 1px rgba(253,230,138,0.4)" }}
              animate={reduce ? undefined : { boxShadow: ["inset 0 0 0 1px rgba(253,230,138,0.4), 0 0 0 0 rgba(245,158,11,0)", "inset 0 0 0 1px rgba(253,230,138,0.7), 0 0 26px -4px rgba(245,158,11,0.55)", "inset 0 0 0 1px rgba(253,230,138,0.4), 0 0 0 0 rgba(245,158,11,0)"] }}
              transition={reduce ? undefined : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            >
              <motion.span className="flex size-[32px] shrink-0 items-center justify-center rounded-[10px]" style={{ background: "linear-gradient(135deg,#fde68a,#f59e0b)" }} animate={reduce ? undefined : { rotate: [0, -10, 10, -6, 0] }} transition={reduce ? undefined : { duration: 0.9, repeat: Infinity, repeatDelay: 2 }}>
                <Svg d={GiftIcon} size={17} color="#1f1300" w={2} />
              </motion.span>
              <span className="flex flex-col leading-tight">
                <span className="text-[14px] font-bold text-white">New to FYT?</span>
                <span className="text-[11px] font-semibold text-[#fde68a]">Tap to open your gift</span>
              </span>
            </motion.button>
          ))}
      </div>
      <OfferDetails p={p} giftParts={welcomeOn ? gift.parts : null} />
      <AnimatePresence>{open && <GiftModal p={p} onClose={close} />}</AnimatePresence>
    </div>
  );
}

/** One slim bar under the switch: countdown (red alert) plus the auto-applied code. */
function OfferDetails({ p, giftParts }: { p: Pick; giftParts: [string, string][] | null }) {
  const hw = p.offer === "halloween";
  const launchParts = useCountdown(hw ? HALLOWEEN_END : PROMO_DEADLINE);
  const reduce = useReducedMotion();
  const o = OFFERS[p.offer];
  const parts = giftParts ?? launchParts;
  const gift = !!giftParts || hw;
  return (
    <motion.div
      className="flex h-[44px] items-center justify-between gap-[10px] rounded-[14px] pl-[12px] pr-[6px]"
      style={{ background: gift ? "linear-gradient(90deg, rgba(245,158,11,0.16), rgba(245,158,11,0.04))" : "linear-gradient(90deg, rgba(239,68,68,0.16), rgba(239,68,68,0.04))", border: `1px solid ${gift ? "rgba(253,230,138,0.38)" : "rgba(248,113,113,0.38)"}` }}
      animate={reduce ? undefined : { boxShadow: ["0 0 0 0 rgba(239,68,68,0)", `0 0 22px -4px ${gift ? "rgba(245,158,11,0.45)" : "rgba(239,68,68,0.45)"}`, "0 0 0 0 rgba(239,68,68,0)"] }}
      transition={reduce ? undefined : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
    >
      <span className="flex items-center gap-[8px]" aria-label={`${gift ? "Gift" : "Offer"} ends in ${parts.map(([v, u]) => v + u).join(" ")}`}>
        <span className="relative flex size-[8px]">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#ef4444] opacity-60" />
          <span className="relative size-[8px] rounded-full bg-[#ef4444]" />
        </span>
        <span className="text-[12px] font-medium text-[#fecaca]">{hw ? (halloweenStage() === "open" ? "Vault closes in" : "Final hours") : gift ? "Gift ends in" : "Ends in"}</span>
        <span className="tabular text-[15px] font-semibold tracking-[0.01em] text-white">
          {parts.map(([v, u]) => (
            <span key={u} className="mr-[4px] last:mr-0">
              {v}
              <span className="text-[11px] font-medium text-[#fca5a5]">{u}</span>
            </span>
          ))}
        </span>
      </span>
      <span className="flex items-center gap-[6px] rounded-[10px] px-[10px] py-[6px] text-[12px] font-semibold text-white" style={{ background: "rgba(255,255,255,0.07)", border: "1px dashed rgba(255,255,255,0.22)" }}>
        <Svg d={IC.tag} size={12} color={gift ? "#fde68a" : "#93c5fd"} w={2} />
        {o.code}
        <Svg d={IC.check} size={12} color="#4ade80" w={3} />
      </span>
    </motion.div>
  );
}

/* ------------------------------ Halloween vault ----------------------------- */

/** Brushed-steel dial that turns when the vault opens. */
function VaultDial({ open }: { open: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      className="relative flex size-[58px] shrink-0 items-center justify-center rounded-full"
      style={{ background: "conic-gradient(from 0deg, #c9d8ff, #4a66b8, #dbe5ff, #3a5299, #c9d8ff, #4a66b8, #dbe5ff, #3a5299, #c9d8ff)", boxShadow: `inset 0 0 0 4px #0c1a45, 0 0 0 1px rgba(191,219,254,0.35), 0 10px 26px -8px rgba(0,0,0,0.8)` }}
      animate={{ rotate: open ? 210 : 0 }}
      transition={reduce ? { duration: 0 } : { duration: 1.1, ease: [0.3, 0.7, 0.2, 1] }}
    >
      {Array.from({ length: 12 }, (_, k) => (
        <span key={k} className="absolute left-1/2 top-[5px] h-[5px] w-px -translate-x-1/2" style={{ background: "rgba(12,26,69,0.55)", transform: `rotate(${k * 30}deg)`, transformOrigin: "50% 24px" }} />
      ))}
      <span className="absolute inset-[15px] rounded-full" style={{ background: "radial-gradient(circle at 40% 35%, #1b2f6e, #08112c 70%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.15)" }} />
      <span className="absolute left-1/2 top-[4px] h-[11px] w-[3px] -translate-x-1/2 rounded-full" style={{ background: EMBER, boxShadow: `0 0 10px ${EMBER}` }} />
    </motion.span>
  );
}

/** The 6 treats as selectable rows (2 columns from tablet up). */
function TreatGrid({ p, cols = 2 }: { p: Pick; cols?: 1 | 2 }) {
  const count = p.treats.length;
  return (
    <div className={`grid grid-cols-1 gap-[6px] ${cols === 2 ? "sm:grid-cols-2" : ""}`}>
      {TREATS.map((t) => {
        const on = p.treats.includes(t.id);
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={on}
            onClick={() => p.toggleTreat(t.id)}
            className="flex min-h-[52px] cursor-pointer items-center gap-[10px] rounded-[14px] px-[10px] py-[7px] text-left text-white transition-[background,border-color,opacity] duration-200"
            style={{ border: `1px solid ${on ? "rgba(255,138,61,0.75)" : "rgba(148,178,255,0.12)"}`, background: on ? "linear-gradient(135deg, rgba(255,138,61,0.18), rgba(37,99,235,0.1))" : "rgba(255,255,255,0.025)", opacity: count >= TREAT_PICKS && !on ? 0.62 : 1 }}
          >
            <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[10px]" style={{ background: on ? "rgba(255,138,61,0.2)" : "rgba(59,130,246,0.14)" }}>
              <Svg d={t.d} size={15} color={on ? EMBER_SOFT : "#93c5fd"} w={1.9} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="text-[13px] font-semibold">{t.name}</span>
              <span className="text-[11px] leading-[1.25]" style={{ color: on ? "#fed7aa" : MUTED }}>{t.line}</span>
            </span>
            <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full" style={{ border: `1.5px solid ${on ? EMBER : "#4b5568"}`, background: on ? EMBER : "transparent" }}>
              {on && <Svg d={IC.check} size={10} color="#1a0a00" w={3.4} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TreatDots({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-[5px]">
      {Array.from({ length: TREAT_PICKS }, (_, k) => (
        <span key={k} className="h-[5px] w-[22px] rounded-full transition-colors duration-300" style={{ background: k < count ? EMBER : "rgba(255,255,255,0.14)" }} />
      ))}
    </span>
  );
}

/** Live "closes in" inside the vault card (replaces the separate countdown bar). */
function VaultClock() {
  const parts = useCountdown(HALLOWEEN_END);
  return (
    <span className="ml-[6px] inline-flex items-center gap-[5px] rounded-full px-[7px] py-[2px] align-middle normal-case tracking-normal" style={{ background: "rgba(0,0,0,0.28)", color: "#ffd9bf" }}>
      <span className="relative flex size-[6px]">
        <span className="absolute inset-0 animate-ping rounded-full bg-[#ef4444] opacity-60" />
        <span className="relative size-[6px] rounded-full bg-[#ef4444]" />
      </span>
      <span className="tabular text-[10.5px] font-semibold">{parts.map(([v, u]) => `${v}${u}`).join(" ")}</span>
    </span>
  );
}

/** Replaces the offer switch while Halloween runs: one card, tap to open, pick 2 treats. */
function VaultCard({ p }: { p: Pick }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(() => p.treats.length > 0);
  const count = p.treats.length;
  return (
    <div id="fyt-vault" className="flex flex-col gap-[10px]">
      <motion.button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex w-full cursor-pointer items-center gap-[14px] overflow-hidden rounded-[22px] border-0 p-[14px] text-left text-white"
        style={{ background: "linear-gradient(150deg, #2448b8 0%, #142c74 42%, #0a1434 100%)", boxShadow: "0 0 0 1px rgba(147,197,253,0.38), 0 30px 60px -30px rgba(37,99,235,0.95), inset 0 1px 0 rgba(255,255,255,0.2)" }}
        animate={reduce || open ? undefined : { boxShadow: ["0 0 0 1px rgba(147,197,253,0.38), 0 30px 60px -30px rgba(37,99,235,0.95), inset 0 1px 0 rgba(255,255,255,0.2)", `0 0 0 1px rgba(255,138,61,0.6), 0 26px 60px -22px rgba(255,138,61,0.55), inset 0 1px 0 rgba(255,255,255,0.2)`, "0 0 0 1px rgba(147,197,253,0.38), 0 30px 60px -30px rgba(37,99,235,0.95), inset 0 1px 0 rgba(255,255,255,0.2)"] }}
        transition={reduce || open ? undefined : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      >
        {!reduce && (
          <motion.span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-[40%]" style={{ background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.14), transparent)" }} initial={{ left: "-50%" }} animate={{ left: ["-50%", "130%"] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }} />
        )}
        <span aria-hidden="true" className="pointer-events-none absolute -right-[40px] -top-[50px] size-[150px] rounded-full" style={{ background: `radial-gradient(circle, rgba(255,138,61,0.22), transparent 65%)` }} />
        <VaultDial open={open} />
        <span className="relative flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.18em]" style={{ color: EMBER_SOFT }}><span className="hidden sm:inline">Halloween · </span>The Haunted Vault <VaultClock /></span>
          <span className="text-[18px] font-semibold leading-[1.1] tracking-[-0.025em] sm:text-[21px]">
            45% OFF <span style={{ color: EMBER_SOFT }}>+ 1 free account instantly</span>
          </span>
          {open ? (
            <span className="text-[12px] font-medium text-[#bfdbfe]">{count >= TREAT_PICKS ? "Vault unlocked. Treats saved." : `Pick any ${TREAT_PICKS} treats below · ${count}/${TREAT_PICKS}`}</span>
          ) : (
            <span className="relative mt-[3px] inline-flex w-fit items-center gap-[6px] overflow-hidden rounded-full py-[4px] pl-[8px] pr-[10px] text-[11.5px] font-semibold" style={{ color: "#ffd9bf", background: "rgba(255,138,61,0.12)", border: "1px solid rgba(255,138,61,0.45)" }}>
              {!reduce && (
                <motion.span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-[40%]" style={{ background: "linear-gradient(100deg, transparent, rgba(255,214,180,0.35), transparent)" }} initial={{ left: "-50%" }} animate={{ left: ["-50%", "140%"] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.6, ease: "easeInOut" }} />
              )}
              <Svg d="M7 11V8a5 5 0 0 1 9.6-2M5 11h14v10H5z" size={12} color={EMBER_SOFT} w={2.2} />
              Tap to open · pick {TREAT_PICKS} free treats
            </span>
          )}
        </span>
        <motion.span className="relative flex size-[30px] shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(255,255,255,0.1)" }} animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3 }}>
          <Svg d="M6 9l6 6 6-6" size={14} color="#fff" w={2.4} />
        </motion.span>
      </motion.button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="treats" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
            <div className="flex flex-col gap-[8px] rounded-[20px] p-[10px]" style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${LINE}` }}>
              <div className="flex items-center justify-between px-[4px] pt-[2px]">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">Pick your {TREAT_PICKS} treats</span>
                <TreatDots count={count} />
              </div>
              <TreatGrid p={p} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "Your vault" line above the CTA: the deal plus the 2 chosen treats (empty slots open the picker). */
function VaultSummary({ p, onPick }: { p: Pick; onPick: () => void }) {
  const names = p.treats.map((id) => TREATS.find((t) => t.id === id)?.name ?? id);
  const chip = "flex h-[28px] items-center gap-[6px] rounded-full px-[10px] text-[11.5px] font-semibold";
  return (
    <div className="flex flex-wrap items-center gap-[6px]">
      <span className="mr-[2px] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">Your vault</span>
      <span className={chip} style={{ background: "rgba(59,130,246,0.18)", color: "#dbeafe" }}>45% OFF</span>
      <span className={chip} style={{ background: "rgba(59,130,246,0.18)", color: "#dbeafe" }}>+ 1 free account instantly</span>
      {Array.from({ length: TREAT_PICKS }, (_, k) =>
        names[k] ? (
          <button key={k} type="button" onClick={onPick} className={`${chip} cursor-pointer`} style={{ background: "rgba(255,138,61,0.16)", color: "#ffd9bf", border: "1px solid rgba(255,138,61,0.4)" }}>
            <Svg d={IC.check} size={10} color={EMBER_SOFT} w={3} />
            {names[k]}
          </button>
        ) : (
          <button key={k} type="button" onClick={onPick} className={`${chip} cursor-pointer bg-transparent`} style={{ border: "1px dashed rgba(255,138,61,0.55)", color: EMBER_SOFT }}>
            + Pick treat {k + 1}
          </button>
        ),
      )}
    </div>
  );
}

/** Treat picker as a sheet, right where the visitor is. No scrolling the page around. */
function TreatSheet({ p, onClose }: { p: Pick; onClose: () => void }) {
  const reduce = useReducedMotion();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const count = p.treats.length;
  const done = count >= TREAT_PICKS;
  return createPortal(
    <motion.div className="fyt-rd fixed inset-0 z-[2147483100] flex items-end justify-center sm:items-center sm:p-[16px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Pick your treats">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default border-0 p-0" style={{ background: "rgba(3,6,13,0.72)", backdropFilter: "blur(6px)" }} />
      <motion.div
        className="relative flex max-h-[92vh] w-full max-w-[560px] flex-col gap-[12px] overflow-y-auto rounded-t-[26px] p-[16px] pb-[max(16px,env(safe-area-inset-bottom))] text-white sm:rounded-[26px] sm:p-[20px]"
        style={{ background: "radial-gradient(120% 60% at 50% 0%, #1b3488 0%, #0a1433 55%, #060c1d 100%)", border: "1px solid rgba(147,197,253,0.3)", boxShadow: "0 -30px 80px -30px rgba(37,99,235,0.6)" }}
        initial={reduce ? false : { y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
      >
        <div className="flex items-center gap-[12px]">
          <VaultDial open={done} />
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.18em]" style={{ color: EMBER_SOFT }}>Free with your account</span>
            <span className="text-[20px] font-semibold leading-tight tracking-[-0.02em]">Pick your {TREAT_PICKS} treats</span>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-[34px] shrink-0 cursor-pointer items-center justify-center self-start rounded-full border-0" style={{ background: "rgba(255,255,255,0.08)" }}>
            <Svg d="M6 6l12 12M18 6L6 18" size={14} color="#fff" w={2.2} />
          </button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[12.5px]" style={{ color: SOFT }}>{done ? "Both treats locked in." : `${count}/${TREAT_PICKS} picked`}</span>
          <TreatDots count={count} />
        </div>
        <TreatGrid p={p} />
        <a href={p.co.href} className="mt-[4px] flex h-[56px] shrink-0 items-center justify-between rounded-[18px] pl-[18px] pr-[8px] text-white no-underline" style={{ background: done ? "linear-gradient(180deg,#5b95ff,#2563eb 55%,#1d4ed8)" : "rgba(255,255,255,0.08)", boxShadow: done ? "0 18px 36px -14px rgba(37,99,235,0.95)" : "none" }}>
          <span className="flex items-baseline gap-[8px]">
            <b className="text-[20px]">{money(p.price)}</b>
            <s className="text-[12px] text-[#bfdbfe]">{money(p.listTotal)}</s>
          </span>
          <span className="flex items-center gap-[6px] rounded-[12px] px-[14px] py-[10px] text-[14px] font-bold" style={{ background: done ? "#fff" : "rgba(255,255,255,0.1)", color: done ? "#2563eb" : "#fff" }}>
            {done ? "Get funded" : "Continue without treats"}
            <Svg d="M5 12h14M13 6l6 6-6 6" size={14} color={done ? "#2563eb" : "#fff"} w={2.6} />
          </span>
        </a>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

function scrollToTable() {
  document.getElementById("challenge")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const BAT = "M12 14c-1.2-2.4-3.4-3.4-6-3 1 .8 1.4 1.8 1.2 3-1.4-.9-3.3-1-5.2-.2 2.3.6 3.8 2 4.4 4 1.6-1.4 3.6-1.8 5.6-.8 2-1 4-.6 5.6.8.6-2 2.1-3.4 4.4-4-1.9-.8-3.8-.7-5.2.2-.2-1.2.2-2.2 1.2-3-2.6-.4-4.8.6-6 3Z";

/** Quiet Halloween layer behind the pricing section: moon, a few bats, rising embers, low fog. */
function HalloweenDecor() {
  const reduce = useReducedMotion();
  const embers = useRef(
    Array.from({ length: 14 }, (_, i) => ({
      left: `${(i * 71) % 100}%`,
      size: 2 + ((i * 7) % 3),
      dur: 7 + ((i * 13) % 7),
      delay: (i * 1.3) % 9,
      drift: ((i % 2 ? 1 : -1) * (10 + ((i * 5) % 20))),
    })),
  ).current;
  const bats = [
    { top: "9%", size: 26, dur: 26, delay: 0 },
    { top: "16%", size: 18, dur: 32, delay: 9 },
    { top: "6%", size: 14, dur: 38, delay: 18 },
  ];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Crescent moon */}
      <span className="absolute right-[6%] top-[40px] size-[70px] rounded-full lg:right-[8%] lg:top-[70px] lg:size-[96px]" style={{ boxShadow: "inset -16px 8px 0 0 #fde7c2", filter: "drop-shadow(0 0 22px rgba(255,190,120,0.45))", opacity: 0.5 }} />
      {/* Embers */}
      {!reduce &&
        embers.map((e, i) => (
          <motion.span
            key={i}
            className="absolute bottom-0 rounded-full"
            style={{ left: e.left, width: e.size, height: e.size, background: "#ffb47a", boxShadow: "0 0 8px 2px rgba(255,138,61,0.7)" }}
            initial={{ y: 0, x: 0, opacity: 0 }}
            animate={{ y: [0, -520], x: [0, e.drift], opacity: [0, 0.9, 0] }}
            transition={{ duration: e.dur, delay: e.delay, repeat: Infinity, ease: "easeOut" }}
          />
        ))}
      {/* Bats */}
      {!reduce &&
        bats.map((b, i) => (
          <motion.span key={i} className="absolute left-0" style={{ top: b.top }} initial={{ x: "-10vw" }} animate={{ x: ["-10vw", "110vw"], y: [0, -14, 6, -10, 0] }} transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: "linear" }}>
            <motion.svg width={b.size} height={b.size} viewBox="0 0 24 24" style={{ opacity: 0.4 }} animate={{ scaleY: [1, 0.55, 1] }} transition={{ duration: 0.35, repeat: Infinity }}>
              <path d={BAT} fill="#0b1230" stroke="rgba(147,197,253,0.5)" strokeWidth="0.6" />
            </motion.svg>
          </motion.span>
        ))}
      {/* Low fog */}
      <motion.span className="absolute -left-[20%] bottom-0 h-[180px] w-[140%]" style={{ background: "radial-gradient(50% 60% at 30% 100%, rgba(147,197,253,0.08), transparent 70%), radial-gradient(40% 50% at 75% 100%, rgba(255,138,61,0.07), transparent 70%)" }} animate={reduce ? undefined : { x: ["0%", "6%", "0%"] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
    </div>
  );
}

/* ------------------------------ clean card pieces ------------------------- */

function Hairline() {
  return <div aria-hidden="true" className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(148,178,255,0.18), transparent)" }} />;
}

/** Account sizes as one sliding track (same feel as the platform switch). */
function SizeTrack({ p }: { p: Pick }) {
  const n = p.sizes.length;
  const idx = Math.min(p.i, n - 1);
  return (
    <div className="relative grid rounded-full p-[4px]" style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))`, background: "rgba(255,255,255,0.04)", border: `1px solid ${LINE}` }}>
      <span aria-hidden="true" className="absolute bottom-[4px] top-[4px] rounded-full transition-[left] duration-300" style={{ left: `calc(4px + ${idx} * (100% - 8px) / ${n})`, width: `calc((100% - 8px) / ${n})`, background: BLUE, boxShadow: "0 8px 20px -10px rgba(37,99,235,0.9)" }} />
      {p.sizes.map((z, j) => {
        const on = j === idx;
        return (
          <button key={z} type="button" aria-pressed={on} onClick={() => p.setI(j)} className="relative z-[1] h-[42px] cursor-pointer rounded-full border-0 bg-transparent text-[13px] font-bold transition-colors sm:text-[14px]" style={{ color: on ? "#fff" : SOFT }}>
            {fmtSize(z)}
          </button>
        );
      })}
    </div>
  );
}

/** The four key rules in one clean strip, divided by hairlines. */
function SpecStrip({ p, compact = false }: { p: Pick; compact?: boolean }) {
  return (
    <div className="grid shrink-0 grid-cols-2 gap-px overflow-hidden rounded-[18px] sm:grid-cols-4" style={{ background: "rgba(148,178,255,0.12)", border: "1px solid rgba(148,178,255,0.12)" }}>
      {rules(p).map(([v, l]) => (
        <span key={l} className={`flex flex-col items-center justify-center text-center ${compact ? "gap-[4px] px-[4px] py-[10px]" : "gap-[5px] px-[8px] py-[14px]"}`} style={{ background: "#0a1330" }}>
          <span className={`font-bold leading-none tracking-[-0.01em] text-white ${compact ? "text-[15px]" : "text-[17px]"}`}>{v}</span>
          <span className={`font-medium leading-tight ${compact ? "text-[10px]" : "text-[11px]"}`} style={{ color: MUTED }}>{l}</span>
        </span>
      ))}
    </div>
  );
}

/** What's included, as quiet chips. */
function PerkChips({ p }: { p: Pick }) {
  return (
    <div className="flex flex-wrap gap-[6px]">
      {perks(p).map((k) => (
        <span key={k.label} className="flex h-[30px] items-center gap-[6px] rounded-full px-[11px] text-[12px] font-medium text-[#dbe4f5]" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(148,178,255,0.12)" }}>
          <Svg d={k.d} size={13} color="#4ade80" w={2} />
          {k.label}
          {k.challengeOnly && <span style={{ color: MUTED }}>· challenge</span>}
        </span>
      ))}
    </div>
  );
}

/** "Your account" recap right above the button: size, model, type and platform. */
function OrderSummary({ p }: { p: Pick }) {
  const plat = PLATFORMS.find((x) => x.id === p.platform)!;
  const type = p.plans.find((x) => x.id === p.plan)?.label ?? "";
  return (
    <div className="flex items-center justify-between gap-[12px]">
      <div className="flex min-w-0 flex-col gap-[3px]">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">Your account</span>
        <span className="flex flex-wrap items-baseline gap-x-[8px] gap-y-[2px]">
          <Roll value={fmtSize(p.size)} className="text-[24px] font-bold leading-none tracking-[-0.02em] text-white" />
          <span className="text-[14px] font-semibold text-[#dbe4f5]">{p.step} · {type}</span>
        </span>
      </div>
      <span className="flex h-[34px] shrink-0 items-center gap-[7px] rounded-full px-[12px] text-[12.5px] font-semibold text-white" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(148,178,255,0.18)" }}>
        <img src={plat.logo} alt="" className={`${p.platform === "platform-5" ? "h-[19px]" : "h-[17px]"} w-auto`} />
        {plat.label}
      </span>
    </div>
  );
}

/* ============================ The pricing section ============================ */

const MODEL_COPY: Record<StepId, { mark: string; line: string; short: string }> = {
  "1-Step": { mark: "1", line: "One target. No time limit.", short: "One target" },
  "2-Step": { mark: "2", line: "Two phases. More room to trade.", short: "More room" },
  Instant: { mark: "0", line: "Skip the evaluation.", short: "No evaluation" },
};

/** The three models, always at the top so nobody has to scroll to compare. */
function ModelTabs({ p }: { p: Pick }) {
  return (
    <div className="grid grid-cols-3 gap-[8px] pt-[6px] lg:grid-cols-1 lg:gap-[12px]" role="tablist" aria-label="Challenge model">
      {STEPS.map((m) => {
        const on = m === p.step;
        const fromOld = getEntry(m, "prime", "match-trader", STEP_SIZES[m][0])?.priceOld ?? 0;
        return (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => p.setStep(m)}
            className="relative flex cursor-pointer flex-col items-center gap-[4px] rounded-[18px] px-[6px] py-[12px] text-white transition-[background,border-color,box-shadow] duration-300 lg:flex-row lg:items-center lg:gap-[14px] lg:px-[16px] lg:py-[14px] lg:text-left"
            style={{
              border: `1.5px solid ${on ? "rgba(96,165,250,0.85)" : LINE}`,
              background: on ? "linear-gradient(180deg, rgba(59,130,246,0.32), rgba(37,99,235,0.08))" : "rgba(255,255,255,0.03)",
              boxShadow: on ? "0 24px 50px -28px rgba(37,99,235,0.95)" : "none",
            }}
          >
            {m === "Instant" && (
              <span className="absolute -top-[9px] left-1/2 z-[1] -translate-x-1/2 whitespace-nowrap rounded-full px-[8px] py-[2px] text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#1f1300] lg:left-auto lg:right-[14px] lg:translate-x-0" style={{ background: "linear-gradient(135deg,#fde68a,#f59e0b)", boxShadow: "0 6px 16px -6px rgba(245,158,11,0.8)" }}>
                Popular
              </span>
            )}
            <span className="hidden size-[44px] shrink-0 items-center justify-center rounded-[14px] text-[17px] font-bold lg:flex" style={{ background: on ? BLUE : "rgba(255,255,255,0.07)" }}>{MODEL_COPY[m].mark}</span>
            <span className="flex flex-col items-center lg:flex-1 lg:items-start">
              <span className="text-[15px] font-bold lg:text-[17px]">{m}</span>
            </span>
            <span className="flex items-baseline gap-[3px] lg:flex-col lg:items-end lg:gap-0">
              <span className="text-[10px]" style={{ color: MUTED }}>from</span>
              <span className="text-[14px] font-bold text-[#93c5fd] lg:text-[17px]">{money(Math.round(offerPrice(fromOld, p.offer)))}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TrustRow() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-[14px] gap-y-[6px] text-[11.5px]" style={{ color: MUTED }}>
      <span className="flex items-center gap-[5px]">
        <span className="text-[#00b67a]" aria-hidden="true">★★★★★</span>
        <span className="font-semibold text-[#c7d2e6]">4.5/5 · 3K+ reviews</span>
      </span>
      <span>Rewards in 24-48h</span>
      <span>Fee back with reward</span>
    </div>
  );
}

/** Small payment marks: cards and crypto. Drawn in code (no images), same as the old payment row. */
function PayMarks() {
  const chip = "flex h-[24px] items-center justify-center rounded-[6px] px-[7px]";
  const coin = (bg: string, child: ReactNode, label: string) => (
    <span aria-label={label} className="flex size-[24px] items-center justify-center rounded-full" style={{ background: bg, boxShadow: "0 0 0 1.5px rgba(255,255,255,0.9)" }}>{child}</span>
  );
  return (
    <div className="flex flex-wrap items-center justify-center gap-[6px]" aria-label="Pay by card or crypto">
      <span className={chip} style={{ background: "#fff" }} aria-label="Visa">
        <span className="text-[12px] font-extrabold italic tracking-[-0.02em] text-[#1434CB]">VISA</span>
      </span>
      <span className={chip} style={{ background: "#fff" }} aria-label="Mastercard">
        <span className="relative h-[14px] w-[22px]">
          <span className="absolute left-0 top-0 size-[14px] rounded-full bg-[#EB001B]" />
          <span className="absolute right-0 top-0 size-[14px] rounded-full bg-[#F79E1B] mix-blend-multiply" />
        </span>
      </span>
      <span className={chip} style={{ background: "#1F72CD" }} aria-label="American Express">
        <span className="text-[9.5px] font-extrabold tracking-[0.02em] text-white">AMEX</span>
      </span>
      <span className="mx-[4px] h-[14px] w-px" style={{ background: "rgba(148,178,255,0.25)" }} />
      <span className="flex items-center -space-x-[5px]">
        {coin("#F7931A", <span className="text-[13px] font-bold text-white">₿</span>, "Bitcoin")}
        {coin("#26A17B", <span className="text-[12px] font-bold text-white">₮</span>, "USDT")}
        {coin("#627EEA", <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.5 1.2 6.3 6 8.8l4.8-2.5L6 0.5Z" fill="#fff" fillOpacity="0.85" /><path d="M6 9.6 1.2 6.9 6 11.5l4.8-4.6L6 9.6Z" fill="#fff" /></svg>, "Ethereum")}
      </span>
      <span className="ml-[2px] text-[11px] font-medium" style={{ color: MUTED }}>+ more</span>
    </div>
  );
}

function DefaultHeading() {
  return (
    <h2 className="m-0 text-center text-[34px] font-semibold leading-[1.06] tracking-[-0.035em] text-[#eef0f6] lg:text-left lg:text-[54px]">
      Get funded <span className="fyt-gradient-text">your way.</span>
    </h2>
  );
}

/** The main buy button: price, saving and the Get funded call to action. */
function BuyButton({ p, onNeedTreats, wide = false }: { p: Pick; onNeedTreats: () => void; wide?: boolean }) {
  const reduce = useReducedMotion();
  const nudged = useRef(false);
  if (wide)
    return (
      <a
        href={p.co.href}
        onClick={(e) => {
          if (p.halloween && p.treats.length < TREAT_PICKS && !nudged.current) {
            e.preventDefault();
            nudged.current = true;
            onNeedTreats();
          }
        }}
        className="relative flex h-[56px] shrink-0 items-center justify-center gap-[10px] overflow-hidden rounded-[16px] text-[16px] font-bold text-white no-underline transition-transform hover:-translate-y-[1px] active:scale-[0.99]"
        style={{ background: "linear-gradient(180deg,#5b95ff,#2563eb 55%,#1d4ed8)", boxShadow: "0 18px 36px -16px rgba(37,99,235,0.95), inset 0 1px 0 rgba(255,255,255,0.3)" }}
      >
        {p.offer === "launch" && !BOGO_ON ? `Get ${p.tier.get} accounts` : "Get funded"}
        <Svg d="M5 12h14M13 6l6 6-6 6" size={16} color="#fff" w={2.6} />
      </a>
    );
  return (
    <motion.a
      href={p.co.href}
      onClick={(e) => {
        // First click without treats: open the vault instead, so nobody misses them.
        if (p.halloween && p.treats.length < TREAT_PICKS && !nudged.current) {
          e.preventDefault();
          nudged.current = true;
          onNeedTreats();
        }
      }}
      className="relative flex h-[64px] items-center justify-between overflow-hidden rounded-[18px] pl-[20px] pr-[8px] text-white no-underline transition-transform hover:-translate-y-[1px] active:scale-[0.99]"
      style={{ background: "linear-gradient(180deg,#5b95ff,#2563eb 55%,#1d4ed8)", boxShadow: "0 22px 44px -18px rgba(37,99,235,0.95), inset 0 1px 0 rgba(255,255,255,0.3)" }}
      animate={reduce ? undefined : { boxShadow: ["0 22px 44px -18px rgba(37,99,235,0.95), inset 0 1px 0 rgba(255,255,255,0.3)", "0 22px 60px -10px rgba(59,130,246,1), inset 0 1px 0 rgba(255,255,255,0.3)", "0 22px 44px -18px rgba(37,99,235,0.95), inset 0 1px 0 rgba(255,255,255,0.3)"] }}
      transition={reduce ? undefined : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
    >
      {!reduce && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-[45%]"
          style={{ background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.28), transparent)" }}
          initial={{ left: "-50%" }}
          animate={{ left: ["-50%", "120%"] }}
          transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.2, ease: "easeInOut" }}
        />
      )}
      <span className="flex flex-col">
        <span className="flex items-baseline gap-[8px]">
          <Roll value={money(p.price)} className="text-[24px] font-bold leading-none" />
          <s className="text-[13px] text-[#bfdbfe]">{money(p.listTotal)}</s>
        </span>
        <span className="mt-[3px] whitespace-nowrap text-[11px] font-semibold text-[#bbf7d0]">You save {money(p.save)}</span>
      </span>
      <span className="relative flex shrink-0 items-center gap-[6px] whitespace-nowrap rounded-[13px] bg-white px-[16px] py-[12px] text-[14.5px] font-bold text-[#2563eb] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)]">
        {p.offer === "launch" && !BOGO_ON ? `Get ${p.tier.get} accounts` : "Get funded"}
        <motion.span className="flex" animate={reduce ? undefined : { x: [0, 4, 0] }} transition={reduce ? undefined : { duration: 1.2, repeat: Infinity, ease: "easeInOut" }}>
          <Svg d="M5 12h14M13 6l6 6-6 6" size={15} color="#2563eb" w={2.6} />
        </motion.span>
      </span>
    </motion.a>
  );
}

/* ======================= Desktop pricing layout ======================= */
/* Desktop (lg and up) gets this pinned-summary layout. Phones keep the original stacked layout. */

const CARD_STYLE = { border: "1px solid rgba(96,165,250,0.6)", background: "linear-gradient(180deg, rgba(37,99,235,0.2) 0%, rgba(10,18,40,0.92) 45%)", boxShadow: "0 50px 100px -50px rgba(37,99,235,0.95)" } as const;

function useDesktop(): boolean {
  const q = "(min-width: 1024px)";
  const [on, setOn] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return on;
}

function useStickyTop(): number {
  const [top, setTop] = useState(150);
  useEffect(() => {
    const measure = () => {
      let bottom = 0;
      for (const y of [2, 50, 90, 130, 170, 210]) {
        for (const el of document.elementsFromPoint(window.innerWidth / 2, y)) {
          if (el.closest("#challenge")) continue;
          let n: Element | null = el;
          while (n && n !== document.body) {
            const pos = getComputedStyle(n).position;
            if (pos === "fixed" || pos === "sticky") break;
            n = n.parentElement;
          }
          if (!n || n === document.body) continue;
          const r = n.getBoundingClientRect();
          if (r.height < 200 && r.bottom < 260) bottom = Math.max(bottom, r.bottom);
        }
      }
      setTop(Math.round(Math.min(240, Math.max(96, bottom + 16))));
    };
    measure();
    window.addEventListener("resize", measure);
    const id = window.setInterval(measure, 1200);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearInterval(id);
    };
  }, []);
  return top;
}

function OfferBar({ p, small = false }: { p: Pick; small?: boolean }) {
  const parts = useCountdown(HALLOWEEN_END);
  const shown = parts.slice(0, 3);
  return (
    <div className={`relative flex shrink-0 items-center overflow-hidden rounded-[20px] ${small ? "gap-[10px] p-[10px]" : "gap-[12px] p-[12px]"}`} style={{ background: "linear-gradient(150deg, #2448b8 0%, #142c74 45%, #0a1434 100%)", boxShadow: "0 0 0 1px rgba(147,197,253,0.32), inset 0 1px 0 rgba(255,255,255,0.18)" }}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-[30px] -top-[40px] size-[130px] rounded-full" style={{ background: "radial-gradient(circle, rgba(255,138,61,0.2), transparent 65%)" }} />
      <span className={`relative flex shrink-0 items-center justify-center ${small ? "size-[38px]" : "size-[46px]"}`}><span className={`origin-center ${small ? "scale-[0.66]" : "scale-[0.8]"}`}><VaultDial open={p.treats.length >= TREAT_PICKS} /></span></span>
      <span className="relative flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: EMBER_SOFT }}>Haunted Vault</span>
        <span className={`whitespace-nowrap font-semibold leading-[1.1] tracking-[-0.02em] text-white ${small ? "text-[16px]" : "text-[18px]"}`}>45% OFF</span>
        <span className="whitespace-nowrap text-[12px] font-semibold leading-[1.1]" style={{ color: EMBER_SOFT }}>+ 1 free account</span>
      </span>
      <span className="relative flex shrink-0 items-center gap-[5px]" role="timer" aria-label="Time left">
        {shown.map(([v, u]) => (
          <span key={u} className={`flex flex-col items-center rounded-[10px] py-[5px] ${small ? "w-[34px]" : "w-[38px]"}`} style={{ background: "rgba(3,8,24,0.55)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <span className={`tabular font-bold leading-none text-white ${small ? "text-[14px]" : "text-[15px]"}`}>{v}</span>
            <span className="mt-[3px] text-[8.5px] font-semibold uppercase leading-none tracking-[0.12em]" style={{ color: EMBER_SOFT }}>{u}</span>
          </span>
        ))}
      </span>
    </div>
  );
}


/** Diwali Special card: 45% off, the two tiers (the chosen size lights up), the code and the countdown. */
function DiwaliOfferCard({ p, small = false }: { p: Pick; small?: boolean }) {
  const left = useCountdown(DIWALI_END);
  const hours = parseInt(left[0][0], 10) || 0;
  const time: [string, string][] = [[String(hours).padStart(2, "0"), "Hrs"], [left[1][0], "Mins"], [left[2][0], "Secs"]];
  const bonus = diwaliBonus(p.size);
  const GOLD = "#f0be5a";
  const tiers = [
    { k: "5K and 10K", n: 2, on: bonus === 1 },
    { k: "25K and above", n: 3, on: bonus === 2 },
  ];
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-[24px] ${small ? "p-[16px]" : "p-[20px]"}`} style={{ background: "radial-gradient(460px 240px at 100% 0%, rgba(240,190,90,0.16), transparent 70%), radial-gradient(300px 160px at 0% 100%, rgba(37,99,235,0.28), transparent 70%), linear-gradient(165deg, #0d2f7a 0%, #071a45 55%, #040c22 100%)", boxShadow: "0 0 0 1px rgba(240,190,90,0.5), inset 0 1px 0 rgba(255,236,190,0.25), 0 26px 54px -26px rgba(0,0,0,0.75)" }}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-[18px] top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #f0be5a, transparent)" }} />
      <svg aria-hidden="true" className="pointer-events-none absolute -right-[46px] -top-[46px] z-0" width="150" height="150" viewBox="0 0 100 100" fill="none" stroke={GOLD} strokeWidth="1" style={{ opacity: 0.28 }}>
        <circle cx="50" cy="50" r="48" />
        <circle cx="50" cy="50" r="44" strokeDasharray="1.5 3.2" />
        {Array.from({ length: 16 }, (_, k) => <ellipse key={k} cx="50" cy="19" rx="5.5" ry="13" transform={`rotate(${k * 22.5} 50 50)`} />)}
        {Array.from({ length: 8 }, (_, k) => <ellipse key={"i" + k} cx="50" cy="33" rx="3.6" ry="8" transform={`rotate(${k * 45} 50 50)`} />)}
        <circle cx="50" cy="50" r="5" fill={GOLD} />
        <circle cx="50" cy="50" r="10" />
      </svg>
      <div className="relative z-[1] flex items-center gap-[8px]">
        <svg aria-hidden="true" width="22" height="20" viewBox="0 0 22 20">
          <path d="M11 11C7 7 9.5 3 11 0C12.5 3 15 7 11 11Z" fill="#ffb347" />
          <path d="M1 10Q11 22 21 10Q11 12.5 1 10Z" fill="#c2410c" />
          <path d="M1 10Q11 12.5 21 10Q11 8.5 1 10Z" fill="#fdba74" />
        </svg>
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.26em]" style={{ color: GOLD }}>Diwali Special Extended</span>
      </div>
      <div className="relative z-[1] mt-[6px] flex items-end gap-[10px]">
        <span className={`font-extralight leading-[0.9] tracking-[-0.04em] ${small ? "text-[58px]" : "text-[70px]"}`} style={{ background: "linear-gradient(180deg,#fff6dc 0%,#f4c46a 55%,#d9962b 100%)", WebkitBackgroundClip: "text", color: "transparent" }}>45%</span>
        <span className="pb-[6px] text-[22px] italic leading-none" style={{ color: "#ffd98a", fontFamily: "Georgia, 'Times New Roman', serif" }}>off</span>
      </div>
      <div className="relative z-[1] mt-[16px] grid grid-cols-2 gap-[8px]" role="group" aria-label="Free accounts by size">
        {tiers.map((t) => (
          <div key={t.k} className="flex flex-col items-center justify-center rounded-[14px] px-[8px] py-[10px] text-center" style={t.on ? { background: "linear-gradient(135deg,#ffe7a6,#f5b942 55%,#e08e1c)", boxShadow: "0 10px 24px -10px rgba(245,158,11,0.7), inset 0 1px 0 rgba(255,255,255,0.6)", color: "#2a1500" } : { background: "rgba(255,255,255,0.04)", boxShadow: "inset 0 0 0 1px rgba(240,190,90,0.22)", color: "rgba(255,255,255,0.55)" }}>
            <span className="whitespace-nowrap text-[17px] font-semibold leading-none tracking-[-0.01em]">Buy 1 Get {t.n}</span>
            <span className="mt-[5px] whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.12em]" style={{ opacity: t.on ? 0.75 : 0.8 }}>{t.k}</span>
          </div>
        ))}
      </div>
      <div className="relative z-[1] mt-[14px] flex items-center justify-between gap-[10px]">
        <span className="flex items-center gap-[7px] rounded-[10px] py-[7px] pl-[10px] pr-[12px] text-[13px] font-bold tracking-[0.12em] text-[#2a1500]" style={{ background: "linear-gradient(135deg,#ffe7a6,#f5b942 55%,#e08e1c)", boxShadow: "0 6px 18px -6px rgba(245,158,11,0.6), inset 0 1px 0 rgba(255,255,255,0.6)" }}>
          <Svg d={IC.tag} size={13} color="#7a3b00" w={2.2} />
          {DIWALI_CODE}
          <Svg d={IC.check} size={12} color="#14532d" w={3} />
        </span>
        <span className="flex items-center gap-[4px]" role="timer" aria-label="Time left">
          {time.map(([v, u]) => (
            <span key={u} className="flex w-[36px] flex-col items-center rounded-[9px] py-[4px]" style={{ background: "rgba(4,10,28,0.6)", border: "1px solid rgba(240,190,90,0.4)" }}>
              <span className="tabular text-[14px] font-semibold leading-none text-white">{v}</span>
              <span className="mt-[3px] text-[7px] font-semibold uppercase leading-none tracking-[0.1em]" style={{ color: GOLD }}>{u}</span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

/** The two free treats as two even slots: tap to pick, tap again to change. */
function TreatSlots({ p, onPick }: { p: Pick; onPick: () => void }) {
  const names = p.treats.map((id) => TREATS.find((t) => t.id === id)?.name ?? id);
  return (
    <div className="flex shrink-0 flex-col gap-[8px]">
      <div className="flex items-center justify-between">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">Your free treats</span>
        <span className="text-[11px] font-semibold" style={{ color: p.treats.length >= TREAT_PICKS ? "#86efac" : MUTED }}>{p.treats.length}/{TREAT_PICKS}</span>
      </div>
      <div className="grid grid-cols-2 gap-[8px]">
        {Array.from({ length: TREAT_PICKS }, (_, k) => (
          <button key={k} type="button" onClick={onPick} className="flex h-[40px] min-w-0 cursor-pointer items-center justify-center gap-[6px] rounded-[12px] px-[8px] text-[12.5px] font-semibold" style={names[k] ? { background: "rgba(255,138,61,0.14)", color: "#ffd9bf", border: "1px solid rgba(255,138,61,0.4)" } : { background: "transparent", color: EMBER_SOFT, border: "1px dashed rgba(255,138,61,0.55)" }}>
            {names[k] ? <Svg d={IC.check} size={11} color={EMBER_SOFT} w={3} /> : <span aria-hidden="true">+</span>}
            <span className="truncate">{names[k] ?? `Pick treat ${k + 1}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ModelRow({ p }: { p: Pick }) {
  return (
    <div className="grid grid-cols-3 gap-[10px] pt-[8px]" role="tablist" aria-label="Challenge model">
      {STEPS.map((m) => {
        const on = m === p.step;
        const fromOld = getEntry(m, "prime", "match-trader", STEP_SIZES[m][0])?.priceOld ?? 0;
        return (
          <button key={m} type="button" role="tab" aria-selected={on} onClick={() => p.setStep(m)} className="relative flex cursor-pointer flex-col items-center gap-[2px] rounded-[16px] px-[8px] py-[13px] text-white transition-[background,border-color] duration-300" style={{ border: `1.5px solid ${on ? "rgba(96,165,250,0.85)" : LINE}`, background: on ? "linear-gradient(180deg, rgba(59,130,246,0.32), rgba(37,99,235,0.08))" : "rgba(255,255,255,0.03)" }}>
            {m === "Instant" && (
              <span className="absolute -top-[9px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-[8px] py-[2px] text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#1f1300]" style={{ background: "linear-gradient(135deg,#fde68a,#f59e0b)" }}>Popular</span>
            )}
            <span className="text-[16px] font-bold">{m}</span>
            <span className="text-[12px]" style={{ color: MUTED }}>from <b className="text-[#93c5fd]">{money(Math.round(offerPrice(fromOld, p.offer)))}</b></span>
          </button>
        );
      })}
    </div>
  );
}

function CompareToggle({ compare, setCompare }: { compare: boolean; setCompare: (f: (v: boolean) => boolean) => void }) {
  return (
    <button type="button" aria-expanded={compare} onClick={() => setCompare((v) => !v)} className="flex cursor-pointer items-center gap-[6px] rounded-full border-0 px-[10px] py-[5px] text-[12px] font-semibold text-[#bfdbfe]" style={{ background: compare ? "rgba(59,130,246,0.25)" : "rgba(255,255,255,0.06)" }}>
      <Svg d="M7 7h11l-3-3M17 17H6l3 3" size={12} color="#bfdbfe" w={2.2} />
      {compare ? "Hide" : "Compare"}
    </button>
  );
}

function TypeBlock({ p, compare, setCompare, n }: { p: Pick; compare: boolean; setCompare: (f: (v: boolean) => boolean) => void; n?: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col gap-[10px]">
      <Label n={n} right={<CompareToggle compare={compare} setCompare={setCompare} />}>Type</Label>
      <TypeCards p={p} />
      <AnimatePresence initial={false}>
        {compare && (
          <motion.div key="cmp" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
            <CompareTable p={p} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


function VariantA({ p, heading, compare, setCompare, openSheet }: LayoutProps) {
  const top = useStickyTop();
  const plat = PLATFORMS.find((x) => x.id === p.platform)!;
  const type = p.plans.find((x) => x.id === p.plan)?.label ?? "";
  return (
    <div className="relative mx-auto w-full max-w-[1180px] px-[40px] pb-[110px] pt-[100px]">
      <div className="mb-[34px]">{heading ?? <DefaultHeading />}</div>
      <div className="grid grid-cols-[minmax(0,420px)_minmax(0,1fr)] items-start gap-[40px]">
        <div className="sticky flex flex-col gap-[12px] overflow-y-auto [scrollbar-width:none] [&>*]:shrink-0" style={{ top, maxHeight: `calc(100vh - ${top + 16}px)` }}>
          {p.offer === "diwali" ? <DiwaliOfferCard p={p} /> : p.halloween ? <OfferBar p={p} /> : <OfferSwitch p={p} />}
          <div className="relative flex flex-col gap-[14px] rounded-[24px] p-[18px]" style={{ ...CARD_STYLE, boxShadow: "none" }}>
            <div className="flex items-center justify-between gap-[10px]">
              <div className="flex min-w-0 flex-col gap-[3px]">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">Your account</span>
                <span className="flex items-baseline gap-[8px] whitespace-nowrap">
                  <Roll value={fmtSize(p.size)} className="text-[24px] font-bold leading-none tracking-[-0.02em] text-white" />
                  <span className="text-[13px] font-semibold text-[#dbe4f5]">{p.step} · {type}</span>
                </span>
              </div>
              <span className="flex h-[30px] shrink-0 items-center gap-[6px] rounded-full px-[10px] text-[11.5px] font-semibold text-white" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(148,178,255,0.18)" }}>
                <img src={plat.logo} alt="" className={`${p.platform === "platform-5" ? "h-[16px]" : "h-[14px]"} w-auto`} />
                {plat.label}
              </span>
            </div>
            <SpecStrip p={p} compact />
            {p.offer === "diwali" && <DiwaliSummary p={p} />}
            {p.halloween && <TreatSlots p={p} onPick={openSheet} />}
            <Hairline />
            <div className="flex shrink-0 items-end justify-between gap-[10px]">
              <span className="flex items-baseline gap-[8px]">
                <Roll value={money(p.price)} className="text-[32px] font-bold leading-none tracking-[-0.025em] text-white" />
                <s className="text-[14px] text-[#8e98b0]">{money(p.listTotal)}</s>
              </span>
              <span className="rounded-full px-[10px] py-[4px] text-[11.5px] font-bold text-[#86efac]" style={{ background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.35)" }}>Save {money(p.save)}</span>
            </div>
            <BuyButton p={p} onNeedTreats={openSheet} wide />
            <CodeLine p={p} />
          </div>
        </div>
        <div className="relative flex flex-col gap-[20px] overflow-hidden rounded-[26px] p-[28px]" style={CARD_STYLE}>
          <div className="flex flex-col gap-[6px]">
            <Label n={1}>Model</Label>
            <ModelRow p={p} />
          </div>
          <Hairline />
          <div className="flex flex-col gap-[10px]">
            <Label n={2}>Account size</Label>
            <SizeTrack p={p} />
          </div>
          <Hairline />
          <TypeBlock n={3} p={p} compare={compare} setCompare={setCompare} />
          <Hairline />
          <div className="flex flex-col gap-[10px]">
            <Label n={4}>Platform</Label>
            <PlatformSeg p={p} />
          </div>
          <PerkChips p={p} />
          <TrustRow />
          <PayMarks />
        </div>
      </div>
    </div>
  );
}

/* ======================= Desktop layout tests (?layout=a|b|c) ======================= */

function DiwaliStrip({ p }: { p: Pick }) {
  const left = useCountdown(DIWALI_END);
  const hours = parseInt(left[0][0], 10) || 0;
  const bonus = diwaliBonus(p.size);
  const GOLD = "#f0be5a";
  return (
    <div className="relative flex shrink-0 flex-wrap items-center justify-between gap-x-[14px] gap-y-[6px] overflow-hidden rounded-[16px] px-[16px] py-[11px]" style={{ background: "linear-gradient(160deg,#0c2a6e,#06122e)", border: "1px solid rgba(240,190,90,0.5)" }}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-[16px] top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #f0be5a, transparent)" }} />
      <div className="flex min-w-0 flex-col gap-[2px]">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: GOLD }}>Diwali Special Extended</span>
        <span className="text-[15px] font-normal text-white">45% off <span style={{ color: "#ffd98a" }}>+ {bonus} free account{bonus > 1 ? "s" : ""}</span></span>
      </div>
      <div className="flex items-center gap-[10px]">
        <span className="rounded-full px-[10px] py-[3px] text-[11px] font-semibold tracking-[0.12em]" style={{ background: GOLD, color: "#2a1500" }}>{DIWALI_CODE}</span>
        <span className="text-[11.5px] tabular-nums text-[#cdd8f2]">{hours}h {left[1][0]}m</span>
      </div>
    </div>
  );
}

function AccountCard({ p, openSheet }: { p: Pick; openSheet: () => void }) {
  const plat = PLATFORMS.find((x) => x.id === p.platform)!;
  const type = p.plans.find((x) => x.id === p.plan)?.label ?? "";
  return (
    <div className="relative flex flex-col gap-[14px] rounded-[24px] p-[18px]" style={{ ...CARD_STYLE, boxShadow: "none" }}>
      <div className="flex items-center justify-between gap-[10px]">
        <div className="flex min-w-0 flex-col gap-[3px]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">Your account</span>
          <span className="flex items-baseline gap-[8px] whitespace-nowrap">
            <Roll value={fmtSize(p.size)} className="text-[24px] font-bold leading-none tracking-[-0.02em] text-white" />
            <span className="text-[13px] font-semibold text-[#dbe4f5]">{p.step} · {type}</span>
          </span>
        </div>
        <span className="flex h-[30px] shrink-0 items-center gap-[6px] rounded-full px-[10px] text-[11.5px] font-semibold text-white" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(148,178,255,0.18)" }}>
          <img src={plat.logo} alt="" className={`${p.platform === "platform-5" ? "h-[16px]" : "h-[14px]"} w-auto`} />
          {plat.label}
        </span>
      </div>
      <SpecStrip p={p} compact />
      {p.offer === "diwali" && <DiwaliSummary p={p} />}
      {p.halloween && <TreatSlots p={p} onPick={openSheet} />}
      <Hairline />
      <div className="flex shrink-0 items-end justify-between gap-[10px]">
        <span className="flex items-baseline gap-[8px]">
          <Roll value={money(p.price)} className="text-[32px] font-bold leading-none tracking-[-0.025em] text-white" />
          <s className="text-[14px] text-[#8e98b0]">{money(p.listTotal)}</s>
        </span>
        <span className="rounded-full px-[10px] py-[4px] text-[11.5px] font-bold text-[#86efac]" style={{ background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.35)" }}>Save {money(p.save)}</span>
      </div>
      <BuyButton p={p} onNeedTreats={openSheet} wide />
      <CodeLine p={p} />
    </div>
  );
}

function OfferTop({ p }: { p: Pick }) {
  return p.offer === "diwali" ? <DiwaliStrip p={p} /> : p.halloween ? <OfferBar p={p} /> : <OfferSwitch p={p} />;
}

/* A: everything fits on one screen. Choices on the left, a slim sticky price card on the right. Nothing scrolls inside a box. */
function VariantFit({ p, heading, compare, setCompare, openSheet }: LayoutProps) {
  const top = useStickyTop();
  return (
    <div className="relative mx-auto w-full max-w-[1180px] px-[40px] pb-[90px] pt-[90px]">
      <div className="mb-[26px]">{heading ?? <DefaultHeading />}</div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,370px)] items-start gap-[28px]">
        <div className="relative flex flex-col gap-[18px] overflow-hidden rounded-[26px] p-[24px]" style={CARD_STYLE}>
          <div className="flex flex-col gap-[6px]"><Label n={1}>Model</Label><ModelRow p={p} /></div>
          <Hairline />
          <div className="flex flex-col gap-[10px]"><Label n={2}>Account size</Label><SizeTrack p={p} /></div>
          <Hairline />
          <TypeBlock n={3} p={p} compare={compare} setCompare={setCompare} />
          <Hairline />
          <div className="flex flex-col gap-[10px]"><Label n={4}>Platform</Label><PlatformSeg p={p} /></div>
          <PerkChips p={p} />
          <TrustRow />
          <PayMarks />
        </div>
        <div className="flex flex-col gap-[12px] self-start" style={{ position: "sticky", top }}>
          <OfferTop p={p} />
          <AccountCard p={p} openSheet={openSheet} />
        </div>
      </div>
    </div>
  );
}

/* B: offer card + choices scroll normally. A slim Buy bar stays at the bottom while the section is on screen. */
function VariantBar({ p, heading, compare, setCompare, openSheet }: LayoutProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setShow(e.isIntersecting), { rootMargin: "-120px 0px -90px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const plat = PLATFORMS.find((x) => x.id === p.platform)!;
  const type = p.plans.find((x) => x.id === p.plan)?.label ?? "";
  const bonus = diwaliBonus(p.size);
  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[1180px] px-[40px] pb-[120px] pt-[90px]">
      <div className="mb-[26px]">{heading ?? <DefaultHeading />}</div>
      <div className="grid grid-cols-[minmax(0,400px)_minmax(0,1fr)] items-start gap-[28px]">
        <div className="flex flex-col gap-[12px]">
          {p.offer === "diwali" ? <DiwaliOfferCard p={p} /> : p.halloween ? <OfferBar p={p} /> : <OfferSwitch p={p} />}
          {p.offer === "diwali" && <DiwaliSummary p={p} />}
        </div>
        <div className="relative flex flex-col gap-[18px] overflow-hidden rounded-[26px] p-[24px]" style={CARD_STYLE}>
          <div className="flex flex-col gap-[6px]"><Label n={1}>Model</Label><ModelRow p={p} /></div>
          <Hairline />
          <div className="flex flex-col gap-[10px]"><Label n={2}>Account size</Label><SizeTrack p={p} /></div>
          <Hairline />
          <TypeBlock n={3} p={p} compare={compare} setCompare={setCompare} />
          <Hairline />
          <div className="flex flex-col gap-[10px]"><Label n={4}>Platform</Label><PlatformSeg p={p} /></div>
          <PerkChips p={p} />
          <TrustRow />
          <PayMarks />
        </div>
      </div>
      {typeof document !== "undefined" && createPortal(
        <div className="fixed inset-x-0 bottom-0 z-[60] transition-transform duration-300" style={{ transform: show ? "translateY(0)" : "translateY(110%)", background: "rgba(5,11,28,0.94)", backdropFilter: "blur(10px)", borderTop: "1px solid rgba(148,178,255,0.22)" }} aria-hidden={!show}>
          <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-[24px] px-[40px] py-[12px]">
            <div className="flex min-w-0 flex-col gap-[2px]">
              <span className="truncate text-[12px] text-[#9fb0d4]">{fmtSize(p.size)} · {p.step} · {type} · {plat.label}</span>
              {p.offer === "diwali" && <span className="text-[12.5px] font-medium text-[#86efac]">+ {bonus} free account{bonus > 1 ? "s" : ""} instantly</span>}
            </div>
            <span className="flex items-baseline gap-[8px]">
              <Roll value={money(p.price)} className="text-[30px] font-semibold leading-none tracking-[-0.02em] text-white" />
              <s className="text-[13px] text-[#8e98b0]">{money(p.listTotal)}</s>
            </span>
            <span className="rounded-full px-[10px] py-[4px] text-[11.5px] font-bold text-[#86efac]" style={{ background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.35)" }}>Save {money(p.save)}</span>
            <div className="w-[240px]"><BuyButton p={p} onNeedTreats={openSheet} wide /></div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

/* C: compact centred card for a normal 100% desktop screen. Choices, price and Buy in one flow, Diwali theme. */
function CompactDiwaliHead({ p }: { p: Pick }) {
  const left = useCountdown(DIWALI_END);
  const hours = parseInt(left[0][0], 10) || 0;
  const bonus = diwaliBonus(p.size);
  const GOLD = "#f0be5a";
  return (
    <div className="relative flex flex-wrap items-center justify-between gap-x-[14px] gap-y-[6px] rounded-[16px] px-[16px] py-[10px]" style={{ background: "linear-gradient(90deg, rgba(240,190,90,0.16), rgba(240,190,90,0.04) 60%, rgba(240,190,90,0.10))", border: "1px solid rgba(240,190,90,0.4)" }}>
      <div className="flex items-center gap-[10px]">
        <svg aria-hidden="true" width="22" height="20" viewBox="0 0 22 20"><path d="M11 11C7 7 9.5 3 11 0C12.5 3 15 7 11 11Z" fill="#ffb347" /><path d="M1 10Q11 22 21 10Q11 12.5 1 10Z" fill="#c2410c" /><path d="M1 10Q11 12.5 21 10Q11 8.5 1 10Z" fill="#fdba74" /></svg>
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.24em]" style={{ color: GOLD }}>Diwali Special Extended</span>
        <span className="text-[15px] font-normal text-white">45% off <span style={{ color: "#ffd98a" }}>+ {bonus} free account{bonus > 1 ? "s" : ""}</span></span>
      </div>
      <div className="flex items-center gap-[10px]">
        <span className="rounded-full px-[10px] py-[3px] text-[11px] font-semibold tracking-[0.12em]" style={{ background: GOLD, color: "#2a1500" }}>{DIWALI_CODE}</span>
        <span className="text-[12px] tabular-nums text-[#ffe3a8]">Ends in {hours}h {left[1][0]}m</span>
      </div>
    </div>
  );
}

function VariantCard({ p, heading, compare, setCompare, openSheet }: LayoutProps) {
  const reduce = useReducedMotion();
  const bonus = diwaliBonus(p.size);
  const label = fmtSize(p.size);
  const GOLD = "#f0be5a";
  const diwali = p.offer === "diwali";
  return (
    <div className="relative mx-auto w-full max-w-[900px] px-[32px] pb-[70px] pt-[56px]">
      <div className="mb-[16px] flex items-end justify-between gap-[16px]">
        {heading ?? (
          <h2 className="m-0 text-[32px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#eef0f6]">Get funded <span className="fyt-gradient-text">your way.</span></h2>
        )}
      </div>
      <div className="relative flex flex-col gap-[14px] overflow-hidden rounded-[24px] p-[20px]" style={{ ...CARD_STYLE, border: diwali ? "1px solid rgba(240,190,90,0.38)" : CARD_STYLE.border, boxShadow: "0 40px 90px -50px rgba(37,99,235,0.9)" }}>
        {diwali && <span aria-hidden="true" className="pointer-events-none absolute inset-x-[24px] top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #f0be5a, transparent)" }} />}
        {diwali && (
          <svg aria-hidden="true" className="pointer-events-none absolute -right-[60px] -top-[60px]" width="190" height="190" viewBox="0 0 100 100" fill="none" stroke={GOLD} strokeWidth="0.9" style={{ opacity: 0.14 }}>
            <circle cx="50" cy="50" r="48" /><circle cx="50" cy="50" r="44" strokeDasharray="1.5 3.2" />
            {Array.from({ length: 16 }, (_, k) => <ellipse key={k} cx="50" cy="19" rx="5.5" ry="13" transform={`rotate(${k * 22.5} 50 50)`} />)}
            {Array.from({ length: 8 }, (_, k) => <ellipse key={"i" + k} cx="50" cy="33" rx="3.6" ry="8" transform={`rotate(${k * 45} 50 50)`} />)}
            <circle cx="50" cy="50" r="5" fill={GOLD} />
          </svg>
        )}
        {diwali ? <CompactDiwaliHead p={p} /> : <OfferTop p={p} />}
        {diwali && <GiftLine />}

        <div className="relative grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-[18px]">
          <div className="flex flex-col gap-[7px]">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7fa8ff]">1 · Model</span>
            <div className="grid grid-cols-3 gap-[8px]" role="tablist" aria-label="Challenge model">
              {STEPS.map((m) => {
                const on = m === p.step;
                const fromOld = getEntry(m, "prime", "match-trader", STEP_SIZES[m][0])?.priceOld ?? 0;
                return (
                  <button key={m} type="button" role="tab" aria-selected={on} onClick={() => p.setStep(m)} className="relative flex h-[50px] cursor-pointer flex-col items-center justify-center rounded-[13px] text-white transition-colors" style={{ border: `1.5px solid ${on ? "rgba(96,165,250,0.85)" : "rgba(148,178,255,0.16)"}`, background: on ? "linear-gradient(180deg, rgba(59,130,246,0.28), rgba(30,64,175,0.14))" : "rgba(255,255,255,0.03)" }}>
                    {m === "Instant" && <span className="absolute -top-[8px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-[7px] py-[1px] text-[8.5px] font-bold uppercase tracking-[0.1em] text-[#1f1300]" style={{ background: "linear-gradient(135deg,#fde68a,#f59e0b)" }}>Popular</span>}
                    <span className="text-[14px] font-semibold leading-tight">{m}</span>
                    <span className="text-[11px]" style={{ color: MUTED }}>from <b className="font-semibold text-[#93c5fd]">{money(Math.round(offerPrice(fromOld, p.offer)))}</b></span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-[7px]">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7fa8ff]">4 · Platform</span>
            <div className="grid grid-cols-2 gap-[8px]">
              {PLATFORMS.map((x) => {
                const on = x.id === p.platform;
                return (
                  <button key={x.id} type="button" aria-pressed={on} onClick={() => p.setPlatform(x.id)} className="flex h-[50px] cursor-pointer items-center justify-center gap-[7px] rounded-[13px] text-[12.5px] font-semibold transition-colors" style={{ border: `1.5px solid ${on ? "rgba(96,165,250,0.85)" : "rgba(148,178,255,0.16)"}`, background: on ? "linear-gradient(180deg, rgba(59,130,246,0.28), rgba(30,64,175,0.14))" : "rgba(255,255,255,0.03)", color: on ? "#fff" : SOFT }}>
                    <img src={x.logo} alt="" className="h-[17px] w-auto" style={{ opacity: on ? 1 : 0.7 }} />
                    <span>{x.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative flex flex-col gap-[7px]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7fa8ff]">2 · Account size</span>
          <div className="relative grid rounded-full p-[3px]" style={{ gridTemplateColumns: `repeat(${p.sizes.length}, minmax(0,1fr))`, background: "rgba(255,255,255,0.04)", border: `1px solid ${LINE}` }}>
            <span aria-hidden="true" className="absolute bottom-[3px] top-[3px] rounded-full transition-[left] duration-300" style={{ left: `calc(3px + ${Math.min(p.i, p.sizes.length - 1)} * (100% - 6px) / ${p.sizes.length})`, width: `calc((100% - 6px) / ${p.sizes.length})`, background: BLUE, boxShadow: "0 8px 20px -10px rgba(37,99,235,0.9)" }} />
            {p.sizes.map((z, j) => {
              const on = j === Math.min(p.i, p.sizes.length - 1);
              return <button key={z} type="button" aria-pressed={on} onClick={() => p.setI(j)} className="relative z-[1] h-[36px] cursor-pointer rounded-full border-0 bg-transparent text-[13.5px] font-semibold transition-colors" style={{ color: on ? "#fff" : SOFT }}>{fmtSize(z)}</button>;
            })}
          </div>
        </div>

        <div className="relative flex flex-col gap-[7px]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7fa8ff]">3 · Type</span>
            <CompareToggle compare={compare} setCompare={setCompare} />
          </div>
          <div className="grid grid-cols-2 gap-[8px]">
            {p.plans.map((x) => {
              const on = x.id === p.plan;
              const note = TYPE_NOTE[`${p.step === "Instant" ? "i" : "c"}-${x.id}`] ?? "";
              return (
                <button key={x.id} type="button" aria-pressed={on} onClick={() => p.setPlan(x.id)} className="flex h-[44px] cursor-pointer items-center justify-between gap-[8px] rounded-[13px] px-[14px] text-left text-white transition-colors" style={{ border: `1.5px solid ${on ? "#60a5fa" : LINE}`, background: on ? "linear-gradient(180deg, rgba(59,130,246,0.26), rgba(30,64,175,0.12))" : "rgba(255,255,255,0.03)" }}>
                  <span className="flex items-baseline gap-[8px]">
                    <span className="text-[14px] font-semibold">{x.label}</span>
                    {note && <span className="text-[11px] font-medium" style={{ color: x.id === "prime" ? "#86efac" : "#93c5fd" }}>{note}</span>}
                  </span>
                  <span className="size-[14px] shrink-0 rounded-full" style={{ border: `2px solid ${on ? "#60a5fa" : "#5b6478"}`, background: on ? "#60a5fa" : "transparent", boxShadow: on ? "inset 0 0 0 2px #0b1430" : "none" }} />
                </button>
              );
            })}
          </div>
          <AnimatePresence initial={false}>
            {compare && (
              <motion.div key="cmp" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                <CompareTable p={p} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative flex flex-col gap-[7px]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7fa8ff]">Rules and what is included</span>
          <SpecStrip p={p} compact />
          <div className="flex flex-wrap gap-[6px]">
            {perks(p).map((k) => (
              <span key={k.label} className="flex h-[26px] items-center gap-[5px] rounded-full px-[10px] text-[11.5px] font-medium text-[#dbe4f5]" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(148,178,255,0.12)" }}>
                <Svg d={k.d} size={12} color="#4ade80" w={2} />
                {k.label}
                {k.challengeOnly && <span style={{ color: MUTED }}>· challenge</span>}
              </span>
            ))}
          </div>
        </div>

        {p.halloween && <TreatSlots p={p} onPick={openSheet} />}
        <div className="relative h-px w-full" style={{ background: LINE }} />

        <div className="relative flex items-center justify-between gap-[16px]">
          <div className="flex min-w-0 flex-col gap-[6px]">
            {diwali ? (
              <>
                <span className="text-[12.5px] font-medium text-[#86efac]">+ {bonus} free account{bonus > 1 ? "s" : ""} instantly</span>
                <div className="flex items-center gap-[5px]">
                  <span className="rounded-[9px] px-[10px] py-[4px] text-[11.5px] font-semibold text-white" style={{ background: "linear-gradient(160deg,#3b6cf0,#1c3b9c)" }}>You buy {label}</span>
                  {Array.from({ length: bonus }, (_, k) => <span key={k} className="rounded-[9px] px-[10px] py-[4px] text-[11.5px] font-semibold" style={{ background: "rgba(240,190,90,0.12)", border: `1px dashed ${GOLD}`, color: "#ffd98a" }}>Free {label}</span>)}
                </div>
              </>
            ) : (
              <span className="text-[12px] text-[#9fb0d4]">{label} · {p.step}</span>
            )}
          </div>
          <span className="flex items-baseline gap-[8px]">
            <Roll value={money(p.price)} className="text-[30px] font-semibold leading-none tracking-[-0.025em] text-white" />
            <s className="text-[13px] text-[#8e98b0]">{money(p.listTotal)}</s>
          </span>
          <span className="rounded-full px-[10px] py-[4px] text-[11.5px] font-bold text-[#86efac]" style={{ background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.35)" }}>Save {money(p.save)}</span>
          <div className="w-[210px] shrink-0"><BuyButton p={p} onNeedTreats={openSheet} wide /></div>
        </div>
        {p.offer === "launch" && BOGO_ON && (
          <div className="relative flex items-center gap-[10px] rounded-[12px] px-[12px] py-[8px] text-[12.5px]" style={{ background: "linear-gradient(90deg, rgba(34,197,94,0.14), rgba(34,197,94,0.03))", border: "1px solid rgba(34,197,94,0.3)" }}>
            <Svg d="M12 8v13M4 12v8h16v-8M3 8h18v4H3zM12 8c-1-3-5-4-5-1.5S10 8 12 8zM12 8c1-3 5-4 5-1.5S14 8 12 8z" size={14} color="#86efac" w={2} />
            <span className="font-semibold text-white">+ 1 free account <span className="text-[#86efac]">instantly</span></span>
            <span className="text-[#bbf7d0]">· Free drawdown reset · First payout on demand</span>
          </div>
        )}
        {p.offer === "launch" && !BOGO_ON && <div className="relative"><BlackFridaySummary sizeLabel={fmtSize(p.size)} sizeNum={p.size} qty={p.tier.buy} onQty={p.setQty} unitList={p.entry.priceOld} /></div>}
        <div className="relative flex items-center justify-between gap-[16px] text-[11.5px]">
          <span style={{ color: MUTED }}><span className="text-[#00b67a]">★</span> <b className="text-[#c7d2e6]">4.5/5</b> · 3K+ reviews · Rewards in 24-48h</span>
          <div className="origin-right scale-[0.78]"><PayMarks /></div>
        </div>
      </div>
    </div>
  );
}

function layoutParam(): string {
  try { return new URLSearchParams(window.location.search).get("layout") ?? ""; } catch { return ""; }
}

type LayoutProps = { p: Pick; heading?: ReactNode; compare: boolean; setCompare: (f: (v: boolean) => boolean) => void; openSheet: () => void };

/* ======================= Phone pricing layout ======================= */

function TrustLine() {
  return (
    <p className="m-0 shrink-0 text-center text-[11.5px]" style={{ color: MUTED }}>
      <span className="text-[#00b67a]">★</span> <b className="text-[#c7d2e6]">4.5/5</b> · 3K+ reviews · Rewards in 24-48h
    </p>
  );
}

/** Order summary for Diwali: how many free accounts, drawn as chips for the chosen size. */
function DiwaliSummary({ p }: { p: Pick }) {
  const bonus = diwaliBonus(p.size);
  const label = fmtSize(p.size);
  const GOLD = "#f0be5a";
  return (
    <div className="flex shrink-0 flex-col gap-[8px]" aria-label={`You get ${bonus + 1} ${label} accounts, ${bonus} free`}>
      <div className="flex items-center gap-[10px] rounded-[14px] px-[12px] py-[9px]" style={{ background: "linear-gradient(90deg, rgba(34,197,94,0.16), rgba(34,197,94,0.05))", border: "1px solid rgba(34,197,94,0.35)" }}>
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[#22c55e]"><Svg d="M12 8v13M4 12v8h16v-8M3 8h18v4H3zM12 8c-1-3-5-4-5-1.5S10 8 12 8zM12 8c1-3 5-4 5-1.5S14 8 12 8z" size={14} color="#04210f" w={2.2} /></span>
        <span className="text-[13.5px] font-bold text-white">+ {bonus} free account{bonus > 1 ? "s" : ""} <span className="text-[#86efac]">instantly</span></span>
      </div>
      <div className="flex items-stretch gap-[6px]">
        {Array.from({ length: bonus + 1 }, (_, k) =>
          k === 0 ? (
            <div key={k} className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-[12px] py-[7px]" style={{ background: "linear-gradient(160deg,#3b6cf0,#1c3b9c)", boxShadow: "0 0 0 1px rgba(191,219,254,0.4)" }}>
              <span className="text-[8px] font-semibold uppercase tracking-[0.16em] text-[#dbeafe]">You buy</span>
              <span className="mt-[2px] text-[16px] font-semibold leading-none text-white">{label}</span>
            </div>
          ) : (
            <div key={k} className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-[12px] py-[7px]" style={{ background: "linear-gradient(180deg, rgba(240,190,90,0.18), rgba(240,190,90,0.04))", border: `1px dashed ${GOLD}` }}>
              <span className="text-[8px] font-bold uppercase tracking-[0.16em]" style={{ color: GOLD }}>Free bonus</span>
              <span className="mt-[2px] text-[16px] font-semibold leading-none" style={{ color: "#ffd98a" }}>{label}</span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

function BonusRow() {
  return (
    <div className="flex shrink-0 items-center gap-[10px] rounded-[14px] px-[12px] py-[9px]" style={{ background: "linear-gradient(90deg, rgba(34,197,94,0.16), rgba(34,197,94,0.05))", border: "1px solid rgba(34,197,94,0.35)" }}>
      <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[#22c55e]"><Svg d="M12 8v13M4 12v8h16v-8M3 8h18v4H3zM12 8c-1-3-5-4-5-1.5S10 8 12 8zM12 8c1-3 5-4 5-1.5S14 8 12 8z" size={14} color="#04210f" w={2.2} /></span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="text-[13.5px] font-bold text-white">+ 1 free account <span className="text-[#86efac]">instantly</span></span>
        <span className="mt-[2px] text-[11px] font-medium text-[#bbf7d0]">{BOGO_ON ? "Free drawdown reset · First payout on demand" : "Daily 100K giveaway entry · Buy 2, get 5"}</span>
      </span>
    </div>
  );
}

function PriceRow({ p }: { p: Pick }) {
  return (
    <div className="flex shrink-0 items-end justify-between gap-[10px]">
      <span className="flex items-baseline gap-[8px]">
        <Roll value={money(p.price)} className="text-[30px] font-bold leading-none tracking-[-0.025em] text-white" />
        <s className="text-[13px] text-[#8e98b0]">{money(p.listTotal)}</s>
      </span>
      <span className="rounded-full px-[10px] py-[4px] text-[11.5px] font-bold text-[#86efac]" style={{ background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.35)" }}>Save {money(p.save)}</span>
    </div>
  );
}

/** Rules and perks tucked into one tappable row. */
function WhatsIncluded({ p, open, setOpen }: { p: Pick; open: boolean; setOpen: (v: boolean | ((x: boolean) => boolean)) => void }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex shrink-0 flex-col gap-[10px]">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-[50px] w-full cursor-pointer items-center justify-between gap-[10px] rounded-[14px] px-[14px] py-[8px] text-left text-white" style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${LINE}` }}>
        <span className="flex min-w-0 flex-col gap-[1px]">
          <span className="text-[13.5px] font-semibold">What's included</span>
          <span className="truncate text-[11px]" style={{ color: MUTED }}>Limits, perks and payouts</span>
        </span>
        <motion.span className="flex shrink-0" animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.25 }}>
          <Svg d="M6 9l6 6 6-6" size={16} color="#fff" w={2.4} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="inc" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
            <div className="flex flex-col gap-[12px]">
              <SpecStrip p={p} compact />
              <PerkChips p={p} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileChoices({ p, compare, setCompare }: Pick2) {
  return (
    <>
      <div className="flex flex-col gap-[6px]">
        <Label n={1}>Model</Label>
        <ModelRow p={p} />
      </div>
      <div className="flex flex-col gap-[10px]">
        <Label n={2}>Account size</Label>
        <SizeTrack p={p} />
      </div>
      <TypeBlock n={3} p={p} compare={compare} setCompare={setCompare} />
      <div className="flex flex-col gap-[10px]">
        <Label n={4}>Platform</Label>
        <PlatformSeg p={p} />
      </div>
    </>
  );
}
type Pick2 = { p: Pick; compare: boolean; setCompare: (f: (v: boolean) => boolean) => void };

function MobileShell({ heading, p, children }: { heading?: ReactNode; p: Pick; children: ReactNode }) {
  return (
    <div className="relative mx-auto flex w-full max-w-[560px] flex-col gap-[16px] px-[16px] pb-[64px] pt-[52px]">
      {heading ?? <DefaultHeading />}
      {p.offer === "diwali" ? <DiwaliOfferCard p={p} small /> : p.halloween ? <OfferBar p={p} small /> : <OfferSwitch p={p} />}
      {p.offer === "diwali" && <GiftLine />}
      {children}
    </div>
  );
}


/** What the visitor picked, so nobody has to scroll back up to check. */
function AccountHead({ p }: { p: Pick }) {
  const plat = PLATFORMS.find((x) => x.id === p.platform)!;
  const type = p.plans.find((x) => x.id === p.plan)?.label ?? "";
  return (
    <div className="flex shrink-0 flex-col gap-[10px]">
      <div className="flex items-end justify-between gap-[10px]">
        <div className="flex min-w-0 flex-col gap-[4px]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">Your account</span>
          <Roll value={fmtSize(p.size)} className="text-[30px] font-bold leading-none tracking-[-0.025em] text-white" />
        </div>
      </div>
      <div className="grid grid-cols-3 overflow-hidden rounded-[14px]" style={{ border: `1px solid ${LINE}`, background: "rgba(255,255,255,0.03)" }}>
        {([["Model", p.step], ["Type", type], ["Platform", plat.label]] as const).map(([l, v], i) => (
          <span key={l} className="flex min-w-0 flex-col items-center gap-[2px] px-[6px] py-[9px]" style={{ borderLeft: i ? `1px solid ${LINE}` : "none" }}>
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: MUTED }}>{l}</span>
            <span className="max-w-full truncate text-[13px] font-bold text-white">{v}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function MobileTwo({ p, heading, compare, setCompare, openSheet }: LayoutProps) {
  // "What's included" starts open and stays as the visitor leaves it: only the arrow opens or closes it.
  const [open, setOpen] = useState(true);
  const buyRef = useRef<HTMLDivElement>(null);
  return (
    <MobileShell heading={heading} p={p}>
      <div className="flex flex-col gap-[18px] rounded-[24px] p-[16px]" style={CARD_STYLE}>
        <MobileChoices p={p} compare={compare} setCompare={setCompare} />
        <WhatsIncluded p={p} open={open} setOpen={setOpen} />
      </div>
      <div ref={buyRef} className="flex flex-col gap-[14px] rounded-[24px] p-[16px]" style={{ ...CARD_STYLE, boxShadow: "none" }}>
        <AccountHead p={p} />
        <Hairline />
        <PriceRow p={p} />
        {p.offer === "diwali" ? <DiwaliSummary p={p} /> : p.offer === "launch" && !BOGO_ON ? <BlackFridaySummary sizeLabel={fmtSize(p.size)} sizeNum={p.size} qty={p.tier.buy} onQty={p.setQty} unitList={p.entry.priceOld} /> : <BonusRow />}
        {p.halloween && <TreatSlots p={p} onPick={openSheet} />}
        <BuyButton p={p} onNeedTreats={openSheet} wide />
        <CodeLine p={p} />
        <TrustLine />
      </div>
    </MobileShell>
  );
}

function ChallengePricingOriginal({ heading }: { heading?: ReactNode }) {
  const p = usePick();
  const reduce = useReducedMotion();
  const first = useRef(true);
  const [compare, setCompare] = useState(false);
  const [sheet, setSheet] = useState(false);

  // Remember the visitor's plan (welcome-back card) - skip the default on load.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    writeSavedPlan({ step: p.step, plan: p.plan, platform: p.platform, size: p.size });
  }, [p.step, p.plan, p.platform, p.size]);

  // Plan finder / welcome-back can pick a plan for us.
  const { setStep, setPlan, setPlatform, setI } = p;
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<Partial<SavedPlan>>).detail ?? {};
      const step = d.step ?? "2-Step";
      if (d.step) setStep(d.step);
      if (d.plan) setPlan(d.plan);
      if (d.platform) setPlatform(d.platform);
      if (d.size) {
        const k = STEP_SIZES[step].indexOf(d.size);
        if (k >= 0) setI(k);
      }
    };
    window.addEventListener(SELECT_PLAN_EVENT, on);
    return () => window.removeEventListener(SELECT_PLAN_EVENT, on);
  }, [setStep, setPlan, setPlatform, setI]);

  const desktop = useDesktop();
  const lp: LayoutProps = { p, heading, compare, setCompare, openSheet: () => setSheet(true) };
  return (
    <section id="challenge" className="fyt-rd relative w-full shrink-0 scroll-mt-[120px] overflow-clip" style={{ background: `radial-gradient(90% 45% at 50% 0%, #0b1a3a 0%, #03060d 70%)`, color: "#eef0f6" }}>
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(96,165,250,0.3), transparent)" }} />
      {p.halloween && <HalloweenDecor />}
      {p.offer === "launch" && !BOGO_ON && <BlackFridayOffer />}
      {desktop ? (layoutParam() === "old" ? <VariantA {...lp} /> : layoutParam() === "a" ? <VariantFit {...lp} /> : layoutParam() === "b" ? <VariantBar {...lp} /> : <VariantCard {...lp} />) : <MobileTwo {...lp} />}
      <AnimatePresence>{sheet && <TreatSheet p={p} onClose={() => setSheet(false)} />}</AnimatePresence>
    </section>
  );
}


export function ChallengePricing({ heading }: { heading?: ReactNode }) {
  return CM_ON || NO_PROMO ? <XmasPricing /> : <ChallengePricingOriginal heading={heading} />;
}
