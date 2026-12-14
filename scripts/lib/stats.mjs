// Data-driven cards: overview heatmap, languages, streak, stats, activity, projects.
import { Doc, frame, esc, r2, fmt, roller, icon, crawler, langColor } from './svg.mjs'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const day = (s) => new Date(s + 'T00:00:00Z')
const short = (s) => (s ? `${MONTHS[day(s).getUTCMonth()]} ${day(s).getUTCDate()}` : '')
const range = (a, b) => (a ? (a === b ? short(a) : `${short(a)} – ${short(b)}`) : 'Start one today!')
const gradDef = (doc, id, t, vertical) => doc.def(`<linearGradient id="${id}" ${vertical ? 'x1="0" y1="1" x2="0" y2="0"' : 'x1="0" x2="1"'}><stop offset="0" stop-color="${t.blue}"/><stop offset=".55" stop-color="${t.magenta}"/><stop offset="1" stop-color="${t.red}"/></linearGradient>`)

// ---------------- Contribution overview (heatmap + weekly trend + scanning spider) ----------------
export function overview(t, d) {
  const W = 860, H = 278, doc = new Doc(W, H, t, `${fmt(d.totals.contributionsLastYear)} contributions in the last year`)
  let body = frame(doc, { title: 'Contribution Overview', badge: 'Last 12 months' })
  const days = d.calendar
  if (!days.length) return doc.render(body)
  const first = day(days[0].date), fdow = first.getUTCDay()
  const cells = days.map((x) => { const i = Math.round((day(x.date) - first) / 864e5); return { ...x, col: Math.floor((i + fdow) / 7), row: day(x.date).getUTCDay() } })
  const cols = cells[cells.length - 1].col + 1
  const x0 = 214, y0 = 96, step = Math.min(11.6, (W - 24 - x0) / cols), cs = r2(step - 2.4)
  const gw = cols * step

  // KPIs (all computed across the same 12-month window).
  const active = cells.filter((c) => c.count > 0)
  const best = cells.reduce((m, c) => (c.count > (m?.count || 0) ? c : m), null)
  const kpis = [
    ['Contributions', d.totals.contributionsLastYear, ''],
    ['Active days', active.length, `${Math.round((active.length / cells.length) * 100)}% of the year`],
    ['Best day', best?.count || 0, best?.count ? short(best.date) : ''],
    ['Avg per active day', active.length ? (d.totals.contributionsLastYear / active.length).toFixed(1) : '0', '']
  ]
  kpis.forEach(([label, val, sub], i) => {
    const y = 80 + i * 47
    body += `<g class="up" style="--d:${(0.15 + i * 0.1).toFixed(2)}s"><rect x="24" y="${y - 12}" width="3" height="38" rx="1.5" fill="${[t.red, t.blue, t.magenta, t.cyan][i]}"/>` +
      `<text x="36" y="${y}" font-size="11.5" font-weight="600" fill="${t.muted}">${label}</text></g>` +
      roller(doc, val, { x: 36, y: y + 23, size: 21, fill: t.fg, delay: 0.3 + i * 0.12 })
    if (sub) body += `<text class="fade" style="--d:1.2s" x="${36 + String(typeof val === 'number' ? fmt(val) : val).length * 13 + 10}" y="${y + 22}" font-size="10.5" fill="${t.muted}">${esc(sub)}</text>`
  })
  body += `<rect class="gy" style="--d:.2s" x="196" y="66" width="1" height="${H - 86}" fill="${t.faint}"/>`

  // Month labels.
  let lastM = -1
  cells.forEach((c) => { const m = day(c.date).getUTCMonth(); if (c.row === 0 && m !== lastM && day(c.date).getUTCDate() <= 7) { lastM = m; if (c.col < cols - 2) body += `<text class="fade" style="--d:${(0.2 + c.col * 0.02).toFixed(2)}s" x="${r2(x0 + c.col * step)}" y="${y0 - 8}" font-size="10" fill="${t.muted}">${MONTHS[m]}</text>` } })

  // Cells pop in as a diagonal wave.
  for (const c of cells) {
    body += `<rect class="pop" style="--d:${(0.3 + c.col * 0.022 + c.row * 0.04).toFixed(2)}s" x="${r2(x0 + c.col * step)}" y="${r2(y0 + c.row * step)}" width="${cs}" height="${cs}" rx="2.2" fill="${t.heat[c.level]}"/>`
  }

  // Scanner beam with a spider crawling along a silk rail above the month labels.
  const sb = doc.id('sb')
  doc.def(`<linearGradient id="${sb}" x1="0" x2="1"><stop offset="0" stop-color="${t.cyan}" stop-opacity="0"/><stop offset=".7" stop-color="${t.cyan}" stop-opacity="${t.name === 'dark' ? 0.28 : 0.2}"/><stop offset="1" stop-color="${t.cyan}" stop-opacity="0"/></linearGradient>`)
  doc.style(`@keyframes scan{0%{transform:translateX(${x0 - 20}px);opacity:0}6%{opacity:1}88%{opacity:1}94%,100%{transform:translateX(${r2(x0 + gw)}px);opacity:0}}.scan{animation:scan 9s cubic-bezier(.45,.05,.55,.95) 2.6s infinite both}`)
  body += `<line class="gx" style="--d:.4s" x1="${x0}" y1="${y0 - 26}" x2="${r2(x0 + gw)}" y2="${y0 - 26}" stroke="${t.faint}"/>` +
    `<g class="scan"><rect x="-24" y="${y0 - 2}" width="30" height="${r2(7 * step + 2)}" fill="url(#${sb})"/><line x1="6" y1="${y0 - 26}" x2="6" y2="${r2(y0 + 7 * step)}" stroke="${t.cyan}" stroke-opacity=".5" stroke-dasharray="2 3"/>` +
    `<g transform="translate(6 ${y0 - 28}) rotate(90)">${crawler(doc, 0.95)}</g></g>`

  // Weekly trend area chart aligned to the columns.
  const weeks = Array(cols).fill(0)
  for (const c of cells) weeks[c.col] += c.count
  const mx = Math.max(1, ...weeks), base = 242, hgt = 42
  const pts = weeks.map((v, i) => [r2(x0 + i * step + cs / 2), r2(base - (v / mx) * hgt)])
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('')
  const ag = doc.id('ag'), lg = doc.id('lg')
  doc.def(`<linearGradient id="${ag}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.magenta}" stop-opacity=".35"/><stop offset="1" stop-color="${t.magenta}" stop-opacity="0"/></linearGradient>`)
  gradDef(doc, lg, t)
  body += `<text class="fade" style="--d:1s" x="${x0}" y="${base - hgt - 6}" font-size="10" fill="${t.muted}">Weekly activity</text>`
  body += `<path class="fade" style="--d:1.6s" d="${line}L${pts[pts.length - 1][0]} ${base}L${pts[0][0]} ${base}Z" fill="url(#${ag})"/>`
  body += `<path class="draw" style="--t:2.2s;--d:.9s" pathLength="1" d="${line}" fill="none" stroke="url(#${lg})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
  const peak = weeks.indexOf(mx)
  body += `<circle class="pop" style="--d:2.8s" cx="${pts[peak][0]}" cy="${pts[peak][1]}" r="3.5" fill="${t.red}"/><circle class="pulse" style="--d:3s" cx="${pts[peak][0]}" cy="${pts[peak][1]}" r="7" fill="none" stroke="${t.red}"/>` +
    `<text class="fade" style="--d:3s" x="${pts[peak][0] - 6}" y="${pts[peak][1] - 9}" text-anchor="end" font-size="10" font-weight="700" fill="${t.red}">peak ${mx}/wk</text>`
  // Legend.
  const lx = W - 24 - 5 * 13 - 60
  body += `<g class="fade" style="--d:1.4s"><text x="${lx}" y="${H - 14}" font-size="10" fill="${t.muted}">Less</text>` + t.heat.map((c, i) => `<rect x="${lx + 28 + i * 13}" y="${H - 23}" width="10" height="10" rx="2" fill="${c}"/>`).join('') +
    `<text x="${lx + 28 + 5 * 13 + 4}" y="${H - 14}" font-size="10" fill="${t.muted}">More</text></g>`
  return doc.render(body)
}

// ---------------- Languages (animated donut + bars) ----------------
export function languages(t, d, cfg) {
  const W = 424, H = 280, doc = new Doc(W, H, t, 'Most used languages')
  const merged = {}
  for (const l of d.languages) { const n = cfg.languageAlias[l.name] || l.name; if (!cfg.hideLanguages.includes(n)) merged[n] = (merged[n] || 0) + l.bytes }
  let list = Object.entries(merged).sort((a, b) => b[1] - a[1]).map(([name, bytes]) => ({ name, bytes }))
  const total = list.reduce((a, l) => a + l.bytes, 0) || 1
  const top = list.slice(0, 6)
  const rest = list.slice(6).reduce((a, l) => a + l.bytes, 0)
  if (rest) top.push({ name: 'Other', bytes: rest })
  let body = frame(doc, { title: 'Languages', badge: `${list.length} detected` })
  const cx = 98, cy = 166, R = 58, C = 2 * Math.PI * R
  doc.style('@keyframes slice{from{stroke-dasharray:0 1000}}')
  body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${t.faint}" stroke-width="18"/>`
  body += `<g transform="translate(${cx} ${cy})"><circle class="spin" style="--t:20s" r="${R + 15}" fill="none" stroke="${t.muted}" stroke-opacity=".35" stroke-dasharray="2 6"/></g>`
  let off = 0
  top.forEach((l, i) => {
    const len = (l.bytes / total) * C, col = l.name === 'Other' ? t.muted : langColor(l.name, t)
    body += `<circle transform="rotate(-90 ${cx} ${cy})" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${col}" stroke-width="18" stroke-dasharray="${r2(Math.max(0, len - 1.5))} ${r2(C)}" stroke-dashoffset="${r2(-off)}" style="animation:slice .9s cubic-bezier(.22,1,.36,1) ${(0.3 + i * 0.15).toFixed(2)}s both"/>`
    off += len
  })
  body += roller(doc, list.length, { x: cx, y: cy + 6, size: 26, fill: t.fg, anchor: 'middle', delay: 0.4 }) +
    `<text class="fade" style="--d:.8s" x="${cx}" y="${cy + 24}" text-anchor="middle" font-size="10.5" fill="${t.muted}">languages</text>`
  top.forEach((l, i) => {
    const y = 78 + i * 28, x = 190, bw = 210, pct = (l.bytes / total) * 100, col = l.name === 'Other' ? t.muted : langColor(l.name, t)
    body += `<g class="up" style="--d:${(0.3 + i * 0.1).toFixed(2)}s"><circle cx="${x + 4}" cy="${y - 4}" r="4" fill="${col}"/><text x="${x + 14}" y="${y}" font-size="12" font-weight="600" fill="${t.fg}">${esc(l.name)}</text>` +
      `<text x="${x + bw}" y="${y}" text-anchor="end" font-size="11.5" font-weight="700" fill="${t.muted}">${pct.toFixed(1)}%</text>` +
      `<rect x="${x}" y="${y + 6}" width="${bw}" height="4" rx="2" fill="${t.faint}"/></g>` +
      `<rect class="gx" style="--d:${(0.5 + i * 0.1).toFixed(2)}s" x="${x}" y="${y + 6}" width="${r2(Math.max(3, (bw * pct) / 100))}" height="4" rx="2" fill="${col}"/>`
  })
  return doc.render(body)
}

// ---------------- Streak (ring with orbiting comet + flickering flame) ----------------
export function streak(t, d) {
  const W = 424, H = 280, s = d.streak, doc = new Doc(W, H, t, `Current streak ${s.current} days, longest ${s.longest} days`)
  let body = frame(doc, { title: 'Streak', badge: s.current ? 'On fire' : 'Warming up' })
  const cx = W / 2, cy = 150, R = 48, C = 2 * Math.PI * R, pg = doc.id('pg'), fg = doc.id('fg')
  gradDef(doc, pg, t)
  doc.def(`<linearGradient id="${fg}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${t.red}"/><stop offset=".6" stop-color="${t.gold}"/><stop offset="1" stop-color="#fde68a"/></linearGradient>`)
  doc.style(`@keyframes ring{from{stroke-dashoffset:${r2(C)}}}@keyframes flick{0%,100%{transform:scale(1) rotate(-3deg)}25%{transform:scale(1.12,.94) rotate(2deg)}50%{transform:scale(.94,1.1) rotate(-1deg)}75%{transform:scale(1.06) rotate(3deg)}}` +
    '.flick{transform-box:fill-box;transform-origin:50% 100%;animation:flick 1.1s ease-in-out infinite}')
  const prog = s.longest ? Math.min(1, s.current / s.longest) : 0
  body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${t.faint}" stroke-width="8"/>`
  body += `<circle transform="rotate(-90 ${cx} ${cy})" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="url(#${pg})" stroke-width="8" stroke-linecap="round" stroke-dasharray="${r2(C)}" stroke-dashoffset="${r2(C * (1 - Math.max(prog, 0.04)))}" style="animation:ring 1.6s cubic-bezier(.22,1,.36,1) .4s both"/>`
  body += `<g transform="translate(${cx} ${cy})"><g class="spin" style="--t:6s"><circle cx="0" cy="${-R - 14}" r="3" fill="${t.cyan}"/><circle cx="0" cy="${-R - 14}" r="6" fill="${t.cyan}" opacity=".25"/></g>` +
    `<circle class="spin" style="--t:30s" r="${R + 14}" fill="none" stroke="${t.muted}" stroke-opacity=".3" stroke-dasharray="1 5"/></g>`
  body += `<g transform="translate(${cx - 11} ${cy - R - 24})"><g class="flick"><path transform="scale(.92)" d="${'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z'}" fill="url(#${fg})"/></g></g>`
  body += roller(doc, s.current, { x: cx, y: cy + 11, size: 32, fill: t.fg, anchor: 'middle', delay: 0.5 })
  body += `<text class="up" style="--d:.6s" x="${cx}" y="${cy + R + 34}" text-anchor="middle" font-size="13" font-weight="700" fill="${t.red}">Current streak</text>` +
    `<text class="fade" style="--d:.9s" x="${cx}" y="${cy + R + 52}" text-anchor="middle" font-size="10.5" fill="${t.muted}">${esc(range(s.currentStart, s.currentEnd))}</text>`
  const side = (x, val, label, sub, dl) => roller(doc, val, { x, y: cy + 6, size: 24, fill: t.fg, anchor: 'middle', delay: dl }) +
    `<text class="up" style="--d:${dl + 0.2}s" x="${x}" y="${cy + 34}" text-anchor="middle" font-size="12" font-weight="600" fill="${t.fg}" opacity=".85">${label}</text>` +
    `<text class="fade" style="--d:${dl + 0.5}s" x="${x}" y="${cy + 52}" text-anchor="middle" font-size="10.5" fill="${t.muted}">${esc(sub)}</text>`
  const since = d.user.createdAt.slice(0, 10)
  body += side(70, d.totals.contributionsAll, 'Total contributions', `${short(since)}, ${since.slice(0, 4)} – Now`, 0.3)
  body += side(W - 70, s.longest, 'Longest streak', range(s.longestStart, s.longestEnd), 0.4)
  body += `<rect class="gy" style="--d:.3s" x="140" y="90" width="1" height="130" fill="${t.faint}"/><rect class="gy" style="--d:.4s" x="${W - 140}" y="90" width="1" height="130" fill="${t.faint}"/>`
  return doc.render(body)
}

// ---------------- GitHub stats + rank ring ----------------
export function stats(t, d) {
  const W = 424, H = 280, T = d.totals, doc = new Doc(W, H, t, 'GitHub stats')
  const L = (n) => Math.log10(1 + (n || 0))
  const score = L(T.commitsAll) * 2 + L(T.prs) * 2.4 + L(T.stars) * 2.2 + L(d.user.followers) * 1.6 + L(T.contributionsLastYear) * 1.4
  const pct = Math.min(0.97, Math.max(0.2, score / 18))
  const grade = pct >= 0.9 ? 'S' : pct >= 0.8 ? 'A+' : pct >= 0.7 ? 'A' : pct >= 0.6 ? 'A-' : pct >= 0.5 ? 'B+' : pct >= 0.4 ? 'B' : 'C+'
  let body = frame(doc, { title: 'GitHub Stats', badge: 'All time' })
  const rows = [
    ['commit', 'Total commits', T.commitsAll, t.red],
    ['pr', 'Pull requests', T.prs, t.blue],
    ['merge', 'Merged PRs', T.prsMerged, t.magenta],
    ['star', 'Stars earned', T.stars, t.gold],
    ['users', 'Followers', d.user.followers, t.cyan],
    ['repo', 'Public repos', d.user.publicRepos, t.red]
  ]
  rows.forEach(([ic, label, val, col], i) => {
    const y = 84 + i * 31
    body += `<g class="up" style="--d:${(0.2 + i * 0.08).toFixed(2)}s">${icon(ic, 24, y - 13, 16, col)}<text x="50" y="${y}" font-size="12.5" font-weight="600" fill="${t.fg}" opacity=".88">${label}</text></g>` +
      roller(doc, val, { x: 252, y: y + 1, size: 15, fill: t.fg, anchor: 'end', weight: 800, delay: 0.3 + i * 0.08 })
    if (i < rows.length - 1) body += `<rect class="gx" style="--d:${(0.3 + i * 0.08).toFixed(2)}s" x="24" y="${y + 11}" width="228" height="1" fill="${t.faint}"/>`
  })
  const cx = 340, cy = 160, R = 46, C = 2 * Math.PI * R, rg = doc.id('rg')
  gradDef(doc, rg, t)
  doc.style(`@keyframes rk{from{stroke-dashoffset:${r2(C)}}}`)
  body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${t.surface}" stroke="${t.faint}" stroke-width="7"/>` +
    `<circle transform="rotate(-90 ${cx} ${cy})" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="url(#${rg})" stroke-width="7" stroke-linecap="round" stroke-dasharray="${r2(C)}" stroke-dashoffset="${r2(C * (1 - pct))}" style="animation:rk 1.8s cubic-bezier(.22,1,.36,1) .5s both"/>` +
    `<g transform="translate(${cx} ${cy})"><circle class="spin" style="--t:16s" r="${R + 13}" fill="none" stroke="${t.blue}" stroke-opacity=".5" stroke-dasharray="3 9"/>` +
    `<g class="spin" style="--t:4.5s"><circle cx="${R + 13}" cy="0" r="3" fill="${t.red}"/></g></g>` +
    `<text class="pop" style="--d:1.2s" x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="32" font-weight="900" fill="${t.fg}">${grade}</text>` +
    `<text class="up" style="--d:1s" x="${cx}" y="${cy + R + 34}" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="1.5" fill="${t.muted}">RANK · TOP ${Math.max(1, Math.round((1 - pct) * 100))}%</text>`
  return doc.render(body)
}

// ---------------- This year's monthly activity ----------------
export function activity(t, d) {
  const W = 424, H = 280, m = d.totals.monthly, doc = new Doc(W, H, t, `${d.year} monthly activity`)
  let body = frame(doc, { title: `${d.year} Activity`, badge: `${fmt(d.totals.contributionsYear)} total` })
  const x0 = 34, x1 = W - 22, top = 84, base = 236, step = (x1 - x0) / 12, bw = Math.min(20, step - 9)
  const mx = Math.max(1, ...m), curM = +d.today.slice(5, 7) - 1, bg = doc.id('bg'), lg = doc.id('lg')
  gradDef(doc, bg, t, true); gradDef(doc, lg, t)
  for (let i = 0; i <= 3; i++) {
    const y = r2(base - ((base - top) * i) / 3)
    body += `<line class="fade" style="--d:${0.1 * i}s" x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${t.faint}" stroke-dasharray="${i ? '3 4' : '0'}"/>` +
      `<text class="fade" x="${x0 - 6}" y="${y + 3}" text-anchor="end" font-size="9" fill="${t.muted}">${Math.round((mx * i) / 3)}</text>`
  }
  const pts = []
  m.forEach((v, i) => {
    const cx = x0 + step * i + step / 2, h = (v / mx) * (base - top), y = base - h, future = i > curM
    pts.push([r2(cx), r2(y)])
    if (h > 0) body += `<rect class="gy" style="--d:${(0.3 + i * 0.07).toFixed(2)}s" x="${r2(cx - bw / 2)}" y="${r2(y)}" width="${r2(bw)}" height="${r2(h)}" rx="4" fill="${i === curM ? `url(#${bg})` : t.blue}" opacity="${i === curM ? 1 : 0.55}"/>`
    if (v > 0) body += `<text class="up" style="--d:${(0.9 + i * 0.07).toFixed(2)}s" x="${r2(cx)}" y="${r2(y - 6)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${i === curM ? t.red : t.muted}">${v}</text>`
    body += `<text class="fade" x="${r2(cx)}" y="${base + 16}" text-anchor="middle" font-size="9.5" font-weight="${i === curM ? 800 : 500}" fill="${i === curM ? t.fg : t.muted}" opacity="${future ? 0.45 : 1}">${MONTHS[i][0]}</text>`
  })
  const upto = pts.slice(0, curM + 1)
  if (upto.length > 1) body += `<path class="draw" style="--t:2s;--d:1.1s" pathLength="1" d="${upto.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('')}" fill="none" stroke="url(#${lg})" stroke-width="1.6" stroke-dasharray="1" opacity=".9"/>`
  const cp = pts[curM]
  body += `<circle class="pulse" style="--d:2.4s" cx="${cp[0]}" cy="${cp[1]}" r="5" fill="${t.red}"/>`
  return doc.render(body)
}

// ---------------- Project card (running light border) ----------------
export function project(t, repo, today) {
  const W = 424, H = 150, doc = new Doc(W, H, t, `${repo.name}: ${repo.description}`)
  const bg = doc.id('bg')
  gradDef(doc, bg, t)
  doc.style('@keyframes run{from{stroke-dashoffset:0}to{stroke-dashoffset:-1}}.run{stroke-dasharray:.18 .82;animation:run 5s linear infinite}')
  let body = frame(doc, {})
  body += `<rect class="run" x="1" y="1" width="${W - 2}" height="${H - 2}" rx="13.5" pathLength="1" fill="none" stroke="url(#${bg})" stroke-width="2"/>`
  const name = repo.name.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  body += `<g class="up">${icon('repo', 24, 22, 18, t.red)}<text x="50" y="37" font-size="16" font-weight="800" fill="${t.fg}">${esc(name.length > 34 ? name.slice(0, 33) + '…' : name)}</text></g>`
  body += `<g class="float" style="--t:2.6s">${icon('code', W - 44, 22, 18, t.blue)}</g>`
  // Wrap description into two lines.
  const words = (repo.description || 'No description yet.').split(/\s+/), lines = ['']
  for (const w of words) { if ((lines[lines.length - 1] + ' ' + w).trim().length > 54) { if (lines.length === 2) { lines[1] = lines[1].replace(/\s*\S*$/, '') + '…'; break } lines.push('') } lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim() }
  lines.forEach((l, i) => { body += `<text class="up" style="--d:${0.15 + i * 0.08}s" x="24" y="${68 + i * 19}" font-size="12.5" fill="${t.muted}">${esc(l)}</text>` })
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(repo.pushedAt.slice(0, 10))) / 864e5))
  const ago = days === 0 ? 'today' : days === 1 ? 'yesterday' : days < 30 ? `${days}d ago` : `${Math.round(days / 30)}mo ago`
  const lc = langColor(repo.language, t)
  let fx = 24
  body += `<rect class="gx" style="--d:.3s" x="24" y="${H - 42}" width="${W - 48}" height="1" fill="${t.faint}"/><g class="up" style="--d:.35s">`
  if (repo.language) { body += `<circle class="pulse" cx="${fx + 5}" cy="${H - 22}" r="5" fill="${lc}"/><text x="${fx + 15}" y="${H - 18}" font-size="12" font-weight="600" fill="${t.fg}">${esc(repo.language)}</text>`; fx += repo.language.length * 7.4 + 32 }
  body += icon('star', fx, H - 30, 14, t.gold) + `<text x="${fx + 19}" y="${H - 18}" font-size="12" fill="${t.muted}">${fmt(repo.stars)}</text>`; fx += 48
  body += icon('fork', fx, H - 30, 14, t.muted) + `<text x="${fx + 19}" y="${H - 18}" font-size="12" fill="${t.muted}">${fmt(repo.forks)}</text>`
  const upd = `Updated ${ago}`, ux = W - 24 - Math.round(upd.length * 6.3) - 18
  body += icon('clock', ux, H - 30, 14, t.muted) + `<text x="${W - 24}" y="${H - 18}" text-anchor="end" font-size="11.5" fill="${t.muted}">${esc(upd)}</text></g>`
  return doc.render(body)
}
