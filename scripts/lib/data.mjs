// Data layer: pulls everything the cards need from GitHub.
// Works WITHOUT a token (public REST + public contribution calendar),
// and gets richer/faster with one (GITHUB_TOKEN or PROFILE_TOKEN -> GraphQL).

const TOKEN = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN || ''
const UA = { 'User-Agent': 'profile-readme-generator' }

async function rest(path) {
  const headers = { ...UA, Accept: 'application/vnd.github+json' }
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`
  const res = await fetch(`https://api.github.com${path}`, { headers })
  if (!res.ok) throw new Error(`REST ${path} -> ${res.status}`)
  return res.json()
}

async function graphql(query, variables) {
  if (!TOKEN) throw new Error('no token')
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...UA, Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  })
  const json = await res.json()
  if (!res.ok || json.errors) throw new Error('GraphQL: ' + JSON.stringify(json.errors || res.status))
  return json.data
}

const safe = async (fn, fallback) => { try { return await fn() } catch (e) { console.warn('  ! ' + e.message); return fallback } }

// ---------- Contribution calendar ----------
async function calendarViaGraphQL(login, from, to) {
  const q = `query($login:String!,$from:DateTime,$to:DateTime){user(login:$login){contributionsCollection(from:$from,to:$to){
    totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions restrictedContributionsCount
    contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`
  const d = await graphql(q, { login, from: from ? from + 'T00:00:00Z' : null, to: to ? to + 'T23:59:59Z' : null })
  const c = d.user.contributionsCollection
  const LV = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 }
  const days = c.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((x) => ({ date: x.date, count: x.contributionCount, level: LV[x.contributionLevel] ?? 0 })))
  return { days, commits: c.totalCommitContributions, prs: c.totalPullRequestContributions, issues: c.totalIssueContributions, reviews: c.totalPullRequestReviewContributions }
}

async function calendarViaHTML(login, from, to) {
  const url = `https://github.com/users/${login}/contributions` + (from ? `?from=${from}&to=${to}` : '')
  const html = await (await fetch(url, { headers: UA })).text()
  const counts = {}
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = /^(\d[\d,]*) contribution/.exec(m[2].trim())
    counts[m[1]] = n ? +n[1].replace(/,/g, '') : 0
  }
  const days = []
  for (const m of html.matchAll(/<td[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const tag = m[0]
    const date = /data-date="([^"]+)"/.exec(tag)?.[1]
    const id = /id="([^"]+)"/.exec(tag)?.[1]
    const level = +(/data-level="(\d)"/.exec(tag)?.[1] || 0)
    if (date) days.push({ date, level, count: counts[id] ?? (level ? 1 : 0) })
  }
  days.sort((a, b) => a.date.localeCompare(b.date))
  return { days }
}

async function calendar(login, from, to) {
  const viaApi = TOKEN ? await safe(() => calendarViaGraphQL(login, from, to), null) : null
  return viaApi || calendarViaHTML(login, from, to)
}

// ---------- Streaks ----------
function streaks(days, today) {
  const byDate = new Map(days.map((d) => [d.date, d.count]))
  const sorted = [...byDate.keys()].sort()
  let longest = 0, run = 0, longestStart = null, longestEnd = null, runStart = null, prev = null
  for (const date of sorted) {
    if (date > today) break
    const c = byDate.get(date)
    const contiguous = prev && (Date.parse(date) - Date.parse(prev)) === 864e5
    if (c > 0) {
      if (run && contiguous) run++
      else { run = 1; runStart = date }
      if (run > longest) { longest = run; longestStart = runStart; longestEnd = date }
    } else run = 0
    prev = date
  }
  // Current streak: count back from today (today may still be 0 -> start yesterday).
  let cur = 0, d = new Date(today + 'T00:00:00Z')
  if (!(byDate.get(today) > 0)) d.setUTCDate(d.getUTCDate() - 1)
  let curEnd = d.toISOString().slice(0, 10), curStart = curEnd
  while (byDate.get(d.toISOString().slice(0, 10)) > 0) { curStart = d.toISOString().slice(0, 10); cur++; d.setUTCDate(d.getUTCDate() - 1) }
  return { current: cur, currentStart: cur ? curStart : null, currentEnd: cur ? curEnd : null, longest, longestStart, longestEnd }
}

// ---------- Main entry ----------
export async function collect(login) {
  console.log(`Collecting data for @${login} (${TOKEN ? 'token' : 'no token'})`)
  const user = await rest(`/users/${login}`)
  const repos = (await safe(() => rest(`/users/${login}/repos?per_page=100&type=owner&sort=pushed`), [])).filter((r) => !r.fork)

  // Languages (bytes) across owned, non-fork repos.
  const langBytes = {}
  await Promise.all(repos.map(async (r) => {
    const l = await safe(() => rest(`/repos/${r.full_name}/languages`), {})
    for (const [k, v] of Object.entries(l)) langBytes[k] = (langBytes[k] || 0) + v
  }))

  const today = new Date().toISOString().slice(0, 10)
  const year = +today.slice(0, 4)
  const startYear = +user.created_at.slice(0, 4)

  // Rolling last-year calendar (what GitHub shows) + every calendar year for all-time totals.
  const lastYear = await calendar(login, null, null).catch(() => ({ days: [] }))
  if (lastYear.days.length === 0) {
    const from = new Date(Date.now() - 364 * 864e5).toISOString().slice(0, 10)
    Object.assign(lastYear, await safe(() => calendar(login, from, today), { days: [] }))
  }
  const allDays = new Map()
  let yearStats = null
  for (let y = startYear; y <= year; y++) {
    const cal = await safe(() => calendar(login, `${y}-01-01`, `${y}-12-31`), { days: [] })
    for (const d of cal.days) if (d.date <= today) allDays.set(d.date, d)
    if (y === year) yearStats = cal
  }
  for (const d of lastYear.days) if (!allDays.has(d.date)) allDays.set(d.date, d)
  const all = [...allDays.values()].sort((a, b) => a.date.localeCompare(b.date))

  const thisYearDays = all.filter((d) => d.date.startsWith(String(year)))
  const sum = (arr) => arr.reduce((a, d) => a + d.count, 0)

  const search = (q) => safe(async () => (await rest(`/search/issues?q=${encodeURIComponent(q)}&per_page=1`)).total_count, 0)
  const [prs, prsMerged, issues, commitsAll] = await Promise.all([
    search(`author:${login} type:pr`),
    search(`author:${login} type:pr is:merged`),
    search(`author:${login} type:issue`),
    safe(async () => (await rest(`/search/commits?q=${encodeURIComponent('author:' + login)}&per_page=1`)).total_count, 0)
  ])

  const best = thisYearDays.reduce((m, d) => (d.count > (m?.count || 0) ? d : m), null)
  const monthly = Array.from({ length: 12 }, (_, i) => sum(thisYearDays.filter((d) => +d.date.slice(5, 7) === i + 1)))

  return {
    login,
    today,
    year,
    user: { name: user.name || login, bio: user.bio || '', location: user.location || '', blog: user.blog || '', followers: user.followers, following: user.following, publicRepos: user.public_repos, avatar: user.avatar_url, createdAt: user.created_at },
    repos: repos.map((r) => ({ name: r.name, full: r.full_name, description: r.description || '', language: r.language, stars: r.stargazers_count, forks: r.forks_count, pushedAt: r.pushed_at, homepage: r.homepage, url: r.html_url, topics: r.topics || [] })),
    languages: Object.entries(langBytes).sort((a, b) => b[1] - a[1]).map(([name, bytes]) => ({ name, bytes })),
    calendar: lastYear.days,
    streak: streaks(all, today),
    totals: {
      contributionsAll: sum(all),
      contributionsYear: sum(thisYearDays),
      contributionsLastYear: sum(lastYear.days),
      activeDaysYear: thisYearDays.filter((d) => d.count > 0).length,
      bestDay: best ? { date: best.date, count: best.count } : null,
      monthly,
      commitsYear: yearStats?.commits ?? null,
      commitsAll,
      prs,
      prsMerged,
      issues,
      stars: repos.reduce((a, r) => a + r.stargazers_count, 0),
      forks: repos.reduce((a, r) => a + r.forks_count, 0)
    }
  }
}
