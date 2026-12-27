import { useEffect, useState } from 'react'
import { useLive, useLoad } from './api'
import { Admin, Ask, Auth, Board, Chat, Feed, Predict, Score, State } from './pages'
import './style.css'

export default function App() {
  const [page, setPage] = useState(location.hash.slice(1) || 'home')
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('krik') || 'null'))
  useEffect(() => {
    const go = () => setPage(location.hash.slice(1) || 'home')
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [])
  const save = u => { u ? sessionStorage.setItem('krik', JSON.stringify(u)) : sessionStorage.removeItem('krik'); setUser(u) }
  const login = u => { save(u); location.hash = u.user.role === 'admin' ? 'admin' : 'match' }
  const matches = useLoad('/api/matches', 2000)
  const match = matches.data?.find(m => m.id === 'demo')
  const live = useLive('demo')
  const links = ['home', 'match', 'predict', 'leaderboard', 'chat', 'ask', ...(user?.user.role === 'admin' ? ['admin'] : [])]
  const score = match ? <Score match={match} balls={live.balls} /> : <State q={matches} empty="No live match." />
  const views = {
    home: <><h1>KrikBuzz Live</h1><h2>Live now</h2>{score}<a className="btn" href="#match">Open match centre</a><h2>Upcoming</h2><p>No upcoming matches are scheduled.</p></>,
    match: <div className="grid">{score}<Feed balls={live.balls} notes={live.notes} /></div>,
    predict: <Predict user={user} balls={live.balls} />,
    leaderboard: <Board />,
    chat: <Chat user={user} chat={live.chat} />,
    ask: <Ask />,
    login: <Auth key="in" onLogin={login} />,
    signup: <Auth key="up" signup onLogin={login} />,
    admin: <Admin user={user} logout={() => save(null)} />,
  }
  return <>
    <nav>
      {links.map(l => <a key={l} href={`#${l}`} aria-current={page === l ? 'page' : undefined}>{l[0].toUpperCase() + l.slice(1)}</a>)}
      <span className={live.online ? 'live' : 'err'}>{live.online ? 'Connected' : 'Reconnecting…'}</span>
      {user ? <button onClick={() => save(null)}>Log out {user.user.name}</button> : <><a href="#login">Log in</a><a className="btn" href="#signup">Sign up</a></>}
    </nav>
    <main>{views[page] || views.home}</main>
  </>
}
