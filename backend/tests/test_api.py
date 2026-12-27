import importlib.util, os, tempfile, unittest
ready = all(importlib.util.find_spec(m) for m in ("fastapi", "sqlalchemy", "httpx", "bcrypt"))

@unittest.skipUnless(ready, "backend packages not installed")
class ApiTests(unittest.TestCase):
    def test_flow(self):
        os.environ["DATABASE_URL"] = "sqlite:///" + tempfile.mktemp()  # never your real DB
        os.environ["JWT_SECRET"] = "test-secret-" * 4
        os.environ.pop("GEMINI_API_KEY", None)
        from fastapi.testclient import TestClient
        from app.main import app
        with TestClient(app) as c:
            u = {"email": "a@example.com", "password": "password123", "name": "A"}
            h = {"Authorization": "Bearer " + c.post("/api/auth/signup", json=u).json()["token"]}
            url = "/api/matches/demo/"
            self.assertEqual(c.post(url + "simulate", headers=h).status_code, 403)
            p = {"innings": 1, "over": 5, "bucket": "0-5"}
            self.assertEqual(c.post(url + "predictions", json=p, headers=h).status_code, 201)
            self.assertEqual(c.post(url + "predictions", json=p, headers=h).status_code, 409)
            self.assertEqual(c.post(url + "chat", json={"text": "idiot"}, headers=h).status_code, 422)
            codes = [c.post(url + "chat", json={"text": "hi"}, headers=h).status_code for _ in range(6)]
            self.assertEqual(codes, [201] * 5 + [429])
            r = c.post(url + "ask", json={"question": "Which teams are playing?"})
            self.assertIn("Demo XI", r.json()["answer"])
            with c.websocket_connect("/ws?matchId=demo&since=0") as ws:
                self.assertEqual(ws.receive_json()["seq"], 1)
