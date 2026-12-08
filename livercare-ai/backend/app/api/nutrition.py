import os
import uuid
from datetime import datetime, timezone, date, timedelta

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.food_log import FoodLogEntry
from app.models.patient import Patient
from app.models.user import User
from app.schemas.nutrition import (
    FoodLogCreate,
    FoodLogResponse,
    FoodPhotoRecognitionResponse,
    MealPlanResponse,
    MealAlternativesResponse,
    MealSuggestionItem,
    ReplaceMealRequest,
    ReplaceMealResponse,
)
from app.services.nutrition_service import (
    classify_food_photo,
    generate_daily_meal_plan,
    get_meal_alternatives,
    lookup_food_nutrition,
    FOOD_NUTRITION_DATABASE,
)
from app.services.plan_integration_service import (
    enrich_diet_plan_with_care_level,
    get_care_level_context,
)

router = APIRouter(prefix="/nutrition", tags=["Personalized Nutrition & Food AI"])

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads", "food")
os.makedirs(UPLOAD_DIR, exist_ok=True)


async def _get_patient(user: User, db: AsyncSession) -> Patient:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found. Complete profile registration first.",
        )
    return patient


@router.get("/lookup")
async def lookup_food(
    query: str = Query(..., min_length=1),
    portion: float = Query(1.0, ge=0.2, le=5.0),
):
    """Search nutritional database for food calorie and macro metrics."""
    try:
        return lookup_food_nutrition(query, portion)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/recognize-photo", response_model=FoodPhotoRecognitionResponse)
async def recognize_food_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Accept an uploaded food image, classify the dish, and estimate
    approximate calories & macros with uncertainty indicators.
    """
    await _get_patient(current_user, db)
    file_bytes = await file.read()
    try:
        return classify_food_photo(file.filename, file_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/meal-plan", response_model=MealPlanResponse)
async def get_meal_plan(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate an explainable daily meal suggestion plan customized to the patient's
    dietary preferences, cuisine, and clinical liver score.
    """
    patient = await _get_patient(current_user, db)
    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
    care_context = await get_care_level_context(patient, db)
    patient_dict["care_level"] = care_context.get("care_level", 1)
    patient_dict["care_context"] = care_context
    raw_plan = generate_daily_meal_plan(patient_dict)
    return enrich_diet_plan_with_care_level(raw_plan, care_context)


@router.get("/meal-plan/alternatives", response_model=MealAlternativesResponse)
async def get_meal_plan_alternatives(
    meal_slot: str = Query(..., description="Meal slot: Breakfast, Lunch, Evening Snack, Dinner"),
    current_dish: str = Query(..., description="Current dish name"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Fetch 2-3 nutritionally comparable, constraint-compliant alternatives
    for a meal slot, respecting patient diet type, cuisine, allergies, dislikes, and restrictions.
    """
    patient = await _get_patient(current_user, db)
    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
    return get_meal_alternatives(patient_dict, meal_slot, current_dish)


@router.post("/meal-plan/replace", response_model=ReplaceMealResponse)
async def replace_meal_in_plan(
    body: ReplaceMealRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Replace a meal slot with a chosen alternative and sync it into the patient's food diary.
    """
    patient = await _get_patient(current_user, db)
    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}

    # Locate replacement dish in FOOD_NUTRITION_DATABASE
    dish_clean = body.replacement_dish.strip().lower()
    dish_data = None
    for name, data in FOOD_NUTRITION_DATABASE.items():
        if name in dish_clean or dish_clean in name:
            dish_data = data
            dish_name = name.title()
            break
    if not dish_data:
        dish_name = body.replacement_dish.title()
        dish_data = {
            "serving": "1 serving",
            "calories": 250,
            "carbs": 30,
            "protein": 12,
            "fat": 8,
            "fiber": 5,
            "liver_benefits": "Balanced replacement meal supporting liver wellness.",
            "image_url": "/images/food/oatmeal_berries_walnuts.jpg",
            "spoken_explanation": {},
        }

    slot_times = {
        "breakfast": "07:30 AM – 08:30 AM",
        "lunch": "12:30 PM – 01:30 PM",
        "evening snack": "04:30 PM – 05:00 PM",
        "snack": "04:30 PM – 05:00 PM",
        "dinner": "07:30 PM – 08:30 PM",
    }
    time_window = slot_times.get(body.meal_slot.strip().lower(), "12:30 PM – 01:30 PM")

    new_meal = MealSuggestionItem(
        meal_slot=body.meal_slot,
        time_window=time_window,
        dish_name=dish_name,
        serving=dish_data["serving"],
        calories=float(dish_data["calories"]),
        macros={
            "carbs_g": float(dish_data["carbs"]),
            "protein_g": float(dish_data["protein"]),
            "fat_g": float(dish_data["fat"]),
            "fiber_g": float(dish_data["fiber"]),
        },
        why_suggested=f"Alternative selected: {dish_data['liver_benefits']}",
        image_url=dish_data.get("image_url", "/images/food/oatmeal_berries_walnuts.jpg"),
        spoken_explanation=dish_data.get("spoken_explanation", {}),
    )

    diary_id = None
    if body.log_to_diary:
        meal_type_map = {
            "breakfast": "breakfast",
            "lunch": "lunch",
            "evening snack": "snack",
            "snack": "snack",
            "dinner": "dinner",
        }
        m_type = meal_type_map.get(body.meal_slot.strip().lower(), "lunch")

        entry = FoodLogEntry(
            patient_id=patient.id,
            meal_type=m_type,
            input_method="substitution",
            food_items=[{
                "name": dish_name,
                "portion": dish_data["serving"],
                "calories": dish_data["calories"],
                "macros": {
                    "carbs_g": dish_data["carbs"],
                    "protein_g": dish_data["protein"],
                    "fat_g": dish_data["fat"],
                    "fiber_g": dish_data["fiber"],
                },
                "liver_benefits": dish_data["liver_benefits"],
            }],
            estimated_calories=float(dish_data["calories"]),
            estimated_macros={
                "carbs_g": float(dish_data["carbs"]),
                "protein_g": float(dish_data["protein"]),
                "fat_g": float(dish_data["fat"]),
                "fiber_g": float(dish_data["fiber"]),
            },
            image_url=dish_data.get("image_url"),
            confidence=1.0,
            notes=f"Substituted '{body.replaced_dish}' with '{dish_name}' via Meal Plan alternatives.",
        )
        db.add(entry)
        await db.flush()
        await db.refresh(entry)
        diary_id = entry.id

    # Recalculate baseline plan totals with substitution
    full_plan = generate_daily_meal_plan(patient_dict)
    updated_meals = []
    for m in full_plan["meals"]:
        if m["meal_slot"].strip().lower() == body.meal_slot.strip().lower():
            updated_meals.append(new_meal.model_dump())
        else:
            updated_meals.append(m)

    updated_totals = {
        "calories": sum(m["calories"] for m in updated_meals),
        "carbs_g": round(sum(m["macros"]["carbs_g"] for m in updated_meals), 1),
        "protein_g": round(sum(m["macros"]["protein_g"] for m in updated_meals), 1),
        "fat_g": round(sum(m["macros"]["fat_g"] for m in updated_meals), 1),
        "fiber_g": round(sum(m["macros"]["fiber_g"] for m in updated_meals), 1),
    }

    return ReplaceMealResponse(
        success=True,
        message=f"Successfully substituted with {dish_name}" + (" and recorded to Food Diary." if diary_id else "."),
        meal_slot=body.meal_slot,
        new_meal=new_meal,
        updated_daily_totals=updated_totals,
        diary_entry_id=diary_id,
    )


@router.post("/log", response_model=FoodLogResponse, status_code=status.HTTP_201_CREATED)
async def log_food_entry(
    body: FoodLogCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Log a meal entry (manual text or verified photo recognition)."""
    patient = await _get_patient(current_user, db)

    entry = FoodLogEntry(
        patient_id=patient.id,
        meal_type=body.meal_type,
        input_method=body.input_method,
        food_items=[item.model_dump() for item in body.food_items],
        estimated_calories=body.estimated_calories,
        estimated_macros=body.estimated_macros,
        image_url=body.image_url,
        confidence=body.confidence,
        notes=body.notes,
    )
    db.add(entry)
    await db.flush()
    await db.refresh(entry)
    return entry


@router.get("/logs/today", response_model=list[FoodLogResponse])
async def get_today_food_logs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all food entries logged today by the patient (UTC date)."""
    patient = await _get_patient(current_user, db)
    today_start = datetime.combine(date.today(), datetime.min.time(), tzinfo=timezone.utc)
    today_end = today_start + timedelta(days=1)
    result = await db.execute(
        select(FoodLogEntry)
        .where(
            and_(
                FoodLogEntry.patient_id == patient.id,
                FoodLogEntry.timestamp >= today_start,
                FoodLogEntry.timestamp < today_end,
            )
        )
        .order_by(FoodLogEntry.timestamp.desc())
    )
    return list(result.scalars().all())
