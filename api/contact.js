// TEST BRANCH ONLY. Never merge to main.
// Shows the live, public Contact page with the new design in place of today's content. Read only.
// ?nobar=1 leaves out the New Year bar. ?frame=390 shows the page inside a phone-wide frame.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export default async function handler(req, res) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const q = new URL(req.url, "http://x").searchParams;
  if (req.method !== "GET") { res.statusCode = 405; return res.end(); }
  const w = parseInt(q.get("frame") || "0", 10);
  if (w) return res.end(`<!doctype html><title>Phone view</title><body style="margin:0;background:#888"><iframe title="Phone view" src="/contact-test${q.get("nobar") ? "?nobar=1" : ""}" style="border:0;display:block;width:${w}px;height:100vh"></iframe>`);
  const r = await fetch("https://fundingyourtrades.com/contact/", { headers: { "User-Agent": "Mozilla/5.0 (fyt-preview)" } });
  let html = await r.text();
  const at = html.search(/<div[^>]*data-elementor-type="wp-page"[^>]*data-elementor-id="3323"/);
  if (at < 0) { res.statusCode = 500; return res.end("Contact content not found in the page"); }
  const re = /<(\/?)div\b/gi; re.lastIndex = at;
  let depth = 0, m, end = -1;
  while ((m = re.exec(html))) { depth += m[1] ? -1 : 1; if (!depth) { end = html.indexOf(">", m.index) + 1; break; } }
  if (end < 0) { res.statusCode = 500; return res.end("End of content not found"); }
  const loader = readFileSync(join(process.cwd(), "public/wp-promo/contact-loader.html"), "utf8")
    .replace("/wp-content/react-home/", "https://" + req.headers.host + "/");
  html = html.slice(0, at) + loader + html.slice(end);
  // The New Year bar: this branch's copy of main's file, because a test address may not read the live one.
  html = html.split("\\/wp-content\\/react-home\\/wp-promo\\/promo-bar.html").join("https://" + req.headers.host + (q.get("nobar") ? "/none" : "/wp-promo/promo-bar.html"));
  if (q.get("why")) { const t = [...html.matchAll(/<script[^>]*>[^]*?<\/script>/gi)].map(x => x[0]).filter(x => /chat\.js|emailsplatform/i.test(x)); res.setHeader("Content-Type", "text/plain"); return res.end(t.map(x => x.slice(0, 1500)).join("\n\n") || "no chat script in the page"); }
  html = html.replace(/<head([^>]*)>/i, '<head$1><base href="https://fundingyourtrades.com/">');
  res.end(html);
}
