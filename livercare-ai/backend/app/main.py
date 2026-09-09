import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.ai import router as ai_router
from app.api.auth import router as auth_router
from app.api.clinical import router as clinical_router
from app.api.gamification import router as gamification_router
from app.api.labs import router as labs_router
from app.api.nutrition import router as nutrition_router
from app.api.patients import router as patients_router
from app.api.rag import router as rag_router
from app.api.voice import router as voice_router
from app.api.workouts import router as workouts_router
from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="0.1.0",
    description="AI-Powered Liver Health Companion",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router, prefix="/api/auth")
app.include_router(patients_router, prefix="/api")
app.include_router(labs_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(nutrition_router, prefix="/api")
app.include_router(workouts_router, prefix="/api")
app.include_router(gamification_router, prefix="/api")
app.include_router(voice_router, prefix="/api")
app.include_router(rag_router, prefix="/api")
app.include_router(clinical_router, prefix="/api")


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "0.1.0"}


@app.on_event("startup")
async def startup_event():
    logger.info("LiverCare AI API is starting up...")
