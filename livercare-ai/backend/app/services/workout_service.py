"""
Workout Planner & Daily Routine Generator.

Features:
1. Rule-based weekly workout plan generator customized for Gym or Home-only with safety overrides.
2. Chronological Daily Routine generator merging Wake, Hydration, Meals, Medications, Workouts, and Sleep.
"""

import logging

logger = logging.getLogger(__name__)


def generate_weekly_workout_plan(patient: dict) -> dict:
    """
    Generate a transparent, rule-based 7-day workout plan
    based on fitness level, gym access, time availability, and limitations.
    """
    fitness_level = patient.get("fitness_level", "Intermediate")
    gym_access = patient.get("gym_access", False)
    home_only = patient.get("home_workout_only", True)
    minutes = max(15, min(120, patient.get("available_minutes_per_day", 30)))
    limitations = patient.get("exercise_limitations", "").strip()
    doctor_restrictions = patient.get("doctor_restrictions", "").strip()
    liver_condition = patient.get("existing_liver_disease", False)

    has_restrictions = bool(limitations or doctor_restrictions or liver_condition)

    # Determine workout modality & intensity
    if has_restrictions:
        intensity = "Low-Impact Therapeutic"
        modality = "Gentle Home Walking & Mobility" if home_only or not gym_access else "Low-Resistance Gym & Cardio"
        safety_notes = (
            f"Medical/Mobility Safety Notice: Active restrictions detected ({limitations or doctor_restrictions or 'Liver condition'}). "
            "High-intensity lifts and heavy valsalva maneuvers are omitted. Focus on steady aerobic fat oxidation and joint mobility. "
            "Consult your physician before attempting higher exertion."
        )
    else:
        intensity = "Moderate" if fitness_level in ["Beginner", "Intermediate"] else "Progressive"
        modality = "Home Calisthenics & Cardio" if home_only or not gym_access else "Comprehensive Gym Strength & Conditioning"
        safety_notes = "Standard exertion guidelines apply. Hydrate adequately before and during sessions."

    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    weekly_schedule = {}

    for i, day in enumerate(days):
        if i == 6:  # Sunday: Active Recovery
            weekly_schedule[day.lower()] = {
                "day": day,
                "focus": "Active Recovery & Deep Breathing",
                "duration_mins": 20,
                "intensity": "Very Low",
                "sections": {
                    "warmup": "Diaphragmatic deep breathing (5 mins)",
                    "main": "Gentle outdoor stroll or restorative yoga (10 mins)",
                    "cooldown": "Full-body passive stretches (5 mins)",
                },
                "exercises": [
                    {"name": "Box Breathing (4-4-4-4)", "reps_or_time": "5 mins", "category": "Breathing"},
                    {"name": "Gentle Walking", "reps_or_time": "10 mins", "category": "Cardio"},
                    {"name": "Hamstring & Spinal Twist Stretch", "reps_or_time": "5 mins", "category": "Stretching"},
                ],
            }
        elif i % 2 == 0:  # Mon, Wed, Fri
            if home_only or not gym_access:
                weekly_schedule[day.lower()] = {
                    "day": day,
                    "focus": "Aerobic Walking, Core & Mobility" if has_restrictions else "Home Bodyweight & Cardio Circuit",
                    "duration_mins": minutes,
                    "intensity": intensity,
                    "sections": {
                        "warmup": "Joint rotations & arm circles (5 mins)",
                        "main": f"{'Brisk Walking & Bodyweight Squats' if has_restrictions else 'Bodyweight squats, push-ups, mountain climbers'} ({minutes - 10} mins)",
                        "cooldown": "Calf & quad stretches (5 mins)",
                    },
                    "exercises": [
                        {"name": "Arm Circles & Hip Openers", "reps_or_time": "5 mins", "category": "Warm-up"},
                        {"name": "Brisk Walking / Step-ups", "reps_or_time": f"{max(10, minutes - 15)} mins", "category": "Cardio"},
                        {"name": "Assisted Chair Squats" if has_restrictions else "Bodyweight Squats", "reps_or_time": "3 sets x 12 reps", "category": "Strength"},
                        {"name": "Standing Calf Stretch", "reps_or_time": "5 mins", "category": "Cool-down"},
                    ],
                }
            else:  # Gym access
                weekly_schedule[day.lower()] = {
                    "day": day,
                    "focus": "Low-Impact Treadmill & Light Resistance" if has_restrictions else "Gym Hypertrophy & Zone-2 Cardio",
                    "duration_mins": minutes,
                    "intensity": intensity,
                    "sections": {
                        "warmup": "Treadmill incline walk (5 mins)",
                        "main": f"{'Seated leg press & lat pulldowns' if has_restrictions else 'Dumbbell bench press, goblet squats, rowing'} ({minutes - 10} mins)",
                        "cooldown": "Light cycling & foam rolling (5 mins)",
                    },
                    "exercises": [
                        {"name": "Incline Treadmill Walk", "reps_or_time": "10 mins", "category": "Cardio"},
                        {"name": "Seated Cable Lat Pulldown", "reps_or_time": "3 sets x 10 reps", "category": "Strength"},
                        {"name": "Dumbbell Goblet Squat", "reps_or_time": "3 sets x 10 reps", "category": "Strength"},
                        {"name": "Static Stretches & Foam Roll", "reps_or_time": "5 mins", "category": "Cool-down"},
                    ],
                }
        else:  # Tue, Thu, Sat
            weekly_schedule[day.lower()] = {
                "day": day,
                "focus": "Zone-2 Hepatic Fat Oxidation & Flexibility",
                "duration_mins": min(minutes, 35),
                "intensity": "Moderate-Low",
                "sections": {
                    "warmup": "Cat-cow & dynamic mobility (5 mins)",
                    "main": f"Steady-state walking or stationary cycling ({min(minutes, 35) - 10} mins)",
                    "cooldown": "Cobra stretch & child pose (5 mins)",
                },
                "exercises": [
                    {"name": "Cat-Cow Spine Flow", "reps_or_time": "5 mins", "category": "Mobility"},
                    {"name": "Zone-2 Steady Walking/Cycling", "reps_or_time": f"{min(minutes, 35) - 10} mins", "category": "Cardio"},
                    {"name": "Child's Pose & Deep Breathing", "reps_or_time": "5 mins", "category": "Cool-down"},
                ],
            }

    explanation = (
        f"Customized for {fitness_level} level with {minutes} minutes/day availability and "
        f"{'home workout access' if home_only else 'gym access'}. "
        f"{'Low-impact safety protocols applied due to restrictions.' if has_restrictions else 'Structured with balanced resistance and aerobic fat oxidation.'}"
    )

    return {
        "fitness_level": fitness_level,
        "modality": modality,
        "available_minutes_per_day": minutes,
        "safety_notes": safety_notes,
        "explanation": explanation,
        "weekly_schedule": weekly_schedule,
    }


def generate_daily_routine(patient: dict) -> dict:
    """
    Merge wake time, hydration, meals, medications, workouts, and sleep
    into an ordered chronological 24-hour routine.
    """
    sleep_hours = patient.get("sleep_hours", 7.5)
    meds = patient.get("current_medications", "").strip()
    water_goal = patient.get("water_intake_l", 2.5)

    # Base schedule
    timeline = [
        {
            "time": "06:30 AM",
            "type": "wake",
            "title": "Wake Up & Morning Hydration",
            "description": "Drink 500ml warm water with a slice of lemon to activate digestion.",
            "icon": "🌅",
            "completed": False,
        },
        {
            "time": "07:00 AM",
            "type": "workout",
            "title": "Scheduled Workout Slot",
            "description": f"Daily physical activity slot ({patient.get('available_minutes_per_day', 30)} mins) — Zone 2 cardio & mobility.",
            "icon": "🏋️",
            "completed": False,
        },
        {
            "time": "08:00 AM",
            "type": "meal",
            "title": "Breakfast Window",
            "description": "High-fiber breakfast with complex carbohydrates and lean protein.",
            "icon": "🥗",
            "completed": False,
        },
    ]

    if meds:
        timeline.append(
            {
                "time": "08:30 AM",
                "type": "medication",
                "title": "Morning Medication / Prescriptions",
                "description": f"Prescribed medications: {meds}",
                "icon": "💊",
                "completed": False,
            }
        )

    timeline.extend(
        [
            {
                "time": "10:30 AM",
                "type": "hydration",
                "title": "Mid-Morning Hydration & Movement",
                "description": "Drink 350ml water + 2-minute standing stretch break to avoid prolonged sitting.",
                "icon": "💧",
                "completed": False,
            },
            {
                "time": "01:00 PM",
                "type": "meal",
                "title": "Lunch Window",
                "description": "Liver-supportive balanced lunch (vegetables + legumes/lean protein + whole grain).",
                "icon": "🍲",
                "completed": False,
            },
            {
                "time": "03:30 PM",
                "type": "hydration",
                "title": "Afternoon Hydration",
                "description": "Drink 350ml green tea or water with antioxidants.",
                "icon": "🍵",
                "completed": False,
            },
            {
                "time": "05:00 PM",
                "type": "snack",
                "title": "Evening Healthy Snack",
                "description": "Roasted makhana, fruit, or handful of walnuts.",
                "icon": "🥜",
                "completed": False,
            },
            {
                "time": "07:30 PM",
                "type": "meal",
                "title": "Light Dinner",
                "description": "Easily digestible dinner at least 2.5 hours before bed.",
                "icon": "🍽️",
                "completed": False,
            },
        ]
    )

    if meds:
        timeline.append(
            {
                "time": "08:30 PM",
                "type": "medication",
                "title": "Evening Medication (if prescribed)",
                "description": "Follow clinician instructions regarding nighttime doses.",
                "icon": "💊",
                "completed": False,
            }
        )

    timeline.extend(
        [
            {
                "time": "09:30 PM",
                "type": "winddown",
                "title": "Screen-Free Wind-Down",
                "description": "Dim lights, read, or perform diaphragmatic breathing to prepare for sleep.",
                "icon": "📖",
                "completed": False,
            },
            {
                "time": "10:30 PM",
                "type": "sleep",
                "title": "Sleep & Hepatocyte Regeneration",
                "description": f"Targeting {sleep_hours} hours of restorative sleep for liver cellular repair.",
                "icon": "🌙",
                "completed": False,
            },
        ]
    )

    return {
        "date_today": "Today's Schedule",
        "hydration_target_liters": water_goal,
        "sleep_target_hours": sleep_hours,
        "timeline": timeline,
    }
