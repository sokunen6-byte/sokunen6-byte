// Shared SVG helpers, themes and the animation toolkit.

export const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif"
export const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace"

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const fmt = (n) => Number(n || 0).toLocaleString('en-US')
export const r2 = (n) => Math.round(n * 100) / 100

// Deterministic randomness so regenerated SVGs don't churn the git diff.
export function rng(seed = 7) {
  let a = seed >>> 0
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// Spider theme: web-slinger red + suit blue, with a magenta bridge for gradients.
export const THEMES = {
  dark: {
    name: 'dark', bg: '#0b1020', surface: '#121a2e', surface2: '#18223b', border: '#1f2a44', fg: '#e8edf7', muted: '#8d9ab3', faint: '#1b2440',
    red: '#ff3b5c', blue: '#3b82f6', cyan: '#22d3ee', magenta: '#c026d3', gold: '#fbbf24', web: '#c7d2fe', dot: '#2a3557',
    heat: ['#151c31', '#1e3a8a', '#3b5bdb', '#b02fc2', '#ff3b5c'], shadow: '#000000'
  },
  light: {
    name: 'light', bg: '#ffffff', surface: '#f5f7fc', surface2: '#eef2fa', border: '#e2e8f3', fg: '#0f172a', muted: '#5b6679', faint: '#edf1f7',
    red: '#e11d48', blue: '#2563eb', cyan: '#0891b2', magenta: '#a21caf', gold: '#d97706', web: '#64748b', dot: '#d5dceb',
    heat: ['#eef2f8', '#c7d7fe', '#7b97f3', '#c04fd3', '#e11d48'], shadow: '#94a3b8'
  }
}

// Base motion vocabulary every card can use.
const BASE_CSS = [
  '@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}',
  '@keyframes fade{from{opacity:0}to{opacity:1}}',
  '@keyframes pop{0%{opacity:0;transform:scale(.2)}70%{opacity:1;transform:scale(1.15)}100%{opacity:1;transform:scale(1)}}',
  '@keyframes growX{from{transform:scaleX(0)}to{transform:scaleX(1)}}',
  '@keyframes growY{from{transform:scaleY(0)}to{transform:scaleY(1)}}',
  '@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}',
  '@keyframes pulse{0%,100%{opacity:.5;transform:scale(1)}50%{opacity:1;transform:scale(1.35)}}',
  '@keyframes twinkle{0%,100%{opacity:.15}50%{opacity:.9}}',
  '@keyframes spin{to{transform:rotate(360deg)}}',
  '@keyframes sheen{0%{transform:translateX(-120px) skewX(-20deg)}60%,100%{transform:translateX(1000px) skewX(-20deg)}}',
  '@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}',
  '.up{animation:up .8s cubic-bezier(.22,1,.36,1) var(--d,0s) both}',
  '.fade{animation:fade 1s ease var(--d,0s) both}',
  '.pop{transform-box:fill-box;transform-origin:center;animation:pop .6s cubic-bezier(.34,1.56,.64,1) var(--d,0s) both}',
  '.gx{transform-box:fill-box;transform-origin:0 50%;animation:growX 1s cubic-bezier(.22,1,.36,1) var(--d,0s) both}',
  '.gy{transform-box:fill-box;transform-origin:50% 100%;animation:growY .9s cubic-bezier(.22,1,.36,1) var(--d,0s) both}',
  '.draw{stroke-dasharray:1;stroke-dashoffset:1;animation:draw var(--t,1.6s) cubic-bezier(.65,0,.35,1) var(--d,0s) forwards}',
  '.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.2s ease-in-out var(--d,0s) infinite}',
  '.tw{animation:twinkle var(--t,3s) ease-in-out var(--d,0s) infinite}',
  '.spin{transform-box:fill-box;transform-origin:center;animation:spin var(--t,12s) linear infinite}',
  '.sheen{animation:sheen var(--t,6s) ease-in-out var(--d,0s) infinite}',
  '.float{animation:float var(--t,4s) ease-in-out var(--d,0s) infinite}'
].join('')

const REDUCED = '@media (prefers-reduced-motion:reduce){*{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}' +
  // Debug only: PREVIEW_AT=<seconds> freezes every animation at that moment (for screenshots).
  (process.env.PREVIEW_AT ? `*{animation-delay:-${process.env.PREVIEW_AT}s!important;animation-play-state:paused!important}` : '')

export class Doc {
  constructor(w, h, theme, label) {
    Object.assign(this, { w, h, t: theme, label })
    this.css = new Set([BASE_CSS])
    this.defs = []
    this.n = 0
  }
  id(p = 'i') { return p + ++this.n }
  style(s) { this.css.add(s); return this }
  def(s) { this.defs.push(s); return this }
  render(body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.label)}">` +
      `<title>${esc(this.label)}</title><style>${[...this.css].join('')}${REDUCED}</style><defs>${this.defs.join('')}</defs>` +
      `<g font-family="${FONT}">${body}</g></svg>`
  }
}

// Standard animated card shell: rounded panel, gradient top edge with travelling light, title row.
export function frame(doc, { title, badge, icon = true } = {}) {
  const { w, h, t } = doc
  const g = doc.id('g'), c = doc.id('c'), s = doc.id('s')
  doc.def(`<linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${t.blue}"/><stop offset=".5" stop-color="${t.magenta}"/><stop offset="1" stop-color="${t.red}"/></linearGradient>`)
  doc.def(`<linearGradient id="${s}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`)
  doc.def(`<clipPath id="${c}"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14"/></clipPath>`)
  doc.grad = g
  let out = `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.bg}" stroke="${t.border}"/>` +
    `<g clip-path="url(#${c})"><rect width="${w}" height="3" fill="url(#${g})"/><rect class="sheen" style="--t:5s" x="0" y="0" width="90" height="3" fill="url(#${s})"/>` +
    miniWeb(doc, w, 0, 70, true) + `</g>`
  if (title) {
    const tx = icon ? 46 : 24
    if (icon) out += `<g transform="translate(24 21)"><g class="pulse" style="--d:.2s">${spiderGlyph(t, 14)}</g></g>`
    out += `<text class="up" x="${tx}" y="34" font-size="15" font-weight="700" fill="${t.fg}">${esc(title)}</text>`
    if (badge) {
      const bw = Math.round(badge.length * 6.6 + 30), bx = w - 24 - bw
      out += `<g class="up" style="--d:.15s"><rect x="${bx}" y="17" width="${bw}" height="22" rx="11" fill="${t.surface}" stroke="${t.border}"/>` +
        `<circle class="pulse" cx="${bx + 12}" cy="28" r="3" fill="${t.red}"/><text x="${bx + 21}" y="32" font-size="11" font-weight="600" fill="${t.muted}">${esc(badge)}</text></g>`
    }
    out += `<rect class="gx" style="--d:.1s" x="24" y="52" width="${w - 48}" height="1" fill="${t.faint}"/>`
  }
  return out
}

// A tiny corner spider web that draws itself (decoration for card corners).
export function miniWeb(doc, x, y, r, mirror) {
  const t = doc.t, spokes = 5, rings = [0.3, 0.55, 0.8, 1]
  const pts = (rr) => Array.from({ length: spokes }, (_, i) => { const a = (Math.PI / 2) * (i / (spokes - 1)); return [Math.cos(a) * rr, Math.sin(a) * rr] })
  let d = ''
  for (const [px, py] of pts(r)) d += `M0 0L${r2(px)} ${r2(py)}`
  for (const k of rings) {
    const p = pts(r * k)
    d += `M${r2(p[0][0])} ${r2(p[0][1])}`
    for (let i = 1; i < p.length; i++) { const mx = (p[i - 1][0] + p[i][0]) / 2 * 0.86, my = (p[i - 1][1] + p[i][1]) / 2 * 0.86; d += `Q${r2(mx)} ${r2(my)} ${r2(p[i][0])} ${r2(p[i][1])}` }
  }
  const tr = mirror ? `translate(${x} ${y}) scale(-1 1)` : `translate(${x} ${y})`
  return `<g transform="${tr}" opacity="${t.name === 'dark' ? 0.22 : 0.18}"><path class="draw" style="--t:2.4s;--d:.3s" pathLength="1" d="${d}" fill="none" stroke="${t.web}" stroke-width=".8"/></g>`
}

// Spider-mask glyph (centered at 0,0, size ~ s). Pure shapes, no external assets.
export function spiderGlyph(t, s = 16) {
  const k = s / 16
  return `<g transform="scale(${r2(k)})"><circle r="8" fill="${t.red}"/>` +
    `<path d="M-8 0H8M0-8V8M-5.7-5.7L5.7 5.7M5.7-5.7L-5.7 5.7" stroke="#000" stroke-opacity=".35" stroke-width=".6"/>` +
    `<circle r="4.5" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6"/>` +
    `<path d="M-1 -2.5C-3 -4.5-6-4-6.4-1.6-5.4.6-2.6.8-1-.6Z" fill="#fff" stroke="#000" stroke-width=".9"/>` +
    `<path d="M1 -2.5C3 -4.5 6-4 6.4-1.6 5.4.6 2.6.8 1-.6Z" fill="#fff" stroke="#000" stroke-width=".9"/></g>`
}

// A small crawling spider (legs animate). Draw centered at 0,0, facing up.
export function crawler(doc, size = 1, color) {
  const t = doc.t, col = color || t.fg
  doc.style('@keyframes legA{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}@keyframes legB{0%,100%{transform:rotate(9deg)}50%{transform:rotate(-9deg)}}' +
    '.la{transform-box:view-box;transform-origin:0 0;animation:legA .45s ease-in-out infinite}.lb{transform-box:view-box;transform-origin:0 0;animation:legB .45s ease-in-out infinite}')
  const leg = (sx, i) => {
    const y = -4 + i * 2.8, kx = sx * (7 + (i === 1 || i === 2 ? 2 : 0)), ky = y + (i - 1.5) * 3.2
    return `<path d="M0 ${r2(y * 0.4)}Q${r2(kx * 0.7)} ${r2(y - 4)} ${r2(kx)} ${r2(ky)}" fill="none" stroke="${col}" stroke-width="1.2" stroke-linecap="round"/>`
  }
  let legs = ''
  for (let i = 0; i < 4; i++) legs += `<g class="${i % 2 ? 'la' : 'lb'}">${leg(-1, i)}</g><g class="${i % 2 ? 'lb' : 'la'}">${leg(1, i)}</g>`
  return `<g transform="scale(${size})">${legs}<ellipse cy="2.6" rx="3.6" ry="4.6" fill="${t.red}"/><circle cy="-2.6" r="2.6" fill="${t.blue}"/>` +
    `<circle cx="-1" cy="-3" r=".7" fill="#fff"/><circle cx="1" cy="-3" r=".7" fill="#fff"/></g>`
}

// Odometer-style rolling number. Each digit spins up from 0 to its value.
export function roller(doc, value, { x, y, size = 24, fill, weight = 800, anchor = 'start', delay = 0, family = FONT }) {
  const str = typeof value === 'number' ? fmt(value) : String(value)
  const adv = size * 0.62, narrow = size * 0.3
  const widths = [...str].map((ch) => (/\d/.test(ch) ? adv : narrow))
  const total = widths.reduce((a, b) => a + b, 0)
  let cx = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x
  const lh = Math.round(size * 1.25)
  const clip = doc.id('rc')
  doc.def(`<clipPath id="${clip}"><rect x="${r2(cx - 2)}" y="${r2(y - size * 1.02)}" width="${r2(total + 4)}" height="${r2(size * 1.3)}"/></clipPath>`)
  let out = `<g clip-path="url(#${clip})" font-weight="${weight}" font-size="${size}" fill="${fill}" font-family="${family}">`
  let i = 0
  ;[...str].forEach((ch, k) => {
    const wch = widths[k]
    if (/\d/.test(ch)) {
      const n = +ch, steps = 10 + n, name = `roll${lh}_${steps}`
      doc.style(`@keyframes ${name}{from{transform:translateY(0)}to{transform:translateY(-${steps * lh}px)}}`)
      let spans = ''
      for (let j = 0; j <= steps; j++) spans += `<tspan x="${r2(cx + wch / 2)}" y="${y + j * lh}">${j % 10}</tspan>`
      out += `<g style="animation:${name} ${(1.4 + i * 0.12).toFixed(2)}s cubic-bezier(.16,1,.3,1) ${(delay + i * 0.06).toFixed(2)}s both"><text text-anchor="middle">${spans}</text></g>`
      i++
    } else out += `<text x="${r2(cx + wch / 2)}" y="${y}" text-anchor="middle">${esc(ch)}</text>`
    cx += wch
  })
  return out + '</g>'
}

export const ICONS = {
  commit: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 12h6M15 12h6',
  pr: 'M6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 8v8M18 16V9a3 3 0 0 0-3-3h-4M13 4l-2 2 2 2',
  merge: 'M6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 8v8M6 8c0 4 4 6 10 6',
  issue: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  fork: 'M7 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM17 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 7v2a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V7M12 12v5',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a5 5 0 0 0-4-4.9',
  repo: 'M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM4 18a2 2 0 0 1 2-2h12',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  flame: 'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  github: 'M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3.1-.4 6.4-1.5 6.4-6.9A5.4 5.4 0 0 0 20 4.8 5 5 0 0 0 19.9 1S18.7.6 16 2.5a13.4 13.4 0 0 0-7 0C6.3.6 5.1 1 5.1 1A5 5 0 0 0 5 4.8a5.4 5.4 0 0 0-1.5 3.7c0 5.4 3.3 6.5 6.4 6.9a3.4 3.4 0 0 0-.9 2.6V22',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'
}
export const icon = (k, x, y, s, c, sw = 2) => `<path transform="translate(${x} ${y}) scale(${r2(s / 24)})" d="${ICONS[k]}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`

// GitHub linguist colours for common languages.
export const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', 'C#': '#178600', PHP: '#4F5D95', HTML: '#e34c26', CSS: '#663399', SQL: '#e38c00',
  Java: '#b07219', 'C++': '#f34b7d', C: '#555555', Go: '#00ADD8', Rust: '#dea584', Dart: '#00B4AB', Kotlin: '#A97BFF', Swift: '#F05138', Vue: '#41b883',
  Shell: '#89e051', PowerShell: '#012456', SCSS: '#c6538c', Ruby: '#701516', Jupyter: '#DA5B0B', 'Jupyter Notebook': '#DA5B0B'
}
export const langColor = (name, t) => LANG_COLORS[name] || t.muted
