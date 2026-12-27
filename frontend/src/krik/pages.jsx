import { useState } from 'react'
import { api, useLoad } from './api'

const mark = b => b.wicket ? 'W' : b.extra_type ? `${b.bat_runs + b.extra_runs}${{ wide: 'wd', noball: 'nb', bye: 'b', legbye: 'lb' }[b.extra_type]}` : b.bat_runs
const tone = b => b.wicket ? 'out' : b.bat_runs >= 4 ? 'four' : ''
export const State = ({ q, empty }) => q.loading ? <p>Loading…</p> : q.error ? <p className="err">{q.error}</p> : <p>{empty}</p>

export function Score({ match, balls }) {
  const s = match.score, last = balls.at(-1)
  const over = balls.filter(b => last && b.innings === last.innings && b.over === last.over)
  return <section className="panel score">
    <h2>{match.teams.join(' vs ')}</h2>
    <strong>{s.runs}/{s.wickets}</strong>
    <p>{s.overs} overs, innings {s.innings}, run rate {s.run_rate}</p>
    <div className="over" aria-label="This over">{over.map(b => <i key={b.seq} className={tone(b)}>{mark(b)}</i>)}</div>
  </section>
}

export const Feed = ({ balls, notes }) => <section className="panel">
  <h2>Ball by ball</h2>
  {!balls.length && <p>Waiting for the first ball.</p>}
  <ul>{balls.slice(-30).reverse().map(b => <li key={b.seq}>
    <i className={tone(b)}>{mark(b)}</i>
    <span>{notes[b.seq] || `Innings ${b.innings}, over ${b.over + 1}`}</span>
  </li>)}</ul>
</section>

function useSend() {
  const [msg, set] = useState('')
  const send = async (fn, ok = '') => {
    set('Sending…')
    try { await fn(); set(ok); return true } catch (e) { set(e.message); return false }
  }
  return [msg, send]
}

export function Predict({ user, balls }) {
  const [msg, send] = useSend()
  const last = balls.at(-1)
  let innings = last?.innings || 1, over = last ? last.over + 1 : 0
  if (over > 19) { innings++; over = 0 }
  return <section className="panel">
    <h2>Predict over {over + 1}, innings {innings}</h2>
    {user?.user.role !== 'fan' ? <p>Log in as a fan to predict.</p> : <div className="row">
      {['0-5', '6-10', '11+'].map(bucket => <button key={bucket} onClick={() => send(
        () => api('/api/matches/demo/predictions', { innings, over, bucket }, user.token),
        `Saved ${bucket} runs for over ${over + 1}, innings ${innings}`)}>{bucket} runs</button>)}
    </div>}
    <p role="status">{msg}</p>
    <p>Exact range: 10 points. Next range: 3 points.</p>
  </section>
}

export function Board() {
  const q = useLoad('/api/matches/demo/leaderboard', 5000)
  const rows = q.data?.leaderboard
  return <section className="panel"><h2>Leaderboard</h2>
    {rows?.length ? <ol>{rows.map(r => <li key={r.user_id}><span>{r.name}</span><b>{r.points} pts</b></li>)}</ol> : <State q={q} empty="No predictions yet." />}
  </section>
}

export function Chat({ user, chat }) {
  const [text, setText] = useState('')
  const [msg, send] = useSend()
  const submit = async e => {
    e.preventDefault()
    if (await send(() => api('/api/matches/demo/chat', { text }, user.token))) setText('')
  }
  return <section className="panel"><h2>Fan chat</h2>
    <ul className="chat">{chat.map(m => <li key={m.id}><b>{m.name}</b><span>{m.text}</span></li>)}</ul>
    {!chat.length && <p>No messages yet.</p>}
    {user ? <form className="row" onSubmit={submit}>
      <input aria-label="Message" value={text} onChange={e => setText(e.target.value)} maxLength={300} required />
      <button>Send</button>
    </form> : <p>Log in to chat.</p>}
    <p role="status" className="err">{msg}</p>
  </section>
}

export function Ask() {
  const [question, setQ] = useState('')
  const [answer, setA] = useState('')
  const [msg, send] = useSend()
  return <section className="panel"><h2>Ask the match</h2>
    <form className="row" onSubmit={e => { e.preventDefault(); setA(''); send(async () => setA((await api('/api/matches/demo/ask', { question })).answer)) }}>
      <input aria-label="Question" placeholder="What is the score?" value={question} onChange={e => setQ(e.target.value)} maxLength={300} required />
      <button>Ask</button>
    </form>
    <p role="status">{msg || answer}</p>
  </section>
}

export function Auth({ signup, onLogin }) {
  const [f, set] = useState({ name: '', email: '', password: '' })
  const [msg, send] = useSend()
  const field = (k, type, label) => <label>{label}<input type={type} required minLength={k === 'password' ? 8 : 1} value={f[k]} onChange={e => set({ ...f, [k]: e.target.value })} /></label>
  return <form className="panel auth" onSubmit={e => { e.preventDefault(); send(async () => onLogin(await api(`/api/auth/${signup ? 'signup' : 'login'}`, signup ? f : { email: f.email, password: f.password }))) }}>
    <h2>{signup ? 'Sign up as a fan' : 'Log in'}</h2>
    {signup && field('name', 'text', 'Name')}{field('email', 'email', 'Email')}{field('password', 'password', 'Password')}
    <button>{signup ? 'Sign up' : 'Log in'}</button>
    <p role="status">{msg}</p>
  </form>
}

export function Admin({ user, logout }) {
  const [msg, send] = useSend()
  if (user?.user.role !== 'admin') return <p className="panel">Admin access only. Log in with the admin account.</p>
  return <section className="panel"><h2>Admin</h2>
    <button onClick={() => send(async () => {
      try { await api('/api/matches/demo/simulate', null, user.token) }
      catch (e) { if (e.status === 401) logout(); throw e }
    }, 'Ball added')}>Add one ball</button>
    <p role="status">{msg}</p>
  </section>
}
