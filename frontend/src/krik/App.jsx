import { useEffect, useState } from 'react'
import { useLive, useLoad } from './api'
import { Layout } from './Layout'
import {
  AdminView,
  AskView,
  AuthView,
  ChatView,
  HomeView,
  LeaderboardView,
  MatchView,
  PredictView,
} from './pages'
import './style.css'

export default function App() {
  const [page, setPage] = useState(() => location.hash.slice(1) || 'home')
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('krik') || 'null'))
  const [theme, setTheme] = useState(() => localStorage.getItem('krik-theme') || 'light')
  const [askHistory, setAskHistory] = useState([])
  const [predictHistory, setPredictHistory] = useState([])

  useEffect(() => {
    const onHash = () => setPage(location.hash.slice(1) || 'home')
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('krik-theme', theme)
  }, [theme])

  const saveUser = (u) => {
    if (u) sessionStorage.setItem('krik', JSON.stringify(u))
    else sessionStorage.removeItem('krik')
    setUser(u)
  }

  const handleLogin = (u) => {
    saveUser(u)
    location.hash = u.user.role === 'admin' ? 'admin' : 'match'
  }

  const matches = useLoad('/api/matches', 2000)
  const match = matches.data?.find((m) => m.id === 'demo')
  const live = useLive('demo')

  const views = {
    home: (
      <HomeView
        match={match}
        matches={matches}
        balls={live.balls}
        notes={live.notes}
        online={live.online}
      />
    ),
    match: (
      <MatchView
        match={match}
        matches={matches}
        balls={live.balls}
        notes={live.notes}
        online={live.online}
      />
    ),
    predict: (
      <PredictView
        user={user}
        match={match}
        balls={live.balls}
        history={predictHistory}
        onAddHistory={(item) => setPredictHistory((prev) => [item, ...prev].slice(0, 20))}
      />
    ),
    leaderboard: <LeaderboardView />,
    chat: <ChatView user={user} chat={live.chat} online={live.online} />,
    ask: (
      <AskView
        history={askHistory}
        onAddHistory={(item) => setAskHistory((prev) => [item, ...prev].slice(0, 20))}
      />
    ),
    login: <AuthView key="in" onLogin={handleLogin} />,
    signup: <AuthView key="up" signup onLogin={handleLogin} />,
    admin: (
      <AdminView
        user={user}
        match={match}
        balls={live.balls}
        notes={live.notes}
        logout={() => saveUser(null)}
      />
    ),
  }

  return (
    <Layout
      page={page}
      user={user}
      match={match}
      online={live.online}
      chatCount={live.chat.length}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      onLogout={() => saveUser(null)}
    >
      {views[page] || views.home}
    </Layout>
  )
}
