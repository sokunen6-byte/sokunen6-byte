// Header / decoration cards: hero, typing line, tech marquee, buttons, footer.
import { Doc, frame, esc, r2, rng, spiderGlyph, crawler, icon, MONO } from './svg.mjs'

// Radial spider web path pieces (quarter web anchored at 0,0).
function webPieces(r, spokes = 7, rings = [0.18, 0.32, 0.47, 0.62, 0.78, 0.93]) {
  const P = (rr) => Array.from({ length: spokes }, (_, i) => { const a = (Math.PI / 2) * (i / (spokes - 1)); return [Math.cos(a) * rr, Math.sin(a) * rr] })
  let sp = ''
  for (const [x, y] of P(r)) sp += `M0 0L${r2(x)} ${r2(y)}`
  const ringPaths = rings.map((k) => {
    const p = P(r * k)
    let d = `M${r2(p[0][0])} ${r2(p[0][1])}`
    for (let i = 1; i < p.length; i++) { const mx = ((p[i - 1][0] + p[i][0]) / 2) * 0.88, my = ((p[i - 1][1] + p[i][1]) / 2) * 0.88; d += `Q${r2(mx)} ${r2(my)} ${r2(p[i][0])} ${r2(p[i][1])}` }
    return { d, pts: p }
  })
  return { sp, ringPaths }
}

function bigWeb(doc, x, y, r, mirror, delay = 0) {
  const t = doc.t, { sp, ringPaths } = webPieces(r)
  let out = `<g transform="translate(${x} ${y})${mirror ? ' scale(-1 1)' : ''}" fill="none" stroke="${t.web}" stroke-linecap="round" opacity="${t.name === 'dark' ? 0.32 : 0.28}">`
  out += `<path class="draw" style="--t:1.2s;--d:${delay}s" pathLength="1" d="${sp}" stroke-width="1"/>`
  ringPaths.forEach((rp, i) => { out += `<path class="draw" style="--t:.9s;--d:${(delay + 0.5 + i * 0.18).toFixed(2)}s" pathLength="1" d="${rp.d}" stroke-width=".8"/>` })
  // Dew drops that sparkle on the threads.
  ringPaths.forEach((rp, i) => rp.pts.forEach((p, j) => {
    if ((i + j) % 3 === 0) out += `<circle class="tw" style="--t:${(2.4 + ((i * 7 + j) % 5) * 0.5).toFixed(1)}s;--d:${(2 + ((i + j) % 6) * 0.4).toFixed(1)}s" cx="${r2(p[0])}" cy="${r2(p[1])}" r="1.6" fill="${t.cyan}" stroke="none"/>`
  }))
  return out + '</g>'
}

// A spider hanging on a silk thread: drops in, then bobs and swings forever.
function hangingSpider(doc, x, len, scale = 2.4, seed = 0) {
  const t = doc.t, k = doc.id('hs')
  doc.style(`@keyframes ${k}sw{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}` +
    `@keyframes ${k}dr{from{transform:translateY(-${len + 40}px)}to{transform:translateY(0)}}` +
    `@keyframes ${k}bob{0%,100%{transform:translateY(0)}50%{transform:translateY(${Math.round(len * 0.28)}px)}}` +
    `@keyframes ${k}th{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.28)}}` +
    `@keyframes ${k}thd{from{transform:scaleY(0)}to{transform:scaleY(1)}}` +
    `.${k}sw{animation:${k}sw ${(5.5 + seed).toFixed(1)}s ease-in-out infinite}` +
    `.${k}dr{animation:${k}dr 1.6s cubic-bezier(.34,1.3,.64,1) .4s both,${k}bob 4s ease-in-out 2s infinite}` +
    `.${k}th{transform-box:view-box;transform-origin:0 0;animation:${k}thd 1.6s cubic-bezier(.34,1.3,.64,1) .4s both,${k}th 4s ease-in-out 2s infinite}`)
  return `<g transform="translate(${x} 0)"><g class="${k}sw">` +
    `<line class="${k}th" x1="0" y1="0" x2="0" y2="${len}" stroke="${t.web}" stroke-width="1" opacity=".7"/>` +
    `<g class="${k}dr"><g transform="translate(0 ${len + 8 * scale}) rotate(180)">${crawler(doc, scale)}</g></g>` +
    `</g></g>`
}

export function hero(t, cfg) {
  const W = 860, H = 260, doc = new Doc(W, H, t, `Hi, I'm ${cfg.name} — ${cfg.tagline}`)
  const R = rng(42), id = (p) => doc.id(p)
  const clip = id('hc'), dots = id('dt'), dm = id('dm'), dmg = id('dg'), a1 = id('a1'), a2 = id('a2'), tg = id('tg'), bm = id('bm'), lg = id('lg')
  doc.def(`<clipPath id="${clip}"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18"/></clipPath>` +
    `<pattern id="${dots}" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="${t.dot}"/></pattern>` +
    `<radialGradient id="${dmg}" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<mask id="${dm}"><rect width="${W}" height="${H}" fill="url(#${dmg})"/></mask>` +
    `<radialGradient id="${a1}"><stop offset="0" stop-color="${t.red}" stop-opacity="${t.name === 'dark' ? 0.35 : 0.18}"/><stop offset="1" stop-color="${t.red}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${a2}"><stop offset="0" stop-color="${t.blue}" stop-opacity="${t.name === 'dark' ? 0.38 : 0.2}"/><stop offset="1" stop-color="${t.blue}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${tg}" gradientUnits="userSpaceOnUse" x1="250" x2="610"><stop offset="0" stop-color="${t.blue}"/><stop offset=".35" stop-color="${t.magenta}"/><stop offset=".5" stop-color="${t.name === 'dark' ? '#ffffff' : t.red}"/><stop offset=".65" stop-color="${t.red}"/><stop offset="1" stop-color="${t.blue}"/>` +
    `<animateTransform attributeName="gradientTransform" type="translate" values="-360 0;360 0;-360 0" dur="7s" repeatCount="indefinite"/></linearGradient>` +
    `<linearGradient id="${bm}" x1="0" x2="1"><stop offset="0" stop-color="${t.red}" stop-opacity="0"/><stop offset=".5" stop-color="${t.red}"/><stop offset="1" stop-color="${t.blue}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="${lg}" x1="0" x2="1"><stop offset="0" stop-color="${t.blue}"/><stop offset=".5" stop-color="${t.magenta}"/><stop offset="1" stop-color="${t.red}"/></linearGradient>`)
  doc.style('@keyframes au1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(90px,25px) scale(1.15)}}' +
    '@keyframes au2{0%,100%{transform:translate(0,0) scale(1.1)}50%{transform:translate(-100px,-15px) scale(.95)}}' +
    '@keyframes beam{0%{transform:translateX(-260px)}55%,100%{transform:translateX(1000px)}}' +
    '@keyframes tin{from{opacity:0;transform:translateY(16px);letter-spacing:10px}to{opacity:1;transform:none;letter-spacing:-1px}}' +
    '@keyframes drift{from{transform:translateY(0)}to{transform:translateY(-40px)}}' +
    '.au1{transform-box:fill-box;transform-origin:center;animation:au1 11s ease-in-out infinite}.au2{transform-box:fill-box;transform-origin:center;animation:au2 13s ease-in-out infinite}' +
    '.beam{animation:beam 6s cubic-bezier(.4,0,.2,1) 1s infinite}.tin{animation:tin 1.1s cubic-bezier(.22,1,.36,1) .25s both}' +
    '.drift{animation:drift var(--t,8s) linear var(--d,0s) infinite alternate}')

  let bg = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="${t.bg}" stroke="${t.border}"/><g clip-path="url(#${clip})">` +
    `<rect width="${W}" height="${H}" fill="url(#${dots})" mask="url(#${dm})"/>` +
    `<ellipse class="au1" cx="240" cy="40" rx="300" ry="150" fill="url(#${a1})"/><ellipse class="au2" cx="640" cy="210" rx="320" ry="150" fill="url(#${a2})"/>`
  // Floating particles.
  for (let i = 0; i < 34; i++) {
    const x = r2(R() * W), y = r2(R() * H), r = r2(0.6 + R() * 1.6), c = [t.red, t.blue, t.cyan, t.fg][i % 4]
    bg += `<g class="drift" style="--t:${(6 + R() * 8).toFixed(1)}s;--d:-${(R() * 6).toFixed(1)}s"><circle class="tw" style="--t:${(2 + R() * 3).toFixed(1)}s;--d:${(R() * 3).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="${c}"/></g>`
  }
  bg += bigWeb(doc, 0, 0, 175, false, 0.1) + bigWeb(doc, W, 0, 150, true, 0.5)
  bg += hangingSpider(doc, 772, 92, 2.3)
  bg += `<rect y="${H - 2}" width="${W}" height="2" fill="${t.faint}"/><rect class="beam" y="${H - 2.5}" width="240" height="2.5" fill="url(#${bm})"/>`
  bg += `<rect width="${W}" height="3" fill="url(#${lg})"/></g>`

  // Content.
  const chip = cfg.chip.toUpperCase(), cw = Math.round(chip.length * 7 + 44), cx = W / 2 - cw / 2
  let fg = `<g class="up" style="--d:.1s"><rect x="${cx}" y="34" width="${cw}" height="26" rx="13" fill="${t.surface}" stroke="${t.border}"/>` +
    `<circle class="pulse" cx="${cx + 15}" cy="47" r="3.5" fill="${t.red}"/><text x="${cx + 27}" y="51.5" font-size="11" font-weight="700" letter-spacing="1" fill="${t.muted}">${esc(chip)}</text></g>`
  fg += `<text class="tin" x="${W / 2}" y="112" text-anchor="middle" font-size="42" font-weight="800" letter-spacing="-1"><tspan fill="${t.fg}">${esc(cfg.greeting)} </tspan><tspan fill="url(#${tg})">${esc(cfg.name)}</tspan></text>`
  fg += `<rect class="gx" style="--d:.7s" x="${W / 2 - 44}" y="128" width="88" height="4" rx="2" fill="url(#${lg})"/>`
  fg += `<text class="up" style="--d:.55s" x="${W / 2}" y="162" text-anchor="middle" font-size="15" fill="${t.muted}">${esc(cfg.tagline)}</text>`
  // Meta row.
  const items = cfg.meta.map((m) => ({ ...m, w: Math.round(m.text.length * 6.9 + 26) }))
  const gap = 18, total = items.reduce((a, m) => a + m.w, 0) + gap * (items.length - 1)
  let mx = W / 2 - total / 2
  items.forEach((m, i) => {
    fg += `<g class="up" style="--d:${(0.8 + i * 0.12).toFixed(2)}s">${icon(m.icon, mx, 191, 14, [t.red, t.blue, t.magenta][i % 3])}<text x="${mx + 20}" y="203" font-size="12.5" font-weight="600" fill="${t.fg}" opacity=".85">${esc(m.text)}</text></g>`
    mx += m.w + gap
  })
  return doc.render(bg + fg)
}

// Terminal-style typing line that cycles through phrases (SMIL, works in GitHub's <img>).
export function typing(t, phrases) {
  const W = 860, H = 54, size = 20, cw = size * 0.6, doc = new Doc(W, H, t, phrases.join(' · '))
  const g = doc.id('tg')
  doc.def(`<linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${t.blue}"/><stop offset=".5" stop-color="${t.magenta}"/><stop offset="1" stop-color="${t.red}"/></linearGradient>`)
  doc.style('@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}.blink{animation:blink 1s steps(1) infinite}')
  const TYPE = 0.07, HOLD = 1.8, DEL = 0.032, GAP = 0.35
  const slots = phrases.map((p) => p.length * TYPE + HOLD + p.length * DEL + GAP)
  const T = slots.reduce((a, b) => a + b, 0)
  const kt = (s) => +(Math.min(1, Math.max(0, s / T)).toFixed(5))
  let start = 0, body = ''
  phrases.forEach((p, i) => {
    const n = p.length, pre = cw * 2, textW = n * cw, x0 = W / 2 - (pre + textW) / 2, tx = x0 + pre
    // Build (time, chars) steps for this phrase.
    const steps = [[0, 0]]
    for (let k = 1; k <= n; k++) steps.push([start + k * TYPE, k])
    const delStart = start + n * TYPE + HOLD
    for (let k = n - 1; k >= 0; k--) steps.push([delStart + (n - k) * DEL, k])
    const uniq = []
    for (const s of steps) { const time = kt(s[0]); if (uniq.length && time <= uniq[uniq.length - 1][0]) { if (uniq.length > 1) uniq[uniq.length - 1][1] = s[1]; continue } uniq.push([time, s[1]]) }
    if (uniq[uniq.length - 1][0] < 1) uniq.push([1, 0])
    const keyTimes = uniq.map((s) => s[0]).join(';')
    const widths = uniq.map((s) => r2(s[1] * cw)).join(';')
    const curX = uniq.map((s) => r2(tx + s[1] * cw + 1)).join(';')
    const end = start + slots[i]
    const vis = [0, kt(start), kt(end - 0.001), 1].filter((v, j, a) => j === 0 || v > a[j - 1])
    const visVals = vis.map((v) => (v >= kt(start) && v < kt(end - 0.001) ? 1 : 0))
    const clip = doc.id('tc')
    doc.def(`<clipPath id="${clip}"><rect x="${r2(tx)}" y="0" width="0" height="${H}"><animate attributeName="width" values="${widths}" keyTimes="${keyTimes}" dur="${T.toFixed(2)}s" calcMode="discrete" repeatCount="indefinite"/></rect></clipPath>`)
    body += `<g opacity="${i === 0 ? 1 : 0}"><animate attributeName="opacity" values="${visVals.join(';')}" keyTimes="${vis.join(';')}" dur="${T.toFixed(2)}s" calcMode="discrete" repeatCount="indefinite"/>` +
      `<text x="${r2(x0)}" y="34" font-family="${MONO}" font-size="${size}" font-weight="700" fill="${t.red}">❯</text>` +
      `<text clip-path="url(#${clip})" x="${r2(tx)}" y="34" font-family="${MONO}" font-size="${size}" font-weight="600" fill="url(#${g})" textLength="${r2(textW)}" lengthAdjust="spacingAndGlyphs">${esc(p)}</text>` +
      `<rect class="blink" x="${r2(tx + 1)}" y="16" width="${r2(cw * 0.55)}" height="23" rx="1.5" fill="${t.red}"><animate attributeName="x" values="${curX}" keyTimes="${keyTimes}" dur="${T.toFixed(2)}s" calcMode="discrete" repeatCount="indefinite"/></rect></g>`
    start = end
  })
  return doc.render(body)
}

// Two rows of tech pills gliding in opposite directions.
export function marquee(t, stack) {
  const W = 860, H = 168, doc = new Doc(W, H, t, 'Tech stack: ' + stack.map((s) => s.name).join(', '))
  const fm = doc.id('fm'), fg = doc.id('fg')
  doc.def(`<linearGradient id="${fg}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="${fm}"><rect x="1" y="56" width="${W - 2}" height="${H - 60}" fill="url(#${fg})"/></mask>`)
  const pill = (s) => {
    const w = Math.round(s.name.length * 7.4 + 62)
    const abbr = s.abbr || s.name.slice(0, 2)
    return { w, svg: (x, y) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="34" rx="17" fill="${t.surface}" stroke="${t.border}"/>` +
      `<circle cx="19" cy="17" r="11.5" fill="${s.color}"/><text x="19" y="21" text-anchor="middle" font-size="${abbr.length > 2 ? 8 : 9.5}" font-weight="800" fill="${s.text || '#fff'}">${esc(abbr)}</text>` +
      `<text x="38" y="21.5" font-size="13" font-weight="600" fill="${t.fg}">${esc(s.name)}</text></g>` }
  }
  const half = Math.ceil(stack.length / 2)
  const rows = [stack.slice(0, half), stack.slice(half)]
  let body = frame(doc, { title: 'Tech I build with', badge: `${stack.length} tools` }) + `<g mask="url(#${fm})">`
  rows.forEach((items, ri) => {
    let seq = [...items]
    const width = () => seq.reduce((a, s) => a + pill(s).w + 12, 0)
    while (width() < W + 40) seq = seq.concat(items)
    const Wr = width(), k = doc.id('mq'), y = 66 + ri * 46
    doc.style(`@keyframes ${k}{from{transform:translateX(${ri ? -Wr : 0}px)}to{transform:translateX(${ri ? 0 : -Wr}px)}}.${k}{animation:${k} ${(Wr / 38).toFixed(1)}s linear infinite}`)
    let x = 0, row = ''
    for (const s of seq.concat(seq)) { const p = pill(s); row += p.svg(x, y); x += p.w + 12 }
    body += `<g class="fade" style="--d:${0.2 + ri * 0.2}s"><g class="${k}">${row}</g></g>`
  })
  return doc.render(body + '</g>')
}

// Animated call-to-action button (separate SVG so each can be its own link).
export function button(t, { label, iconName, accent }) {
  const W = Math.round(label.length * 8 + 74), H = 46, doc = new Doc(W, H, t, label)
  const g = doc.id('bg'), s = doc.id('bs'), c = doc.id('bc')
  const col = t[accent] || accent
  doc.def(`<linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${t.blue}"/><stop offset=".5" stop-color="${t.magenta}"/><stop offset="1" stop-color="${t.red}"/>` +
    `<animateTransform attributeName="gradientTransform" type="rotate" values="0 .5 .5;360 .5 .5" dur="4s" repeatCount="indefinite"/></linearGradient>` +
    `<linearGradient id="${s}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${t.name === 'dark' ? 0.18 : 0.5}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="${c}"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="${(H - 4) / 2}"/></clipPath>`)
  doc.style('@keyframes bsh{0%{transform:translateX(-80px) skewX(-20deg)}50%,100%{transform:translateX(' + (W + 40) + 'px) skewX(-20deg)}}.bsh{animation:bsh 3.2s ease-in-out infinite}')
  const body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${(H - 2) / 2}" fill="${t.surface}" stroke="url(#${g})" stroke-width="2"/>` +
    `<g clip-path="url(#${c})"><rect class="bsh" x="0" y="0" width="50" height="${H}" fill="url(#${s})"/></g>` +
    `<g class="float" style="--t:3s">${icon(iconName, 20, 13, 20, col)}</g>` +
    `<text x="50" y="28.5" font-size="14" font-weight="700" fill="${t.fg}">${esc(label)}</text>`
  return doc.render(body)
}

// Section divider: a web thread with a spider crawling across it.
export function divider(t, reverse = false) {
  const W = 860, H = 34, doc = new Doc(W, H, t, 'divider')
  const g = doc.id('dg')
  doc.def(`<linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${t.blue}" stop-opacity="0"/><stop offset=".2" stop-color="${t.blue}"/><stop offset=".5" stop-color="${t.magenta}"/><stop offset=".8" stop-color="${t.red}"/><stop offset="1" stop-color="${t.red}" stop-opacity="0"/></linearGradient>`)
  const a = reverse ? W - 60 : 60, b = reverse ? 60 : W - 60, fl = reverse ? '' : ' scaleX(-1)', fr = reverse ? ' scaleX(-1)' : ''
  doc.style(`@keyframes walk{0%{transform:translateX(${a}px)${fr}}48%{transform:translateX(${b}px)${fr}}50%{transform:translateX(${b}px)${fl}}98%{transform:translateX(${a}px)${fl}}100%{transform:translateX(${a}px)${fr}}}.walk{animation:walk ${reverse ? 22 : 17}s linear ${reverse ? '-7s ' : ''}infinite}`)
  const body = `<path class="draw" style="--t:1.4s" pathLength="1" d="M0 17Q${W / 4} 23 ${W / 2} 17T${W} 17" fill="none" stroke="url(#${g})" stroke-width="1.5"/>` +
    `<g class="walk"><g transform="translate(0 14) rotate(90)">${crawler(doc, 1.5)}</g></g>`
  return doc.render(body)
}

// Footer with layered sine waves and a dangling spider.
export function footer(t, cfg) {
  const W = 860, H = 170, doc = new Doc(W, H, t, cfg.footer)
  const clip = doc.id('fc')
  doc.def(`<clipPath id="${clip}"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18"/></clipPath>`)
  const wave = (amp, len, y) => { let d = `M0 ${y}`; for (let x = 0; x <= W * 2; x += len) d += `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`; return d + `V${H}H0Z` }
  const layers = [[t.blue, 10, 215, 120, 14, 0.35], [t.magenta, 8, 172, 130, 10, 0.3], [t.red, 12, 286, 140, 18, 0.4]]
  let waves = ''
  layers.forEach(([c, amp, len, y, dur, op], i) => {
    const k = doc.id('wv'), period = len * Math.floor(W / len + 1)
    doc.style(`@keyframes ${k}{from{transform:translateX(0)}to{transform:translateX(-${period}px)}}.${k}{animation:${k} ${dur}s linear infinite${i === 1 ? ' reverse' : ''}}`)
    waves += `<g class="${k}"><path d="${wave(amp, len, y)}" fill="${c}" opacity="${op}"/></g>`
  })
  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="${t.bg}" stroke="${t.border}"/><g clip-path="url(#${clip})">${waves}` +
    bigWeb(doc, 0, 0, 110, false, 0.2) + hangingSpider(doc, 90, 50, 1.8, 1) + `</g>` +
    `<text class="up" x="${W / 2}" y="62" text-anchor="middle" font-size="24" font-weight="800" fill="${t.fg}">${esc(cfg.footer)}</text>` +
    `<text class="up" style="--d:.2s" x="${W / 2}" y="90" text-anchor="middle" font-size="13.5" fill="${t.muted}">${esc(cfg.footerSub)}</text>` +
    `<g transform="translate(${W / 2} 112)"><g class="pulse">${spiderGlyph(t, 14)}</g></g>`
  return doc.render(body)
}
