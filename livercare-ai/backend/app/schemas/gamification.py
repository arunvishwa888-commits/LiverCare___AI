from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class PlateComponents(BaseModel):
    vegetables: list[str] = []
    protein: list[str] = []
    grains: list[str] = []
    healthy_fats: list[str] = []
    fruit: list[str] = []
    hydration: str = "Water"


class BadgeItem(BaseModel):
    badge_id: str
    badge_name: str
    badge_icon: str
    description: str
    category: str
    is_unlocked: bool = False
    earned_at: Optional[datetime] = None


class PlateScoreResponse(BaseModel):
    meal_score: int
    grade: str
    xp_earned: int
    strengths: list[str]
    improvements: list[str]
    nutrition_breakdown: dict
    new_badges_unlocked: list[BadgeItem] = []
    total_xp: int
    level: int
    title: str
    progress_percent: int


class QuizScoreRequest(BaseModel):
    score: int = Field(..., ge=0, description="Number of correct answers")
    total_questions: int = Field(5, ge=1, description="Total questions in the quiz")


class QuizScoreResponse(BaseModel):
    xp_earned: int
    total_xp: int
    level: int
    title: str
    progress_percent: int
    new_badges_unlocked: list[BadgeItem] = []
    daily_cap_reached: bool = False
    message: str = ""


class GroceryCartRequest(BaseModel):
    selected_ids: list[str] = Field(..., description="Selected grocery item IDs")


class GroceryCartResponse(BaseModel):
    cart_score: int
    grade: str
    xp_earned: int
    feedback: list[str]
    total_xp: int
    level: int
    title: str
    progress_percent: int
    daily_cap_reached: bool = False
    message: str = ""


class Match3ScoreRequest(BaseModel):
    score: int = Field(..., ge=0, description="Final score in Match-3 game")
    matches_cleared: int = Field(..., ge=1, description="Number of 3+ combinations cleared")
    moves_left: int = Field(0, ge=0, description="Remaining moves")


class Match3ScoreResponse(BaseModel):
    score: int
    matches_cleared: int
    xp_earned: int
    total_xp: int
    level: int
    title: str
    progress_percent: int
    daily_cap_reached: bool = False
    message: str = ""


class GamificationStatusResponse(BaseModel):
    total_xp: int
    level: int
    title: str
    progress_percent: int
    xp_to_next_level: int
    badges_unlocked_count: int
    total_badges_count: int
    earned_badges: list[BadgeItem]
    available_badges: list[BadgeItem]
