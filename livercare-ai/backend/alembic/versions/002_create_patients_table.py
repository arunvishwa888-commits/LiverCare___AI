"""Create patients table

Revision ID: 002
Revises: 001
Create Date: 2024-01-02 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import UUID

# revision identifiers, used by Alembic.
revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "patients",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            unique=True,
            index=True,
            nullable=False,
        ),
        # Personal
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("age", sa.Integer(), nullable=False),
        sa.Column("gender", sa.String(50), nullable=False),
        sa.Column("height_cm", sa.Float(), nullable=False),
        sa.Column("weight_kg", sa.Float(), nullable=False),
        sa.Column("blood_group", sa.String(10), nullable=True, server_default=""),
        sa.Column("occupation", sa.String(255), nullable=True, server_default=""),
        sa.Column("preferred_language", sa.String(50), nullable=False, server_default="English"),
        sa.Column("emergency_contact", sa.String(255), nullable=True, server_default=""),
        # Medical
        sa.Column("existing_liver_disease", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("disease_type", sa.String(255), nullable=True, server_default=""),
        sa.Column("diagnosis_date", sa.String(100), nullable=True, server_default=""),
        sa.Column("diabetes_status", sa.String(100), nullable=True, server_default="None"),
        sa.Column("bp_history", sa.String(100), nullable=True, server_default="Normal"),
        sa.Column("cholesterol_history", sa.String(100), nullable=True, server_default="Normal"),
        sa.Column("family_history", sa.Text(), nullable=True, server_default=""),
        sa.Column("previous_surgeries", sa.Text(), nullable=True, server_default=""),
        sa.Column("current_medications", sa.Text(), nullable=True, server_default=""),
        sa.Column("allergies", sa.Text(), nullable=True, server_default=""),
        sa.Column("other_conditions", sa.Text(), nullable=True, server_default=""),
        sa.Column("doctor_restrictions", sa.Text(), nullable=True, server_default=""),
        # Lifestyle
        sa.Column("alcohol_consumption", sa.String(100), nullable=False, server_default="None"),
        sa.Column("smoking_status", sa.String(100), nullable=False, server_default="Non-Smoker"),
        sa.Column("water_intake_l", sa.Float(), nullable=False, server_default="2.0"),
        sa.Column("sleep_hours", sa.Float(), nullable=False, server_default="7.0"),
        sa.Column("sleep_quality", sa.String(50), nullable=False, server_default="Good"),
        sa.Column("daily_activity_level", sa.String(100), nullable=False, server_default="Moderate"),
        sa.Column("exercise_frequency", sa.String(100), nullable=False, server_default="3-4 times/week"),
        sa.Column("stress_level", sa.String(50), nullable=False, server_default="Moderate"),
        sa.Column("sedentary_hours", sa.Float(), nullable=False, server_default="6.0"),
        # Food Preferences
        sa.Column("diet_type", sa.String(100), nullable=False, server_default="Non-Vegetarian"),
        sa.Column("cuisine_preference", sa.String(255), nullable=True, server_default="Indian"),
        sa.Column("food_allergies", sa.Text(), nullable=True, server_default=""),
        sa.Column("food_dislikes", sa.Text(), nullable=True, server_default=""),
        sa.Column("typical_breakfast", sa.Text(), nullable=True, server_default=""),
        sa.Column("typical_lunch", sa.Text(), nullable=True, server_default=""),
        sa.Column("typical_dinner", sa.Text(), nullable=True, server_default=""),
        sa.Column("snack_habits", sa.Text(), nullable=True, server_default=""),
        sa.Column("sugary_drink_frequency", sa.String(100), nullable=False, server_default="Rarely"),
        sa.Column("fried_food_frequency", sa.String(100), nullable=False, server_default="Rarely"),
        sa.Column("budget_preference", sa.String(50), nullable=False, server_default="Moderate"),
        # Fitness
        sa.Column("fitness_level", sa.String(50), nullable=False, server_default="Intermediate"),
        sa.Column("gym_access", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("home_workout_only", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("available_minutes_per_day", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("home_equipment", sa.Text(), nullable=True, server_default="None / Bodyweight"),
        sa.Column("exercise_limitations", sa.Text(), nullable=True, server_default=""),
        # Timestamps
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )


def downgrade() -> None:
    op.drop_table("patients")
