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
  if (raw === "info") {
    const noBar = html.slice(0, start) + html.slice(end);
    const clean = (t) => t.replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>").replace(/<(ul|nav)[\s\S]*?<\/\1>/g, "<$1/>");
    const out = ["status " + r.status + " len " + html.length + " bar " + start + ":" + end];
    const h = noBar.search(/<header/i), he = noBar.indexOf("</header>", h);
    out.push("BEFORE HEADER: " + clean(noBar.slice(Math.max(0, h - 600), h)));
    out.push("HEADER: " + clean(noBar.slice(h, he)).replace(/<style[\s\S]*?<\/style>/g, "<style/>").replace(/<script[\s\S]*?<\/script>/g, "<script/>").slice(0, 9000));
    for (const m of noBar.matchAll(/<(aside|section|div)[^>]*(black friday|blackfriday|bf-)[^>]*>/gi)) out.push("BF@" + m.index + " " + m[0]);
    for (const m of noBar.matchAll(/BLACKFRIDAY/g)) out.push("BFTEXT@" + m.index + " " + clean(noBar.slice(Math.max(0, m.index - 900), m.index + 300)));
    for (const m of noBar.matchAll(/[^{}<>]{0,200}(sticky|header)[^{}<>]{0,120}\{[^{}]{0,300}\}/gi)) out.push("CSS " + m[0].trim());
    for (const m of noBar.matchAll(/[^\n]{0,200}(fyt-xmas-h|fyt-ny27-h|fyt-bf-h|sticky_offset|paddingTop)[^\n]{0,200}/g)) out.push("JS " + m[0]);
    for (const m of noBar.matchAll(/<(script|link)[^>]*(sticky|header|elementor-pro)[^>]*>/gi)) out.push("SRC " + m[0]);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end(out.join("\n\n").slice(0, 40000));
  }
  if (raw === "info2") {
    const out = ["len " + html.length], i = html.indexOf("BLACKFRIDAY");
    out.push("SIDE " + html.slice(i - 1500, i + 500));
    for (const m of html.matchAll(/ny27|wp-promo|react-home\/|fyt_block|fyt-loader/gi)) out.push("L@" + m.index + " " + html.slice(Math.max(0, m.index - 250), m.index + 350));
    const css = html.replace(/<script[\s\S]*?<\/script>/g, "");
    for (const m of css.matchAll(/[^{}<>]{0,160}\{[^{}]{0,400}\}/g)) if (/(^|[\s,}])(html|body)\b[^{]*\{[^}]*overflow/.test(m[0]) || /(mobile-menu|menu-overlay|sticky-menu|fyt4wrap|scroll_change|promo-container|promo-hamburger)[^{]*\{[^}]*(position|top|z-index|height|margin|display)/.test(m[0])) out.push("CSS " + m[0].trim());
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end([...new Set(out)].join("\n\n").slice(0, 24000));
  }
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
