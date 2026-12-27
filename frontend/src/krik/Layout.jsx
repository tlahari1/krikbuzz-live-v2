import { useState } from 'react'
import { Avatar, StatusPill } from './components'
import {
  BrandMark,
  IconActivity,
  IconHome,
  IconLogIn,
  IconLogOut,
  IconMenu,
  IconMessage,
  IconMoon,
  IconShield,
  IconSparkles,
  IconSun,
  IconTarget,
  IconTrophy,
  IconX,
} from './Icons'

const PAGE_META = {
  home: { title: 'Overview', subtitle: 'Live match summary and quick navigation' },
  match: { title: 'Match Centre', subtitle: 'Real-time scorecard, over chart, and ball-by-ball commentary' },
  predict: { title: 'Over Predictions', subtitle: 'Pick the run bracket for upcoming overs and earn points' },
  leaderboard: { title: 'Leaderboard', subtitle: 'Live fan prediction rankings' },
  chat: { title: 'Fan Chat', subtitle: 'Moderated live conversation with fans' },
  ask: { title: 'Ask the Match', subtitle: 'Instant answers grounded in stored match data' },
  login: { title: 'Log in', subtitle: 'Access predictions, chat, and account features' },
  signup: { title: 'Create account', subtitle: 'Join as a fan to predict overs and chat live' },
  admin: { title: 'Admin Console', subtitle: 'Match simulation controls for administrators' },
}

export function Layout({ page, user, match, online, chatCount, theme, onToggleTheme, onLogout, children }) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const meta = PAGE_META[page] || PAGE_META.home
  const isAdmin = user?.user?.role === 'admin'

  const primaryLinks = [
    { id: 'home', label: 'Overview', icon: IconHome },
    { id: 'match', label: 'Match Centre', icon: IconActivity },
    { id: 'predict', label: 'Predictions', icon: IconTarget },
    { id: 'leaderboard', label: 'Leaderboard', icon: IconTrophy },
  ]

  const engageLinks = [
    { id: 'chat', label: 'Fan Chat', icon: IconMessage, badge: chatCount > 0 ? String(chatCount) : null },
    { id: 'ask', label: 'Ask Match', icon: IconSparkles },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin Console', icon: IconShield }] : []),
  ]

  const mobileTabs = [
    { id: 'home', label: 'Home', icon: IconHome },
    { id: 'match', label: 'Match', icon: IconActivity },
    { id: 'predict', label: 'Predict', icon: IconTarget },
    { id: 'leaderboard', label: 'Ranks', icon: IconTrophy },
    { id: 'chat', label: 'Chat', icon: IconMessage, badge: chatCount > 0 ? String(chatCount) : null },
  ]

  const renderNavItem = (item) => {
    const Icon = item.icon
    const active = page === item.id || (item.id === 'home' && !PAGE_META[page])
    return (
      <a
        key={item.id}
        href={`#${item.id}`}
        className={`nav-item ${active ? 'active' : ''}`}
        aria-current={active ? 'page' : undefined}
        onClick={() => setDrawerOpen(false)}
      >
        <Icon size={17} />
        <span>{item.label}</span>
        {item.badge && <span className="nav-item-badge tabular">{item.badge}</span>}
      </a>
    )
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <a href="#home" className="brand-link" onClick={() => setDrawerOpen(false)}>
            <BrandMark size={28} inverted />
            <span className="brand-name">KrikBuzz</span>
            <span className="brand-tag">Live</span>
          </a>
          <button
            type="button"
            className="btn-icon sidebar-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
          >
            <IconX size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div>
            <div className="nav-group-label">Matchday</div>
            <div className="nav-list">{primaryLinks.map(renderNavItem)}</div>
          </div>
          <div>
            <div className="nav-group-label">Community & Tools</div>
            <div className="nav-list">{engageLinks.map(renderNavItem)}</div>
          </div>
        </nav>

        {match && (
          <a href="#match" className="sidebar-live-card" onClick={() => setDrawerOpen(false)}>
            <div className="sidebar-live-head">
              <span>Live match</span>
              <span className={`status-dot ${online ? 'live' : 'off'}`} />
            </div>
            <div className="sidebar-live-teams">{match.teams.join(' vs ')}</div>
            <div className="sidebar-live-score">
              <strong className="tabular">
                {match.score.runs}/{match.score.wickets}
              </strong>
              <span className="tabular">
                {match.score.overs} ov · Inn {match.score.innings}
              </span>
            </div>
          </a>
        )}

        <div className="sidebar-footer">
          <div className="theme-switch sidebar-theme-switch" role="group" aria-label="Color mode">
            <button
              type="button"
              className={`theme-opt ${theme !== 'dark' ? 'active' : ''}`}
              aria-pressed={theme !== 'dark'}
              onClick={() => theme === 'dark' && onToggleTheme()}
            >
              <IconSun size={14} />
              <span>Normal</span>
            </button>
            <button
              type="button"
              className={`theme-opt ${theme === 'dark' ? 'active' : ''}`}
              aria-pressed={theme === 'dark'}
              onClick={() => theme !== 'dark' && onToggleTheme()}
            >
              <IconMoon size={14} />
              <span>Dark</span>
            </button>
          </div>

          {user ? (
            <>
              <div className="user-row">
                <Avatar name={user.user.name} />
                <div className="user-meta">
                  <div className="user-name">{user.user.name}</div>
                  <div className="user-role">{user.user.role}</div>
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm btn-full" onClick={onLogout}>
                <IconLogOut size={14} />
                Sign out
              </button>
            </>
          ) : (
            <div className="footer-auth-row">
              <a href="#login" className="btn btn-secondary btn-sm" onClick={() => setDrawerOpen(false)}>
                <IconLogIn size={14} />
                Log in
              </a>
              <a href="#signup" className="btn btn-primary btn-sm" onClick={() => setDrawerOpen(false)}>
                Sign up
              </a>
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-icon menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <IconMenu size={18} />
            </button>
            <div className="topbar-title-wrap">
              <h1 className="topbar-title">{meta.title}</h1>
              <p className="topbar-subtitle">{meta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-right">
            {match && (
              <span className="topbar-stat tabular">
                {match.score.runs}/{match.score.wickets}
                <span className="muted">· CRR {Number(match.score.run_rate).toFixed(2)}</span>
              </span>
            )}
            <StatusPill online={online} />
            <div className="theme-switch topbar-theme-switch" role="group" aria-label="Color mode">
              <button
                type="button"
                className={`theme-opt ${theme !== 'dark' ? 'active' : ''}`}
                aria-pressed={theme !== 'dark'}
                aria-label="Normal mode"
                onClick={() => theme === 'dark' && onToggleTheme()}
              >
                <IconSun size={14} />
                <span className="theme-opt-label">Normal</span>
              </button>
              <button
                type="button"
                className={`theme-opt ${theme === 'dark' ? 'active' : ''}`}
                aria-pressed={theme === 'dark'}
                aria-label="Dark mode"
                onClick={() => theme !== 'dark' && onToggleTheme()}
              >
                <IconMoon size={14} />
                <span className="theme-opt-label">Dark</span>
              </button>
            </div>
          </div>
        </header>

        <main className="page-content" key={page}>
          {children}
        </main>

        <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
          {mobileTabs.map((item) => {
            const Icon = item.icon
            const active = page === item.id || (item.id === 'home' && !PAGE_META[page])
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`mobile-tab ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="mobile-tab-icon">
                  <Icon size={19} />
                  {item.badge && <span className="mobile-tab-dot" aria-hidden="true" />}
                </span>
                <span>{item.label}</span>
              </a>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
