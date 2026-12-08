from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class FoodItemSchema(BaseModel):
    name: str
    portion: str = "1 serving"
    calories: float
    macros: dict = {}
    liver_benefits: Optional[str] = None


class FoodLogCreate(BaseModel):
    meal_type: str = Field("breakfast", pattern="^(breakfast|lunch|dinner|snack)$")
    input_method: str = Field("manual", pattern="^(manual|text|voice|photo)$")
    food_items: list[FoodItemSchema] = []
    estimated_calories: float = 0.0
    estimated_macros: dict = {}
    image_url: Optional[str] = None
    confidence: float = 1.0
    notes: Optional[str] = ""


class FoodLogResponse(BaseModel):
    id: UUID
    patient_id: UUID
    timestamp: datetime
    meal_type: str
    input_method: str
    food_items: list
    estimated_calories: float
    estimated_macros: dict
    image_url: Optional[str]
    confidence: float
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class MealSuggestionItem(BaseModel):
    meal_slot: str
    time_window: str
    dish_name: str
    serving: str
    calories: float
    macros: dict
    why_suggested: str
    image_url: Optional[str] = None
    spoken_explanation: Optional[dict[str, str]] = None


class MealPlanResponse(BaseModel):
    diet_type: str
    cuisine_preference: str
    daily_target_calories: float
    daily_totals: dict
    meals: list[MealSuggestionItem]
    explanation: Optional[str] = None
    care_level_context: Optional[dict] = None
    hydration_target_liters: float
    clinical_rationale: str


class FoodPhotoRecognitionResponse(BaseModel):
    detected_dish: str
    confidence: float
    confidence_level: str
    calorie_range: dict
    macros: dict
    portion_estimate: str
    liver_benefits: str
    disclaimer: str


class MealAlternativeItem(BaseModel):
    dish_name: str
    serving: str
    calories: float
    macros: dict
    liver_benefits: str
    image_url: Optional[str] = None
    spoken_explanation: Optional[dict[str, str]] = None
    substitution_reason: dict[str, str]
    nutritional_comparison: dict[str, Any]


class MealAlternativesResponse(BaseModel):
    meal_slot: str
    current_dish: str
    patient_constraints_applied: dict
    alternatives: list[MealAlternativeItem]


class ReplaceMealRequest(BaseModel):
    meal_slot: str
    replaced_dish: str
    replacement_dish: str
    log_to_diary: bool = True


class ReplaceMealResponse(BaseModel):
    success: bool
    message: str
    meal_slot: str
    new_meal: MealSuggestionItem
    updated_daily_totals: dict
    diary_entry_id: Optional[UUID] = None
