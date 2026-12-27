# API (base http://localhost:8000). Auth header: `Authorization: Bearer <token>`
| Endpoint | Auth | Request | Response |
|---|---|---|---|
| GET /api/health | - | | {status} |
| POST /api/auth/signup | - | {email,password(8+),name} | 201 {token,user{id,email,name,role}} |
| POST /api/auth/login | - | {email,password} | {token,user} |
| GET /api/matches | - | | [{id,title,teams,score{innings,runs,wickets,legal_balls,overs,run_rate}}] |
| GET /api/matches/{id}/balls?since=0 | - | | {balls:[{seq,innings,over,bat_runs,extra_runs,extra_type,wicket}]} |
| POST /api/matches/{id}/predictions | fan | {innings,over(0-based),bucket:"0-5"/"6-10"/"11+"} | 201 same; 409 locked/duplicate |
| GET /api/matches/{id}/leaderboard | - | | {leaderboard:[{rank,user_id,name,points}]} |
| POST /api/matches/{id}/chat | user | {text} | 201 {text}; 422 blocked; 429 too fast |
| POST /api/matches/{id}/ask | - | {question} | {answer} |
| POST /api/matches/{id}/simulate | admin | | ball |

Errors: {detail}; 401 bad token, 403 wrong role or missing token (may be 401 on newer FastAPI), 404 no match.

## WebSocket /ws?matchId=demo&since=<last seq>
Events: {type:"ball", ...ball fields}, {type:"chat",id,name,text}, {type:"commentary",id,seq,text}, {type:"heartbeat"}.
On reconnect pass your last ball seq. Chat and commentary resend the latest 50, so de-duplicate by id.
