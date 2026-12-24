// Night City profile generator — renders every section of the GitHub profile
// README as a hand-built animated SVG. Zero dependencies.
//
//   node scripts/night-city.mjs [username] [outDir]
//
// Content lives in ./profile-data.mjs; live numbers (contributions, streaks,
// languages, avatar, bio) are pulled from GitHub on every run.

import { mkdir, writeFile } from "node:fs/promises";
import DATA from "./profile-data.mjs";

const USER = process.argv[2] || process.env.GH_USER || DATA.login;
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
  dim: "#8a7bb8",
  panel: "#120630",
  line: "#3b1d7a",
  cyan: "#2de2e6",
  purple: "#b967ff",
  pink: "#ff71ce",
  green: "#05ffa1",
};
const FONT = `'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif`;
const MONO = `'Fira Code','JetBrains Mono',Consolas,'Courier New',monospace`;

// ───────────────────────── helpers ─────────────────────────
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const f = (n) => Math.round(n * 10) / 10;
const pts = (arr) => arr.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const d = (s) => `animation-delay:${f(s)}s`;

async function get(url, as = "text") {
  const headers = { "User-Agent": "night-city-generator" };
  if (TOKEN && url.includes("api.github.com")) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return as === "json" ? res.json() : as === "buffer" ? Buffer.from(await res.arrayBuffer()) : res.text();
}

function wrap(text, max, lines) {
  const out = [""];
  for (const w of text.split(/\s+/)) {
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

// ───────────────────────── shared CSS / defs ─────────────────────────
const CSS = `
text{font-family:${FONT}}
.mono{font-family:${MONO}}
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
.fu{animation:fu .8s ease-out both}
@keyframes fu{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.fi{animation:fi .6s ease-out both}
@keyframes fi{from{opacity:0}to{opacity:1}}
.si{animation:si .7s ease-out both}
@keyframes si{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
.nf{animation:nf 7s linear infinite}
@keyframes nf{0%,17%,21%,24%,61%,65%,100%{opacity:1}19%,23%,63%{opacity:.25}}
.flow{stroke-dasharray:4 6;animation:flow 1.2s linear infinite}
@keyframes flow{to{stroke-dashoffset:-20}}
.pl{transform-box:fill-box;transform-origin:center;animation:pl 2.4s ease-in-out infinite}
@keyframes pl{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.3);opacity:.5}}
.bar{transform-box:fill-box;transform-origin:0 50%;animation:bar 1.8s cubic-bezier(.2,.8,.2,1) both}
@keyframes bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.eq{transform-box:fill-box;transform-origin:50% 50%;animation:eq 1s ease-in-out infinite alternate}
@keyframes eq{from{transform:scaleY(.2)}to{transform:scaleY(1)}}
.wl{animation:wl 7s steps(1) infinite}
@keyframes wl{0%,100%{opacity:.75}40%{opacity:.08}60%{opacity:.75}}
.scan{animation:scan 7s linear infinite}
@keyframes scan{from{transform:translateY(-60px)}to{transform:translateY(420px)}}
.cyc4{animation:cyc4 8s infinite both}
@keyframes cyc4{0%{opacity:0}3%,22%{opacity:1}25%,100%{opacity:0}}
.seq{animation:seq 9s infinite both}
@keyframes seq{0%{opacity:0;transform:translateY(6px)}6%,82%{opacity:1;transform:none}90%,100%{opacity:0}}
.node{animation:node 6s infinite both}
@keyframes node{0%{opacity:1}18%,100%{opacity:.12}}
.dot16{animation:dot16 4s infinite both}
@keyframes dot16{0%{opacity:1}30%,100%{opacity:.18}}
.draw{stroke-dasharray:240;animation:draw 6s ease-in-out infinite both}
@keyframes draw{0%{stroke-dashoffset:240}40%,85%{stroke-dashoffset:0}100%{stroke-dashoffset:-240}}
.breathe{transform-box:fill-box;transform-origin:center;animation:breathe 8s ease-in-out infinite}
@keyframes breathe{0%,100%{transform:scale(.68)}50%{transform:scale(1.06)}}
.inhale{animation:inhale 8s infinite}
@keyframes inhale{0%,44%{opacity:1}50%,94%{opacity:0}100%{opacity:1}}
.exhale{animation:exhale 8s infinite}
@keyframes exhale{0%,44%{opacity:0}50%,94%{opacity:1}100%{opacity:0}}
.duck{transform-box:fill-box;transform-origin:50% 100%;animation:duck 4s ease-in-out infinite}
@keyframes duck{0%,30%,100%{transform:scaleY(1)}40%,80%{transform:scaleY(.2)}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop 6s infinite both}
@keyframes pop{0%{opacity:0;transform:scale(.3)}5%{opacity:1;transform:scale(1.15)}8%,30%{opacity:1;transform:scale(1)}36%,100%{opacity:0;transform:scale(.6)}}
.blink{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.b{transform-box:fill-box;transform-origin:50% 100%;animation:rise 1.1s cubic-bezier(.2,.9,.3,1.2) both}
@keyframes rise{from{transform:scaleY(0);opacity:0}to{transform:scaleY(1);opacity:1}}
.shine{animation:shine 4s ease-in-out infinite}
@keyframes shine{0%,60%{transform:translateX(-120px)}100%{transform:translateX(420px)}}
.nudge{animation:nudge 1.6s ease-in-out infinite}
@keyframes nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(5px)}}
.hue{animation:hue 8s linear infinite}
@keyframes hue{to{filter:hue-rotate(360deg)}}
`;

const DEFS = `
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.skyTop}"/><stop offset="1" stop-color="${PAL.skyBottom}"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#fff6c2" stop-opacity=".9"/><stop offset=".45" stop-color="#ffe98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient>
<radialGradient id="moonFace" cx=".4" cy=".4"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#f3dc7a"/></radialGradient>
<linearGradient id="trail" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b967ff" stop-opacity="0"/><stop offset="1" stop-color="#b967ff" stop-opacity=".25"/></linearGradient>
<linearGradient id="scanG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2de2e6" stop-opacity="0"/><stop offset=".5" stop-color="#2de2e6" stop-opacity=".07"/><stop offset="1" stop-color="#2de2e6" stop-opacity="0"/></linearGradient>
<linearGradient id="shineG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="glowS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
`;

function stars(r, w, h, n, y0 = 0) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const big = r() < 0.15;
    s += `<circle cx="${f(r() * w)}" cy="${f(y0 + r() * h)}" r="${big ? 1.3 : f(0.4 + r() * 0.6)}" fill="#fff" class="tw" style="${d(r() * 4)};animation-duration:${f(2 + r() * 3)}s"/>`;
  }
  return s;
}

const shootingStar = (x, y, delay) =>
  `<g class="shoot" style="${d(delay)}"><line x1="${x}" y1="${y}" x2="${x + 46}" y2="${y - 23}" stroke="url(#trail)" stroke-width="1.6" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/></g>`;

const moon = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r * 2.3}" fill="url(#halo)" class="moon"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#moonFace)"/>`;

/** flat silhouette skyline with flickering windows */
function silhouette(r, W, baseY, { color = "#14072f", maxH = 60, opacity = 1, x0 = 0 } = {}) {
  let x = x0, out = `<g opacity="${opacity}">`;
  while (x < W) {
    const w = 14 + r() * 30, h = 10 + Math.pow(r(), 1.5) * maxH;
    out += `<rect x="${f(x)}" y="${f(baseY - h)}" width="${f(w)}" height="${f(h + 2)}" fill="${color}"/>`;
    for (let wy = baseY - h + 5; wy < baseY - 4; wy += 7)
      for (let wx = x + 3; wx < x + w - 4; wx += 6)
        if (r() < 0.16)
          out += `<rect x="${f(wx)}" y="${f(wy)}" width="2.4" height="2.4" fill="${PAL.window}" class="${r() < 0.25 ? "wl" : ""}" opacity=".6" style="${d(r() * 7)}"/>`;
    x += w + r() * 3;
  }
  return out + "</g>";
}

/** isometric building (centre of ground diamond = cx,cy) */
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
      const v1 = (i * 7 + 3) / h, v2 = v1 + 2.2 / h;
      for (const [face, u1, u2] of [[L, 0.2, 0.42], [L, 0.58, 0.8], [R, 0.2, 0.42], [R, 0.58, 0.8]]) {
        const p = r();
        if (p > 0.42) continue;
        const flick = p < 0.06 ? ` class="fl" style="${d(r() * 6)}"` : "";
        win += `<polygon points="${pts([face(u1, v1), face(u2, v1), face(u2, v2), face(u1, v2)])}" fill="${PAL.window}" opacity="${face === L ? 0.95 : 0.6}"${flick}/>`;
      }
    }
  }
  const bcn = beacon ? `<circle cx="${f(cx)}" cy="${f(cy - h - hh - 3)}" r="1.6" fill="${PAL.beacon}" class="bk" style="${d(r() * 2)}"/>` : "";
  return `<g class="${cls}" style="${d(delay)}"><polygon points="${pts(left)}" fill="${PAL.left}"/><polygon points="${pts(right)}" fill="${PAL.right}"/><polygon points="${pts(roof)}" fill="${top}"/>${win}${bcn}</g>`;
}

/** rolling odometer digits — non-digits are drawn static */
let odoSeq = 0;
function odometer(value, x, y, size, delay, color, anchorEnd = false) {
  const chars = [...String(value)];
  const cw = size * 0.62, lh = size * 1.3;
  let cx = anchorEnd ? x - chars.length * cw : x;
  const startX = cx;
  let out = "", n = 0;
  for (const ch of chars) {
    if (/\d/.test(ch)) {
      const dg = +ch, id = `od${odoSeq++}`;
      const seq = [...Array(10).keys(), ...Array.from({ length: dg + 1 }, (_, i) => i)];
      const dist = (seq.length - 1) * lh;
      out +=
        `<clipPath id="${id}"><rect x="${f(cx - 1)}" y="${f(y - size * 0.95)}" width="${f(cw + 2)}" height="${f(size * 1.2)}"/></clipPath>` +
        `<g clip-path="url(#${id})"><g>` +
        seq.map((k, i) => `<text x="${f(cx)}" y="${f(y + i * lh)}" class="mono" font-size="${size}" font-weight="700" fill="${color}">${k}</text>`).join("") +
        `<animateTransform attributeName="transform" type="translate" from="0 0" to="0 ${f(-dist)}" begin="${f(delay + n * 0.12)}s" dur="${f(1.5 + n * 0.25)}s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".12 .75 .2 1"/>` +
        `</g></g>`;
      n++;
    } else {
      out += `<text x="${f(cx)}" y="${f(y)}" class="mono fi" font-size="${size}" font-weight="700" fill="${color}" style="${d(delay)}">${esc(ch)}</text>`;
    }
    cx += cw;
  }
  return { svg: out, width: cx - startX };
}

/** pill chips that flow-wrap and fade in one by one */
function chips(list, x, y, maxW, delay, color, size = 12) {
  let cx = x, cy = y, out = "";
  list.forEach((t, i) => {
    const w = t.length * size * 0.58 + 22;
    if (cx + w > x + maxW) { cx = x; cy += size * 2.3; }
    out += `<g class="fu" style="${d(delay + i * 0.09)}"><rect x="${f(cx)}" y="${f(cy)}" width="${f(w)}" height="${f(size * 1.85)}" rx="${f(size * 0.92)}" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-opacity=".7"/><text x="${f(cx + w / 2)}" y="${f(cy + size * 1.3)}" text-anchor="middle" font-size="${size}" font-weight="600" fill="#fff">${esc(t)}</text></g>`;
    cx += w + 8;
  });
  return out;
}

function svgDoc(W, H, body, { label = "", defs = "", style = "", seed = 1, starCount = 60, starH = H * 0.6, frame = true } = {}) {
  const r = rng(seed);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>${DEFS}${defs}<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs>
<style>${CSS}${style}</style>
<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${stars(r, W, starH, starCount)}
${body}
</g>
${frame ? `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${PAL.line}" stroke-opacity=".8"/>` : ""}
</svg>`;
}

const sectionTitle = (x, y, icon, title, sub, color = PAL.cyan) =>
  `<g class="fu"><text x="${x}" y="${y}" font-size="13" class="mono" fill="${color}" letter-spacing="3" filter="url(#glowS)">${icon} ${esc(title)}</text>` +
  (sub ? `<text x="${x}" y="${y + 22}" font-size="15" font-weight="600" fill="${PAL.sub}">${esc(sub)}</text>` : "") +
  `</g>`;

// ───────────────────────── 1. HEADER ─────────────────────────
function header({ user, avatar }) {
  const W = 1000, H = 310, r = rng(7);
  const bio = wrap(user.bio || "", 68, 3);
  const hw = 9, hh = 4.5, rows = 5, cols = Math.ceil(W / (hw * 2)) + 2;
  let city = "";
  for (let row = 0; row < rows; row++)
    for (let c = 0; c < cols; c++) {
      if (r() < 0.12) continue;
      const cx = c * hw * 2 + (row % 2) * hw - hw, cy = H - 60 + row * hh * 2.2;
      const h = (8 + Math.pow(r(), 1.8) * 70) * (cx < 660 ? 0.3 : 1) * (1 - row * 0.08);
      city += building({
        cx, cy, hw: hw * 0.82, hh: hh * 0.82, h, r,
        top: PAL.tops[Math.floor(r() * PAL.tops.length)],
        delay: 0.2 + (cx / W) * 1.6 + row * 0.12 + r() * 0.25,
        beacon: h > 55 && r() < 0.6,
      });
    }
  const mx = 880, my = 96, mr = 52;
  const locY = 148 + bio.length * 22;
  const body = `
  ${shootingStar(700, 40, 1)}${shootingStar(420, 25, 5.5)}
  ${moon(mx, my, mr)}
  ${avatar ? `<image href="${avatar}" xlink:href="${avatar}" x="${mx - mr + 5}" y="${my - mr + 5}" width="${(mr - 5) * 2}" height="${(mr - 5) * 2}" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : ""}
  <circle cx="${mx}" cy="${my}" r="${mr + 8}" fill="none" stroke="${PAL.window}" stroke-opacity=".5" class="pl"/>
  <text x="44" y="54" class="fu mono" fill="${PAL.sub}" font-size="14" style="${d(0.1)}">@${esc(user.login)}</text>
  <text x="42" y="106" class="fu" fill="#fff" font-size="50" font-weight="800" style="${d(0.25)}">${esc(user.name || user.login)}</text>
  ${bio.map((l, i) => `<text x="44" y="${140 + i * 22}" class="fu" fill="${PAL.sub}" font-size="16.5" font-weight="600" style="${d(0.4 + i * 0.1)}">${esc(l)}</text>`).join("")}
  ${user.location ? `<text x="44" y="${locY}" class="fu" fill="#fff" font-size="13" font-weight="700" style="${d(0.7)}">📍 ${esc(user.location)}</text>` : ""}
  <g class="fu" style="${d(0.9)}"><rect x="140" y="${locY - 14}" width="122" height="20" rx="10" fill="${PAL.green}" fill-opacity=".12" stroke="${PAL.green}" stroke-opacity=".8"/><circle cx="153" cy="${locY - 4}" r="3.5" fill="${PAL.green}" class="bk"/><text x="162" y="${locY}" font-size="11" font-weight="700" fill="${PAL.green}" letter-spacing="1">OPEN TO WORK</text></g>
  <rect y="${H - 110}" width="${W}" height="110" fill="url(#haze)"/>
  ${city}`;
  return svgDoc(W, H, body, {
    label: `${user.name || user.login} — night city banner`,
    defs: `<clipPath id="av"><circle cx="${mx}" cy="${my}" r="${mr - 5}"/></clipPath>`,
    seed: 11, starCount: 110, starH: H - 90,
  });
}

// ───────────────────────── 2. ABOUT (terminal + status board) ─────────────────────────
function about() {
  const W = 1000, H = 360, r = rng(21);
  const tx = 24, ty = 24, tw = 616, th = 312;
  let lines = "", y = ty + 66, t = 0.6, defs = "";
  const prompt = "siddharth@night-city:~$ ";
  const cw = 8.1;
  const typeLine = (text, color, typed, i, bold = false) => {
    const len = text.length;
    const dur = typed ? Math.max(0.25, len * 0.032) : 0.22;
    const id = `tl${i}`;
    defs += `<clipPath id="${id}"><rect x="${tx + 18}" y="${y - 14}" width="0" height="20"><animate attributeName="width" from="0" to="${f(len * cw + 24)}" begin="${f(t)}s" dur="${f(dur)}s" fill="freeze" calcMode="${typed ? "discrete" : "linear"}"${typed ? ` values="${Array.from({ length: len + 1 }, (_, k) => f(k * cw)).join(";")}"` : ""}/></rect></clipPath>`;
    lines += `<text x="${tx + 18}" y="${y}" class="mono" font-size="13.5" fill="${color}" font-weight="${bold ? 700 : 400}" clip-path="url(#${id})" xml:space="preserve">${esc(text)}</text>`;
    t += dur + (typed ? 0.16 : 0.08);
    y += 23;
  };
  let i = 0;
  for (const blk of DATA.terminal) {
    // prompt drawn as coloured spans: render prompt + cmd in one line with tspans
    const len = (prompt + blk.cmd).length;
    const id = `tl${i++}`;
    const pre = Math.floor(prompt.length);
    defs += `<clipPath id="${id}"><rect x="${tx + 18}" y="${y - 14}" width="${f(pre * cw)}" height="20"><animate attributeName="width" values="${Array.from({ length: len - pre + 1 }, (_, k) => f((pre + k) * cw + 2)).join(";")}" calcMode="discrete" begin="${f(t)}s" dur="${f(blk.cmd.length * 0.045 + 0.15)}s" fill="freeze"/></rect></clipPath>`;
    lines += `<g class="fi" style="${d(t - 0.15)}"><text x="${tx + 18}" y="${y}" class="mono" font-size="13.5" clip-path="url(#${id})" xml:space="preserve"><tspan fill="${PAL.green}">siddharth@night-city</tspan><tspan fill="#fff">:</tspan><tspan fill="${PAL.purple}">~</tspan><tspan fill="#fff">$ </tspan><tspan fill="${PAL.window}">${esc(blk.cmd)}</tspan></text></g>`;
    t += blk.cmd.length * 0.045 + 0.28;
    y += 23;
    for (const o of blk.out) typeLine(o, PAL.sub, false, i++);
    y += 4;
  }
  // final prompt + blinking cursor
  lines += `<g class="fi" style="${d(t)}"><text x="${tx + 18}" y="${y}" class="mono" font-size="13.5" xml:space="preserve"><tspan fill="${PAL.green}">siddharth@night-city</tspan><tspan fill="#fff">:</tspan><tspan fill="${PAL.purple}">~</tspan><tspan fill="#fff">$ </tspan></text><rect x="${f(tx + 18 + prompt.length * cw)}" y="${y - 12}" width="8" height="15" fill="${PAL.cyan}" class="blink"/></g>`;

  // status board
  const bx = 664, by = 24;
  let board = `<rect x="${bx}" y="${by}" width="312" height="${th}" rx="14" fill="${PAL.panel}" fill-opacity=".75" stroke="${PAL.line}"/>`;
  board += sectionTitle(bx + 22, by + 34, "◉", "STATUS BOARD", "", PAL.pink);
  DATA.board.forEach((b, k) => {
    const cx = bx + 22 + (k % 2) * 140, cy = by + 60 + Math.floor(k / 2) * 104;
    const col = [PAL.cyan, PAL.pink, PAL.purple, PAL.green][k % 4];
    board += `<rect x="${cx}" y="${cy}" width="128" height="90" rx="10" fill="${col}" fill-opacity=".06" stroke="${col}" stroke-opacity=".45" class="fi" style="${d(0.3 + k * 0.15)}"/>`;
    board += odometer(b.value, cx + 14, cy + 46, 28, 0.6 + k * 0.25, "#fff").svg;
    board += `<text x="${cx + 14}" y="${cy + 72}" font-size="9.5" font-weight="700" letter-spacing="0.7" fill="${col}" class="fi" style="${d(0.8 + k * 0.2)}">${esc(b.label)}</text>`;
  });
  board += `<g class="fu" style="${d(1.6)}"><text x="${bx + 22}" y="${by + th - 22}" font-size="11" class="mono" fill="${PAL.dim}">uptime: always shipping<tspan fill="${PAL.green}" class="blink"> ▮</tspan></text></g>`;

  const body = `
  ${silhouette(r, W, H, { maxH: 70, opacity: 0.55 })}
  <g class="fi">
    <rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="14" fill="#0b0420" fill-opacity=".92" stroke="${PAL.line}"/>
    <path d="M${tx} ${ty + 14} a14 14 0 0 1 14 -14 h${tw - 28} a14 14 0 0 1 14 14 v20 h-${tw} z" fill="#1a0b3b"/>
    <circle cx="${tx + 20}" cy="${ty + 17}" r="5.5" fill="#ff5f57"/><circle cx="${tx + 38}" cy="${ty + 17}" r="5.5" fill="#febc2e"/><circle cx="${tx + 56}" cy="${ty + 17}" r="5.5" fill="#28c840"/>
    <text x="${tx + tw / 2}" y="${ty + 21}" text-anchor="middle" class="mono" font-size="12" fill="${PAL.dim}">about-me.sh — zsh</text>
  </g>
  <g clip-path="url(#term)"><rect x="${tx}" y="${ty}" width="${tw}" height="60" fill="url(#scanG)" class="scan"/></g>
  ${lines}
  ${board}`;
  return svgDoc(W, H, body, {
    label: "About Siddharth — terminal",
    defs: defs + `<clipPath id="term"><rect x="${tx}" y="${ty + 34}" width="${tw}" height="${th - 34}"/></clipPath>`,
    seed: 22, starCount: 50, starH: 120,
  });
}

// ───────────────────────── 3. PROJECT SCENES ─────────────────────────
const SCENES = {
  appraisal(a, r) {
    const names = ["Faculty", "HoD", "IQAC", "Registrar", "Principal"];
    const P = names.map((_, i) => [30 + i * 75, i % 2 ? 125 : 62]);
    const path = "M" + P.map((p) => p.join(" ")).join(" L");
    let s = `<path d="${path}" fill="none" stroke="${a}" stroke-opacity=".5" stroke-width="2" class="flow"/>`;
    names.forEach((n, i) => {
      const [x, y] = P[i];
      s += `<circle cx="${x}" cy="${y}" r="18" fill="${PAL.panel}" stroke="${a}" stroke-opacity=".6"/>`;
      s += `<circle cx="${x}" cy="${y}" r="18" fill="${a}" class="node" style="${d(i === 4 ? 5.85 : i * 1.5)}" filter="url(#glowS)"/>`;
      s += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${i + 1}</text>`;
      s += `<text x="${x}" y="${i % 2 ? y + 34 : y - 26}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${PAL.sub}">${n}</text>`;
    });
    s += `<g><rect x="-8" y="-10" width="16" height="20" rx="2" fill="#fff"/><path d="M-4 -4h8M-4 0h8M-4 4h5" stroke="${a}" stroke-width="1.5"/><animateMotion dur="6s" repeatCount="indefinite" path="${path}"/></g>`;
    s += `<g class="pop" style="${d(5.4)}"><rect x="314" y="138" width="40" height="18" rx="9" fill="${PAL.green}"/><text x="334" y="151" text-anchor="middle" font-size="10" font-weight="800" fill="#07021a">PDF ✓</text></g>`;
    for (let k = 0; k < 16; k++)
      s += `<rect x="${24 + k * 19.5}" y="186" width="13" height="13" rx="3" fill="${a}" class="dot16" style="${d(k * 0.25)}"/>`;
    s += `<text x="180" y="222" text-anchor="middle" font-size="11" class="mono" fill="${PAL.dim}">16 departments · 5 roles · 4-stage review</text>`;
    return s;
  },

  terragrid(a, r) {
    const cx = 180, cy = 115;
    let s = `<rect x="8" y="6" width="344" height="218" rx="12" fill="#06121c" fill-opacity=".7" stroke="${a}" stroke-opacity=".25"/>`;
    for (let x = 20; x < 352; x += 22) s += `<line x1="${x}" y1="8" x2="${x}" y2="222" stroke="${a}" stroke-opacity=".07"/>`;
    for (let y = 18; y < 222; y += 22) s += `<line x1="10" y1="${y}" x2="350" y2="${y}" stroke="${a}" stroke-opacity=".07"/>`;
    // coastline-ish blob
    s += `<path d="M20 170 C70 140 90 190 140 175 S230 120 260 150 S330 190 350 160 L350 222 L10 222 Z" fill="${a}" fill-opacity=".05"/>`;
    [35, 70, 100].forEach((rr, i) => (s += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="${a}" stroke-opacity="${0.45 - i * 0.1}" stroke-dasharray="3 5"/>`));
    s += `<circle cx="${cx}" cy="${cy}" r="10" fill="none" stroke="${a}"><animate attributeName="r" from="8" to="100" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" from="1" to="0" dur="3s" repeatCount="indefinite"/></circle>`;
    s += `<path d="M${cx} ${cy} L${cx + 100} ${cy} A100 100 0 0 0 ${f(cx + 100 * Math.cos(-0.7))} ${f(cy + 100 * Math.sin(-0.7))} Z" fill="url(#sweep)"><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="4s" repeatCount="indefinite"/></path>`;
    // substations + grid line
    const subs = [[70, 60], [125, 160], [245, 70], [300, 165]];
    s += `<polyline points="${pts(subs)}" fill="none" stroke="${PAL.cyan}" stroke-width="1.6" class="flow"/>`;
    subs.forEach(([x, y]) => (s += `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="${PAL.cyan}" transform="rotate(45 ${x} ${y})"/>`));
    // solar fields
    [[95, 95], [215, 150], [260, 105], [150, 60], [110, 130]].forEach(([x, y], i) => {
      s += `<g class="fl" style="${d(i * 0.7)};animation-duration:${3 + i}s"><rect x="${x}" y="${y}" width="12" height="8" fill="${PAL.window}" opacity=".9"/><path d="M${x} ${y + 4}h12M${x + 4} ${y}v8M${x + 8} ${y}v8" stroke="#07021a" stroke-width=".8"/></g>`;
    });
    // wind turbines
    [[230, 40], [320, 110], [60, 150]].forEach(([x, y], i) => {
      s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 24}" stroke="#fff" stroke-width="1.5"/><g>${[0, 120, 240].map((ang) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 11}" stroke="#fff" stroke-width="2" stroke-linecap="round" transform="rotate(${ang} ${x} ${y})"/>`).join("")}<animateTransform attributeName="transform" type="rotate" from="0 ${x} ${y}" to="360 ${x} ${y}" dur="${2 + i * 0.6}s" repeatCount="indefinite"/></g>`;
    });
    s += `<g><path d="M${cx} ${cy} c-7 -10 -10 -14 -10 -19 a10 10 0 0 1 20 0 c0 5 -3 9 -10 19z" fill="${PAL.pink}" filter="url(#glowS)"/><circle cx="${cx}" cy="${cy - 19}" r="3.5" fill="#fff"/><animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="1.6s" repeatCount="indefinite"/></g>`;
    s += `<text x="${cx + 72}" y="${cy + 84}" font-size="10" class="mono" fill="${a}">120 km</text>`;
    s += `<g><rect x="18" y="14" width="52" height="18" rx="9" fill="${PAL.green}" fill-opacity=".15" stroke="${PAL.green}"/><circle cx="29" cy="23" r="3" fill="${PAL.green}" class="bk"/><text x="36" y="27" font-size="9.5" font-weight="800" fill="${PAL.green}">LIVE</text></g>`;
    s += `<g><rect x="262" y="14" width="82" height="18" rx="9" fill="${PAL.purple}" fill-opacity=".15" stroke="${PAL.purple}"/><circle cx="273" cy="23" r="3" fill="${PAL.purple}" class="bk" style="${d(0.8)}"/><text x="280" y="27" font-size="9.5" font-weight="800" fill="${PAL.purple}">MODELED</text></g>`;
    return s;
  },

  sceneseed(a, r) {
    let s = "";
    // mic
    s += `<rect x="58" y="58" width="30" height="52" rx="15" fill="${PAL.panel}" stroke="${a}" stroke-width="2" filter="url(#glowS)"/>`;
    s += `<path d="M50 92 a23 23 0 0 0 46 0 M73 115 v14 M60 129 h26" fill="none" stroke="${a}" stroke-width="2"/>`;
    s += `<circle cx="73" cy="84" r="40" fill="none" stroke="${a}" stroke-opacity=".5" class="pl"/>`;
    // waveform
    for (let k = 0; k < 14; k++) {
      const h = 10 + r() * 34;
      s += `<rect x="${12 + k * 9.6}" y="${170 - h / 2}" width="5" height="${f(h)}" rx="2.5" fill="${a}" class="eq" style="${d(k * 0.07)};animation-duration:${f(0.4 + r() * 0.6)}s"/>`;
    }
    // language bubble
    s += `<rect x="18" y="14" width="112" height="26" rx="13" fill="${a}" fill-opacity=".15" stroke="${a}"/>`;
    ["“Hello!”", "“வணக்கம்!”", "“नमस्ते!”", "“Semma da!”"].forEach((w, i) => {
      s += `<text x="74" y="32" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" class="cyc4" style="${d(i * 2)}">${esc(w)}</text>`;
    });
    // storyboard frames
    const frames = [[165, 22, 88, 50], [262, 22, 88, 50], [165, 86, 88, 50], [272, 84, 40, 70]];
    frames.forEach(([x, y, w, h], i) => {
      s += `<g class="fu" style="${d(0.4 + i * 0.3)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#0b0420" stroke="${a}" stroke-opacity=".7"/>`;
      s += `<text x="${x + 4}" y="${y + 10}" font-size="7" class="mono" fill="${PAL.dim}">${i < 3 ? "16:9" : "9:16"} · ${i + 1}</text>`;
      const mx = x + w / 2, by = y + h - 6;
      s += `<path d="M${x + 6} ${by} L${mx - 10} ${y + h * 0.45} L${mx} ${by - 10} L${mx + 12} ${y + h * 0.35} L${x + w - 6} ${by}" fill="none" stroke="#fff" stroke-width="1.4" class="draw" style="${d(i * 0.6)}"/>`;
      s += `<circle cx="${x + w - 14}" cy="${y + 16}" r="4" fill="none" stroke="${PAL.window}" stroke-width="1.4" class="draw" style="${d(i * 0.6 + 0.3)}"/></g>`;
    });
    s += `<text x="258" y="178" text-anchor="middle" font-size="10.5" class="mono" fill="${PAL.dim}">voice → scenes → storyboard</text>`;
    s += `<text x="180" y="222" text-anchor="middle" font-size="11" font-weight="700" fill="${PAL.sub}">EN · தமிழ் · हिन्दी · Tanglish · Hinglish</text>`;
    return s;
  },

  rowl(a, r) {
    const cx = 85, cy = 110;
    let s = "";
    [62, 46, 30].forEach((rr, i) => (s += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${a}" fill-opacity="${0.08 + i * 0.1}" class="breathe" style="${d(i * 0.15)}"/>`));
    s += `<circle cx="${cx}" cy="${cy}" r="70" fill="none" stroke="${a}" stroke-opacity=".35" stroke-dasharray="2 6"><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="30s" repeatCount="indefinite"/></circle>`;
    s += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" class="inhale">breathe in</text>`;
    s += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" class="exhale">breathe out</text>`;
    // chat
    const bub = (x, y, w, txt, me, dl) =>
      `<g class="seq" style="${d(dl)}"><rect x="${x}" y="${y}" width="${w}" height="28" rx="12" fill="${me ? a : "#24104d"}" fill-opacity="${me ? 0.9 : 1}" stroke="${me ? "none" : a}" stroke-opacity=".5"/><text x="${x + 12}" y="${y + 18}" font-size="11" font-weight="600" fill="#fff">${esc(txt)}</text></g>`;
    s += bub(212, 28, 136, "rough day at work…", true, 0);
    s += `<g class="seq" style="${d(1)}"><rect x="172" y="66" width="52" height="24" rx="12" fill="#24104d"/>${[0, 1, 2].map((k) => `<circle cx="${188 + k * 10}" cy="78" r="3" fill="${a}" class="bk" style="${d(k * 0.2)}"/>`).join("")}</g>`;
    s += bub(172, 98, 176, "Let's slow down together.", false, 1.8);
    s += bub(172, 132, 176, "Try a 4-7-8 breath with me?", false, 2.6);
    s += `<g class="seq" style="${d(3.4)}"><rect x="172" y="172" width="110" height="20" rx="10" fill="${PAL.window}" fill-opacity=".14" stroke="${PAL.window}"/><text x="227" y="186" text-anchor="middle" font-size="10" font-weight="800" fill="${PAL.window}">⚡ 280 ms · Groq</text></g>`;
    s += `<g class="seq" style="${d(3.8)}"><rect x="288" y="172" width="64" height="20" rx="10" fill="${PAL.green}" fill-opacity=".14" stroke="${PAL.green}"/><text x="320" y="186" text-anchor="middle" font-size="10" font-weight="800" fill="${PAL.green}">guarded</text></g>`;
    s += `<text x="180" y="222" text-anchor="middle" font-size="11" class="mono" fill="${PAL.dim}">reflect · journal · breathe · talk</text>`;
    return s;
  },

  flowstate(a, r) {
    let s = `<rect x="10" y="24" width="340" height="132" rx="10" fill="#0b0420" stroke="${a}" stroke-opacity=".4"/>`;
    s += `<text x="22" y="42" font-size="10" class="mono" fill="${PAL.dim}">▶ lofi hip hop radio – beats to code to</text>`;
    const A = 140, B = 240;
    s += `<rect x="${A}" y="50" width="${B - A}" height="80" fill="${a}" fill-opacity=".12"/>`;
    for (let k = 0; k < 52; k++) {
      const x = 22 + k * 6.1, h = 8 + Math.abs(Math.sin(k * 0.55)) * 30 + r() * 22;
      const inLoop = x >= A && x <= B;
      s += `<rect x="${f(x)}" y="${f(90 - h / 2)}" width="3.6" height="${f(h)}" rx="1.8" fill="${inLoop ? a : PAL.purple}" opacity="${inLoop ? 1 : 0.45}"${inLoop ? ` class="eq" style="${d(k * 0.05)};animation-duration:${f(0.5 + r() * 0.5)}s"` : ""}/>`;
    }
    s += `<line x1="${A}" y1="48" x2="${A}" y2="132" stroke="${a}" stroke-width="2"/><line x1="${B}" y1="48" x2="${B}" y2="132" stroke="${a}" stroke-width="2"/>`;
    s += `<text x="${A}" y="146" text-anchor="middle" font-size="10" font-weight="800" fill="${a}">A</text><text x="${B}" y="146" text-anchor="middle" font-size="10" font-weight="800" fill="${a}">B</text>`;
    s += `<path d="M${A + 30} 142 h40 m-4 -4 l4 4 l-4 4" fill="none" stroke="${a}" stroke-width="1.2"/><text x="${(A + B) / 2}" y="154" text-anchor="middle" font-size="8" class="mono" fill="${a}">∞ loop</text>`;
    s += `<g><line x1="${A}" y1="50" x2="${A}" y2="130" stroke="#fff" stroke-width="2" filter="url(#glowS)"/><circle cx="${A}" cy="50" r="3.5" fill="#fff"/><animateTransform attributeName="transform" type="translate" from="0 0" to="${B - A} 0" dur="2.4s" repeatCount="indefinite"/></g>`;
    // voice command bubble
    s += `<rect x="10" y="172" width="210" height="30" rx="15" fill="${a}" fill-opacity=".14" stroke="${a}"/>`;
    s += `<text x="26" y="192" font-size="13">🎙</text>`;
    ["“loop that”", "“bookmark drop”", "“replay last 10”", "“resume”"].forEach((c, i) => {
      s += `<text x="46" y="192" font-size="12.5" font-weight="700" fill="#fff" class="cyc4" style="${d(i * 2)}">${esc(c)}</text>`;
    });
    // ducking meter
    s += `<text x="238" y="182" font-size="9" class="mono" fill="${PAL.dim}">auto-duck</text>`;
    for (let k = 0; k < 8; k++)
      s += `<rect x="${238 + k * 13}" y="${206 - (8 + k * 3)}" width="9" height="${8 + k * 3}" rx="2" fill="${k < 6 ? a : PAL.pink}" class="duck" style="${d(k * 0.03)}"/>`;
    s += `<text x="180" y="224" text-anchor="middle" font-size="10.5" class="mono" fill="${PAL.dim}">10 voice commands · hotkeys · headset buttons</text>`;
    return s;
  },

  servehub(a, r) {
    const cx = 180, cy = 100;
    const svc = [["🔧", "Repairs"], ["📚", "Tutoring"], ["🎨", "Design"], ["🍳", "Cooking"], ["💻", "Tech help"], ["🧹", "Cleaning"]];
    let s = "";
    const P = svc.map((_, k) => {
      const ang = -Math.PI / 2 + (k * Math.PI * 2) / svc.length;
      return [cx + Math.cos(ang) * 130, cy + Math.sin(ang) * 70];
    });
    P.forEach(([x, y], k) => (s += `<line x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}" stroke="${a}" stroke-opacity=".7" stroke-width="1.5" class="flow" style="${d(k * 0.2)}"/>`));
    P.forEach(([x, y], k) => {
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="19" fill="${PAL.panel}" stroke="${a}" stroke-opacity=".7"/>`;
      s += `<text x="${f(x)}" y="${f(y + 6)}" text-anchor="middle" font-size="16">${svc[k][0]}</text>`;
      s += `<text x="${f(x)}" y="${f(y + (y > cy ? 32 : -24))}" text-anchor="middle" font-size="10" font-weight="700" fill="${PAL.sub}">${svc[k][1]}</text>`;
      s += `<g class="pop" style="${d(k * 1)}"><circle cx="${f(x + 15)}" cy="${f(y - 13)}" r="7.5" fill="${PAL.green}"/><text x="${f(x + 15)}" y="${f(y - 9.5)}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#07021a">✓</text></g>`;
    });
    s += `<circle cx="${cx}" cy="${cy}" r="32" fill="${a}" fill-opacity=".12" class="pl"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="26" fill="${PAL.panel}" stroke="${a}" stroke-width="2" filter="url(#glowS)"/>`;
    s += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">Serve</text><text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="10" font-weight="800" fill="${a}">Hub</text>`;
    s += `<text x="180" y="226" text-anchor="middle" font-size="10.5" class="mono" fill="${PAL.dim}">🔒 bcrypt · CSRF · PDO · session RBAC</text>`;
    return s;
  },
};

function projectCard(p, idx) {
  const W = 1000, H = 300, r = rng(100 + idx);
  const a = p.accent;
  const sceneLeft = idx % 2 === 1;
  const sx = sceneLeft ? 24 : 616, tx = sceneLeft ? 420 : 44;
  const no = String(idx + 1).padStart(2, "0");
  let t = "";
  t += `<text x="${tx}" y="46" class="mono fu" font-size="13" fill="${a}" letter-spacing="3" filter="url(#glowS)">${no} ─── FEATURED SYSTEM</text>`;
  if (p.live)
    t += `<g class="fu" style="${d(0.2)}"><rect x="${tx + 250}" y="32" width="58" height="19" rx="9.5" fill="${PAL.green}" fill-opacity=".14" stroke="${PAL.green}"/><circle cx="${tx + 262}" cy="41.5" r="3.5" fill="${PAL.green}" class="bk"/><text x="${tx + 270}" y="45.5" font-size="10" font-weight="800" fill="${PAL.green}">LIVE</text></g>`;
  else
    t += `<g class="fu" style="${d(0.2)}"><rect x="${tx + 250}" y="32" width="72" height="19" rx="9.5" fill="${PAL.purple}" fill-opacity=".14" stroke="${PAL.purple}"/><text x="${tx + 286}" y="45.5" text-anchor="middle" font-size="10" font-weight="800" fill="${PAL.purple}">OPEN SOURCE</text></g>`;
  t += `<text x="${tx - 2}" y="82" class="fu" font-size="28" font-weight="800" fill="#fff" style="${d(0.15)}">${esc(p.title)}</text>`;
  t += `<text x="${tx}" y="106" class="fu" font-size="14.5" font-weight="600" fill="${PAL.sub}" style="${d(0.25)}">${esc(p.tagline)}</text>`;
  p.highlights.forEach((h, k) => {
    t += `<g class="si" style="${d(0.45 + k * 0.18)}"><text x="${tx}" y="${138 + k * 22}" font-size="13.5" fill="#e6defc"><tspan fill="${a}" font-weight="900">▸ </tspan>${esc(h)}</text></g>`;
  });
  p.metrics.forEach((m, k) => {
    const mx = tx + k * 170;
    t += odometer(m.value, mx, 230, 24, 0.9 + k * 0.2, "#fff").svg;
    t += `<text x="${mx}" y="248" font-size="9.5" font-weight="800" letter-spacing="1.4" fill="${a}" class="fi" style="${d(1 + k * 0.2)}">${esc(m.label)}</text>`;
  });
  t += chips(p.chips, tx, 262, 540, 1.3, a, 11);

  const body = `
  ${silhouette(r, W, H + 2, { maxH: 46, opacity: 0.45 })}
  <rect x="0" y="0" width="${W}" height="${H}" fill="${a}" fill-opacity=".03"/>
  <rect x="${sceneLeft ? 0 : W - 3}" y="40" width="3" height="${H - 80}" fill="${a}" filter="url(#glow)" class="moon"/>
  <g transform="translate(${sx} 36)">${(SCENES[p.key] || (() => ""))(a, r)}</g>
  ${t}`;
  return svgDoc(W, H, body, {
    label: `${p.title} — ${p.tagline}`,
    defs: `<radialGradient id="sweep" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(180 115) scale(100)"><stop offset="0" stop-color="${a}" stop-opacity=".55"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`,
    seed: 200 + idx, starCount: 45, starH: 200,
  });
}

// ───────────────────────── 4. STACK ─────────────────────────
function stack() {
  const W = 1000, H = 440, r = rng(31);
  let s = sectionTitle(40, 46, "⚡", "TECH DISTRICT", "Every sign is a toolbox I ship production code with", PAL.cyan);
  DATA.stack.forEach((g, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 40 + col * 312, y = 96 + row * 166, w = 296, h = 150;
    s += `<g class="fi" style="${d(0.2 + i * 0.15)}">`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${g.color}" fill-opacity=".05" stroke="${g.color}" stroke-opacity=".75" filter="url(#glowS)"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="${g.color}" stroke-width="1.5" class="nf" style="${d(i * 1.1)}"/>`;
    s += `<g clip-path="url(#tile${i})"><rect x="${x}" y="${y}" width="80" height="${h}" fill="url(#shineG)" class="shine" style="${d(i * 0.6)}"/></g>`;
    s += `<text x="${x + 18}" y="${y + 32}" class="mono nf" font-size="14" font-weight="700" letter-spacing="2.5" fill="${g.color}" filter="url(#glowS)" style="${d(i * 1.1 + 0.3)}">${esc(g.title)}</text>`;
    s += `<circle cx="${x + w - 20}" cy="${y + 27}" r="4" fill="${g.color}" class="bk" style="${d(i * 0.3)}"/>`;
    s += `</g>`;
    s += chips(g.items, x + 16, y + 50, w - 26, 0.6 + i * 0.2, g.color, 11.5);
  });
  const defs = DATA.stack.map((_, i) => `<clipPath id="tile${i}"><rect x="${40 + (i % 3) * 312}" y="${96 + Math.floor(i / 3) * 166}" width="296" height="150" rx="14"/></clipPath>`).join("");
  return svgDoc(W, H, silhouette(r, W, H, { maxH: 40, opacity: 0.4 }) + s, { label: "Tech stack", defs, seed: 32, starCount: 50, starH: 90 });
}

// ───────────────────────── 5. STATS ─────────────────────────
function stats({ repos, total, current, longest, langs }) {
  const W = 1000, H = 300, r = rng(41);
  let s = sectionTitle(40, 46, "📡", "CITY POWER GRID", "Live numbers, refreshed by GitHub Actions every 12 hours", PAL.pink);
  const tiles = [
    { v: String(total), l: "CONTRIBUTIONS · 1Y", c: PAL.cyan },
    { v: String(repos), l: "ORIGINAL REPOS", c: PAL.purple },
    { v: String(current), l: "CURRENT STREAK · DAYS", c: PAL.pink },
    { v: String(longest), l: "LONGEST STREAK · DAYS", c: PAL.green },
  ];
  tiles.forEach((tl, k) => {
    const x = 40 + (k % 2) * 262, y = 96 + Math.floor(k / 2) * 98;
    s += `<g class="fi" style="${d(0.2 + k * 0.15)}"><rect x="${x}" y="${y}" width="246" height="84" rx="12" fill="${tl.c}" fill-opacity=".06" stroke="${tl.c}" stroke-opacity=".6"/>`;
    s += `<rect x="${x}" y="${y + 18}" width="3" height="48" fill="${tl.c}" filter="url(#glowS)"/></g>`;
    s += odometer(tl.v, x + 20, y + 46, 30, 0.5 + k * 0.2, "#fff").svg;
    s += `<text x="${x + 20}" y="${y + 70}" font-size="10" font-weight="800" letter-spacing="1.3" fill="${tl.c}" class="fi" style="${d(0.8 + k * 0.2)}">${esc(tl.l)}</text>`;
  });
  // languages
  const lx = 600, ly = 96;
  s += `<rect x="${lx - 20}" y="${ly}" width="380" height="182" rx="12" fill="${PAL.panel}" fill-opacity=".7" stroke="${PAL.line}" class="fi"/>`;
  s += `<text x="${lx}" y="${ly + 28}" class="mono" font-size="12" letter-spacing="2.5" fill="${PAL.sub}">LANGUAGES BY CODE</text>`;
  const colors = [PAL.cyan, PAL.purple, PAL.pink, PAL.green, "#ffb86c", "#01cdfe"];
  langs.slice(0, 6).forEach((lg, k) => {
    const y = ly + 50 + k * 22, wmax = 196, w = Math.max(5, (lg.pct / langs[0].pct) * wmax);
    const pctLabel = lg.pct < 0.1 ? "<0.1%" : `${lg.pct.toFixed(1)}%`;
    s += `<text x="${lx}" y="${y + 4}" font-size="12" font-weight="700" fill="#fff" class="fi" style="${d(0.4 + k * 0.1)}">${esc(lg.name)}</text>`;
    s += `<rect x="${lx + 100}" y="${y - 6}" width="${wmax}" height="10" rx="5" fill="#fff" fill-opacity=".06"/>`;
    s += `<rect x="${lx + 100}" y="${y - 6}" width="${f(w)}" height="10" rx="5" fill="${colors[k]}" class="bar" filter="url(#glowS)" style="${d(0.6 + k * 0.15)}"/>`;
    s += `<text x="${lx + 344}" y="${y + 4}" text-anchor="end" font-size="11" class="mono fi" fill="${PAL.sub}" style="${d(1 + k * 0.1)}">${esc(pctLabel)}</text>`;
  });
  return svgDoc(W, H, silhouette(r, W, H, { maxH: 34, opacity: 0.35 }) + s, { label: `${total} contributions in the last year`, seed: 42, starCount: 50, starH: 90 });
}

// ───────────────────────── 6. CONTRIBUTION CITY ─────────────────────────
function contributionCity({ days, total, login }) {
  const W = 1000, H = 430, r = rng(42);
  const weeks = Math.max(...days.map((x) => x.week)) + 1;
  const maxCount = Math.max(1, ...days.map((x) => x.count));
  const hw = 9.6, hh = 4.8;
  const ox = (W - (weeks + 7) * hw) / 2 + 7 * hw, oy = 126;
  const sorted = [...days].sort((p, q) => p.week + p.day - (q.week + q.day) || p.week - q.week);
  let city = "";
  for (const c of sorted) {
    const cx = ox + (c.week - c.day) * hw, cy = oy + (c.week + c.day) * hh;
    const delay = (c.week / weeks) * 4 + c.day * 0.05;
    if (!c.count && !c.level) {
      city += `<polygon class="tile" style="${d(delay)}" points="${pts([[cx, cy - hh * 0.85], [cx + hw * 0.85, cy], [cx, cy + hh * 0.85], [cx - hw * 0.85, cy]])}" fill="${PAL.road}" stroke="#351b70" stroke-width=".65"/>`;
      if ((c.day === 0 || c.day === 6) && c.week % 4 === 0)
        city += `<g class="tile" style="${d(delay)}"><line x1="${f(cx)}" y1="${f(cy)}" x2="${f(cx)}" y2="${f(cy - 6)}" stroke="#5c3b9e" stroke-width=".8"/><circle cx="${f(cx)}" cy="${f(cy - 6.5)}" r="1.3" fill="${PAL.window}" class="tw" style="${d(r() * 3)}"/></g>`;
      continue;
    }
    const norm = c.count ? Math.sqrt(c.count / maxCount) : c.level / 4;
    city += building({
      cx, cy, hw: hw * 0.85, hh: hh * 0.85, h: 6 + norm * 95 + r() * 4, r, delay, cls: "cb",
      top: c.level >= 3 ? PAL.tops[0] : PAL.tops[1 + Math.floor(r() * 4)],
      beacon: norm > 0.75,
    });
  }
  // isometric legend cubes (Less -> More)
  const legCols = [PAL.road, "#5e35b1", "#7b5cff", "#b967ff", "#2de2e6"];
  let legend = `<g class="fu" style="${d(0.5)}"><text x="40" y="96" font-size="10" class="mono" fill="${PAL.dim}" letter-spacing="1.5">LESS</text>`;
  legCols.forEach((col, i) => {
    const lx = 86 + i * 22, ly = 93, lh = i * 2.6;
    legend += building({ cx: lx, cy: ly, hw: 6, hh: 3, h: lh, top: col, r, cls: "fi", delay: 0.6 + i * 0.1, windows: false });
  });
  legend += `<text x="${86 + legCols.length * 22 + 4}" y="96" font-size="10" class="mono" fill="${PAL.cyan}" letter-spacing="1.5">MORE</text></g>`;

  // cruising neon sky-gliders
  const glider = (y0, y1, col, dur, dl) =>
    `<g><line x1="-34" y1="0" x2="0" y2="0" stroke="${col}" stroke-width="1.8" stroke-linecap="round" opacity=".65"/><circle cx="0" cy="0" r="2.2" fill="#fff" filter="url(#glowS)"/><circle cx="-34" cy="0" r="1.4" fill="${PAL.beacon}" class="bk"/><animateTransform attributeName="transform" type="translate" from="-40 ${y0}" to="${W + 60} ${y1}" begin="${dl}s" dur="${dur}s" repeatCount="indefinite"/></g>`;

  const body = `
  ${shootingStar(600, 50, 2)}${shootingStar(300, 30, 7)}
  ${moon(860, 80, 38)}
  <ellipse cx="640" cy="330" rx="250" ry="85" fill="url(#cityAura)" class="moon"/>
  ${glider(132, 108, PAL.cyan, 14, 1)}${glider(168, 192, PAL.pink, 18, 6)}
  ${sectionTitle(40, 46, "🌃", "CONTRIBUTION CITY", `${total} contributions in the last year — every neon tower is a day of shipping`, PAL.cyan)}
  ${legend}
  ${city}`;
  return svgDoc(W, H, body, {
    label: `${total} contributions in the last year, drawn as a night city`,
    defs: `<radialGradient id="cityAura"><stop offset="0" stop-color="${PAL.purple}" stop-opacity=".34"/><stop offset=".55" stop-color="${PAL.cyan}" stop-opacity=".12"/><stop offset="1" stop-color="${PAL.purple}" stop-opacity="0"/></radialGradient>`,
    style: `.cb,.tile{transform-box:fill-box;transform-origin:50% 100%;animation:cycle 16s cubic-bezier(.2,.9,.3,1.1) infinite both}.tile{transform-origin:50% 50%}
@keyframes cycle{0%{transform:scaleY(0);opacity:0}7%{transform:scaleY(1);opacity:1}82%{transform:scaleY(1);opacity:1}92%,100%{transform:scaleY(0);opacity:0}}`,
    seed: 43, starCount: 120, starH: 220,
  });
}

// ───────────────────────── 6B. PINNED REPOSITORIES (2x3 NEON GRID) ─────────────────────────
function pinnedHeader() {
  const W = 1000, H = 82;
  const body = `
  <g class="fu">
    <text x="36" y="34" font-size="13" class="mono" fill="${PAL.cyan}" letter-spacing="3" filter="url(#glowS)">📌 PINNED REPOSITORIES · PRODUCTION FLEET</text>
    <text x="36" y="56" font-size="14.5" font-weight="600" fill="${PAL.sub}">Click any neon card to open the repository — live commit counts, latest SHAs &amp; sparklines</text>
  </g>
  <g class="fu" style="${d(0.25)}">
    <rect x="818" y="25" width="146" height="30" rx="15" fill="${PAL.purple}" fill-opacity=".14" stroke="${PAL.purple}" stroke-opacity=".8"/>
    <circle cx="836" cy="40" r="4" fill="${PAL.green}" class="bk"/>
    <text x="848" y="44" font-size="11" class="mono" font-weight="700" fill="#fff" letter-spacing="1.2">6 / 6 PINNED</text>
  </g>
  <line x1="36" y1="72" x2="964" y2="72" stroke="${PAL.line}" stroke-width="1.2"/>
  <rect x="36" y="71" width="110" height="2.4" rx="1.2" fill="${PAL.cyan}" filter="url(#glowS)"><animate attributeName="x" values="36;854;36" dur="7s" repeatCount="indefinite"/></rect>`;
  return svgDoc(W, H, body, { label: "Pinned Repositories — Production Fleet", seed: 61, starCount: 28, starH: 70 });
}

function pinnedCard(p, meta, idx) {
  const W = 490, H = 198, r = rng(300 + idx), a = p.accent;
  const slug = p.repo.split("/").pop();
  const desc = wrap(p.pinDesc || `${p.tagline}. ${p.highlights[0]}.`, 60, 2);
  const langColors = { TypeScript: "#3178c6", JavaScript: "#f1e05a", PHP: "#b967ff" };
  const lCol = langColors[meta.lang] || a;

  // corner neon brackets
  const br = (x, y, dx, dy) => `<path d="M${x} ${y + dy} V${y} H${x + dx}" fill="none" stroke="${a}" stroke-width="2.2" filter="url(#glowS)"/>`;
  const corners = br(10, 10, 18, 18) + br(W - 10, 10, -18, 18) + br(10, H - 10, 18, -18) + br(W - 10, H - 10, -18, -18);

  // mini sparkline
  let spark = "";
  for (let k = 0; k < 8; k++) {
    const sh = 6 + ((idx * 7 + k * 5) % 15);
    spark += `<rect x="${414 + k * 6.5}" y="${179 - sh}" width="4" height="${sh}" rx="1.5" fill="${a}" class="eq" style="${d(k * 0.09)};animation-duration:${f(0.7 + (k % 3) * 0.3)}s"/>`;
  }

  const badge = p.live
    ? `<rect x="378" y="19" width="90" height="22" rx="11" fill="${PAL.green}" fill-opacity=".14" stroke="${PAL.green}"/><circle cx="392" cy="30" r="3.5" fill="${PAL.green}" class="bk"/><text x="401" y="34" font-size="10" font-weight="800" fill="${PAL.green}" letter-spacing=".8">LIVE APP</text>`
    : `<rect x="378" y="19" width="90" height="22" rx="11" fill="${PAL.purple}" fill-opacity=".14" stroke="${PAL.purple}"/><circle cx="392" cy="30" r="3.5" fill="${PAL.purple}" class="bk"/><text x="401" y="34" font-size="10" font-weight="800" fill="${PAL.purple}" letter-spacing=".8">OPEN SRC</text>`;

  const body = `
  ${silhouette(r, W, H + 2, { maxH: 32, opacity: 0.4 })}
  <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="15" fill="${a}" fill-opacity=".045" stroke="${a}" stroke-opacity=".35"/>
  <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="15" fill="none" stroke="${a}" stroke-width="1.2" stroke-opacity=".55" class="nf" style="${d(idx * 0.8)}"/>
  <g clip-path="url(#pclip)"><rect x="0" y="0" width="90" height="${H}" fill="url(#shineG)" class="shine" style="${d(idx * 0.55)}"/></g>
  ${corners}
  <!-- repo icon & slug -->
  <g transform="translate(22 20)" fill="none" stroke="${a}" stroke-width="1.7">
    <path d="M3 2.5A2.5 2.5 0 0 1 5.5 0h10v16h-10A2.5 2.5 0 0 1 3 13.5z"/><path d="M3 13.5A2.5 2.5 0 0 1 5.5 11h10"/>
  </g>
  <text x="46" y="35" class="mono" font-size="16.5" font-weight="800" fill="#fff">${esc(slug)}</text>
  ${badge}
  ${desc.map((l, i) => `<text x="22" y="${62 + i * 19}" font-size="12.8" fill="#dfd5ff">${esc(l)}</text>`).join("")}
  ${chips(p.chips.slice(0, 4), 22, 98, 446, 0.2 + idx * 0.08, a, 10.5)}
  <line x1="22" y1="146" x2="${W - 22}" y2="146" stroke="${a}" stroke-opacity=".24"/>
  <circle cx="28" cy="169" r="5" fill="${lCol}"/>
  <text x="39" y="173" font-size="12" font-weight="700" fill="#fff">${esc(meta.lang)}</text>
  <text x="132" y="173" font-size="11.5" class="mono" font-weight="700" fill="${a}">⚡ ${meta.commits} commit${meta.commits === 1 ? "" : "s"}</text>
  <text x="256" y="173" font-size="11" class="mono" fill="${PAL.sub}">#${esc(meta.sha)} · ${esc(meta.date)}</text>
  ${spark}`;

  return svgDoc(W, H, body, {
    label: `Pinned repository: ${slug}`,
    defs: `<clipPath id="pclip"><rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="15"/></clipPath>`,
    seed: 310 + idx, starCount: 24, starH: 130, frame: false,
  });
}

// ───────────────────────── 6C. CONTRIBUTION & COMMIT ACTIVITY TELEMETRY ─────────────────────────
function activity({ days, commits }) {
  const W = 1000, H = 456, r = rng(71);
  // 1) Last 12 calendar months from days
  const byMonth = new Map();
  for (const x of days) {
    if (!x.date) continue;
    const ym = x.date.slice(0, 7);
    byMonth.set(ym, (byMonth.get(ym) || 0) + x.count);
  }
  const months = [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  const mNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mMax = Math.max(1, ...months.map((m) => m[1]));
  const x0 = 64, x1 = 438, yBase = 230, maxH = 88;
  const stepX = months.length > 1 ? (x1 - x0) / (months.length - 1) : 1;
  const mPts = months.map(([, v], i) => [x0 + i * stepX, yBase - (v / mMax) * maxH]);
  let peakIdx = 0;
  months.forEach(([, v], i) => { if (v >= months[peakIdx][1]) peakIdx = i; });

  const areaPts = [[x0, yBase], ...mPts, [mPts[mPts.length - 1][0], yBase]];
  let chart = `
  <rect x="36" y="88" width="432" height="340" rx="14" fill="${PAL.panel}" fill-opacity=".76" stroke="${PAL.line}"/>
  <text x="58" y="116" class="mono" font-size="11.5" font-weight="700" letter-spacing="2.2" fill="${PAL.cyan}">12-MONTH CONTRIBUTION VELOCITY</text>
  ${[0, 0.5, 1].map((g) => `<line x1="${x0}" y1="${f(yBase - g * maxH)}" x2="${x1}" y2="${f(yBase - g * maxH)}" stroke="#fff" stroke-opacity=".07" stroke-dasharray="3 4"/>`).join("")}
  <polygon points="${pts(areaPts)}" fill="url(#velGrad)"/>
  <polyline points="${pts(mPts)}" fill="none" stroke="${PAL.cyan}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#glowS)" stroke-dasharray="600" stroke-dashoffset="600"><animate attributeName="stroke-dashoffset" from="600" to="0" dur="2.2s" fill="freeze"/></polyline>`;
  mPts.forEach(([px, py], i) => {
    const [, val] = months[i];
    const mm = mNames[Number(months[i][0].slice(5, 7)) - 1] || "";
    chart += `<text x="${f(px)}" y="248" text-anchor="middle" font-size="9.5" class="mono" fill="${i === peakIdx ? PAL.cyan : PAL.dim}">${mm}</text>`;
    if (val > 0) {
      chart += `<circle cx="${f(px)}" cy="${f(py)}" r="${i === peakIdx ? 4.5 : 3}" fill="${i === peakIdx ? PAL.pink : PAL.cyan}" filter="url(#glowS)"/>`;
    }
    if (i === peakIdx) {
      chart += `<circle cx="${f(px)}" cy="${f(py)}" r="10" fill="none" stroke="${PAL.pink}" class="pl"/>`;
      chart += `<rect x="${f(Math.min(x1 - 54, Math.max(x0, px - 28)))}" y="${f(py - 26)}" width="56" height="18" rx="9" fill="${PAL.pink}" fill-opacity=".2" stroke="${PAL.pink}"/><text x="${f(Math.min(x1 - 26, Math.max(x0 + 28, px)))}" y="${f(py - 13.5)}" text-anchor="middle" font-size="10" class="mono" font-weight="800" fill="#fff">${val} peak</text>`;
    }
  });

  // 2) 7-day weekly shipping rhythm
  const dow = [0, 0, 0, 0, 0, 0, 0];
  for (const x of days) dow[x.day] = (dow[x.day] || 0) + x.count;
  const dMax = Math.max(1, ...dow);
  const dNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dCols = [PAL.purple, PAL.cyan, PAL.cyan, PAL.pink, PAL.cyan, PAL.green, PAL.purple];
  chart += `<line x1="58" y1="268" x2="446" y2="268" stroke="${PAL.line}" stroke-opacity=".8"/>`;
  chart += `<text x="58" y="292" class="mono" font-size="11.5" font-weight="700" letter-spacing="2.2" fill="${PAL.pink}">WEEKLY SHIPPING RHYTHM</text>`;
  dow.forEach((v, i) => {
    const bx = 66 + i * 54, bw = 28, bh = Math.max(6, (v / dMax) * 68), by = 392 - bh;
    chart += `<rect x="${bx}" y="324" width="${bw}" height="68" rx="6" fill="#fff" fill-opacity=".04"/>`;
    chart += `<rect x="${bx}" y="${f(by)}" width="${bw}" height="${f(bh)}" rx="6" fill="${dCols[i]}" fill-opacity=".85" filter="url(#glowS)" class="b" style="${d(0.4 + i * 0.1)}"/>`;
    chart += `<text x="${bx + bw / 2}" y="${f(by - 6)}" text-anchor="middle" font-size="10" class="mono fi" font-weight="700" fill="#fff" style="${d(0.8 + i * 0.1)}">${v}</text>`;
    chart += `<text x="${bx + bw / 2}" y="410" text-anchor="middle" font-size="10.5" font-weight="700" fill="${PAL.sub}">${dNames[i]}</text>`;
  });

  // 3) Right Panel — Live Git Dispatch
  let feed = `
  <rect x="488" y="88" width="476" height="340" rx="14" fill="${PAL.panel}" fill-opacity=".76" stroke="${PAL.line}"/>
  <text x="512" y="116" class="mono" font-size="11.5" font-weight="700" letter-spacing="2.2" fill="${PAL.green}">LIVE COMMIT DISPATCH</text>
  <g><rect x="814" y="101" width="128" height="21" rx="10.5" fill="${PAL.green}" fill-opacity=".14" stroke="${PAL.green}"/><circle cx="828" cy="111.5" r="3.5" fill="${PAL.green}" class="bk"/><text x="838" y="115.5" font-size="9.5" class="mono" font-weight="800" fill="${PAL.green}">BRANCH · MAIN</text></g>
  <line x1="520" y1="138" x2="520" y2="404" stroke="${PAL.line}" stroke-width="2.4"/>
  <circle cx="520" cy="138" r="3.8" fill="${PAL.cyan}" filter="url(#glowS)"><animate attributeName="cy" values="138;404;138" dur="5.5s" repeatCount="indefinite"/></circle>`;

  commits.slice(0, 5).forEach((cm, i) => {
    const cy = 144 + i * 54;
    const msg = cm.msg.length > 52 ? cm.msg.slice(0, 51).trimEnd() + "…" : cm.msg;
    feed += `
    <g class="si" style="${d(0.3 + i * 0.22)}">
      <circle cx="520" cy="${cy + 16}" r="6" fill="#0b0420" stroke="${cm.accent}" stroke-width="2.2"/>
      <circle cx="520" cy="${cy + 16}" r="2.6" fill="${cm.accent}" class="bk" style="${d(i * 0.35)}"/>
      <rect x="538" y="${cy - 2}" width="406" height="44" rx="9" fill="${cm.accent}" fill-opacity=".065" stroke="${cm.accent}" stroke-opacity=".42"/>
      <text x="552" y="${cy + 14}" class="mono" font-size="11.5" font-weight="800" fill="${cm.accent}">${esc(cm.repo)}</text>
      <text x="932" y="${cy + 14}" text-anchor="end" class="mono" font-size="10.5" fill="${PAL.sub}">#${esc(cm.sha)} · ${esc(cm.date)}</text>
      <text x="552" y="${cy + 32}" font-size="11.8" fill="#f0ebff">${esc(msg)}</text>
    </g>`;
  });

  const body = `
  ${silhouette(r, W, H, { maxH: 36, opacity: 0.38 })}
  ${sectionTitle(40, 44, "⚡", "CONTRIBUTION & ACTIVITY TELEMETRY", "Real-time git commit stream, 12-month velocity curve & weekly shipping rhythm", PAL.pink)}
  ${chart}
  ${feed}`;

  return svgDoc(W, H, body, {
    label: "Contribution and live commit activity telemetry",
    defs: `<linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.cyan}" stop-opacity=".38"/><stop offset="1" stop-color="${PAL.purple}" stop-opacity="0"/></linearGradient>`,
    seed: 72, starCount: 55, starH: 95,
  });
}

// ───────────────────────── 7. CONTACT BUTTONS + FOOTER ─────────────────────────
function miniPill(label, icon, color, seed) {
  const W = 176, H = 36;
  const body = `
  <rect x="3" y="4" width="${W - 6}" height="${H - 8}" rx="14" fill="#0b0420" stroke="${color}" stroke-opacity=".8" stroke-width="1.2"/>
  <rect x="3" y="4" width="${W - 6}" height="${H - 8}" rx="14" fill="${color}" fill-opacity=".1"/>
  <g clip-path="url(#mp)"><rect x="0" y="0" width="50" height="${H}" fill="url(#shineG)" class="shine" style="${d(seed)}"/></g>
  <circle cx="20" cy="18" r="3.2" fill="${color}" class="bk" style="${d(seed * 0.4)}"/>
  <text x="31" y="22" font-size="11" font-weight="800" fill="#fff" letter-spacing="1.1">${icon} ${esc(label)}</text>
  <text x="${W - 20}" y="22" font-size="12" font-weight="800" fill="${color}" class="nudge">↗</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><defs>${DEFS}<clipPath id="mp"><rect x="3" y="4" width="${W - 6}" height="${H - 8}" rx="14"/></clipPath></defs><style>${CSS}</style>${body}</svg>`;
}

function button(label, icon, color, seed) {
  const W = 300, H = 64;
  const body = `
  <rect x="6" y="8" width="${W - 12}" height="${H - 16}" rx="24" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-width="1.6" filter="url(#glowS)"/>
  <rect x="6" y="8" width="${W - 12}" height="${H - 16}" rx="24" fill="none" stroke="${color}" stroke-width="1.6" class="nf" style="${d(seed)}"/>
  <g clip-path="url(#pill)"><rect x="0" y="0" width="80" height="${H}" fill="url(#shineG)" class="shine" style="${d(seed * 0.7)}"/></g>
  <circle cx="38" cy="32" r="14" fill="${color}" fill-opacity=".2"/><text x="38" y="37.5" text-anchor="middle" font-size="15" font-weight="900" fill="${color}">${icon}</text>
  <text x="64" y="37.5" font-size="15" font-weight="800" fill="#fff" letter-spacing="1">${esc(label)}</text>
  <text x="${W - 34}" y="38" font-size="17" font-weight="800" fill="${color}" class="nudge">→</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><defs>${DEFS}<clipPath id="pill"><rect x="6" y="8" width="${W - 12}" height="${H - 16}" rx="24"/></clipPath></defs><style>${CSS}</style>${body}</svg>`;
}

function footer() {
  const W = 1000, H = 230, r = rng(51);
  const body = `
  ${moon(120, 70, 26)}
  ${shootingStar(760, 30, 3)}
  ${silhouette(r, W, H, { maxH: 70, opacity: 0.55, color: "#1a0b3b" })}
  ${silhouette(r, W, H + 4, { maxH: 40, opacity: 1, color: "#0c0322" })}
  <text x="${W / 2}" y="98" text-anchor="middle" font-size="36" font-weight="900" letter-spacing="4" fill="none" stroke="${PAL.pink}" stroke-width="1.4" filter="url(#glow)" class="nf">${esc(DATA.footer.sign)}</text>
  <text x="${W / 2}" y="98" text-anchor="middle" font-size="36" font-weight="900" letter-spacing="4" fill="${PAL.pink}" fill-opacity=".18" class="nf" style="${d(0.05)}">${esc(DATA.footer.sign)}</text>
  <text x="${W / 2}" y="132" text-anchor="middle" font-size="14" font-weight="600" fill="${PAL.sub}" class="fu" style="${d(0.4)}">${esc(DATA.footer.sub)}</text>
  <text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="11" class="mono" fill="${PAL.dim}">© Siddharth K · rendered by scripts/night-city.mjs · refreshed every 12h</text>`;
  return svgDoc(W, H, body, { label: DATA.footer.sign, seed: 52, starCount: 70, starH: 140 });
}

// ───────────────────────── data ─────────────────────────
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
    if (!id) continue;
    const level = +(tag.match(/data-level="(\d)"/) || [0, 0])[1];
    const date = (tag.match(/data-date="([^"]+)"/) || [])[1];
    days.push({ day: +id[2], week: +id[3], level, date, count: counts[id[1]] ?? (level ? level : 0) });
  }
  const total = (html.match(/([\d,]+)\s+contributions?\s+in the last year/) || [])[1] || String(days.reduce((s, x) => s + x.count, 0));
  return { days, total: total.replace(/,/g, "") };
}

function streaks(days) {
  const byDate = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0, run = 0;
  for (const x of byDate) { run = x.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0, i = byDate.length - 1;
  if (i >= 0 && byDate[i].count === 0) i--; // today may not have commits yet
  for (; i >= 0 && byDate[i].count > 0; i--) current++;
  return { current, longest };
}

async function languages(login) {
  const repos = await get(`https://api.github.com/users/${login}/repos?per_page=100`, "json");
  const own = repos.filter((x) => !x.fork);
  const repoMap = Object.fromEntries(own.map((x) => [x.name.toLowerCase(), x]));
  const bytes = {};
  for (const rp of own) {
    try {
      const l = await get(rp.languages_url, "json");
      for (const [k, v] of Object.entries(l)) {
        const name = k === "Hack" ? "PHP" : k;
        bytes[name] = (bytes[name] || 0) + v;
      }
    } catch {}
  }
  const sum = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
  const langs = Object.entries(bytes).map(([name, v]) => ({ name, pct: (v / sum) * 100 })).sort((a, b) => b.pct - a.pct);
  return { langs, repos: own.length, repoMap };
}

function shortDate(iso) {
  if (!iso) return "recent";
  const dt = new Date(iso);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

async function repoTelemetry(login, repoMap) {
  const headers = { "User-Agent": "night-city-generator" };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const pinMeta = {};
  const allCommits = [];
  await Promise.all(
    DATA.projects.map(async (p) => {
      const slug = p.repo.split("/").pop();
      const info = repoMap[slug.toLowerCase()] || {};
      const rawLang = info.language === "Hack" ? "PHP" : info.language || p.chips[0];
      let commits = 1, sha = "HEAD", date = "recent";
      try {
        const r1 = await fetch(`https://api.github.com/repos/${login}/${slug}/commits?per_page=3`, { headers });
        if (r1.ok) {
          const list = await r1.json();
          commits = Math.max(1, list.length);
          if (list[0]) {
            sha = list[0].sha.slice(0, 7);
            date = shortDate(list[0].commit?.author?.date);
          }
          for (const cm of list) {
            const msg = (cm.commit?.message || "").split("\n")[0].trim();
            if (msg)
              allCommits.push({
                repo: slug,
                accent: p.accent,
                sha: cm.sha.slice(0, 7),
                iso: cm.commit?.author?.date || "",
                date: shortDate(cm.commit?.author?.date),
                msg,
              });
          }
        }
        const rCount = await fetch(`https://api.github.com/repos/${login}/${slug}/commits?per_page=1`, { headers });
        if (rCount.ok) {
          const link = rCount.headers.get("link") || "";
          const m = link.match(/[?&]page=(\d+)>;\s*rel="last"/);
          commits = m ? Number(m[1]) : 1;
        }
      } catch {}
      pinMeta[p.key] = { lang: rawLang, commits, sha, date };
    }),
  );
  allCommits.sort((a, b) => b.iso.localeCompare(a.iso));
  // pick diverse recent commits (at most 2 per repo so multiple projects shine in the feed)
  const seen = {};
  const topCommits = [];
  for (const c of allCommits) {
    if ((seen[c.repo] || 0) >= 1) continue;
    seen[c.repo] = 1;
    topCommits.push(c);
    if (topCommits.length >= 5) break;
  }
  return { pinMeta, topCommits };
}

// ───────────────────────── main ─────────────────────────
const user = await get(`https://api.github.com/users/${USER}`, "json");
let avatar = "";
try {
  const buf = await get(`${user.avatar_url}${user.avatar_url.includes("?") ? "&" : "?"}s=180`, "buffer");
  avatar = `data:${buf[0] === 0xff && buf[1] === 0xd8 ? "image/jpeg" : "image/png"};base64,${buf.toString("base64")}`;
} catch (e) {
  console.warn("avatar fetch failed:", e.message);
}
const { days, total } = parseContributions(await get(`https://github.com/users/${USER}/contributions`));
if (!days.length) throw new Error("No contribution data parsed");
const { current, longest } = streaks(days);
const { langs, repos, repoMap } = await languages(USER);
const { pinMeta, topCommits } = await repoTelemetry(USER, repoMap);

const files = {
  "night-city-header.svg": header({ user, avatar }),
  "about.svg": about(),
  "stack.svg": stack(),
  "stats.svg": stats({ repos, total, current, longest, langs }),
  "pinned-header.svg": pinnedHeader(),
  "activity.svg": activity({ days, commits: topCommits }),
  "night-city.svg": contributionCity({ days, total, login: USER }),
  "footer.svg": footer(),
  "btn-portfolio.svg": button("PORTFOLIO", "◎", PAL.cyan, 0.5),
  "btn-linkedin.svg": button("LINKEDIN", "in", PAL.purple, 1.7),
  "btn-email.svg": button("EMAIL ME", "@", PAL.pink, 2.9),
  "pill-live.svg": miniPill("LIVE DEPLOY", "", PAL.green, 0.4),
  "pill-code.svg": miniPill("SOURCE CODE", "", PAL.cyan, 1.6),
};
DATA.projects.forEach((p, i) => {
  files[`project-${p.key}.svg`] = projectCard(p, i);
  files[`pin-${p.key}.svg`] = pinnedCard(p, pinMeta[p.key], i);
});

await mkdir(OUT, { recursive: true });
for (const [name, svg] of Object.entries(files)) await writeFile(`${OUT}/${name}`, svg);
console.log(`Night city: ${Object.keys(files).length} SVGs · ${days.length} days · ${total} contributions · streak ${current}/${longest} · ${repos} repos`);
