/* White "centre showcase" hero, live from 29 Dec 2026. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HeroLightbox, PlayIcon, VIDEO_COUNTRY, useHeroDeck } from "./HeroVideoProof";
import { countryPlain } from "@/app/data/visitorGeo";
import "./heroLight.css";

const PAYOUT: Record<string, string> = { Shubham: "$1,009", Rohit: "$2,271", Hiren: "$1,089", "Taufiq Sayed": "$1,215", Kush: "$709", Anisha: "$2,200+" };

function payoutLine(name: string) {
  return PAYOUT[name] ? <em>{PAYOUT[name]} payout</em> : <em>Funded trader</em>;
}

export default function HeroLight({ top, hidden, ctas, review, award }: { top?: ReactNode; hidden: ReactNode; ctas: ReactNode; review?: ReactNode; award: string }) {
  const d = useHeroDeck();
  // Pause the "Hidden" burn loop while the headline is off screen.
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = h1Ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const code = VIDEO_COUNTRY[d.current.name];
  const side = (step: number, cls: string) => {
    const at = (d.pos + step + d.n) % d.n;
    const v = d.video(at);
    return (
      <button type="button" className={`hl-side ${cls}`} onClick={() => d.go(at)} aria-label={`Show ${v.name}`}>
        <img src={v.posterUrl} alt="" loading="lazy" decoding="async" />
        <span className="hl-chip"><b>{v.name.split(" ")[0]}</b>{payoutLine(v.name)}</span>
      </button>
    );
  };
  return (
    <div className="hl">
      {top}
      {review}
      <h1 ref={h1Ref} className={onScreen ? undefined : "hero-anims-paused"}>
        Trade Without <br className="hl-m" />{hidden} Rules.
        <b>Get Rewards in <br className="hl-m" />24 Hours.</b>
      </h1>
      <div className="hl-cta">{ctas}</div>
      <p className="hl-ok"><span><i>&#10003;</i> Paid in 24-48h</span><span><i>&#10003;</i> Since 2024</span></p>
      <div className="hl-fan" ref={d.rootRef} onMouseEnter={() => d.setHover(true)} onMouseLeave={() => d.setHover(false)}>
        {side(-1, "hl-a")}
        <div className="hl-main">
          <div className="hl-eyebrow"><span><i /> FUNDED TRADERS</span><span>{String(d.pos + 1).padStart(2, "0")} / {String(d.n).padStart(2, "0")}</span></div>
          <button type="button" className="hl-vid" onClick={() => d.setOpen(d.current)} aria-label={`Play video: ${d.current.name}`}>
            <img key={d.current.posterUrl} src={d.current.posterUrl} alt="" fetchPriority="high" />
            <span className="hl-watch"><s><PlayIcon size={10} /></s>Watch story</span>
          </button>
          <div className="hl-who">
            <span><b>{d.current.name}</b>{code ? ` · ${countryPlain(code)}` : ""}{PAYOUT[d.current.name] ? <> · <em>{PAYOUT[d.current.name]} payout</em></> : null}</span>
            <span className="hl-nav">
              <button type="button" aria-label="Previous trader" onClick={() => d.go((d.pos - 1 + d.n) % d.n)}>&larr;</button>
              <button type="button" aria-label="Next trader" onClick={() => d.go((d.pos + 1) % d.n)}>&rarr;</button>
            </span>
          </div>
        </div>
        {side(1, "hl-c")}
      </div>
      <div className="hl-stats">
        <div><b>46,800+</b><small>Traders worldwide</small></div>
        <div><b>$6.1M+</b><small>Rewards</small></div>
        <div><b>118+</b><small>Countries</small></div>
      </div>
      <a className="hl-award" href="https://brandsreviewmagazine.com/award-list-2026/" target="_blank" rel="noopener noreferrer">
        <img src={award} alt="" />
        <div><small>OFFICIALLY AWARDED</small>Fastest Growing Prop Trading Firm 2026</div>
      </a>
      <HeroLightbox video={d.open} onClose={d.closeVideo} />
    </div>
  );
}
