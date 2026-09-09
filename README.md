# 🫁 LiverCare AI

**AI-Powered Comprehensive Liver Health Companion & Clinical Decision Support Platform**

Personalized health monitoring, nutrition guidance, workout plans, gamification, lab report analysis, and AI-powered insights.

---

## 📁 Repository Structure

```
├── src/                      # LiverCare AI React Prototype / Interactive UI
├── index.html                # Entry HTML for Vite application
├── vite.config.ts            # Vite build configuration
├── package.json              # UI dependencies & scripts
│
└── livercare-ai/             # Full-Stack Platform Application
    ├── backend/              # Python FastAPI async backend (AI, Auth, Alembic, DB)
    ├── frontend/             # Next.js 14 App Router + Tailwind CSS web app
    ├── docker-compose.yml    # Docker Compose multi-container setup (Postgres, Redis, API, Web)
    └── README.md             # Full-stack setup & architecture documentation
```

---

## 🚀 Quick Start

### 1. Interactive UI Prototype (Vite + React)

```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev
```

### 2. Full-Stack Application (Docker Compose)

```bash
cd livercare-ai
cp .env.example .env
docker-compose up --build
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **Swagger Docs**: http://localhost:8000/docs

---

## 🛠️ Tech Stack

- **UI Prototype**: React 18, TypeScript, Vite
- **Full-Stack Frontend**: Next.js 14, React, Tailwind CSS, TypeScript
- **Backend**: Python FastAPI, SQLAlchemy, Alembic, Pydantic
- **Data & Cache**: PostgreSQL 16, Redis 7
- **AI & ML**: Scikit-learn, Google AI / Gemini API
- **Containerization**: Docker, Docker Compose

---

## 📄 License

MIT License
