from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.gamification import Achievement, XPLedger
from app.models.patient import Patient
from app.models.user import User
from app.schemas.gamification import (
    BadgeItem,
    GamificationStatusResponse,
    GroceryCartRequest,
    GroceryCartResponse,
    Match3ScoreRequest,
    Match3ScoreResponse,
    PlateComponents,
    PlateScoreResponse,
    QuizScoreRequest,
    QuizScoreResponse,
)
from app.services.gamification_service import (
    AVAILABLE_BADGES,
    calculate_level,
    score_healthy_plate,
)

router = APIRouter(prefix="/gamification", tags=["Gamification & Plate Builder"])

GROCERY_CATALOG = {
    "g1": {"name": "Fresh Organic Spinach", "healthy": True, "pts": 25, "reason": "Packed with glutathione and folate"},
    "g2": {"name": "Sugary Carbonated Cola", "healthy": False, "pts": -20, "reason": "High-fructose corn syrup drives hepatic fat"},
    "g3": {"name": "Wild Salmon Fillet", "healthy": True, "pts": 30, "reason": "Rich in anti-inflammatory EPA/DHA Omega-3s"},
    "g4": {"name": "Deep-Fried Potato Chips", "healthy": False, "pts": -25, "reason": "High oxidized trans-fats and high sodium"},
    "g5": {"name": "Rolled Oats (Unsweetened)", "healthy": True, "pts": 20, "reason": "Soluble beta-glucan fiber clears cholesterol"},
    "g6": {"name": "Packaged Ultra-Sweet Cookies", "healthy": False, "pts": -25, "reason": "Refined sugars and hydrogenated palm oil"},
    "g7": {"name": "Extra Virgin Olive Oil", "healthy": True, "pts": 25, "reason": "Oleic acid improves hepatic insulin sensitivity"},
    "g8": {"name": "Raw Walnuts & Almonds", "healthy": True, "pts": 25, "reason": "Arginine and polyphenols support ammonia clearance"},
}


async def _get_patient(user: User, db: AsyncSession) -> Patient:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        patient = Patient(
            user_id=user.id,
            name=user.full_name or "Player",
            age=30,
            gender="Other",
            height_cm=170.0,
            weight_kg=70.0,
        )
        db.add(patient)
        await db.commit()
        await db.refresh(patient)
    return patient


async def _get_total_xp(patient_id, db: AsyncSession) -> int:
    result = await db.execute(
        select(func.coalesce(func.sum(XPLedger.amount), 0)).where(
            XPLedger.patient_id == patient_id
        )
    )
    return int(result.scalar_one())


@router.get("/status", response_model=GamificationStatusResponse)
async def get_gamification_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve player XP, Level, progress percentage, and unlocked badges."""
    patient = await _get_patient(current_user, db)
    total_xp = await _get_total_xp(patient.id, db)
    level_info = calculate_level(total_xp)

    # Fetch earned achievements
    achievements_res = await db.execute(
        select(Achievement).where(Achievement.patient_id == patient.id)
    )
    earned = list(achievements_res.scalars().all())
    earned_ids = {a.badge_id: a.earned_at for a in earned}

    badge_list = []
    earned_badge_list = []

    for b in AVAILABLE_BADGES:
        is_unlocked = b["badge_id"] in earned_ids
        badge_item = BadgeItem(
            badge_id=b["badge_id"],
            badge_name=b["badge_name"],
            badge_icon=b["badge_icon"],
            description=b["description"],
            category=b["category"],
            is_unlocked=is_unlocked,
            earned_at=earned_ids.get(b["badge_id"]),
        )
        badge_list.append(badge_item)
        if is_unlocked:
            earned_badge_list.append(badge_item)

    return GamificationStatusResponse(
        total_xp=total_xp,
        level=level_info["level"],
        title=level_info["title"],
        progress_percent=level_info["progress_percent"],
        xp_to_next_level=level_info["xp_to_next_level"],
        badges_unlocked_count=len(earned_badge_list),
        total_badges_count=len(AVAILABLE_BADGES),
        earned_badges=earned_badge_list,
        available_badges=badge_list,
    )


@router.post("/plate-builder/score", response_model=PlateScoreResponse)
async def submit_plate_for_scoring(
    components: PlateComponents,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Score the patient's custom healthy plate, record XP in ledger,
    unlock eligible badges, and return results.
    """
    patient = await _get_patient(current_user, db)

    # 1. Compute meal score & XP
    result = score_healthy_plate(components.model_dump())
    xp_earned = result["xp_earned"]

    # 2. Record in XP Ledger
    ledger_entry = XPLedger(
        patient_id=patient.id,
        source="plate_builder_game",
        amount=xp_earned,
        details={
            "meal_score": result["meal_score"],
            "grade": result["grade"],
            "components": components.model_dump(),
        },
    )
    db.add(ledger_entry)

    # 3. Check for newly unlocked badges
    achievements_res = await db.execute(
        select(Achievement.badge_id).where(Achievement.patient_id == patient.id)
    )
    existing_badge_ids = set(achievements_res.scalars().all())

    newly_unlocked_badges: list[BadgeItem] = []

    for badge_id in result["badge_candidates"]:
        if badge_id not in existing_badge_ids:
            badge_def = next(
                (b for b in AVAILABLE_BADGES if b["badge_id"] == badge_id), None
            )
            if badge_def:
                new_ach = Achievement(
                    patient_id=patient.id,
                    badge_id=badge_def["badge_id"],
                    badge_name=badge_def["badge_name"],
                    badge_icon=badge_def["badge_icon"],
                    description=badge_def["description"],
                    category=badge_def["category"],
                )
                db.add(new_ach)
                existing_badge_ids.add(badge_id)
                newly_unlocked_badges.append(
                    BadgeItem(
                        badge_id=badge_def["badge_id"],
                        badge_name=badge_def["badge_name"],
                        badge_icon=badge_def["badge_icon"],
                        description=badge_def["description"],
                        category=badge_def["category"],
                        is_unlocked=True,
                    )
                )

    await db.flush()

    # 4. Calculate updated level
    total_xp = await _get_total_xp(patient.id, db)
    level_info = calculate_level(total_xp)

    return PlateScoreResponse(
        meal_score=result["meal_score"],
        grade=result["grade"],
        xp_earned=xp_earned,
        strengths=result["strengths"],
        improvements=result["improvements"],
        nutrition_breakdown=result["nutrition_breakdown"],
        new_badges_unlocked=newly_unlocked_badges,
        total_xp=total_xp,
        level=level_info["level"],
        title=level_info["title"],
        progress_percent=level_info["progress_percent"],
    )


@router.post("/quiz/score", response_model=QuizScoreResponse)
async def submit_quiz_for_scoring(
    body: QuizScoreRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Score the completed Liver Health Quiz, record XP in ledger under source='liver_quiz',
    enforce daily anti-farming cap, and return confirmed player status.
    """
    patient = await _get_patient(current_user, db)

    raw_xp = max(5, min(25, body.score * 5))

    now = datetime.now(timezone.utc)
    start_of_day = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)

    daily_quiz_xp_res = await db.execute(
        select(func.coalesce(func.sum(XPLedger.amount), 0)).where(
            XPLedger.patient_id == patient.id,
            XPLedger.source == "liver_quiz",
            XPLedger.timestamp >= start_of_day,
        )
    )
    daily_quiz_xp = int(daily_quiz_xp_res.scalar_one())
    daily_cap = 75

    daily_cap_reached = False
    message = ""

    if daily_quiz_xp >= daily_cap:
        xp_earned = 0
        daily_cap_reached = True
        message = "Daily quiz XP cap reached (75 XP/day). Great job practicing!"
    else:
        xp_earned = min(raw_xp, daily_cap - daily_quiz_xp)
        if daily_quiz_xp + xp_earned >= daily_cap:
            daily_cap_reached = True
            message = "You've earned maximum quiz XP for today. Come back tomorrow for more rewards!"
        else:
            message = f"Quiz completed! You earned +{xp_earned} XP."

        ledger_entry = XPLedger(
            patient_id=patient.id,
            source="liver_quiz",
            amount=xp_earned,
            details={
                "score": body.score,
                "total_questions": body.total_questions,
            },
        )
        db.add(ledger_entry)
        await db.flush()

    total_xp = await _get_total_xp(patient.id, db)
    level_info = calculate_level(total_xp)

    return QuizScoreResponse(
        xp_earned=xp_earned,
        total_xp=total_xp,
        level=level_info["level"],
        title=level_info["title"],
        progress_percent=level_info["progress_percent"],
        new_badges_unlocked=[],
        daily_cap_reached=daily_cap_reached,
        message=message,
    )


@router.post("/grocery/score", response_model=GroceryCartResponse)
async def submit_grocery_cart_for_scoring(
    body: GroceryCartRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Score the Smart Grocery Shopper cart, record XP in ledger under source='smart_grocery',
    enforce daily anti-farming cap (max 100 XP/day), and return confirmed player status.
    """
    patient = await _get_patient(current_user, db)

    score = 50
    feedback = []

    for item_id in body.selected_ids:
        item = GROCERY_CATALOG.get(item_id)
        if item:
            score += item["pts"]
            if item["healthy"]:
                feedback.append(f"✓ {item['name']}: {item['reason']}")
            else:
                feedback.append(f"⚠️ {item['name']}: {item['reason']}")

    final_score = max(0, min(100, score))
    if final_score >= 80:
        grade = "A (Hepatoprotective)"
        raw_xp = 50
    elif final_score >= 60:
        grade = "B (Moderate)"
        raw_xp = 30
    else:
        grade = "C (Needs Work)"
        raw_xp = 15

    now = datetime.now(timezone.utc)
    start_of_day = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)

    daily_grocery_xp_res = await db.execute(
        select(func.coalesce(func.sum(XPLedger.amount), 0)).where(
            XPLedger.patient_id == patient.id,
            XPLedger.source == "smart_grocery",
            XPLedger.timestamp >= start_of_day,
        )
    )
    daily_grocery_xp = int(daily_grocery_xp_res.scalar_one())
    daily_cap = 100

    daily_cap_reached = False
    message = ""

    if daily_grocery_xp >= daily_cap:
        xp_earned = 0
        daily_cap_reached = True
        message = "Daily grocery shopping XP limit reached (100 XP/day). Great job practicing!"
    else:
        xp_earned = min(raw_xp, daily_cap - daily_grocery_xp)
        if daily_grocery_xp + xp_earned >= daily_cap:
            daily_cap_reached = True
            message = "You've earned maximum grocery XP for today. Come back tomorrow for more rewards!"
        else:
            message = f"Shopping complete! You earned +{xp_earned} XP."

        ledger_entry = XPLedger(
            patient_id=patient.id,
            source="smart_grocery",
            amount=xp_earned,
            details={
                "cart_score": final_score,
                "grade": grade,
                "selected_ids": body.selected_ids,
            },
        )
        db.add(ledger_entry)
        await db.flush()

    total_xp = await _get_total_xp(patient.id, db)
    level_info = calculate_level(total_xp)

    return GroceryCartResponse(
        cart_score=final_score,
        grade=grade,
        xp_earned=xp_earned,
        feedback=feedback,
        total_xp=total_xp,
        level=level_info["level"],
        title=level_info["title"],
        progress_percent=level_info["progress_percent"],
        daily_cap_reached=daily_cap_reached,
        message=message,
    )


@router.post("/match3/score", response_model=Match3ScoreResponse)
async def submit_match3_for_scoring(
    body: Match3ScoreRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Score the completed Liver Match-3 game, record XP in ledger under source='liver_match3',
    enforce daily anti-farming cap (max 100 XP/day), and return confirmed player status.
    """
    patient = await _get_patient(current_user, db)

    # Base reward: +50 XP for completing round
    raw_xp = 50

    now = datetime.now(timezone.utc)
    start_of_day = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)

    daily_match3_xp_res = await db.execute(
        select(func.coalesce(func.sum(XPLedger.amount), 0)).where(
            XPLedger.patient_id == patient.id,
            XPLedger.source == "liver_match3",
            XPLedger.timestamp >= start_of_day,
        )
    )
    daily_match3_xp = int(daily_match3_xp_res.scalar_one())
    daily_cap = 100  # Cap at 100 XP per day (equivalent to 2 full Match-3 rounds)

    daily_cap_reached = False
    message = ""

    if daily_match3_xp >= daily_cap:
        xp_earned = 0
        daily_cap_reached = True
        message = "Daily Match-3 XP limit reached (100 XP/day). Great job practicing!"
    else:
        xp_earned = min(raw_xp, daily_cap - daily_match3_xp)
        if daily_match3_xp + xp_earned >= daily_cap:
            daily_cap_reached = True
            message = "You've earned maximum Match-3 XP for today. Come back tomorrow for more rewards!"
        else:
            message = f"Match-3 round completed! You earned +{xp_earned} XP."

        ledger_entry = XPLedger(
            patient_id=patient.id,
            source="liver_match3",
            amount=xp_earned,
            details={
                "score": body.score,
                "matches_cleared": body.matches_cleared,
                "moves_left": body.moves_left,
            },
        )
        db.add(ledger_entry)
        await db.flush()

    total_xp = await _get_total_xp(patient.id, db)
    level_info = calculate_level(total_xp)

    return Match3ScoreResponse(
        score=body.score,
        matches_cleared=body.matches_cleared,
        xp_earned=xp_earned,
        total_xp=total_xp,
        level=level_info["level"],
        title=level_info["title"],
        progress_percent=level_info["progress_percent"],
        daily_cap_reached=daily_cap_reached,
        message=message,
    )
