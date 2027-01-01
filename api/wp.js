// TEST BRANCH ONLY. Never merge to main.
// Shows a live, public WordPress page with this branch's New Year bar in place of the live one. Read only.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const PAGES = ["contact","facts","cart","blog","best-prop-firm-for-beginners","how-to-verify-prop-firm-payouts","download",
  "join-discord-community","payment-failed","terms-of-services","privacy-policy","refund_returns","risk-disclosure"];

export default async function handler(req, res) {
  const url = new URL(req.url, "http://x");
  const p = (url.searchParams.get("p") || "contact").replace(/^\/+|\/+$/g, "");
  const raw = url.searchParams.get("raw"), old = url.searchParams.get("old");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" || !PAGES.includes(p)) { res.statusCode = 404; return res.end("Not in the test list"); }
  const r = await fetch("https://fundingyourtrades.com/" + p + "/", { headers: { "User-Agent": "Mozilla/5.0 (fyt-preview)" } });
  let html = await r.text();
  const start = html.indexOf("<!-- FYT New Year 2027 top bar."), tail = html.indexOf("else document.addEventListener('DOMContentLoaded',init);", start);
  const end = tail < 0 ? -1 : html.indexOf("</script>", tail) + 9;
  if (raw) { res.setHeader("Content-Type", "text/plain; charset=utf-8"); res.setHeader("X-Bar", start + ":" + end);
    const from = Number(raw) || 0; return res.end("status " + r.status + " len " + html.length + " bar " + start + ":" + end + "\n" + html.slice(from, from + 60000)); }
  if (!old) {
    const bar = readFileSync(join(process.cwd(), "public/wp-promo/promo-bar.html"), "utf8");
    if (start < 0 || end < 9) { res.statusCode = 500; return res.end("Live bar not found in the page"); }
    html = html.slice(0, start) + bar + html.slice(end);
  }
  html = html.replace(/<head([^>]*)>/i, '<head$1><base href="https://fundingyourtrades.com/">');
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(html);
}
