// Generates two animated "Night City" SVGs for the GitHub profile README:
//   dist/night-city-header.svg  – banner with name, bio, avatar-moon and a rising neon skyline
//   dist/night-city.svg         – isometric city built from the last year of contributions
// Zero dependencies. Usage: node scripts/night-city.mjs [username] [outDir]

import { mkdir, writeFile } from "node:fs/promises";

const USER = process.argv[2] || process.env.GH_USER || "siddharth387-debug";
const OUT = process.argv[3] || "dist";
const TOKEN = process.env.GITHUB_TOKEN;

const PAL = {
  skyTop: "#07021a",
  skyBottom: "#2a0f55",
  left: "#2b1658",
  right: "#1a0b3b",
  tops: ["#2de2e6", "#b967ff", "#7b5cff", "#2de2e6", "#c77dff"],
  window: "#ffe98a",
  beacon: "#ff3864",
  road: "#1d0f3f",
  text: "#ffffff",
  sub: "#c9b8ff",
};

// ---------- helpers ----------
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const f = (n) => Math.round(n * 10) / 10;
const pts = (arr) => arr.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");

async function get(url, as = "text") {
  const headers = { "User-Agent": "night-city-generator" };
  if (TOKEN && url.includes("api.github.com")) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return as === "json" ? res.json() : as === "buffer" ? Buffer.from(await res.arrayBuffer()) : res.text();
}

function wrap(text, max, lines) {
  const words = text.split(/\s+/);
  const out = [""];
  for (const w of words) {
    const cur = out[out.length - 1];
    if ((cur + " " + w).trim().length > max) out.push(w);
    else out[out.length - 1] = (cur + " " + w).trim();
  }
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, "") + "…";
  }
  return out;
}

/**
 * Isometric building. (cx, cy) = centre of the ground diamond, hw/hh = half width/height
 * of the diamond, h = building height. Returns SVG markup.
 */
function building({ cx, cy, hw, hh, h, top, r, cls = "b", delay = 0, windows = true, beacon = false }) {
  const L = (u, v) => [cx - hw + u * hw, cy + u * hh - v * h];
  const R = (u, v) => [cx + u * hw, cy + hh - u * hh - v * h];
  const left = [[cx - hw, cy], [cx, cy + hh], [cx, cy + hh - h], [cx - hw, cy - h]];
  const right = [[cx, cy + hh], [cx + hw, cy], [cx + hw, cy - h], [cx, cy + hh - h]];
  const roof = [[cx, cy - hh - h], [cx + hw, cy - h], [cx, cy + hh - h], [cx - hw, cy - h]];

  let win = "";
  if (windows && h > 10) {
    const rows = Math.floor(h / 7);
    for (let i = 0; i < rows; i++) {
      const v1 = (i * 7 + 3) / h;
      const v2 = v1 + 2.2 / h;
      for (const [face, u1, u2] of [[L, 0.2, 0.42], [L, 0.58, 0.8], [R, 0.2, 0.42], [R, 0.58, 0.8]]) {
        const p = r();
        if (p > 0.42) continue;
        const flick = p < 0.06 ? ` class="fl" style="animation-delay:${f(r() * 6)}s"` : "";
        const op = face === L ? 0.95 : 0.6;
        win += `<polygon points="${pts([face(u1, v1), face(u2, v1), face(u2, v2), face(u1, v2)])}" fill="${PAL.window}" opacity="${op}"${flick}/>`;
      }
    }
  }
  const bcn = beacon
    ? `<circle cx="${f(cx)}" cy="${f(cy - h - hh - 3)}" r="1.6" fill="${PAL.beacon}" class="bk" style="animation-delay:${f(r() * 2)}s"/>`
    : "";
  return (
    `<g class="${cls}" style="animation-delay:${f(delay)}s">` +
    `<polygon points="${pts(left)}" fill="${PAL.left}"/>` +
    `<polygon points="${pts(right)}" fill="${PAL.right}"/>` +
    `<polygon points="${pts(roof)}" fill="${top}"/>` +
    win + bcn +
    `</g>`
  );
}

function stars(r, w, h, n) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const big = r() < 0.15;
    s += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${big ? 1.3 : f(0.4 + r() * 0.6)}" fill="#fff" class="tw" style="animation-delay:${f(r() * 4)}s;animation-duration:${f(2 + r() * 3)}s"/>`;
  }
  return s;
}

const baseStyle = `
  .tw{animation:tw 3s ease-in-out infinite alternate}
  @keyframes tw{from{opacity:.15}to{opacity:1}}
  .fl{animation:fl 4s steps(1) infinite}
  @keyframes fl{0%,100%{opacity:.95}30%{opacity:.1}45%{opacity:.95}70%{opacity:.2}}
  .bk{animation:bk 1.6s ease-in-out infinite}
  @keyframes bk{0%,100%{opacity:1}50%{opacity:.1}}
  .moon{animation:glow 5s ease-in-out infinite alternate}
  @keyframes glow{from{opacity:.55}to{opacity:1}}
  .shoot{animation:shoot 9s linear infinite}
  @keyframes shoot{0%,88%{transform:translate(0,0);opacity:0}90%{opacity:1}100%{transform:translate(-260px,130px);opacity:0}}
`;

function shootingStar(x, y, delay) {
  return `<g class="shoot" style="animation-delay:${delay}s"><line x1="${x}" y1="${y}" x2="${x + 46}" y2="${y - 23}" stroke="url(#trail)" stroke-width="1.6" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/></g>`;
}

const sharedDefs = `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.skyTop}"/><stop offset="1" stop-color="${PAL.skyBottom}"/></linearGradient>
  <radialGradient id="halo"><stop offset="0" stop-color="#fff6c2" stop-opacity=".9"/><stop offset=".45" stop-color="#ffe98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient>
  <radialGradient id="moonFace" cx=".4" cy=".4"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#f3dc7a"/></radialGradient>
  <linearGradient id="trail" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b967ff" stop-opacity="0"/><stop offset="1" stop-color="#b967ff" stop-opacity=".25"/></linearGradient>
`;

// ---------- header ----------
function header({ user, avatar }) {
  const W = 1000, H = 300;
  const r = rng(7);
  const bio = wrap(user.bio || "", 58, 2);

  // staggered isometric skyline strip
  const hw = 9, hh = 4.5, rows = 5, cols = Math.ceil(W / (hw * 2)) + 2;
  let city = "";
  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < cols; c++) {
      if (r() < 0.12) continue;
      const cx = c * hw * 2 + (row % 2) * hw - hw;
      const cy = H - 62 + row * hh * 2.2;
      // avoid covering the text block too much: shorter on the left
      const tall = cx < 580 ? 0.38 : 1;
      const h = (8 + Math.pow(r(), 1.8) * 70) * tall * (1 - row * 0.08);
      city += building({
        cx, cy, hw: hw * 0.82, hh: hh * 0.82, h, r,
        top: PAL.tops[Math.floor(r() * PAL.tops.length)],
        delay: 0.2 + (cx / W) * 1.6 + row * 0.12 + r() * 0.25,
        beacon: h > 55 && r() < 0.6,
      });
    }
  }

  const mx = 880, my = 95, mr = 52;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(user.name || user.login)} – night city banner">
<title>${esc(user.name || user.login)}</title>
<defs>${sharedDefs}
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>
  <clipPath id="av"><circle cx="${mx}" cy="${my}" r="${mr - 5}"/></clipPath>
</defs>
<style>${baseStyle}
  .b{transform-box:fill-box;transform-origin:50% 100%;animation:rise 1.1s cubic-bezier(.2,.9,.3,1.2) both}
  @keyframes rise{from{transform:scaleY(0);opacity:0}to{transform:scaleY(1);opacity:1}}
  .t{animation:fadeup .9s ease-out both}
  @keyframes fadeup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  text{font-family:'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif}
  .mono{font-family:'Fira Code',Consolas,'Courier New',monospace}
</style>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars(r, W, H - 90, 110)}
  ${shootingStar(700, 40, 1)}${shootingStar(420, 25, 5.5)}
  <circle cx="${mx}" cy="${my}" r="${mr * 2}" fill="url(#halo)" class="moon"/>
  <circle cx="${mx}" cy="${my}" r="${mr}" fill="url(#moonFace)"/>
  ${avatar ? `<image href="${avatar}" xlink:href="${avatar}" x="${mx - mr + 5}" y="${my - mr + 5}" width="${(mr - 5) * 2}" height="${(mr - 5) * 2}" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : ""}
  <text x="44" y="58" class="t mono" fill="${PAL.sub}" font-size="14" style="animation-delay:.1s">@${esc(user.login)}</text>
  <text x="42" y="112" class="t" fill="${PAL.text}" font-size="52" font-weight="800" style="animation-delay:.25s">${esc(user.name || user.login)}</text>
  ${bio.map((l, i) => `<text x="44" y="${148 + i * 24}" class="t" fill="${PAL.sub}" font-size="18" font-weight="600" style="animation-delay:${0.4 + i * 0.1}s">${esc(l)}</text>`).join("")}
  ${user.location ? `<text x="44" y="${152 + bio.length * 24}" class="t" fill="#fff" font-size="13" font-weight="700" style="animation-delay:.7s">📍 ${esc(user.location)}</text>` : ""}
  <rect y="${H - 110}" width="${W}" height="110" fill="url(#haze)"/>
  ${city}
</g>
</svg>`;
}

// ---------- contribution city ----------
function parseContributions(html) {
  const counts = {};
  for (const m of html.matchAll(/<tool-tip[^>]*for="(contribution-day-component-\d+-\d+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = m[2].match(/^\s*(\d[\d,]*)/);
    counts[m[1]] = n ? Number(n[1].replace(/,/g, "")) : 0;
  }
  const days = [];
  for (const m of html.matchAll(/<td[^>]*data-date="[^"]*"[^>]*>/g)) {
    const tag = m[0];
    const id = tag.match(/id="(contribution-day-component-(\d+)-(\d+))"/);
    const lvl = tag.match(/data-level="(\d)"/);
    if (!id) continue;
    days.push({ day: +id[2], week: +id[3], level: lvl ? +lvl[1] : 0, count: counts[id[1]] ?? 0 });
  }
  const total = (html.match(/([\d,]+)\s+contributions?\s+in the last year/) || [])[1] || String(days.reduce((a, d) => a + d.count, 0));
  return { days, total };
}

function contributionCity({ days, total, login }) {
  const W = 1000, H = 420;
  const r = rng(42);
  const weeks = Math.max(...days.map((d) => d.week)) + 1;
  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const hw = 9.6, hh = 4.8;
  // isometric origin so the whole grid is centred
  const gridW = (weeks + 7) * hw;
  const ox = (W - gridW) / 2 + 7 * hw;
  const oy = 118;

  const sorted = [...days].sort((a, b) => a.week + a.day - (b.week + b.day) || a.week - b.week);
  let city = "";
  for (const d of sorted) {
    const cx = ox + (d.week - d.day) * hw;
    const cy = oy + (d.week + d.day) * hh;
    const delay = (d.week / weeks) * 4 + d.day * 0.05;
    if (d.level === 0 && d.count === 0) {
      city += `<polygon class="tile" style="animation-delay:${f(delay)}s" points="${pts([[cx, cy - hh * 0.85], [cx + hw * 0.85, cy], [cx, cy + hh * 0.85], [cx - hw * 0.85, cy]])}" fill="${PAL.road}"/>`;
      continue;
    }
    const norm = d.count ? Math.sqrt(d.count / maxCount) : d.level / 4;
    const h = 6 + norm * 95 + r() * 4;
    city += building({
      cx, cy, hw: hw * 0.85, hh: hh * 0.85, h, r, delay,
      top: d.level >= 3 ? PAL.tops[0] : PAL.tops[1 + Math.floor(r() * 4)],
      beacon: norm > 0.75,
    });
  }

  const mx = 860, my = 80;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(total)} contributions in the last year, drawn as a night city">
<title>${esc(total)} contributions in the last year</title>
<defs>${sharedDefs}<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs>
<style>${baseStyle}
  .b,.tile{transform-box:fill-box;transform-origin:50% 100%;animation:cycle 16s cubic-bezier(.2,.9,.3,1.1) infinite both}
  .tile{transform-origin:50% 50%}
  @keyframes cycle{0%{transform:scaleY(0);opacity:0}7%{transform:scaleY(1);opacity:1}82%{transform:scaleY(1);opacity:1}92%,100%{transform:scaleY(0);opacity:0}}
  text{font-family:'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif}
</style>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars(r, W, 220, 120)}
  ${shootingStar(600, 50, 2)}${shootingStar(300, 30, 7)}
  <circle cx="${mx}" cy="${my}" r="90" fill="url(#halo)" class="moon"/>
  <circle cx="${mx}" cy="${my}" r="38" fill="url(#moonFace)"/>
  <text x="40" y="50" fill="#fff" font-size="22" font-weight="800">🌃 Contribution City</text>
  <text x="40" y="76" fill="${PAL.sub}" font-size="15" font-weight="600">${esc(total)} contributions in the last year · @${esc(login)}</text>
  ${city}
</g>
</svg>`;
}

// ---------- main ----------
const user = await get(`https://api.github.com/users/${USER}`, "json");
let avatar = "";
try {
  const buf = await get(`${user.avatar_url}${user.avatar_url.includes("?") ? "&" : "?"}s=180`, "buffer");
  const mime = buf[0] === 0xff && buf[1] === 0xd8 ? "image/jpeg" : "image/png";
  avatar = `data:${mime};base64,${buf.toString("base64")}`;
} catch (e) {
  console.warn("avatar fetch failed:", e.message);
}
const html = await get(`https://github.com/users/${USER}/contributions`);
const { days, total } = parseContributions(html);
if (!days.length) throw new Error("No contribution data parsed");

await mkdir(OUT, { recursive: true });
await writeFile(`${OUT}/night-city-header.svg`, header({ user, avatar }));
await writeFile(`${OUT}/night-city.svg`, contributionCity({ days, total, login: USER }));
console.log(`Generated night city for ${USER}: ${days.length} days, ${total} contributions`);
