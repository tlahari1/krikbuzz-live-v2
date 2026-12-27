import unittest
from app.rules import abusive, answer, points
from app.scoring import state

class RuleTests(unittest.TestCase):
    def test_points(self):
        self.assertEqual([points("0-5", r) for r in (5, 6, 11)], [10, 3, 0])
    def test_moderation(self):
        self.assertTrue(abusive("you 1d1ot"))
        self.assertFalse(abusive("great shot"))
    def test_ask(self):
        self.assertIn("0/0", answer("What is the score?", state([]), []))
        self.assertIn("don't have", answer("How many sixes did Kohli hit?", state([]), []))

    def test_ask_phrasings(self):
        ball = dict(innings=1, over=0, bat_runs=4, extra_runs=0, extra_type=None, wicket=False)
        cases = {"What is the current score?": "4/0", "What's the score?": "4/0",
                 "How many wickets have fallen?": "0 wickets", "What is the current run rate?": "24.0",
                 "How many overs are completed?": "0 overs completed",
                 "What happened in the recent balls?": "FOUR", "Which teams are playing?": "A and B",
                 "What is Kohli's score?": "don't have", "What was the score yesterday?": "don't have"}
        for question, expected in cases.items():
            with self.subTest(question):
                self.assertIn(expected, answer(question, state([ball]), [ball], ["A", "B"]))
