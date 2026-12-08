from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class StageScoresResponse(BaseModel):
    """Calculated non-invasive biomarker scores."""
    patient_id: UUID
    age: int
    ast: Optional[float] = None
    alt: Optional[float] = None
    platelet_count: Optional[float] = None
    fib4_score: Optional[float] = None
    fib4_risk: str = "Unknown"
    fib4_interpretation: Optional[dict[str, str]] = None
    apri_score: Optional[float] = None
    apri_risk: str = "Unknown"
    apri_interpretation: Optional[dict[str, str]] = None
    ast_alt_ratio: Optional[float] = None
    lab_date: Optional[datetime] = None


class StageAssessmentResponse(BaseModel):
    """Full stage assessment & Care-Level classification."""
    id: UUID
    patient_id: UUID
    assessment_date: datetime
    disease_state: str
    steatosis_status: str
    fibrosis_risk: str
    confirmed_fibrosis_stage: Optional[str] = None
    fib4_score: Optional[float] = None
    apri_score: Optional[float] = None
    care_level: int
    care_level_title: str
    care_level_badge: str
    previous_care_level: Optional[int] = None
    stage_changed: bool
    plan_update_required: bool
    assessment_confidence: float
    assessment_confidence_pct: int
    assessment_limitations: str
    clinical_review_required: bool
    clinical_review_status: str
    contributing_factors: list[str]
    care_level_summary: str
    created_at: datetime


class StageHistoryItem(BaseModel):
    """Single historical stage assessment item for the dashboard timeline."""
    id: UUID
    assessment_date: datetime
    care_level: int
    care_level_title: str
    previous_care_level: Optional[int] = None
    transition_type: str  # "initial", "improved", "increased", "maintained"
    transition_title: str
    disease_state: str
    steatosis_status: str
    fibrosis_risk: str
    fib4_score: Optional[float] = None
    apri_score: Optional[float] = None
    clinical_review_required: bool
    main_reason: str
    factors_summary: list[str]


class StageHistoryResponse(BaseModel):
    """Timeline history of all assessments for a patient."""
    patient_id: UUID
    history: list[StageHistoryItem]


class ReassessResponse(BaseModel):
    """Response returned when triggering dynamic reassessment."""
    assessment: StageAssessmentResponse
    stage_changed: bool
    plan_update_required: bool
    diet_updated: bool
    workout_updated: bool
    message: str
