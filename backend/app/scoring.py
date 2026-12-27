"""Pure cricket rules: state is always derived from stored deliveries."""
import random

def state(balls):
    innings = balls[-1]["innings"] if balls else 1
    cur = [b for b in balls if b["innings"] == innings]
    legal = sum(b["extra_type"] not in ("wide", "noball") for b in cur)
    runs = sum(b["bat_runs"] + b["extra_runs"] for b in cur)
    return {"innings": innings, "runs": runs, "wickets": sum(b["wicket"] for b in cur),
            "legal_balls": legal, "overs": f"{legal // 6}.{legal % 6}",
            "run_rate": round(runs * 6 / legal, 2) if legal else 0.0}

def next_ball(balls, rng=random):
    s = state(balls)
    innings = s["innings"]
    if s["legal_balls"] >= 120 or s["wickets"] >= 10:
        innings += 1
        s = {**state([]), "innings": innings}
    kind = rng.choices([None, "wide", "noball", "bye", "legbye"], [88, 5, 2, 2, 3])[0]
    bat = extra = 0
    wicket = False
    if kind in ("wide", "noball"):
        extra = 1
        if kind == "noball":
            bat = rng.choice([0, 1, 4])
    elif kind:
        extra = rng.choice([1, 2])
    elif rng.random() < 0.05:
        wicket = True
    else:
        bat = rng.choices([0, 1, 2, 3, 4, 6], [35, 36, 9, 1, 13, 6])[0]
    return {"innings": innings, "over": s["legal_balls"] // 6, "bat_runs": bat,
            "extra_runs": extra, "extra_type": kind, "wicket": wicket}
