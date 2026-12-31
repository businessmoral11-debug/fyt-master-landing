/* Glass hero on white with blue and mint light, live from 31 Dec 2026. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HeroLightbox, PlayIcon, VIDEO_COUNTRY, useHeroDeck } from "./HeroVideoProof";
import { countryPlain } from "@/app/data/visitorGeo";
import "./heroLight.css";
import "./heroGlass.css";

const PAYOUT: Record<string, string> = { Shubham: "$1,009", Rohit: "$2,271", Hiren: "$1,089", "Taufiq Sayed": "$1,215", Kush: "$709", Anisha: "$2,200+" };

export default function HeroGlass({ hidden, ctas, review, award, trust }: { hidden: ReactNode; ctas: ReactNode; review: ReactNode; award: string; trust: ReactNode }) {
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
  const name = d.current.name;
  const code = VIDEO_COUNTRY[name];
  return (
    <div className="hl hg">
      <div className="hg-grid">
        <div className="hg-copy">
          {review}
          <h1 ref={h1Ref} className={onScreen ? undefined : "hero-anims-paused"}>
            Trade Without<br />{hidden} Rules.
            <b>Get Rewards in<br />24 Hours.</b>
          </h1>
          <div className="hl-cta">{ctas}</div>
          <p className="hl-ok"><span><i>&#10003;</i> Paid in 24-48h</span><span><i>&#10003;</i> Since 2024</span></p>
        </div>
        <div className="hg-card" ref={d.rootRef} onMouseEnter={() => d.setHover(true)} onMouseLeave={() => d.setHover(false)}>
          <div className="hg-top">
            <span><i /> FUNDED TRADERS &middot; <b>WORLDWIDE</b></span>
            <span className="hg-count">{String(d.pos + 1).padStart(2, "0")} / {String(d.n).padStart(2, "0")}</span>
          </div>
          <button type="button" className="hl-vid" onClick={() => d.setOpen(d.current)} aria-label={`Play video: ${name}`}>
            <img key={d.current.posterUrl} src={d.current.posterUrl} alt="" fetchPriority="high" />
            <span className="hl-watch"><s><PlayIcon size={9} /></s>Watch story</span>
          </button>
          <div className="hg-who">
            <span><b>{name.split(" ")[0]}</b>{code ? ` · ${countryPlain(code)}` : ""}{PAYOUT[name] ? <em>{PAYOUT[name]} payout</em> : null}</span>
            <span className="hl-nav">
              <button type="button" aria-label="Previous trader" onClick={() => d.go((d.pos - 1 + d.n) % d.n)}>&larr;</button>
              <button type="button" aria-label="Next trader" onClick={() => d.go((d.pos + 1) % d.n)}>&rarr;</button>
            </span>
          </div>
        </div>
      </div>
      <div className="hg-strip">
        <div className="hg-trust">{trust}</div>
        <a className="hg-award" href="https://brandsreviewmagazine.com/award-list-2026/" target="_blank" rel="noopener noreferrer">
          <img src={award} alt="" />
          <span><small>OFFICIALLY AWARDED</small>Fastest Growing Prop Trading Firm 2026</span>
        </a>
      </div>
      <HeroLightbox video={d.open} onClose={d.closeVideo} />
    </div>
  );
}
