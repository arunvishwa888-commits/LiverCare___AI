from datetime import datetime
from uuid import UUID
from typing import Optional
from pydantic import BaseModel, Field, field_validator, model_validator


# --- Grouped Sub-Schemas ---

class PersonalInfoSchema(BaseModel):
    name: str = Field(..., min_length=1, description="Patient's full name")
    age: int = Field(..., gt=0, lt=130, description="Age in years")
    gender: str = Field(..., description="Gender identity")
    height_cm: float = Field(..., gt=0, lt=300, description="Height in centimeters")
    weight_kg: float = Field(..., gt=0, lt=500, description="Weight in kilograms")
    blood_group: Optional[str] = "Unknown"
    occupation: Optional[str] = ""
    preferred_language: str = "English"
    emergency_contact: Optional[str] = ""


class MedicalHistorySchema(BaseModel):
    existing_liver_disease: bool = False
    disease_type: Optional[str] = ""
    diagnosis_date: Optional[str] = ""
    diabetes_status: Optional[str] = "None"
    bp_history: Optional[str] = "Normal"
    cholesterol_history: Optional[str] = "Normal"
    family_history: Optional[str] = ""
    previous_surgeries: Optional[str] = ""
    current_medications: Optional[str] = ""
    allergies: Optional[str] = ""
    other_conditions: Optional[str] = ""
    doctor_restrictions: Optional[str] = ""


class LifestyleSchema(BaseModel):
    alcohol_consumption: str = "None"
    smoking_status: str = "Non-Smoker"
    water_intake_l: float = Field(2.0, ge=0, le=20)
    sleep_hours: float = Field(7.0, ge=0, le=24)
    sleep_quality: str = "Good"
    daily_activity_level: str = "Moderate"
    exercise_frequency: str = "3-4 times/week"
    stress_level: str = "Moderate"
    sedentary_hours: float = Field(6.0, ge=0, le=24)


class FoodPreferencesSchema(BaseModel):
    diet_type: str = "Non-Vegetarian"
    cuisine_preference: Optional[str] = "Indian"
    food_allergies: Optional[str] = ""
    food_dislikes: Optional[str] = ""
    typical_breakfast: Optional[str] = ""
    typical_lunch: Optional[str] = ""
    typical_dinner: Optional[str] = ""
    snack_habits: Optional[str] = ""
    sugary_drink_frequency: str = "Rarely"
    fried_food_frequency: str = "Rarely"
    budget_preference: str = "Moderate"


class FitnessSchema(BaseModel):
    fitness_level: str = "Intermediate"
    gym_access: bool = False
    home_workout_only: bool = True
    available_minutes_per_day: int = Field(30, ge=5, le=300)
    home_equipment: Optional[str] = "None / Bodyweight"
    exercise_limitations: Optional[str] = ""


# --- Main Patient Schemas ---

class PatientCreate(BaseModel):
    # Personal
    name: str = Field(..., min_length=1)
    age: int = Field(..., gt=0, lt=130)
    gender: str = Field(...)
    height_cm: float = Field(..., gt=0, lt=300)
    weight_kg: float = Field(..., gt=0, lt=500)
    blood_group: Optional[str] = ""
    occupation: Optional[str] = ""
    preferred_language: str = "English"
    emergency_contact: Optional[str] = ""

    # Medical
    existing_liver_disease: bool = False
    disease_type: Optional[str] = ""
    diagnosis_date: Optional[str] = ""
    diabetes_status: Optional[str] = "None"
    bp_history: Optional[str] = "Normal"
    cholesterol_history: Optional[str] = "Normal"
    family_history: Optional[str] = ""
    previous_surgeries: Optional[str] = ""
    current_medications: Optional[str] = ""
    allergies: Optional[str] = ""
    other_conditions: Optional[str] = ""
    doctor_restrictions: Optional[str] = ""

    # Lifestyle
    alcohol_consumption: str = "None"
    smoking_status: str = "Non-Smoker"
    water_intake_l: float = Field(2.0, ge=0, le=20)
    sleep_hours: float = Field(7.0, ge=0, le=24)
    sleep_quality: str = "Good"
    daily_activity_level: str = "Moderate"
    exercise_frequency: str = "3-4 times/week"
    stress_level: str = "Moderate"
    sedentary_hours: float = Field(6.0, ge=0, le=24)

    # Food
    diet_type: str = "Non-Vegetarian"
    cuisine_preference: Optional[str] = "Indian"
    food_allergies: Optional[str] = ""
    food_dislikes: Optional[str] = ""
    typical_breakfast: Optional[str] = ""
    typical_lunch: Optional[str] = ""
    typical_dinner: Optional[str] = ""
    snack_habits: Optional[str] = ""
    sugary_drink_frequency: str = "Rarely"
    fried_food_frequency: str = "Rarely"
    budget_preference: str = "Moderate"

    # Fitness
    fitness_level: str = "Intermediate"
    gym_access: bool = False
    home_workout_only: bool = True
    available_minutes_per_day: int = Field(30, ge=5, le=300)
    home_equipment: Optional[str] = "None / Bodyweight"
    exercise_limitations: Optional[str] = ""


class PatientUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = Field(None, gt=0, lt=130)
    gender: Optional[str] = None
    height_cm: Optional[float] = Field(None, gt=0, lt=300)
    weight_kg: Optional[float] = Field(None, gt=0, lt=500)
    blood_group: Optional[str] = None
    occupation: Optional[str] = None
    preferred_language: Optional[str] = None
    emergency_contact: Optional[str] = None

    existing_liver_disease: Optional[bool] = None
    disease_type: Optional[str] = None
    diagnosis_date: Optional[str] = None
    diabetes_status: Optional[str] = None
    bp_history: Optional[str] = None
    cholesterol_history: Optional[str] = None
    family_history: Optional[str] = None
    previous_surgeries: Optional[str] = None
    current_medications: Optional[str] = None
    allergies: Optional[str] = None
    other_conditions: Optional[str] = None
    doctor_restrictions: Optional[str] = None

    alcohol_consumption: Optional[str] = None
    smoking_status: Optional[str] = None
    water_intake_l: Optional[float] = None
    sleep_hours: Optional[float] = None
    sleep_quality: Optional[str] = None
    daily_activity_level: Optional[str] = None
    exercise_frequency: Optional[str] = None
    stress_level: Optional[str] = None
    sedentary_hours: Optional[float] = None

    diet_type: Optional[str] = None
    cuisine_preference: Optional[str] = None
    food_allergies: Optional[str] = None
    food_dislikes: Optional[str] = None
    typical_breakfast: Optional[str] = None
    typical_lunch: Optional[str] = None
    typical_dinner: Optional[str] = None
    snack_habits: Optional[str] = None
    sugary_drink_frequency: Optional[str] = None
    fried_food_frequency: Optional[str] = None
    budget_preference: Optional[str] = None

    fitness_level: Optional[str] = None
    gym_access: Optional[bool] = None
    home_workout_only: Optional[bool] = None
    available_minutes_per_day: Optional[int] = None
    home_equipment: Optional[str] = None
    exercise_limitations: Optional[str] = None


class PatientResponse(BaseModel):
    id: UUID
    user_id: UUID
    name: str
    age: int
    gender: str
    height_cm: float
    weight_kg: float
    bmi: float
    blood_group: Optional[str]
    occupation: Optional[str]
    preferred_language: str
    emergency_contact: Optional[str]

    existing_liver_disease: bool
    disease_type: Optional[str]
    diagnosis_date: Optional[str]
    diabetes_status: Optional[str]
    bp_history: Optional[str]
    cholesterol_history: Optional[str]
    family_history: Optional[str]
    previous_surgeries: Optional[str]
    current_medications: Optional[str]
    allergies: Optional[str]
    other_conditions: Optional[str]
    doctor_restrictions: Optional[str]

    alcohol_consumption: str
    smoking_status: str
    water_intake_l: float
    sleep_hours: float
    sleep_quality: str
    daily_activity_level: str
    exercise_frequency: str
    stress_level: str
    sedentary_hours: float

    diet_type: str
    cuisine_preference: Optional[str]
    food_allergies: Optional[str]
    food_dislikes: Optional[str]
    typical_breakfast: Optional[str]
    typical_lunch: Optional[str]
    typical_dinner: Optional[str]
    snack_habits: Optional[str]
    sugary_drink_frequency: str
    fried_food_frequency: str
    budget_preference: str

    fitness_level: str
    gym_access: bool
    home_workout_only: bool
    available_minutes_per_day: int
    home_equipment: Optional[str]
    exercise_limitations: Optional[str]

    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
