// TEST BRANCH ONLY. Never merge to main.
// Shows a live, public WordPress page with this branch's New Year bar in place of the live one. Read only.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const PAGES = ["contact","facts","cart","blog","best-prop-firm-for-beginners","how-to-verify-prop-firm-payouts","download",
  "join-discord-community","payment-failed","terms-of-services","privacy-policy","refund_returns","risk-disclosure","faq"];

export default async function handler(req, res) {
  const url = new URL(req.url, "http://x");
  const which = url.searchParams.get("bar");
  if (which) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("X-Robots-Tag", "noindex");
    const f = which.startsWith("old") ? "api/old-bar.html" : "public/wp-promo/promo-bar.html";
    return res.end(readFileSync(join(process.cwd(), f), "utf8"));
  }
  const p = (url.searchParams.get("p") || "contact").replace(/^\/+|\/+$/g, "");
  const old = url.searchParams.get("old");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" || !PAGES.includes(p)) { res.statusCode = 404; return res.end("Not in the test list"); }
  const r = await fetch("https://fundingyourtrades.com/" + p + "/", { headers: { "User-Agent": "Mozilla/5.0 (fyt-preview)" } });
  let html = await r.text();
  // The page loads the bar from this address. Point it at this branch's copy, or at the live one (?old=1) for comparison.
  const live = "\\/wp-content\\/react-home\\/wp-promo\\/promo-bar.html";
  if (!html.includes(live)) { res.statusCode = 500; return res.end("Bar loader not found in the page"); }
  html = html.split(live).join("https://" + req.headers.host + "/api/wp?bar=" + (old ? "old" : "new"));
  html = html.replace(/<head([^>]*)>/i, '<head$1><base href="https://fundingyourtrades.com/">');
  // ?co=1: stand-in for the checkout. Same header and bar, plus the checkout's page class, logo strip and its CSS.
  if (url.searchParams.get("co")) {
    html = html.replace(/<body([^>]*)class="/i, '<body$1class="fyt-co-active ');
    html = html.replace(/(<body[^>]*>)/i, `$1<div id="fyt-co-logo-bar"><b style="color:#fff;font-size:24px">LOGO STRIP</b></div><style>@media (min-width:901px){body.fyt-co-active .elementor-location-header{display:none!important}body.fyt-co-active #fyt-co-logo-bar{display:flex!important;align-items:center;justify-content:center;position:fixed;top:0;left:0;right:0;z-index:2147482000;padding:18px 24px;background:#04122E}}@media (max-width:900px){body.fyt-co-active #fyt-co-logo-bar{display:none!important}}</style>`);
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(html);
}
