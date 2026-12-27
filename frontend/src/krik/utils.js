const EXTRA_SHORT = {
  wide: 'wd',
  noball: 'nb',
  bye: 'b',
  legbye: 'lb',
}

export function formatBallMark(b) {
  if (!b) return '·'
  if (b.wicket) return 'W'
  if (b.extra_type) return `${b.bat_runs + b.extra_runs}${EXTRA_SHORT[b.extra_type] || ''}`
  if (b.bat_runs === 0) return '•'
  return String(b.bat_runs)
}

export function getBallCategory(b) {
  if (!b) return 'dot'
  if (b.wicket) return 'wicket'
  if (b.bat_runs === 6) return 'six'
  if (b.bat_runs === 4) return 'four'
  if (b.extra_type) return 'extra'
  if (b.bat_runs === 0) return 'dot'
  return 'run'
}

export function getBallLabel(b) {
  if (!b) return ''
  if (b.wicket) return 'Wicket'
  if (b.extra_type) {
    const typeLabel = { wide: 'Wide', noball: 'No ball', bye: 'Bye', legbye: 'Leg bye' }[b.extra_type] || b.extra_type
    return `${typeLabel} · ${b.bat_runs + b.extra_runs} run${b.bat_runs + b.extra_runs === 1 ? '' : 's'}`
  }
  if (b.bat_runs === 0) return 'Dot ball'
  if (b.bat_runs === 4) return 'Boundary (Four)'
  if (b.bat_runs === 6) return 'Maximum (Six)'
  return `${b.bat_runs} run${b.bat_runs === 1 ? '' : 's'}`
}

export function getCurrentOverBalls(balls, activeInnings) {
  if (!balls.length) return []
  const target = activeInnings
    ? balls.filter((b) => b.innings === activeInnings)
    : balls
  const last = target.at(-1)
  if (!last) return []
  return target.filter((b) => b.innings === last.innings && b.over === last.over)
}

export function computeInningsStats(balls, innings) {
  const cur = innings ? balls.filter((b) => b.innings === innings) : balls
  let fours = 0
  let sixes = 0
  let dots = 0
  let extras = 0
  let wickets = 0
  let legalBalls = 0
  let runs = 0

  for (const b of cur) {
    const isLegal = b.extra_type !== 'wide' && b.extra_type !== 'noball'
    if (isLegal) legalBalls += 1
    runs += (b.bat_runs || 0) + (b.extra_runs || 0)
    extras += b.extra_runs || 0
    if (b.wicket) wickets += 1
    if (b.bat_runs === 4) fours += 1
    if (b.bat_runs === 6) sixes += 1
    if (isLegal && b.bat_runs === 0 && b.extra_runs === 0 && !b.wicket) dots += 1
  }

  return {
    totalTracked: cur.length,
    legalBalls,
    runs,
    wickets,
    fours,
    sixes,
    boundaries: fours + sixes,
    dots,
    extras,
  }
}

export function computeOverBreakdown(balls, innings) {
  const cur = innings ? balls.filter((b) => b.innings === innings) : balls
  const map = new Map()
  for (const b of cur) {
    const key = b.over
    if (!map.has(key)) {
      map.set(key, { over: key + 1, runs: 0, wickets: 0, legal: 0, balls: 0 })
    }
    const entry = map.get(key)
    entry.runs += (b.bat_runs || 0) + (b.extra_runs || 0)
    if (b.wicket) entry.wickets += 1
    if (b.extra_type !== 'wide' && b.extra_type !== 'noball') entry.legal += 1
    entry.balls += 1
  }
  return Array.from(map.values())
    .sort((a, b) => a.over - b.over)
    .slice(-12)
}

export function getInitials(name = '?') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts.at(-1)[0]).toUpperCase()
}

export function formatTimeAgo(ts) {
  if (!ts) return '—'
  const d = new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
