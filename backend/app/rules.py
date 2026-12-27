"""Pure rules (no database), easy to test."""
import re
BUCKETS = ["0-5", "6-10", "11+"]
BAD = {"idiot", "stupid", "moron", "bastard", "fuck", "shit", "asshole"}

def points(pick, runs):
    actual = 0 if runs <= 5 else 1 if runs <= 10 else 2
    return {0: 10, 1: 3}.get(abs(BUCKETS.index(pick) - actual), 0)

def abusive(text):
    t = text.lower().translate(str.maketrans("013@$", "oieas"))
    return any(w in BAD or w.rstrip("s") in BAD for w in re.findall(r"[a-z]+", t))

def fallback(b):
    if b["wicket"]: what = "WICKET!"
    elif b["extra_type"]: what = f"{b['extra_type']}, {b['bat_runs'] + b['extra_runs']} run(s)."
    else: what = {0: "Dot ball.", 4: "FOUR!", 6: "SIX!"}.get(b["bat_runs"], f"{b['bat_runs']} run(s).")
    return f"Innings {b['innings']}, over {b['over'] + 1}: {what}"

FILLER = set("what is the s are current currently now please tell me in this match have has been so far "
             "of a there were was did happened happening".split())

def answer(question, s, balls, teams=()):
    """Drop filler words, then match the WHOLE rest, so names or unknown words are refused."""
    words = re.findall(r"[a-z]+", question.lower())
    q = " ".join(w for w in words if w not in FILLER)
    cur = [b for b in balls if b["innings"] == s["innings"]]
    recent = "; ".join(fallback(b) for b in cur[-6:]) or "no balls yet in this innings"
    facts = {
        r"score": f"{s['runs']}/{s['wickets']} after {s['overs']} overs",
        r"(how many )?wickets( fallen| down| gone)?": f"{s['wickets']} wickets have fallen",
        r"run rate": f"the run rate is {s['run_rate']}",
        r"(how many )?overs( completed| bowled| done)?":
            f"{s['legal_balls'] // 6} overs completed ({s['overs']} in overs.balls)",
        r"(recent|last|latest) (few )?(balls|deliveries)": recent,
        r"(how many )?fours( hit)?": f"{sum(b['bat_runs'] == 4 for b in cur)} fours",
        r"(how many )?sixes( hit)?": f"{sum(b['bat_runs'] == 6 for b in cur)} sixes",
        r"(how many )?extras": f"{sum(b['extra_runs'] for b in cur)} extra runs",
    }
    if teams and re.fullmatch(r"(which |who )?teams( playing)?|who playing", q):
        return f"{' and '.join(teams)} are playing."
    for pattern, fact in facts.items():
        if re.fullmatch(pattern, q):
            return f"Innings {s['innings']}: {fact}."
    return ("I don't have stored data to answer that. Ask about the score, wickets, run rate, "
            "overs, recent balls, fours, sixes, extras or teams.")
