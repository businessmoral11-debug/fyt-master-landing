import { useEffect, useState } from "react";
import { CM_CODE, CM_EXTENDED, CM_OFF, cmLayout, useCm } from "@/app/data/cybermonday";

/** Cyber Monday block above the pricing table. FYT blue first, gold accents, red only for the countdown. */
const CSS = `
.fyt-cm,.fyt-cm *{box-sizing:border-box}
.fyt-cm{position:relative;max-width:1200px;margin:0 auto 28px;border-radius:32px;overflow:hidden;font-family:'Inter',system-ui,sans-serif;color:#fff;-webkit-font-smoothing:antialiased;text-align:left;
background:radial-gradient(700px 380px at 12% 0%,rgba(21,96,255,.42),transparent 70%),radial-gradient(520px 300px at 92% 100%,rgba(79,147,254,.25),transparent 70%),radial-gradient(380px 220px at 85% 10%,rgba(226,177,74,.14),transparent 70%),linear-gradient(180deg,#060B1A,#03050c);
box-shadow:inset 0 0 0 1px rgba(79,147,254,.35),0 40px 120px -40px rgba(21,96,255,.55)}
.fyt-cm:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(79,147,254,.05) 0 1px,transparent 1px 22px);pointer-events:none}
.fyt-cm-ic{position:absolute;opacity:.55;color:#4F93FE;pointer-events:none;animation:fyt-cm-float 6s ease-in-out infinite}
.fyt-cm-ic.r{color:#F0313F}.fyt-cm-ic svg{width:100%;height:100%;display:block}
@keyframes fyt-cm-float{50%{translate:0 -6px}}
.fyt-cm-top{display:flex;gap:10px;flex-wrap:wrap}
.fyt-cm-badge{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(245,210,122,.6);color:#F5D27A;border-radius:999px;padding:7px 14px;font-size:12px;letter-spacing:.24em;font-weight:500}
.fyt-cm-pill{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(180deg,#F0313F,#B0101F);border-radius:999px;padding:7px 14px;font-size:12px;letter-spacing:.18em;font-weight:600;box-shadow:0 0 24px rgba(240,49,63,.5)}
.fyt-cm-dot{width:7px;height:7px;border-radius:50%;background:#fff;animation:fyt-cm-blink 1.4s infinite;display:inline-block}
.fyt-cm-dot.r{background:#F0313F}
@keyframes fyt-cm-blink{50%{opacity:.3}}
.fyt-cm-gold{background:linear-gradient(180deg,#FFF6D6 0%,#F5D27A 38%,#E2B14A 60%,#B8862B 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.fyt-cm-blue{background:linear-gradient(180deg,#E8F4FF 0%,#A8E8FF 22%,#4F93FE 55%,#1560FF 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.fyt-cm-mega{font-weight:200;letter-spacing:-.05em;line-height:.9}
.fyt-cm-mega b{font-weight:700}
.fyt-cm-fan{position:relative;width:200px;height:120px;flex:none}
.fyt-cm-fan i{position:absolute;bottom:0;width:74px;height:104px;border-radius:12px;display:flex;flex-direction:column;justify-content:flex-end;padding:9px;font-style:normal;font-size:9px;letter-spacing:.18em;font-weight:600;transform-origin:50% 100%;text-align:left}
.fyt-cm-fan i.p{background:linear-gradient(150deg,#4F93FE,#1560FF 60%,#0b3bb0);box-shadow:inset 0 0 0 1px rgba(168,232,255,.6),0 12px 30px -8px rgba(21,96,255,.7);color:#fff}
.fyt-cm-fan i.f{background:linear-gradient(150deg,#FFF6D6,#F5D27A 35%,#E2B14A 60%,#9c6f22);color:#3a2808;box-shadow:0 12px 30px -8px rgba(226,177,74,.6)}
.fyt-cm-fan i span{font-size:18px;letter-spacing:-.02em;font-weight:700;margin-top:2px}
.fyt-cm-deal-t div{font-size:30px;font-weight:200;letter-spacing:-.02em;line-height:1.15}
.fyt-cm-deal-t div b{font-weight:700}
.fyt-cm-deal-t small{display:block;font-size:12px;letter-spacing:.26em;color:#A8E8FF;margin-top:6px}
.fyt-cm-note{display:block;font-style:normal;font-size:11.5px;font-weight:300;color:#cfd8ea;margin-top:6px;letter-spacing:0}
.fyt-cm-tl{font-size:11px;letter-spacing:.3em;color:#ff9aa3;display:flex;gap:8px;align-items:center;justify-content:center;margin-bottom:10px}
.fyt-cm-clock{display:flex;align-items:flex-start;gap:6px;justify-content:center}
.fyt-cm-clock .c{width:62px;text-align:center}
.fyt-cm-clock .c b{display:block;height:62px;line-height:62px;border-radius:12px;font-size:30px;font-weight:600;font-variant-numeric:tabular-nums;background:linear-gradient(180deg,#F0313F 0%,#C41A2A 50%,#7A0816 100%);box-shadow:0 0 26px rgba(240,49,63,.45),inset 0 1px 0 rgba(255,255,255,.35);position:relative}
.fyt-cm-clock .c b:after{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(0,0,0,.35)}
.fyt-cm-clock .c small{display:block;font-size:10px;letter-spacing:.24em;color:#F5D27A;margin-top:7px}
.fyt-cm-clock em{font-style:normal;color:#F5D27A;font-size:26px;line-height:62px}
.fyt-cm-ticket{display:inline-flex;align-items:center;justify-content:center;gap:14px;border-radius:14px;padding:12px 18px;border:1.5px dashed rgba(245,210,122,.7);background:rgba(245,210,122,.06);cursor:pointer;color:inherit;font:inherit}
.fyt-cm-ticket small{font-size:10px;letter-spacing:.2em;color:#c9b98e}
.fyt-cm-ticket b{font-size:20px;letter-spacing:.06em;font-weight:600;color:#FFF6D6}
.fyt-cm-ticket .ok{font-size:11px;color:#3a2808;background:#F5D27A;border-radius:999px;padding:4px 10px;font-weight:600;white-space:nowrap}
.fyt-cm-cta{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:56px;padding:0 30px;border:0;border-radius:999px;cursor:pointer;font:600 16px 'Inter',system-ui,sans-serif;color:#fff;background:linear-gradient(90deg,#1560FF,#4F93FE 45%,#A8E8FF);box-shadow:0 0 0 6px rgba(21,96,255,.18),0 18px 40px -12px rgba(21,96,255,.85);transition:transform .2s,filter .2s}
.fyt-cm-cta:hover{transform:translateY(-1px);filter:brightness(1.07)}
.fyt-cm-perks{display:flex;gap:8px;flex-wrap:wrap}
.fyt-cm-perks span{font-size:12.5px;font-weight:300;padding:7px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04)}
.fyt-cm-perks span b{font-weight:600;color:#7fb4ff}
.fyt-cm-drain{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.06)}
.fyt-cm-drain i{display:block;height:100%;background:linear-gradient(90deg,#F0313F,#4F93FE);transition:width 1s linear}
/* A: centered */
.fyt-cm-a{position:relative;padding:56px 40px 60px;text-align:center}
.fyt-cm-a .fyt-cm-top{justify-content:center}
.fyt-cm-a h3{font-size:22px;font-weight:200;letter-spacing:.32em;margin:22px 0 4px;color:#cfe0ff}
.fyt-cm-a .fyt-cm-mega{font-size:170px;margin:6px 0 0}
.fyt-cm-a .row{display:flex;justify-content:center;align-items:center;gap:40px;margin-top:30px;flex-wrap:wrap}
.fyt-cm-a .deal{display:flex;align-items:center;gap:22px;padding:22px 28px;border-radius:22px;background:linear-gradient(180deg,rgba(21,96,255,.16),rgba(21,96,255,.03));box-shadow:inset 0 0 0 1px rgba(79,147,254,.5);text-align:left}
.fyt-cm-a .bot{display:flex;justify-content:center;align-items:center;gap:16px;margin-top:30px;flex-wrap:wrap}
.fyt-cm-a .fyt-cm-perks{justify-content:center;margin-top:22px}
/* B: two columns */
.fyt-cm-b{position:relative;display:grid;grid-template-columns:1.05fr .95fr;gap:20px;padding:48px 48px 52px;align-items:center}
.fyt-cm-b .fyt-cm-mega{font-size:150px;margin:22px 0 6px}
.fyt-cm-b .sub{font-size:20px;font-weight:200;letter-spacing:.3em;color:#cfe0ff}
.fyt-cm-b .fyt-cm-perks{margin-top:26px}
.fyt-cm-b .card{border-radius:26px;padding:30px;background:linear-gradient(180deg,rgba(21,96,255,.16),rgba(21,96,255,.03));box-shadow:inset 0 0 0 1px rgba(79,147,254,.5),0 30px 80px -30px rgba(0,0,0,.8);display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center}
.fyt-cm-b .card .fyt-cm-deal-t div{font-size:34px}
.fyt-cm-b .card .fyt-cm-cta,.fyt-cm-b .card .fyt-cm-ticket{width:100%}
@media (max-width:1100px){.fyt-cm-a .fyt-cm-mega{font-size:130px}.fyt-cm-b .fyt-cm-mega{font-size:110px}}
@media (max-width:767px){
.fyt-cm{border-radius:24px;margin:0 0 22px}
.fyt-cm-ic{display:none}
.fyt-cm-a{padding:34px 16px 40px}
.fyt-cm-a h3{font-size:14px;letter-spacing:.26em}
.fyt-cm-a .fyt-cm-mega{font-size:92px}
.fyt-cm-a .row{gap:22px;margin-top:22px}
.fyt-cm-a .deal{padding:18px 16px;gap:12px;width:100%;flex-direction:column;text-align:center}
.fyt-cm-deal-t div{font-size:24px}
.fyt-cm-clock .c{width:54px}.fyt-cm-clock .c b{height:54px;line-height:54px;font-size:26px}.fyt-cm-clock em{line-height:54px}
.fyt-cm-a .bot{flex-direction:column;align-items:stretch}
.fyt-cm-ticket{width:100%}.fyt-cm-ticket b{font-size:17px}
.fyt-cm-cta{width:100%}
.fyt-cm-perks{justify-content:center}.fyt-cm-perks span{font-size:11.5px}
.fyt-cm-b{grid-template-columns:1fr;padding:30px 16px 34px;text-align:center}
.fyt-cm-b .fyt-cm-top{justify-content:center}
.fyt-cm-b .fyt-cm-mega{font-size:90px;margin:16px 0 4px}
.fyt-cm-b .sub{font-size:13px}
.fyt-cm-b .fyt-cm-perks{margin-top:16px}
.fyt-cm-b .card{padding:22px 16px}
.fyt-cm-b .card .fyt-cm-deal-t div{font-size:26px}
}
@media (max-width:360px){.fyt-cm-a .fyt-cm-mega,.fyt-cm-b .fyt-cm-mega{font-size:78px}.fyt-cm-ticket{gap:8px;padding:12px}.fyt-cm-ticket b{font-size:15px}}
@media (prefers-reduced-motion:reduce){.fyt-cm-ic,.fyt-cm-dot{animation:none}}
/* compact pass (30 Nov): to the point, about half the height */
.fyt-cm-a{padding:30px 32px 34px}
.fyt-cm-a h3{display:none}
.fyt-cm-a .fyt-cm-mega{font-size:112px;margin:12px 0 0}
.fyt-cm-a .row{gap:26px;margin-top:16px}
.fyt-cm-a .deal{padding:12px 18px;gap:14px;border-radius:18px}
.fyt-cm-fan{width:140px;height:82px}
.fyt-cm-fan i{width:52px;height:72px;border-radius:9px;padding:6px;font-size:7px}
.fyt-cm-fan i span{font-size:13px}
.fyt-cm-fan i:nth-child(2){left:42px!important}.fyt-cm-fan i:nth-child(3){left:84px!important}
.fyt-cm-deal-t div{font-size:24px}
.fyt-cm-tl{margin-bottom:7px}
.fyt-cm-clock .c{width:50px}.fyt-cm-clock .c b{height:50px;line-height:50px;font-size:24px;border-radius:10px}.fyt-cm-clock em{line-height:50px;font-size:22px}
.fyt-cm-a .bot{margin-top:18px;gap:12px}
.fyt-cm-cta{height:50px;font-size:15px}
.fyt-cm-ticket{padding:10px 16px}.fyt-cm-ticket b{font-size:17px}
.fyt-cm-a .fyt-cm-perks{margin-top:14px}
@media (max-width:767px){
  .fyt-cm-a{padding:20px 14px 22px}
  .fyt-cm-a .fyt-cm-top{gap:6px}.fyt-cm-badge,.fyt-cm-pill{font-size:10px;padding:5px 10px}
  .fyt-cm-a .fyt-cm-mega{font-size:66px;margin-top:10px}
  .fyt-cm-a .row{gap:14px;margin-top:12px;flex-direction:column}
  .fyt-cm-a .deal{flex-direction:row;width:auto;padding:10px 14px;gap:10px;text-align:left}
  .fyt-cm-fan{width:96px;height:58px}
  .fyt-cm-fan i{width:36px;height:50px;padding:4px;font-size:0}
  .fyt-cm-fan i span{font-size:11px}
  .fyt-cm-fan i:nth-child(2){left:30px!important}.fyt-cm-fan i:nth-child(3){left:60px!important}
  .fyt-cm-deal-t div{font-size:20px}.fyt-cm-deal-t small{font-size:10px;letter-spacing:.2em}
  .fyt-cm-a .deal .fyt-cm-deal-t{text-align:left}
  .fyt-cm-clock .c{width:42px}.fyt-cm-clock .c b{height:40px;line-height:40px;font-size:20px;border-radius:8px}.fyt-cm-clock em{line-height:40px;font-size:18px}.fyt-cm-clock .c small{font-size:8.5px;margin-top:5px}
  .fyt-cm-tl{font-size:10px;margin-bottom:6px}
  .fyt-cm-a .bot{margin-top:14px}
  .fyt-cm-ticket{display:none}
  .fyt-cm-cta{height:46px;font-size:14.5px}
  .fyt-cm-a .fyt-cm-perks{margin-top:12px;gap:6px}.fyt-cm-perks span{font-size:11px;padding:5px 10px}
}
@media (max-width:767px){.fyt-cm-tl,.fyt-cm-clock .c small,.fyt-cm-perks span:nth-child(3){display:none}.fyt-cm-a .row{gap:12px}.fyt-cm-a .fyt-cm-perks{flex-wrap:nowrap}}
@media (max-width:360px){.fyt-cm-a .fyt-cm-mega{font-size:58px}.fyt-cm-deal-t div{font-size:18px}}
`;

function ensureCss() {
  if (typeof document === "undefined" || document.getElementById("fyt-cm-css")) return;
  const s = document.createElement("style");
  s.id = "fyt-cm-css";
  s.textContent = CSS;
  document.head.appendChild(s);
}

const ICONS: Record<string, JSX.Element> = {
  cart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 4h2l2.4 11h10.2L20 7H6.2" /><circle cx="9" cy="19" r="1.4" /><circle cx="17" cy="19" r="1.4" /></svg>,
  tag: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 12V3h9l9 9-9 9z" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>,
  bolt: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>,
  pct: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M19 5 5 19" /><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="17" r="2.5" /></svg>,
  cursor: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l14 7-6 2-2 6z" /></svg>,
};
const DECO: [string, string, string, number, number, boolean][] = [
  ["cart", "4%", "12%", 28, -12, false], ["tag", "90%", "10%", 26, 18, false], ["bolt", "8%", "78%", 22, 10, true],
  ["pct", "93%", "70%", 24, -8, false], ["cursor", "48%", "5%", 18, -20, false], ["tag", "28%", "90%", 20, 30, true], ["bolt", "70%", "90%", 18, -10, false],
];

function Deco() {
  return (
    <>
      {DECO.map(([n, x, y, s, r, red], k) => (
        <span key={k} className={`fyt-cm-ic${red ? " r" : ""}`} aria-hidden="true" style={{ left: x, top: y, width: s, height: s, transform: `rotate(${r}deg)`, animationDelay: `${k * 0.7}s` }}>{ICONS[n]}</span>
      ))}
    </>
  );
}

function Fan() {
  return (
    <div className="fyt-cm-fan" aria-hidden="true">
      <i className="p" style={{ left: 0, transform: "rotate(-12deg)" }}>YOU PAY<span>1</span></i>
      <i className="f" style={{ left: 60 }}>FREE<span>+1</span></i>
      <i className="f" style={{ left: 120, transform: "rotate(12deg)" }}>FREE<span>+1</span></i>
    </div>
  );
}

function Clock() {
  const c = useCm();
  return (
    <div>
      <div className="fyt-cm-tl"><span className="fyt-cm-dot r" />ENDS IN</div>
      <div className="fyt-cm-clock" role="timer" aria-label={`Ends in ${c.hh} hours ${c.mm} minutes`}>
        <div className="c"><b>{c.hh}</b><small>HRS</small></div><em>:</em>
        <div className="c"><b>{c.mm}</b><small>MIN</small></div><em>:</em>
        <div className="c"><b>{c.ss}</b><small>SEC</small></div>
      </div>
    </div>
  );
}

function Drain() {
  const c = useCm();
  return <div className="fyt-cm-drain" aria-hidden="true"><i style={{ width: `${Math.max(2, c.share * 100)}%` }} /></div>;
}

function Ticket() {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    try { void navigator.clipboard?.writeText(CM_CODE); } catch { /* no clipboard */ }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <button type="button" className="fyt-cm-ticket" onClick={copy} aria-label={`Code ${CM_CODE}, applied automatically. Tap to copy.`}>
      <small>CODE</small><b>{CM_CODE}</b><span className="ok">{copied ? "COPIED" : "AUTO-APPLIED"}</span>
    </button>
  );
}

const toTable = () => document.getElementById("fyt-bf-picker")?.scrollIntoView({ behavior: "smooth", block: "start" });

function Perks() {
  return (
    <div className="fyt-cm-perks">
      <span><b>6%</b> cashback</span>
      <span>First payout <b>on demand</b></span>
      <span>Instant Prime <b>one-time</b></span>
    </div>
  );
}

function Top() {
  return (
    <div className="fyt-cm-top">
      <span className="fyt-cm-badge">&#9889; CYBER MONDAY</span>
      <span className="fyt-cm-pill"><span className="fyt-cm-dot" />{CM_EXTENDED ? "EXTENDED ON DEMAND" : "LIVE NOW"}</span>
    </div>
  );
}

const Mega = () => <div className="fyt-cm-mega"><b className="fyt-cm-blue">{CM_OFF}%</b> <span className="fyt-cm-gold">OFF</span></div>;
const DealText = () => <div className="fyt-cm-deal-t"><div>Buy <b>1</b>, Get <b>3</b></div><small>ACCOUNTS INSTANTLY</small><em className="fyt-cm-note">on 25K and above. 5K and 10K: Buy 1 Get 2</em></div>;

export function CyberMondayOffer() {
  useEffect(() => { ensureCss(); }, []);
  const layout = cmLayout();
  const cta = <button type="button" className="fyt-cm-cta" onClick={toTable}>Claim {CM_OFF}% off &rarr;</button>;
  return (
    <div className="fyt-cm" aria-label={`Cyber Monday: ${CM_OFF}% off everything, buy 1 get 3 accounts instantly`}>
      {layout === "b" ? (
        <div className="fyt-cm-b">
          <Deco />
          <div><Top /><Mega /><div className="sub">EVERY ACCOUNT</div><Perks /></div>
          <div className="card"><Fan /><DealText /><Clock /><Ticket />{cta}</div>
        </div>
      ) : (
        <div className="fyt-cm-a">
          <Deco />
          <Top />
          <h3>EVERYTHING</h3>
          <Mega />
          <div className="row"><div className="deal"><Fan /><DealText /></div><Clock /></div>
          <div className="bot"><Ticket />{cta}</div>
          <Perks />
        </div>
      )}
      <Drain />
      <div id="fyt-bf-picker" />
    </div>
  );
}
