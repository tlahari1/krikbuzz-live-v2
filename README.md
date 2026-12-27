# Krikbuzz Live (in progress)
## Run backend
    cd backend
    python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    export JWT_SECRET=<long random string>              # PowerShell: $env:JWT_SECRET="..."
    uvicorn app.main:app --workers 1
Without DATABASE_URL it uses local SQLite (development only). .env is not loaded automatically.
API docs: http://localhost:8000/docs
## Test
    cd backend && python -m unittest discover -s tests
## Status
See API.md. Run tests after installing requirements. Not yet verified on PostgreSQL.
