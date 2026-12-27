import { IconAlert, IconCheck, IconRefresh } from './Icons'
import {
  formatBallMark,
  getBallCategory,
  getBallLabel,
  getCurrentOverBalls,
  getInitials,
} from './utils'

export function StatusPill({ online }) {
  return (
    <span className={`status-pill ${online ? 'live' : 'off'}`} role="status">
      <span className={`status-dot ${online ? 'live' : 'off'}`} />
      <span>{online ? 'Live' : 'Reconnecting…'}</span>
    </span>
  )
}

export function BallChip({ ball, size = 'md' }) {
  const category = getBallCategory(ball)
  return (
    <span
      className={`ball-chip ${category} ${size === 'sm' ? 'sm' : ''}`}
      title={getBallLabel(ball)}
      aria-label={getBallLabel(ball)}
    >
      {formatBallMark(ball)}
    </span>
  )
}

export function Avatar({ name, size = 'md', neutral = false }) {
  return (
    <span className={`avatar ${size === 'sm' ? 'sm' : ''} ${neutral ? 'neutral' : ''}`} aria-hidden="true">
      {getInitials(name)}
    </span>
  )
}

export function AlertBanner({ tone = 'info', children }) {
  if (!children) return null
  const cls =
    tone === 'success' ? 'alert-success' : tone === 'error' ? 'alert-error' : 'alert-info'
  const Icon = tone === 'success' ? IconCheck : IconAlert
  return (
    <div className={`alert ${cls}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={16} style={{ flexShrink: 0, marginTop: 2 }} />
      <span>{children}</span>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, actions }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-icon">
          <Icon size={20} />
        </div>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actions && <div className="empty-actions">{actions}</div>}
    </div>
  )
}

export function LoadingState({ label = 'Loading live data…' }) {
  return (
    <div className="loading-row">
      <IconRefresh size={16} className="spin" />
      <span>{label}</span>
    </div>
  )
}

export function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <span className="stat-icon">
            <Icon size={15} />
          </span>
        )}
      </div>
      <div className="stat-value tabular">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  )
}

export function ScoreHero({ match, balls, online, actions }) {
  const s = match.score
  const overBalls = getCurrentOverBalls(balls, s.innings)
  const overRuns = overBalls.reduce((sum, b) => sum + (b.bat_runs || 0) + (b.extra_runs || 0), 0)
  const [teamA = 'Team A', teamB = 'Team B'] = match.teams || []

  return (
    <section className="score-hero" aria-label="Live match scorecard">
      <div className="score-hero-top">
        <div className="score-hero-heading">
          <div className="score-meta-row">
            <span className={`badge ${online ? 'badge-accent' : 'badge-danger'}`}>
              <span className={`status-dot ${online ? 'live' : 'off'}`} />
              {online ? 'Live' : 'Syncing'}
            </span>
            <span className="badge">Innings {s.innings}</span>
            <span className="badge mono">ID: {match.id}</span>
          </div>
          <h2 className="score-teams">
            {teamA}
            <span className="score-vs">vs</span>
            {teamB}
          </h2>
        </div>
        {actions && <div className="row">{actions}</div>}
      </div>

      <div className="score-main-row">
        <div className="score-figures">
          <div className="score-big tabular">
            {s.runs}/{s.wickets}
          </div>
          <div className="score-sub">
            <span className="score-sub-item tabular">
              <strong>{s.overs}</strong> overs
            </span>
            <span className="score-sub-item tabular">
              CRR <strong>{Number(s.run_rate).toFixed(2)}</strong>
            </span>
            <span className="score-sub-item tabular">
              <strong>{s.legal_balls}</strong> legal balls
            </span>
          </div>
        </div>

        <div className="over-strip">
          <div className="over-strip-label">
            <span>This over</span>
            <span className="tabular">{overRuns} run{overRuns === 1 ? '' : 's'}</span>
          </div>
          <div className="over-chips" aria-label="Current over deliveries">
            {overBalls.length ? (
              overBalls.map((b) => <BallChip key={b.seq} ball={b} />)
            ) : (
              <span className="text-sm muted">Waiting for delivery…</span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export function OverChart({ data }) {
  if (!data.length) {
    return (
      <div className="empty-state" style={{ padding: '28px 16px' }}>
        <p>Over breakdown will appear once deliveries arrive for this innings.</p>
      </div>
    )
  }
  const maxRuns = Math.max(12, ...data.map((d) => d.runs))
  return (
    <div className="over-chart" role="img" aria-label="Runs scored per recent over">
      {data.map((d) => {
        const pct = Math.max(6, Math.round((d.runs / maxRuns) * 100))
        return (
          <div
            key={d.over}
            className="over-bar-col"
            title={`Over ${d.over}: ${d.runs} runs${d.wickets ? `, ${d.wickets} wicket(s)` : ''}`}
          >
            <span className="over-bar-val tabular">{d.runs}</span>
            <div className="over-bar-track">
              <div
                className={`over-bar-fill ${d.wickets > 0 ? 'wicket' : ''}`}
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="over-bar-label tabular">Ov {d.over}</span>
          </div>
        )
      })}
    </div>
  )
}
