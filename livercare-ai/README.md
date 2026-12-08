# LiverCare AI 🩺

**Your AI-Powered Liver Health Companion**

Personalized health monitoring, nutrition guidance, workout plans, gamification, and AI-powered insights — all in one platform.

---

## Architecture

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| Backend | Python FastAPI (async) |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Auth | JWT (python-jose) + bcrypt |
| Containers | Docker Compose |

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose installed
- (Optional) Node.js 20+ and Python 3.11+ for local development without Docker

### Run with Docker (recommended)

```bash
cd livercare-ai
cp .env.example .env
docker-compose up --build
```

Then open:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs (Swagger)**: http://localhost:8000/docs

### Local Development (without Docker)

You'll need PostgreSQL and Redis running locally.

**Backend:**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
# Set DATABASE_URL in .env to point to your local Postgres
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## API Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|:---:|
| `GET` | `/health` | Health check | No |
| `POST` | `/api/auth/register` | Register new user | No |
| `POST` | `/api/auth/login` | Login | No |
| `GET` | `/api/auth/me` | Get current user | Yes |

---

## Project Structure

```
livercare-ai/
├── backend/
│   ├── app/
│   │   ├── api/            # Route handlers
│   │   │   └── auth.py
│   │   ├── core/           # Config, security, database
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   └── security.py
│   │   ├── models/         # SQLAlchemy models
│   │   │   └── user.py
│   │   ├── schemas/        # Pydantic schemas
│   │   │   └── user.py
│   │   ├── services/       # Business logic (future AI subsystems)
│   │   └── main.py
│   ├── alembic/            # Database migrations
│   ├── alembic.ini
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js App Router pages
│   │   │   ├── dashboard/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/     # Reusable UI components
│   │   ├── contexts/       # React contexts (auth)
│   │   └── lib/            # API client, utilities
│   ├── Dockerfile
│   ├── package.json
│   └── tailwind.config.ts
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql+asyncpg://livercare:livercare_pass@postgres:5432/livercare_db` |
| `REDIS_URL` | Redis connection string | `redis://redis:6379/0` |
| `JWT_SECRET_KEY` | Secret for JWT signing | `dev-secret-key-change-in-production` |
| `JWT_ALGORITHM` | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token expiry | `1440` (24h) |
| `CORS_ORIGINS` | Allowed CORS origins (JSON array) | `["http://localhost:3000"]` |
| `NEXT_PUBLIC_API_URL` | Backend URL for frontend | `http://localhost:8000` |

---

## Roadmap

- [x] Phase 0 — Project skeleton, auth, DB
- [ ] Phase 1 — Patient profile & registration wizard
- [ ] Phase 2 — Lab report upload + OCR extraction
- [ ] Phase 3 — AI health profile + risk indicator
- [ ] Phase 4 — Nutrition tracking + food photo recognition
- [ ] Phase 5 — Workout planner (gym + home)
- [ ] Phase 6 — Gamification (Healthy Plate Builder + XP)
- [ ] Phase 7–12 — Voice AI, RAG assistant, predictive analytics, dashboards

---

## Disclaimer

LiverCare AI provides educational information, lifestyle support, monitoring, and AI-assisted decision support. **It does not replace a qualified healthcare professional.**

## License

MIT
