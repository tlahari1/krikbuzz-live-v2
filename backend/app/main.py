import asyncio, json, logging, os, time, urllib.request
from typing import Literal
from contextlib import asynccontextmanager
import bcrypt, jwt
from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from .db import Ball, Base, Chat, Commentary, Match, Prediction, Session, User, engine
from .rules import abusive, answer, fallback, points
from .scoring import next_ball, state

SECRET = os.environ["JWT_SECRET"]
IS_VERCEL = bool(os.getenv("VERCEL"))
lock = asyncio.Lock()  # one writer per process: run exactly ONE worker
_last_tick_at = 0.0
_seeded = False

def ensure_seeded():
    global _seeded
    if _seeded:
        return
    Base.metadata.create_all(engine)  # TODO: replace with Alembic
    with Session.begin() as db:
        if not db.get(Match, "demo"):
            db.add(Match(id="demo", title="Demo XI vs Sample XI"))
        email, pw = os.getenv("ADMIN_EMAIL", "").lower(), os.getenv("ADMIN_PASSWORD")
        if email and pw and not db.scalar(select(User).where(User.email == email)):
            db.add(User(email=email, name="Admin", password_hash=hash_pw(pw), role="admin"))
    _seeded = True

async def maybe_tick_demo():
    """On serverless platforms without long-lived background loops, advance the demo match on read."""
    global _last_tick_at
    ensure_seeded()
    if not IS_VERCEL:
        return
    now = time.time()
    if now - _last_tick_at < 2.5:
        return
    _last_tick_at = now
    try:
        ball = await add_ball("demo")
        with Session.begin() as db:
            exists = db.scalar(select(Commentary.id).where(Commentary.match_id == "demo", Commentary.seq == ball["seq"]))
            if not exists:
                db.add(Commentary(match_id="demo", seq=ball["seq"], text=fallback(ball)))
    except Exception:
        logging.exception("serverless tick failed")

def hash_pw(p): return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()

def balls_since(match_id, since=0):
    with Session() as db:
        q = select(Ball).where(Ball.match_id == match_id, Ball.seq > since).order_by(Ball.seq)
        return [b.data() for b in db.scalars(q)]

async def add_ball(match_id):
    async with lock:
        history = balls_since(match_id)
        ball = next_ball(history)
        ball["seq"] = history[-1]["seq"] + 1 if history else 1
        with Session.begin() as db:
            db.add(Ball(match_id=match_id, **ball))
        settle(match_id, history + [ball])
        return ball

async def simulate_forever():
    while True:
        try:
            await add_ball("demo")
        except Exception:
            logging.exception("simulator tick failed")
        await asyncio.sleep(2.5)

@asynccontextmanager
async def lifespan(app):
    ensure_seeded()
    task = talker = None
    if not IS_VERCEL:
        task = asyncio.create_task(simulate_forever())
        talker = asyncio.create_task(commentate())
    yield
    if task:
        task.cancel()
    if talker:
        talker.cancel()

app = FastAPI(title="Krikbuzz Live", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["*"], allow_headers=["*"])

class Login(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

class Signup(Login):
    name: str = Field(min_length=1, max_length=80)

def session_for(u):
    token = jwt.encode({"sub": str(u.id), "exp": time.time() + 86400}, SECRET, "HS256")
    return {"token": token, "user": {"id": u.id, "email": u.email, "name": u.name, "role": u.role}}

@app.post("/api/auth/signup", status_code=201)
def signup(body: Signup):
    ensure_seeded()
    try:
        with Session(expire_on_commit=False) as db:
            u = User(email=body.email.lower(), name=body.name, password_hash=hash_pw(body.password))
            db.add(u); db.commit()
    except IntegrityError:
        raise HTTPException(409, "Email already registered")
    return session_for(u)

@app.post("/api/auth/login")
def login(body: Login):
    ensure_seeded()
    with Session() as db:
        u = db.scalar(select(User).where(User.email == body.email.lower()))
    if not u or not bcrypt.checkpw(body.password.encode(), u.password_hash.encode()):
        raise HTTPException(401, "Invalid email or password")
    return session_for(u)

def current_user(cred=Depends(HTTPBearer())):
    try:
        uid = int(jwt.decode(cred.credentials, SECRET, algorithms=["HS256"])["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(401, "Invalid token")
    with Session() as db:
        u = db.get(User, uid)
    if not u:
        raise HTTPException(401, "Unknown user")
    return u

def admin(u=Depends(current_user)):
    if u.role != "admin":
        raise HTTPException(403, "Admin only")

def fan(u=Depends(current_user)):
    if u.role != "fan":
        raise HTTPException(403, "Fans only")
    return u

def require_match(id):
    ensure_seeded()
    with Session() as db:
        if not db.get(Match, id):
            raise HTTPException(404, "Match not found")

@app.get("/api/health")
def health():
    ensure_seeded()
    return {"status": "ok"}

@app.get("/api/matches")
async def matches():
    await maybe_tick_demo()
    with Session() as db:
        rows = db.scalars(select(Match)).all()
    return [{"id": m.id, "title": m.title, "teams": m.title.split(" vs "), "score": state(balls_since(m.id))} for m in rows]

@app.get("/api/matches/{id}/balls")
async def get_balls(id: str, since: int = 0):
    if id == "demo":
        await maybe_tick_demo()
    require_match(id)
    return {"balls": balls_since(id, since)}

@app.post("/api/matches/{id}/simulate", dependencies=[Depends(admin)])
async def simulate(id: str):
    require_match(id)
    return await add_ball(id)

@app.websocket("/ws")
async def ws(sock: WebSocket, matchId: str, since: int = 0):
    await sock.accept()
    idle = 0.0
    try:
        require_match(matchId)
        chat_id = note_id = 0
        while True:  # replay and live share one DB cursor, so there is no handover gap
            if matchId == "demo":
                await maybe_tick_demo()
            for b in balls_since(matchId, since):
                await sock.send_json({"type": "ball", **b})
                since, idle = b["seq"], 0.0
            for kind, model in (("chat", Chat), ("commentary", Commentary)):
                cursor = chat_id if kind == "chat" else note_id
                with Session() as db:
                    q = select(model).where(model.match_id == matchId, model.id > cursor)
                    rows = db.scalars(q.order_by(model.id.desc()).limit(50)).all()[::-1]
                for r in rows:
                    extra = {"name": r.name} if kind == "chat" else {"seq": r.seq}
                    await sock.send_json({"type": kind, "id": r.id, "text": r.text, **extra})
                    if kind == "chat": chat_id = r.id
                    else: note_id = r.id
            await asyncio.sleep(0.3)
            idle += 0.3
            if idle >= 15:
                await sock.send_json({"type": "heartbeat"})
                idle = 0.0
    except HTTPException:
        await sock.close(code=1008)
    except (WebSocketDisconnect, RuntimeError):
        pass

def settle(match_id, balls):
    with Session.begin() as db:
        q = select(Prediction).where(Prediction.match_id == match_id, Prediction.points.is_(None))
        for p in db.scalars(q):
            over = [b for b in balls if (b["innings"], b["over"]) == (p.innings, p.over)]
            legal = sum(b["extra_type"] not in ("wide", "noball") for b in over)
            if legal == 6 or balls[-1]["innings"] > p.innings:
                p.points = points(p.bucket, sum(b["bat_runs"] + b["extra_runs"] for b in over))

def gemini(ball):
    key, model = os.getenv("GEMINI_API_KEY"), os.getenv("GEMINI_MODEL")
    if not (key and model):
        return fallback(ball)
    prompt = f"One short cricket commentary line. Use only these facts, no names: {json.dumps(ball)}"
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode(),
        {"Content-Type": "application/json", "x-goog-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            return json.load(r)["candidates"][0]["content"]["parts"][0]["text"].strip()[:300]
    except Exception:
        logging.warning("Gemini failed, using fallback")
        return fallback(ball)

async def commentate():
    """Separate task, so slow AI never delays score updates. Newest ball first."""
    while True:
        try:
            with Session() as db:
                done = select(Commentary.seq).where(Commentary.match_id == "demo")
                q = select(Ball).where(Ball.match_id == "demo", Ball.seq.not_in(done))
                ball = db.scalar(q.order_by(Ball.seq.desc()).limit(1))
            if ball:
                text = await asyncio.to_thread(gemini, ball.data())
                with Session.begin() as db:
                    db.add(Commentary(match_id="demo", seq=ball.seq, text=text))
        except Exception:
            logging.exception("commentary failed")
        await asyncio.sleep(1)

class Pick(BaseModel):
    innings: int = Field(ge=1)
    over: int = Field(ge=0, le=19, description="0-based: 0 is the first over")
    bucket: Literal["0-5", "6-10", "11+"]

class Message(BaseModel):
    text: str = Field(min_length=1, max_length=300)

class Question(BaseModel):
    question: str = Field(min_length=1, max_length=300)

@app.post("/api/matches/{id}/predictions", status_code=201)
async def predict(id: str, body: Pick, u=Depends(fan)):
    require_match(id)
    async with lock:  # no ball can start the over while we save
        balls = balls_since(id)
        now = (balls[-1]["innings"], balls[-1]["over"]) if balls else (1, -1)
        if (body.innings, body.over) <= now or body.innings > now[0] + 1:
            raise HTTPException(409, "Predictions are locked or not open for this over")
        try:
            with Session.begin() as db:
                db.add(Prediction(user_id=u.id, match_id=id, **body.model_dump()))
        except IntegrityError:
            raise HTTPException(409, "Already predicted this over")
    return body

@app.get("/api/matches/{id}/leaderboard")
def leaderboard(id: str):
    require_match(id)
    total = func.coalesce(func.sum(Prediction.points), 0)
    q = (select(User.id, User.name, total).join(Prediction, Prediction.user_id == User.id)
         .where(Prediction.match_id == id).group_by(User.id, User.name).order_by(total.desc(), User.id))
    with Session() as db:
        return {"leaderboard": [{"rank": i, "user_id": r[0], "name": r[1], "points": r[2]}
                                for i, r in enumerate(db.execute(q), 1)]}

@app.post("/api/matches/{id}/chat", status_code=201)
async def chat(id: str, body: Message, u=Depends(current_user)):
    require_match(id)
    async with lock:
        with Session.begin() as db:
            recent = db.scalar(select(func.count()).select_from(Chat)
                               .where(Chat.user_id == u.id, Chat.at > time.time() - 10))
            if recent >= 5:
                raise HTTPException(429, "Max 5 messages per 10 seconds")
            if not body.text.strip() or abusive(body.text):
                raise HTTPException(422, "Message blocked")
            db.add(Chat(user_id=u.id, match_id=id, name=u.name, text=body.text.strip(), at=time.time()))
    return {"text": body.text.strip()}

@app.post("/api/matches/{id}/ask")
def ask(id: str, body: Question):
    require_match(id)
    with Session() as db:
        teams = db.get(Match, id).title.split(" vs ")
    balls = balls_since(id)
    return {"answer": answer(body.question, state(balls), balls, teams)}
