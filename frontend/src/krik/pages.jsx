import { useEffect, useMemo, useRef, useState } from 'react'
import { api, useLoad } from './api'
import {
  AlertBanner,
  Avatar,
  BallChip,
  EmptyState,
  LoadingState,
  OverChart,
  ScoreHero,
  StatCard,
} from './components'
import {
  BrandMark,
  IconActivity,
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconMessage,
  IconPlus,
  IconRefresh,
  IconSend,
  IconShield,
  IconSparkles,
  IconTarget,
  IconTrophy,
} from './Icons'
import {
  computeInningsStats,
  computeOverBreakdown,
  formatTimeAgo,
  getBallCategory,
  getBallLabel,
} from './utils'

function useSend() {
  const [status, setStatus] = useState({ tone: '', text: '', busy: false })
  const send = async (fn, successMsg = '') => {
    setStatus({ tone: 'info', text: '', busy: true })
    try {
      await fn()
      setStatus({ tone: successMsg ? 'success' : '', text: successMsg, busy: false })
      return true
    } catch (e) {
      setStatus({ tone: 'error', text: e.message, busy: false })
      return false
    }
  }
  const clear = () => setStatus({ tone: '', text: '', busy: false })
  return [status, send, clear]
}

const MATCH_PROMPT_CHIPS = [
  'What is the score?',
  'How many wickets have fallen?',
  'What is the run rate?',
  'How many fours hit?',
  'How many sixes hit?',
  'How many extras?',
  'Recent balls?',
  'Which teams are playing?',
]

const BUCKETS = [
  { id: '0-5', label: '0–5 runs', desc: 'Quiet / tight bowling over' },
  { id: '6-10', label: '6–10 runs', desc: 'Balanced run-a-ball over' },
  { id: '11+', label: '11+ runs', desc: 'Big attacking over' },
]

function MatchStateCard({ matches }) {
  if (matches.loading) {
    return (
      <div className="card">
        <LoadingState label="Connecting to live match feed…" />
      </div>
    )
  }
  if (matches.error) {
    return (
      <div className="card">
        <EmptyState
          icon={IconActivity}
          title="Unable to load live match"
          description={matches.error}
          actions={
            <button type="button" className="btn btn-secondary" onClick={() => matches.refresh()}>
              <IconRefresh size={15} />
              Retry
            </button>
          }
        />
      </div>
    )
  }
  return (
    <div className="card">
      <EmptyState
        icon={IconCalendar}
        title="No live match right now"
        description="Check back soon or ask an administrator to start a simulation."
      />
    </div>
  )
}

function CommentaryList({ balls, notes, emptyText = 'Waiting for the first delivery…', limit = 30 }) {
  if (!balls.length) {
    return <EmptyState icon={IconActivity} title="No deliveries yet" description={emptyText} />
  }
  return (
    <ul className="feed-list">
      {balls
        .slice(-limit)
        .reverse()
        .map((b) => {
          const cat = getBallCategory(b)
          return (
            <li key={b.seq} className="feed-item">
              <BallChip ball={b} size="sm" />
              <div className="feed-content">
                <div className="feed-meta">
                  <span className="feed-over tabular">
                    Inn {b.innings} · Over {b.over + 1}
                  </span>
                  {cat === 'wicket' && <span className="badge badge-danger">Wicket</span>}
                  {cat === 'four' && <span className="badge badge-accent">Four</span>}
                  {cat === 'six' && <span className="badge badge-six">Six</span>}
                  {cat === 'extra' && <span className="badge badge-warn">Extra</span>}
                </div>
                <p className="feed-text">
                  {notes[b.seq] || `${getBallLabel(b)} — Innings ${b.innings}, over ${b.over + 1}`}
                </p>
              </div>
            </li>
          )
        })}
    </ul>
  )
}

export function HomeView({ match, matches, balls, notes, online }) {
  const innings = match?.score?.innings
  const stats = useMemo(() => computeInningsStats(balls, innings), [balls, innings])

  return (
    <div className="stack-lg">
      {match ? (
        <ScoreHero
          match={match}
          balls={balls}
          online={online}
          actions={
            <>
              <a href="#match" className="btn btn-primary">
                Open match centre
                <IconArrowRight size={15} />
              </a>
              <a href="#predict" className="btn btn-secondary">
                <IconTarget size={15} />
                Predict over
              </a>
            </>
          }
        />
      ) : (
        <MatchStateCard matches={matches} />
      )}

      {match && (
        <section className="grid-stats" aria-label="Innings key metrics">
          <StatCard
            label="Current run rate"
            value={Number(match.score.run_rate).toFixed(2)}
            hint={`Innings ${match.score.innings} · ${match.score.overs} overs`}
            icon={IconActivity}
          />
          <StatCard
            label="Wickets fallen"
            value={`${match.score.wickets}/10`}
            hint={`${10 - match.score.wickets} wickets remaining`}
            icon={IconShield}
          />
          <StatCard
            label="Boundaries (recent window)"
            value={stats.boundaries}
            hint={`${stats.fours} fours · ${stats.sixes} sixes`}
            icon={IconSparkles}
          />
          <StatCard
            label="Extras (recent window)"
            value={stats.extras}
            hint={`${stats.dots} dot balls tracked`}
            icon={IconTarget}
          />
        </section>
      )}

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent deliveries</h2>
              <p className="card-desc">Live ball-by-ball updates streamed over WebSocket</p>
            </div>
            <a href="#match" className="btn btn-ghost btn-sm">
              View all
              <IconArrowRight size={14} />
            </a>
          </div>
          <CommentaryList balls={balls} notes={notes} limit={6} />
        </section>

        <div className="stack-lg">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Explore KrikBuzz</h2>
                <p className="card-desc">Jump directly to live tools and community features</p>
              </div>
            </div>
            <div className="card-body">
              <div className="action-list">
                <a href="#predict" className="action-tile">
                  <span className="action-icon"><IconTarget size={17} /></span>
                  <span className="action-copy">
                    <strong>Predict next over</strong>
                    <span>Pick 0–5, 6–10, or 11+ runs for up to 10 pts</span>
                  </span>
                  <IconArrowRight size={15} className="action-arrow" />
                </a>
                <a href="#leaderboard" className="action-tile">
                  <span className="action-icon"><IconTrophy size={17} /></span>
                  <span className="action-copy">
                    <strong>Live leaderboard</strong>
                    <span>Track top-ranked fans in real time</span>
                  </span>
                  <IconArrowRight size={15} className="action-arrow" />
                </a>
                <a href="#chat" className="action-tile">
                  <span className="action-icon"><IconMessage size={17} /></span>
                  <span className="action-copy">
                    <strong>Fan chat</strong>
                    <span>Join the live moderated discussion</span>
                  </span>
                  <IconArrowRight size={15} className="action-arrow" />
                </a>
                <a href="#ask" className="action-tile">
                  <span className="action-icon"><IconSparkles size={17} /></span>
                  <span className="action-copy">
                    <strong>Ask the match</strong>
                    <span>Query live score, wickets, extras, and teams</span>
                  </span>
                  <IconArrowRight size={15} className="action-arrow" />
                </a>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Upcoming fixtures</h2>
              <span className="badge">Schedule</span>
            </div>
            <EmptyState
              icon={IconCalendar}
              title="No upcoming matches"
              description="No upcoming matches are scheduled right now."
            />
          </section>
        </div>
      </div>
    </div>
  )
}

export function MatchView({ match, matches, balls, notes, online }) {
  const [filter, setFilter] = useState('all')
  const innings = match?.score?.innings

  const inningsStats = useMemo(() => computeInningsStats(balls, innings), [balls, innings])
  const overData = useMemo(() => computeOverBreakdown(balls, innings), [balls, innings])

  const filteredBalls = useMemo(() => {
    if (filter === 'all') return balls
    return balls.filter((b) => {
      const cat = getBallCategory(b)
      if (filter === 'boundaries') return cat === 'four' || cat === 'six'
      if (filter === 'wickets') return cat === 'wicket'
      if (filter === 'extras') return cat === 'extra'
      return true
    })
  }, [balls, filter])

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'boundaries', label: '4s & 6s' },
    { id: 'wickets', label: 'Wickets' },
    { id: 'extras', label: 'Extras' },
  ]

  return (
    <div className="stack-lg">
      {match ? <ScoreHero match={match} balls={balls} online={online} /> : <MatchStateCard matches={matches} />}

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Ball-by-ball commentary</h2>
              <p className="card-desc">
                Showing {Math.min(filteredBalls.length, 40)} of {filteredBalls.length} matching deliveries
              </p>
            </div>
            <div className="filter-tabs" role="tablist" aria-label="Filter commentary">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  className={`filter-tab ${filter === f.id ? 'active' : ''}`}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <CommentaryList
            balls={filteredBalls}
            notes={notes}
            limit={40}
            emptyText={filter === 'all' ? 'Waiting for the first ball.' : 'No deliveries match this filter yet.'}
          />
        </section>

        <div className="stack-lg">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Runs per over</h2>
                <p className="card-desc">Recent overs in innings {innings || 1} (striped bars indicate wicket overs)</p>
              </div>
            </div>
            <div className="card-body">
              <OverChart data={overData} />
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Innings snapshot</h2>
                <p className="card-desc">Computed from the latest {inningsStats.totalTracked} tracked balls</p>
              </div>
            </div>
            <div className="card-body">
              <div className="kv-grid">
                <div className="kv-item">
                  <span>Fours</span>
                  <strong className="tabular">{inningsStats.fours}</strong>
                </div>
                <div className="kv-item">
                  <span>Sixes</span>
                  <strong className="tabular">{inningsStats.sixes}</strong>
                </div>
                <div className="kv-item">
                  <span>Dots</span>
                  <strong className="tabular">{inningsStats.dots}</strong>
                </div>
                <div className="kv-item">
                  <span>Extras</span>
                  <strong className="tabular">{inningsStats.extras}</strong>
                </div>
                <div className="kv-item">
                  <span>Wickets</span>
                  <strong className="tabular">{inningsStats.wickets}</strong>
                </div>
                <div className="kv-item">
                  <span>Legal balls</span>
                  <strong className="tabular">{inningsStats.legalBalls}</strong>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export function PredictView({ user, match, balls, history, onAddHistory }) {
  const [selected, setSelected] = useState('6-10')
  const [status, send] = useSend()

  const last = balls.at(-1)
  let innings = last?.innings || 1
  let over = last ? last.over + 1 : 0
  if (over > 19) {
    innings += 1
    over = 0
  }

  const isFan = user?.user?.role === 'fan'

  const handleSubmit = () => {
    send(async () => {
      await api('/api/matches/demo/predictions', { innings, over, bucket: selected }, user.token)
      onAddHistory({ id: Date.now(), innings, over: over + 1, bucket: selected, at: Date.now() })
    }, `Prediction saved: ${selected} runs for Over ${over + 1}, Innings ${innings}.`)
  }

  return (
    <div className="grid-2">
      <div className="stack-lg">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Predict Over {over + 1}, Innings {innings}
              </h2>
              <p className="card-desc">Lock in your run range before the first ball of the over is bowled</p>
            </div>
            <span className="badge badge-accent tabular">
              Target · Ov {over + 1}
            </span>
          </div>

          <div className="card-body stack-md">
            {!user ? (
              <EmptyState
                icon={IconTarget}
                title="Sign in as a fan to predict"
                description="Create a free fan account or log in to submit predictions and climb the leaderboard."
                actions={
                  <>
                    <a href="#login" className="btn btn-secondary">Log in</a>
                    <a href="#signup" className="btn btn-primary">Sign up as a fan</a>
                  </>
                }
              />
            ) : !isFan ? (
              <AlertBanner tone="info">
                Predictions are restricted to fan accounts. You are currently signed in as an admin.
              </AlertBanner>
            ) : (
              <>
                <div className="bucket-grid" role="radiogroup" aria-label="Run prediction range">
                  {BUCKETS.map((b) => {
                    const active = selected === b.id
                    return (
                      <button
                        key={b.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`bucket-card ${active ? 'selected' : ''}`}
                        onClick={() => setSelected(b.id)}
                      >
                        {active && (
                          <span className="bucket-check" aria-hidden="true">
                            <IconCheck size={13} />
                          </span>
                        )}
                        <span className="bucket-title tabular">{b.label}</span>
                        <span className="bucket-sub">{b.desc}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="row-between">
                  <span className="text-sm muted">
                    Selected: <strong>{selected} runs</strong> for Over {over + 1}, Innings {innings}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={status.busy}
                    onClick={handleSubmit}
                  >
                    <IconCheck size={15} />
                    {status.busy ? 'Saving…' : 'Submit prediction'}
                  </button>
                </div>

                <AlertBanner tone={status.tone}>{status.text}</AlertBanner>
              </>
            )}
          </div>
        </section>

        {history.length > 0 && (
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Your picks this session</h2>
                <p className="card-desc">Points settle automatically once each over completes</p>
              </div>
              <span className="badge tabular">{history.length}</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Over</th>
                    <th>Innings</th>
                    <th>Predicted Range</th>
                    <th className="text-right">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="tabular">Over {h.over}</td>
                      <td className="tabular">Innings {h.innings}</td>
                      <td>
                        <span className="badge badge-accent tabular">{h.bucket} runs</span>
                      </td>
                      <td className="text-right muted mono text-sm">{formatTimeAgo(h.at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <div className="stack-lg">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Scoring rules</h2>
          </div>
          <div className="card-body stack-sm">
            <div className="rule-row">
              <span>Exact run bucket</span>
              <span className="badge badge-accent tabular">+10 pts</span>
            </div>
            <div className="rule-row">
              <span>Adjacent run bucket</span>
              <span className="badge badge-six tabular">+3 pts</span>
            </div>
            <div className="rule-row">
              <span>Two buckets away</span>
              <span className="badge tabular">0 pts</span>
            </div>
            <p className="text-sm muted" style={{ marginTop: 6 }}>
              One prediction is allowed per fan per over. Predictions lock as soon as the over begins.
            </p>
          </div>
        </section>

        {match && (
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Current match state</h2>
            </div>
            <div className="card-body stack-sm">
              <div className="rule-row">
                <span>Teams</span>
                <strong>{match.teams.join(' vs ')}</strong>
              </div>
              <div className="rule-row">
                <span>Score</span>
                <strong className="tabular">
                  {match.score.runs}/{match.score.wickets}
                </strong>
              </div>
              <div className="rule-row">
                <span>Overs</span>
                <strong className="tabular">
                  {match.score.overs} (Inn {match.score.innings})
                </strong>
              </div>
              <div className="rule-row">
                <span>Run rate</span>
                <strong className="tabular">{Number(match.score.run_rate).toFixed(2)}</strong>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

export function LeaderboardView() {
  const q = useLoad('/api/matches/demo/leaderboard', 5000)
  const rows = q.data?.leaderboard || []
  const top3 = rows.slice(0, 3)

  return (
    <div className="stack-lg">
      {top3.length > 0 && (
        <section className="podium-grid" aria-label="Top three fans">
          {top3.map((r) => (
            <div key={r.user_id} className={`podium-card ${r.rank === 1 ? 'first' : ''}`}>
              <span className={`rank-circle top${r.rank} tabular`}>#{r.rank}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.name}
                </div>
                <div className="text-sm muted tabular">{r.points} points</div>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Fan rankings</h2>
            <p className="card-desc">
              Auto-refreshes every 5 seconds
              {q.updatedAt ? ` · Last updated ${formatTimeAgo(q.updatedAt)}` : ''}
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => q.refresh()}>
            <IconRefresh size={14} />
            Refresh
          </button>
        </div>

        {q.loading ? (
          <LoadingState label="Loading leaderboard…" />
        ) : q.error ? (
          <div className="card-body">
            <AlertBanner tone="error">{q.error}</AlertBanner>
          </div>
        ) : !rows.length ? (
          <EmptyState
            icon={IconTrophy}
            title="No predictions yet"
            description="Submit an over prediction to appear on the live leaderboard."
            actions={
              <a href="#predict" className="btn btn-primary">
                <IconTarget size={15} />
                Make a prediction
              </a>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 88 }}>Rank</th>
                  <th>Fan</th>
                  <th className="text-right">Points</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.user_id}>
                    <td>
                      <span className={`rank-circle ${r.rank <= 3 ? `top${r.rank}` : ''} tabular`}>
                        {r.rank}
                      </span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <Avatar name={r.name} size="sm" neutral={r.rank > 3} />
                        <strong>{r.name}</strong>
                      </div>
                    </td>
                    <td className="text-right">
                      <strong className="tabular">{r.points} pts</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export function ChatView({ user, chat, online }) {
  const [text, setText] = useState('')
  const [status, send] = useSend()
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chat.length])

  const submit = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    const ok = await send(() => api('/api/matches/demo/chat', { text }, user.token))
    if (ok) setText('')
  }

  return (
    <section className="card chat-shell">
      <div className="card-header">
        <div>
          <h2 className="card-title">Live fan chat</h2>
          <p className="card-desc">
            {chat.length} message{chat.length === 1 ? '' : 's'} · Rate limit: 5 messages per 10 seconds
          </p>
        </div>
        <span className={`badge ${online ? 'badge-accent' : 'badge-danger'}`}>
          <span className={`status-dot ${online ? 'live' : 'off'}`} />
          {online ? 'Connected' : 'Reconnecting'}
        </span>
      </div>

      <div className="chat-stream" role="log" aria-live="polite" aria-label="Chat messages">
        {!chat.length ? (
          <EmptyState
            icon={IconMessage}
            title="Start the conversation"
            description="No messages yet. Share your take on the match once signed in."
          />
        ) : (
          chat.map((m) => {
            const own = user?.user?.name && m.name === user.user.name
            return (
              <div key={m.id} className={`chat-msg ${own ? 'own' : ''}`}>
                <Avatar name={m.name} size="sm" neutral={!own} />
                <div>
                  <div className="chat-author">{own ? 'You' : m.name}</div>
                  <div className="chat-bubble">{m.text}</div>
                </div>
              </div>
            )
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="chat-composer">
        {status.tone === 'error' && <AlertBanner tone="error">{status.text}</AlertBanner>}
        {user ? (
          <form onSubmit={submit} className="stack-sm">
            <div className="composer-row">
              <input
                className="input"
                aria-label="Message"
                placeholder="Write a message about the match…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={300}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={status.busy || !text.trim()}>
                <IconSend size={15} />
                Send
              </button>
            </div>
            <div className="row-between">
              <span className="text-sm muted">Signed in as {user.user.name}</span>
              <span className="char-count tabular">{text.length}/300</span>
            </div>
          </form>
        ) : (
          <div className="row-between">
            <span className="text-sm muted">Log in or sign up to send messages in the live chat.</span>
            <div className="row">
              <a href="#login" className="btn btn-secondary btn-sm">Log in</a>
              <a href="#signup" className="btn btn-primary btn-sm">Sign up</a>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export function AskView({ history, onAddHistory }) {
  const [question, setQuestion] = useState('')
  const [status, send] = useSend()

  const runAsk = async (qText) => {
    const trimmed = qText.trim()
    if (!trimmed) return
    await send(async () => {
      const res = await api('/api/matches/demo/ask', { question: trimmed })
      onAddHistory({ id: Date.now(), q: trimmed, a: res.answer, at: Date.now() })
      setQuestion('')
    })
  }

  return (
    <div className="grid-2">
      <div className="stack-lg">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Ask the match</h2>
              <p className="card-desc">Every answer comes directly from stored ball-by-ball facts</p>
            </div>
            <span className="badge badge-six">
              <IconSparkles size={12} />
              Fact-grounded
            </span>
          </div>
          <div className="card-body stack-md">
            <form
              className="composer-row"
              onSubmit={(e) => {
                e.preventDefault()
                runAsk(question)
              }}
            >
              <input
                className="input"
                aria-label="Question"
                placeholder="Ask e.g. What is the score?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={300}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={status.busy || !question.trim()}>
                <IconSend size={15} />
                {status.busy ? 'Asking…' : 'Ask'}
              </button>
            </form>

            <div>
              <div className="text-sm muted" style={{ marginBottom: 8 }}>Quick questions</div>
              <div className="chip-row">
                {MATCH_PROMPT_CHIPS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="prompt-chip"
                    disabled={status.busy}
                    onClick={() => runAsk(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {status.tone === 'error' && <AlertBanner tone="error">{status.text}</AlertBanner>}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Answers</h2>
            {history.length > 0 && <span className="badge tabular">{history.length}</span>}
          </div>
          {!history.length ? (
            <EmptyState
              icon={IconSparkles}
              title="No questions asked yet"
              description="Click a quick question above or type your own to query the live match."
            />
          ) : (
            <div>
              {history.map((item) => (
                <div key={item.id} className="qa-item">
                  <div className="row-between">
                    <span className="qa-q">{item.q}</span>
                    <span className="text-sm muted mono">{formatTimeAgo(item.at)}</span>
                  </div>
                  <div className="qa-a">{item.a}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Supported topics</h2>
        </div>
        <div className="card-body stack-sm">
          {['Score & overs', 'Wickets fallen', 'Run rate', 'Fours & sixes', 'Extras conceded', 'Recent deliveries', 'Playing teams'].map((topic) => (
            <div key={topic} className="rule-row">
              <span>{topic}</span>
              <span className="badge badge-accent">Live</span>
            </div>
          ))}
          <p className="text-sm muted" style={{ marginTop: 6 }}>
            Questions outside stored match facts are safely refused to avoid invented data.
          </p>
        </div>
      </section>
    </div>
  )
}

export function AuthView({ signup, onLogin }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [status, send] = useSend()

  const handleSubmit = (e) => {
    e.preventDefault()
    send(async () => {
      const payload = signup ? form : { email: form.email, password: form.password }
      const res = await api(`/api/auth/${signup ? 'signup' : 'login'}`, payload)
      onLogin(res)
    })
  }

  return (
    <div className="auth-wrap">
      <div className="card">
        <div className="card-body" style={{ padding: 28 }}>
          <div className="auth-header">
            <BrandMark size={38} />
            <h2>{signup ? 'Create your fan account' : 'Welcome back'}</h2>
            <p>
              {signup
                ? 'Join KrikBuzz Live to predict overs and chat in real time.'
                : 'Log in to continue predicting overs and joining fan chat.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist">
            <a href="#login" role="tab" aria-selected={!signup} className={`auth-tab ${!signup ? 'active' : ''}`}>
              Log in
            </a>
            <a href="#signup" role="tab" aria-selected={!!signup} className={`auth-tab ${signup ? 'active' : ''}`}>
              Sign up
            </a>
          </div>

          <form onSubmit={handleSubmit} className="stack-md">
            {signup && (
              <div className="field">
                <label htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  className="input"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Morgan"
                  required
                  minLength={1}
                  maxLength={80}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                className="input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <div className="input-group">
                <input
                  id="auth-password"
                  className="input"
                  type={showPw ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder="Minimum 8 characters"
                  required
                  minLength={8}
                  maxLength={72}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="input-suffix-btn"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            {status.tone === 'error' && <AlertBanner tone="error">{status.text}</AlertBanner>}

            <button type="submit" className="btn btn-primary btn-full" disabled={status.busy}>
              {status.busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export function AdminView({ user, match, balls, notes, logout }) {
  const [status, send] = useSend()

  if (user?.user?.role !== 'admin') {
    return (
      <div className="card">
        <EmptyState
          icon={IconShield}
          title="Administrator access required"
          description="Sign in with a configured admin account to manually trigger simulated deliveries."
          actions={
            <a href="#login" className="btn btn-primary">
              Log in
            </a>
          }
        />
      </div>
    )
  }

  const handleSimulate = () => {
    send(async () => {
      try {
        await api('/api/matches/demo/simulate', null, user.token)
      } catch (e) {
        if (e.status === 401) logout()
        throw e
      }
    }, 'New ball simulated and added to the live match.')
  }

  return (
    <div className="grid-2">
      <div className="stack-lg">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Simulation controls</h2>
              <p className="card-desc">Trigger a single delivery on the active demo match</p>
            </div>
            <span className="badge badge-accent">Admin</span>
          </div>
          <div className="card-body stack-md">
            <div className="row-between">
              <span className="text-sm muted">
                Active match: <strong>{match ? match.teams.join(' vs ') : 'demo'}</strong>
              </span>
              <button type="button" className="btn btn-primary" disabled={status.busy} onClick={handleSimulate}>
                <IconPlus size={15} />
                {status.busy ? 'Adding ball…' : 'Add one ball'}
              </button>
            </div>
            <AlertBanner tone={status.tone}>{status.text}</AlertBanner>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Latest deliveries</h2>
          </div>
          <CommentaryList balls={balls} notes={notes} limit={8} />
        </section>
      </div>

      {match && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Match status</h2>
          </div>
          <div className="card-body stack-sm">
            <div className="rule-row">
              <span>Score</span>
              <strong className="tabular">
                {match.score.runs}/{match.score.wickets}
              </strong>
            </div>
            <div className="rule-row">
              <span>Overs</span>
              <strong className="tabular">{match.score.overs}</strong>
            </div>
            <div className="rule-row">
              <span>Innings</span>
              <strong className="tabular">{match.score.innings}</strong>
            </div>
            <div className="rule-row">
              <span>Run rate</span>
              <strong className="tabular">{Number(match.score.run_rate).toFixed(2)}</strong>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
