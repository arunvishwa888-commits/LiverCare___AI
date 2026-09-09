from typing import Any, Optional
from pydantic import BaseModel, Field


class ScoreDetail(BaseModel):
    """Detailed score breakdown with explainability factors."""
    score: float = Field(..., ge=0, le=100)
    factors: list[str] = []


class HealthScoresResponse(BaseModel):
    """All 9 health profile scores."""
    liver_health: ScoreDetail
    lifestyle: ScoreDetail
    nutrition: ScoreDetail
    exercise: ScoreDetail
    hydration: ScoreDetail
    sleep: ScoreDetail
    medication_adherence: ScoreDetail
    lab_trend: ScoreDetail
    overall_progress: ScoreDetail


class FactorItem(BaseModel):
    """Top factor contributing to risk model output."""
    feature: str
    importance: float
    value: float


class RiskPredictionResponse(BaseModel):
    """Explainable AI Risk Indicator response."""
    prediction: str = Field(..., description="Risk category: Low, Moderate, or Elevated")
    confidence: float = Field(..., ge=0, le=1)
    probabilities: dict[str, float]
    top_factors: list[FactorItem]
    explanation: str
    disclaimer: str


class FullHealthProfileResponse(BaseModel):
    """Aggregated response combining health scores and explainable risk analysis."""
    scores: HealthScoresResponse
    risk: RiskPredictionResponse
