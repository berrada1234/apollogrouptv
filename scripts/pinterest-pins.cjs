// Builds one week of Pinterest pins (10 per day): 1000x1500 JPG images in public/pins/
// and a Pinterest bulk-create CSV with scheduled publish times.
// Pin text comes only from each live page's own headings, meta description and quick answer.
// Usage: node scripts/pinterest-pins.cjs <facts.json> <week number> <first day YYYY-MM-DD>
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const [factsFile, weekArg, startArg] = process.argv.slice(2);
const WEEK = Number(weekArg || 1);
const START = new Date(`${startArg || "2026-11-30"}T00:00:00Z`);
const ROOT = path.join(__dirname, "..");
const OUT_IMG = path.join(ROOT, "public", "pins");
const SITE = "https://apollogroupr.tv";
const PER_DAY = 10;
// US-friendly times (UTC): 8 AM to 10 PM Eastern, about every 90 minutes.
const TIMES = ["13:00", "14:30", "16:00", "17:30", "19:00", "20:30", "22:00", "23:30", "01:00", "02:30"];
fs.mkdirSync(OUT_IMG, { recursive: true });

const facts = JSON.parse(fs.readFileSync(factsFile, "utf8"));
const front = (slug) => {
  const f = path.join(ROOT, "src/content/blog", slug + ".md");
  if (!fs.existsSync(f)) return {};
  const fm = fs.readFileSync(f, "utf8").split(/^---$/m)[1] || "";
  const get = (k) => (fm.match(new RegExp(`^${k}: (.*)$`, "m")) || [])[1] || "";
  return { answer: get("answer").replace(/\{\{officialDomain\}\}/g, "apollogroupr.tv"), secondary: get("secondary") };
};

const BOARDS = {
  brand: "Apollo Group TV: Live TV, Sports and Movies",
  app: "Apollo TV App Guides",
  info: "Apollo Group TV: Official Site and Safety",
  sub: "Apollo Group TV Plans and Payments",
  features: "Apollo Group TV Features and Channels",
  devices: "Apollo TV on Firestick, Smart TVs and Phones",
  tech: "IPTV Explained: Streaming Tech Made Simple",
  trouble: "Apollo TV Troubleshooting and Error Codes",
  support: "Apollo Group TV Account and Sign-In Help",
  compare: "Apollo Group TV vs Live TV Services",
  alt: "Cord Cutting USA: Choosing a Live TV Service",
  guides: "Apollo Group TV Setup: Step-by-Step",
  faq: "Apollo Group TV Questions Answered",
};
const ACCENT = { brand: "#46e0ff", app: "#46e0ff", info: "#7aa2ff", sub: "#46f0b0", features: "#b18cff", devices: "#46e0ff", tech: "#7aa2ff", trouble: "#ff8a6b", support: "#b18cff", compare: "#ffd166", alt: "#46f0b0", guides: "#46e0ff", faq: "#7aa2ff" };

// Five pin formats; each page cycles through them week by week so no page repeats a format.
const FORMATS = ["inside", "answer", "checklist", "tips", "poster"];
const clean = (s) => s.replace(/[^\x20-\x7E]/g, (c) => ({ "’": "'", "‘": "'", "“": '"', "”": '"', "–": "-", "—": "-", "→": "->" }[c] ?? "")).trim();
const sentence = (s, max) => { s = clean(s); if (s.length <= max) return s; const cut = s.slice(0, max); const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? ")); return (end > max * 0.5 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "..."); };

// Prices change, pins stay up for years: drop any sentence with a dollar amount.
const noPrice = (s) => s.split(/(?<=[.!?])\s+/).filter((x) => !/\$\d/.test(x)).join(" ");
const pages = facts.map((f) => {
  const fm = f.url.startsWith("/blog/") ? front(f.url.slice(6)) : {};
  const items2 = f.h2.map(clean).filter((t) => t.length > 3).slice(0, 8);
  const items3 = f.h3.map(clean).filter((t) => t.length > 3 && !/\?$/.test(t)).slice(0, 8);
  const questions = [...f.h2, ...f.h3].map(clean).filter((t) => /\?$/.test(t));
  return { ...f, topic: clean(f.topic), answer: noPrice(clean(fm.answer || "")), desc: noPrice(clean(f.desc)), secondary: fm.secondary || "", items2, items3, questions };
});

// Page order: money and high-search pages first, then the rest.
const PRIORITY = ["/blog/apollo-group-tv-login", "/", "/plans", "/guides/fire-tv-android-tv", "/blog/apollo-tv-downloader-code", "/apollo-group-tv-renewal", "/app", "/blog/iptv-buffering",
  "/blog/is-apollo-tv-down", "/channels", "/blog/update-apollo-tv-firestick", "/payment-guides/cash-app", "/blog/apollo-group-tv-status-code-404", "/reviews", "/is-apollo-group-tv-legal",
  "/blog/how-to-get-apollo-tv", "/blog/apollo-group-tv-official-website", "/blog/apollo-group-tv-roku", "/apollo-group-tv-vs-youtube-tv"];
pages.sort((a, b) => ((PRIORITY.indexOf(a.url) + 1 || 99) - (PRIORITY.indexOf(b.url) + 1 || 99)));

// Pick the format for a page in a given week; skip formats the page lacks material for.
// Tick-box checklists only suit how-to pages; the quick-answer pin needs the page's own written answer.
const HOWTO = new Set(["trouble", "devices", "guides", "app", "support"]);
const tipItems = (p) => (p.items2.length >= 6 ? p.items2.slice(2, 7) : p.items3.slice(3, 8));
const canDo = (p, f) =>
  f === "inside" ? p.items2.length >= 3
  : f === "checklist" ? HOWTO.has(p.cluster) && p.items3.length >= 4
  : f === "tips" ? tipItems(p).length >= 4
  : f === "answer" ? p.answer.length > 60
  : true;
const formatFor = (p, w, i) => { for (let k = 0; k < FORMATS.length; k++) { const f = FORMATS[(w - 1 + i + k) % FORMATS.length]; if (canDo(p, f)) return f; } return "poster"; };

// 70 pins per week: every page once, then the top pages fill the remaining slots with a second format.
const slots = [];
pages.forEach((p, i) => slots.push({ p, f: formatFor(p, WEEK, i) }));
for (let i = 0; slots.length < PER_DAY * 7; i++) { const p = pages[i % pages.length]; const f = formatFor(p, WEEK + 2, i + 1); if (!slots.some((s) => s.p === p && s.f === f)) slots.push({ p, f }); }
slots.length = PER_DAY * 7;
// Spread clusters across days: interleave so a day doesn't get 10 pins on one topic.
const byCluster = {};
slots.forEach((s) => (byCluster[s.p.cluster] ??= []).push(s));
const order = []; const lists = Object.values(byCluster);
while (order.length < slots.length) for (const l of lists) if (l.length) order.push(l.shift());

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const wrap = (text, size, width) => {
  const max = Math.floor(width / (size * 0.53)); const words = text.split(" "); const lines = []; let line = "";
  for (const w of words) { if ((line + " " + w).trim().length > max) { if (line) lines.push(line); line = w; } else line = (line + " " + w).trim(); }
  if (line) lines.push(line); return lines;
};
const F = "Arial, Helvetica, sans-serif";
const textBlock = (lines, x, y, size, color, weight = 400, lh = 1.2) => lines.map((l, i) => `<text x="${x}" y="${y + i * size * lh}" font-family="${F}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(l)}</text>`).join("");

function svgFor(p, f) {
  const W = 1000, H = 1500, a = ACCENT[p.cluster] || "#46e0ff";
  let body = "";
  const head = (label) => `<text x="80" y="150" font-family="${F}" font-size="30" font-weight="700" fill="${a}" letter-spacing="2">${esc(label)}</text>`;
  const title = (t, y, size = 72) => { const l = wrap(t, size, 840).slice(0, 4); return { svg: textBlock(l, 80, y, size, "#f4f6ff", 700, 1.15), end: y + l.length * size * 1.15 }; };
  if (f === "inside") {
    const t = title(p.topic, 260);
    body += head("COMPLETE GUIDE") + t.svg + `<text x="80" y="${t.end + 50}" font-family="${F}" font-size="32" fill="#a3aacb">What this guide covers</text>`;
    p.items2.slice(0, 5).forEach((it, i) => { const y = t.end + 110 + i * 165; const l = wrap(it, 36, 700).slice(0, 2);
      body += `<rect x="80" y="${y}" width="840" height="140" rx="24" fill="#0f1430" stroke="${a}" stroke-opacity="0.35" stroke-width="2"/><circle cx="140" cy="${y + 70}" r="12" fill="${a}"/>` + textBlock(l, 180, y + (l.length > 1 ? 58 : 82), 36, "#eef1ff", 600); });
  } else if (f === "answer") {
    const t = title(p.topic, 260, 70);
    const ans = wrap(sentence(p.answer, 420), 40, 760).slice(0, 12);
    body += head("THE QUICK ANSWER") + t.svg + `<rect x="80" y="${t.end + 50}" width="840" height="${ans.length * 54 + 90}" rx="28" fill="#0f1430" stroke="${a}" stroke-opacity="0.5" stroke-width="3"/>` + textBlock(ans, 130, t.end + 125, 40, "#eef1ff", 400, 1.35);
  } else if (f === "checklist") {
    const t = title(p.topic, 260, 66);
    body += head("SAVE THIS CHECKLIST") + t.svg;
    p.items3.slice(0, 6).forEach((it, i) => { const y = t.end + 80 + i * 130; const l = wrap(it, 34, 690).slice(0, 2);
      body += `<rect x="80" y="${y}" width="64" height="64" rx="14" fill="none" stroke="${a}" stroke-width="4"/><path d="M95 ${y + 33} l14 14 l26 -28" stroke="${a}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + textBlock(l, 175, y + (l.length > 1 ? 24 : 44), 34, "#eef1ff", 600); });
  } else if (f === "tips") {
    const items = tipItems(p);
    const t = title(p.topic, 260, 66);
    body += head("KNOW BEFORE YOU START") + t.svg;
    items.slice(0, 5).forEach((it, i) => { const y = t.end + 90 + i * 150; const l = wrap(it, 36, 760).slice(0, 2);
      body += `<rect x="80" y="${y}" width="10" height="${l.length * 44 + 20}" rx="5" fill="${a}"/>` + textBlock(l, 120, y + 38, 36, "#eef1ff", 600); });
  } else {
    const t = wrap(p.topic, 96, 840).slice(0, 5);
    const sub = wrap(sentence(p.desc, 170), 38, 840).slice(0, 4);
    body += head("APOLLO GROUP TV GUIDE") + textBlock(t, 80, 420, 96, "#f4f6ff", 800, 1.1) + `<rect x="80" y="${420 + t.length * 106}" width="160" height="10" rx="5" fill="${a}"/>` + textBlock(sub, 80, 420 + t.length * 106 + 100, 38, "#a3aacb", 400, 1.35);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070918"/><stop offset="1" stop-color="#10153a"/></linearGradient>
<radialGradient id="r" cx="0.85" cy="0.1" r="0.6"><stop offset="0" stop-color="${a}" stop-opacity="0.22"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#r)"/>
<rect x="0" y="0" width="${W}" height="12" fill="${a}"/>
${body}
<rect x="0" y="${H - 150}" width="${W}" height="150" fill="#05060f"/>
<text x="190" y="${H - 85}" font-family="${F}" font-size="38" font-weight="700" fill="#f4f6ff">Apollo Group TV</text>
<text x="190" y="${H - 42}" font-family="${F}" font-size="28" fill="${a}">apollogroupr.tv</text>
<text x="${W - 80}" y="${H - 62}" text-anchor="end" font-family="${F}" font-size="28" fill="#a3aacb">Read the full guide</text>
</svg>`;
}

const TITLE = { inside: "{T}: Complete Guide", answer: "{T}: The Quick Answer", checklist: "{T}: Checklist to Save", tips: "{T}: What to Know First", poster: "{T} | Apollo Group TV Guide" };
const CTA = { inside: "Open the full guide", answer: "Read the full answer", checklist: "Save this checklist and open the guide", tips: "Read the guide before you start", poster: "Read the guide" };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const csvCell = (s) => `"${String(s).replace(/"/g, '""')}"`;

(async () => {
  const logo = await sharp(path.join(ROOT, "public/brand/apollo-mark.png")).resize(84, 84).png().toBuffer();
  const rows = [["Title", "Media URL", "Pinterest board", "Thumbnail", "Description", "Link", "Publish date", "Keywords"]];
  const list = [];
  for (let i = 0; i < order.length; i++) {
    const { p, f } = order[i];
    const day = Math.floor(i / PER_DAY), slot = i % PER_DAY;
    const d = new Date(START); d.setUTCDate(d.getUTCDate() + day + (TIMES[slot] < "13:00" ? 1 : 0));
    const when = `${d.toISOString().slice(0, 10)}T${TIMES[slot]}:00`;
    const file = `${slug(p.kw)}-${f}-w${WEEK}.jpg`;
    const svg = svgFor(p, f);
    await sharp(Buffer.from(svg)).composite([{ input: logo, left: 80, top: 1500 - 117 }]).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(OUT_IMG, file));
    let title = TITLE[f].replace("{T}", p.topic);
    if (title.length > 100) title = title.slice(0, 97).replace(/\s+\S*$/, "") + "...";
    const inside = p.items2.slice(0, 3).join(", ");
    let desc = `${sentence(p.desc, 230)} ${f === "answer" ? sentence(p.answer, 160) : inside ? "Inside: " + inside + "." : ""} ${CTA[f]} on apollogroupr.tv.`.replace(/\s+/g, " ").trim();
    if (desc.length > 500) desc = desc.slice(0, 497).replace(/\s+\S*$/, "") + "...";
    const kws = [p.kw, ...p.secondary.split(",").map((s) => s.trim()).filter(Boolean)].slice(0, 6).join(", ");
    const link = `${SITE}${p.url}${p.url.includes("?") ? "&" : "?"}utm_source=pinterest&utm_medium=social&utm_campaign=pins_w${WEEK}`;
    rows.push([title, `${SITE}/pins/${file}`, BOARDS[p.cluster] || BOARDS.brand, "", desc, link, when, kws]);
    list.push({ when, title, file, board: BOARDS[p.cluster], url: p.url, format: f });
  }
  // No byte-order mark: Pinterest reads the first header as "Title" only without it.
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  const outCsv = path.join(ROOT, "seo-strategy", `pinterest-week-${WEEK}.csv`);
  fs.mkdirSync(path.dirname(outCsv), { recursive: true });
  fs.writeFileSync(outCsv, csv);
  fs.writeFileSync(path.join(ROOT, "seo-strategy", `pinterest-week-${WEEK}.json`), JSON.stringify(list, null, 1));
  console.log("pins", list.length, "csv", outCsv);
  const t = new Set(list.map((x) => x.title)); console.log("unique titles", t.size, "| formats", list.reduce((a, x) => ((a[x.format] = (a[x.format] || 0) + 1), a), {}));
  console.log("max title", Math.max(...rows.slice(1).map((r) => r[0].length)), "max desc", Math.max(...rows.slice(1).map((r) => r[4].length)));
})();
