import { useCallback, useEffect, useState } from 'react'

export const API =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin)

export async function api(path, body, token) {
  const res = await fetch(API + path, {
    method: body || path.endsWith('/simulate') ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Error(`Cannot reach the server at ${API}`)
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(
      Array.isArray(data.detail)
        ? data.detail.map((d) => `${d.loc.at(-1)}: ${d.msg}`).join(', ')
        : data.detail || `Error ${res.status}`,
    )
    e.status = res.status
    throw e
  }
  return data
}

export function useLoad(path, every) {
  const [state, setState] = useState({ loading: true, updatedAt: null })
  const refresh = useCallback(() => {
    return api(path).then(
      (data) => setState({ data, loading: false, error: null, updatedAt: Date.now() }),
      (e) => setState((prev) => ({ ...prev, loading: false, error: e.message })),
    )
  }, [path])

  useEffect(() => {
    let active = true
    const load = () => {
      api(path).then(
        (data) => {
          if (active) setState({ data, loading: false, error: null, updatedAt: Date.now() })
        },
        (e) => {
          if (active) setState((prev) => ({ ...prev, loading: false, error: e.message }))
        },
      )
    }
    load()
    const t = every ? setInterval(load, every) : null
    return () => {
      active = false
      if (t) clearInterval(t)
    }
  }, [path, every])

  return { ...state, refresh }
}

const merge = (old, m, key) =>
  old.some((x) => x[key] === m[key])
    ? old
    : [...old, m].sort((a, b) => a[key] - b[key]).slice(-120)

export function useLive(id) {
  const [balls, setBalls] = useState([])
  const [chat, setChat] = useState([])
  const [notes, setNotes] = useState({})
  const [online, setOnline] = useState(false)

  useEffect(() => {
    let ws
    let timer
    let stopped = false
    let since = 0

    const connect = () => {
      ws = new WebSocket(`${API.replace(/^http/, 'ws')}/ws?matchId=${id}&since=${since}`)
      ws.onopen = () => {
        if (!stopped) setOnline(true)
      }
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data)
        if (m.type === 'ball') {
          since = Math.max(since, m.seq)
          setBalls((o) => merge(o, m, 'seq'))
        }
        if (m.type === 'chat') {
          setChat((o) => merge(o, m, 'id'))
        }
        if (m.type === 'commentary') {
          setNotes((o) => ({ ...o, [m.seq]: m.text }))
        }
      }
      ws.onclose = () => {
        if (!stopped) {
          setOnline(false)
          timer = setTimeout(connect, 2000)
        }
      }
    }

    api(`/api/matches/${id}/balls?since=0`)
      .then((d) => {
        if (stopped) return
        setBalls(d.balls.slice(-120))
        since = d.balls.at(-1)?.seq || 0
      })
      .catch(() => {})
      .finally(() => {
        if (!stopped) connect()
      })

    // HTTP polling fallback so live ball updates keep working even if WebSocket is blocked
    const poll = setInterval(() => {
      if (stopped || ws?.readyState === WebSocket.OPEN) return
      api(`/api/matches/${id}/balls?since=${since}`)
        .then((d) => {
          if (stopped || !d.balls.length) return
          for (const b of d.balls) {
            since = Math.max(since, b.seq)
            setBalls((o) => merge(o, b, 'seq'))
          }
        })
        .catch(() => {})
    }, 3000)

    return () => {
      stopped = true
      clearTimeout(timer)
      clearInterval(poll)
      ws?.close()
    }
  }, [id])

  return { balls, chat, notes, online }
}
