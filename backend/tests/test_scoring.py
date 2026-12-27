import random, unittest
from app.scoring import next_ball, state

def b(kind=None, bat=0, extra=0, wicket=False, innings=1):
    return dict(innings=innings, extra_type=kind, bat_runs=bat, extra_runs=extra, wicket=wicket)

class ScoringTests(unittest.TestCase):
    def test_extras_and_legal_balls(self):
        s = state([b("wide", extra=1), b("noball", bat=4, extra=1), b("bye", extra=2), b(wicket=True)])
        self.assertEqual((s["runs"], s["wickets"], s["legal_balls"]), (8, 1, 2))

    def test_innings_rollover(self):
        for history in ([b()] * 120, [b(wicket=True)] * 10):
            n = next_ball(history)
            self.assertEqual((n["innings"], n["over"]), (2, 0))

    def test_long_run(self):
        rng, balls = random.Random(1), []
        for _ in range(2000):
            balls.append(next_ball(balls, rng))
            s = state(balls)
            self.assertTrue(s["legal_balls"] <= 120 and s["wickets"] <= 10)
