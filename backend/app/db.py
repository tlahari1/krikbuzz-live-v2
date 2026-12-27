import os
from sqlalchemy import String, ForeignKey, UniqueConstraint, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

def _resolve_database_url():
    raw = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")
    if raw:
        if raw.startswith("postgres://"):
            return "postgresql+psycopg://" + raw[len("postgres://"):]
        if raw.startswith("postgresql://"):
            return "postgresql+psycopg://" + raw[len("postgresql://"):]
        return raw
    # SQLite fallback: /tmp is writable on serverless platforms like Vercel.
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/krikbuzz.db"
    return "sqlite:///krikbuzz.db"

DATABASE_URL = _resolve_database_url()
_connect_args = {"check_same_thread": False, "timeout": 15} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=_connect_args, pool_pre_ping=True)
Session = sessionmaker(engine)

class Base(DeclarativeBase): pass

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(80))
    password_hash: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(10), default="fan")

class Match(Base):
    __tablename__ = "matches"
    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    title: Mapped[str] = mapped_column(String(120))

class Ball(Base):
    __tablename__ = "balls"
    __table_args__ = (UniqueConstraint("match_id", "seq"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), index=True)
    seq: Mapped[int]
    innings: Mapped[int]
    over: Mapped[int]
    bat_runs: Mapped[int]
    extra_runs: Mapped[int]
    extra_type: Mapped[str | None] = mapped_column(String(10))
    wicket: Mapped[bool]

    def data(self):
        keys = "seq innings over bat_runs extra_runs extra_type wicket".split()
        return {k: getattr(self, k) for k in keys}

class Prediction(Base):
    __tablename__ = "predictions"
    __table_args__ = (UniqueConstraint("user_id", "match_id", "innings", "over"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), index=True)
    innings: Mapped[int]
    over: Mapped[int]
    bucket: Mapped[str] = mapped_column(String(5))
    points: Mapped[int | None]

class Chat(Base):
    __tablename__ = "chat_messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    text: Mapped[str] = mapped_column(String(300))
    at: Mapped[float]

class Commentary(Base):
    __tablename__ = "ai_commentary"
    __table_args__ = (UniqueConstraint("match_id", "seq"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"))
    seq: Mapped[int]
    text: Mapped[str] = mapped_column(String(300))
