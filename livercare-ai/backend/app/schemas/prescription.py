from datetime import date, datetime, time
from typing import Any, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class PrescriptionItemCreate(BaseModel):
    """Line item input for prescribing a medication with structured options."""

    medicine_id: Optional[str] = Field(default=None, description="Medicine Library unique code (e.g. MED-UDCA-01)")
    drug_name: str = Field(..., min_length=1, max_length=255, description="Full brand or generic medication name")
    generic_name: Optional[str] = Field(default="", max_length=255, description="Pharmacological generic compound name")
    route: Optional[str] = Field(default="Oral", max_length=50, description="Route of administration (e.g. Oral, Subcutaneous)")
    form: Optional[str] = Field(default="Tablet", max_length=50, description="Dosage form (e.g. Tablet, Capsule)")
    strength: str = Field(..., min_length=1, max_length=100, description="Dosage strength (e.g. 300 mg, 400 IU)")
    dosage: str = Field(..., min_length=1, max_length=100, description="Form and quantity (e.g. 1 tablet, 1 capsule)")
    frequency: str = Field(..., min_length=1, max_length=100, description="Frequency (e.g. Twice daily, Once daily)")
    duration: str = Field(..., min_length=1, max_length=100, description="Prescribed duration (e.g. 30 days, 90 days)")
    timing: str = Field(..., min_length=1, max_length=255, description="Timing details (e.g. Morning & Night, after food)")
    meal_timing: Optional[str] = Field(default="After food", max_length=100, description="Relation to meals (e.g. After food, Before meals)")
    standardized_instructions: Optional[list[str]] = Field(default_factory=list, description="Structured clinical instructions selected from Section 14")
    instructions: Optional[str] = Field(default="", description="Patient administration instructions")


class PrescriptionItemResponse(BaseModel):
    """Line item data returned to client."""

    id: UUID
    prescription_id: UUID
    medicine_id: Optional[str] = None
    drug_name: str
    generic_name: Optional[str] = ""
    route: Optional[str] = "Oral"
    form: Optional[str] = "Tablet"
    strength: str
    dosage: str
    frequency: str
    duration: str
    timing: str
    meal_timing: Optional[str] = "After food"
    standardized_instructions: Optional[list[str]] = []
    instructions: Optional[str] = ""
    created_at: datetime

    model_config = {"from_attributes": True}


class PrescriptionCreate(BaseModel):
    """Doctor request to issue a new multi-item prescription."""

    patient_id: UUID
    notes: Optional[str] = Field(default="", description="Clinical notes, dietary instructions, or follow-up orders")
    status: Optional[Literal["draft", "active"]] = Field(default="active", description="Create as active or saved draft")
    safety_override_acknowledged: Optional[bool] = Field(default=False, description="Mandatory if safety check returned RED alert")
    safety_override_reason: Optional[str] = Field(default="", description="Mandatory clinical justification for overriding RED alert")
    safety_check_results: Optional[dict[str, Any]] = Field(default=None, description="Cached safety evaluation report")
    items: list[PrescriptionItemCreate] = Field(..., min_length=1, description="At least one medication line item is required")


class PrescriptionStatusUpdate(BaseModel):
    """Request to update prescription lifecycle status."""

    status: Literal["draft", "active", "completed", "discontinued", "cancelled", "expired"]
    reason: Optional[str] = Field(default="", description="Clinical rationale for status modification")


class PrescriptionSafetyCheckRequest(BaseModel):
    """Payload to evaluate prescription safety in real time."""

    patient_id: UUID
    items: list[PrescriptionItemCreate]


class PrescriptionSafetyCheckResponse(BaseModel):
    """Clinical safety evaluation report."""

    overall_level: Literal["GREEN", "AMBER", "RED"]
    can_proceed_without_override: bool
    requires_override: bool
    red_count: int
    amber_count: int
    summary: str
    checks: list[dict[str, Any]]
    evaluated_at: str


class PrescriptionAuditResponse(BaseModel):
    """Traceable audit log item."""

    id: UUID
    action: str
    performed_by_name: str
    performed_by_role: str
    previous_status: Optional[str] = None
    new_status: Optional[str] = None
    notes: Optional[str] = None
    timestamp: datetime

    model_config = {"from_attributes": True}


class PrescriptionDoctorInfo(BaseModel):
    """Doctor details on the prescription."""

    id: UUID
    full_name: str
    qualification: Optional[str] = None
    medical_registration_id: Optional[str] = None
    email: str

    model_config = {"from_attributes": True}


class PrescriptionPatientInfo(BaseModel):
    """Patient summary on the prescription."""

    id: UUID
    name: str
    age: int
    gender: str
    blood_group: Optional[str] = ""

    model_config = {"from_attributes": True}


class PrescriptionResponse(BaseModel):
    """Full prescription record including medications and audit history."""

    id: UUID
    prescription_id: str
    patient_id: UUID
    doctor_id: UUID
    issued_date: date
    issued_time: time
    notes: Optional[str] = ""
    status: str
    safety_override_acknowledged: bool = False
    safety_override_reason: Optional[str] = ""
    safety_check_results: Optional[dict[str, Any]] = None
    signed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    doctor: Optional[PrescriptionDoctorInfo] = None
    patient: Optional[PrescriptionPatientInfo] = None
    items: list[PrescriptionItemResponse] = []
    audit_logs: list[PrescriptionAuditResponse] = []

    model_config = {"from_attributes": True}


class DoctorPatientSummary(BaseModel):
    """Patient item for doctor patient selection and management table."""

    id: UUID
    name: str
    age: int
    gender: str
    bmi: Optional[float] = None
    blood_group: Optional[str] = ""
    disease_type: Optional[str] = ""
    current_medications: Optional[str] = ""
    allergies: Optional[str] = ""
    food_allergies: Optional[str] = ""
    care_level: Optional[int] = None
    care_level_title: Optional[str] = None
    fibrosis_stage: Optional[str] = None
    fibrosis_risk: Optional[str] = None
    active_prescriptions_count: int = 0
    adherence_rate: float = 0.0
    last_visit_date: Optional[str] = None


class DoseLogCreate(BaseModel):
    """Payload to log a dose as taken/missed."""

    prescription_item_id: UUID
    slot: str  # morning, afternoon, night
    dose_date: Optional[date] = None
    status: str = "taken"  # taken, missed, skipped
    notes: Optional[str] = ""


class DoseLogResponse(BaseModel):
    """Response model for logged dose."""

    id: UUID
    patient_id: UUID
    prescription_id: UUID
    prescription_item_id: UUID
    dose_date: date
    slot: str
    status: str
    taken_at: datetime
    notes: Optional[str] = ""
    created_at: datetime

    model_config = {"from_attributes": True}


class TodayDoseItem(BaseModel):
    """Single scheduled dose item for today."""

    prescription_id: UUID
    prescription_item_id: UUID
    drug_name: str
    generic_name: Optional[str] = ""
    strength: str
    dosage: str
    frequency: str
    form: Optional[str] = "Tablet"
    route: Optional[str] = "Oral"
    meal_timing: Optional[str] = "After food"
    slot: str  # morning, afternoon, night
    is_scheduled: bool = True
    is_taken: bool = False
    log_id: Optional[UUID] = None
    taken_at: Optional[datetime] = None
    instructions: Optional[str] = ""
    standardized_instructions: list[str] = []


class PatientAdherenceStats(BaseModel):
    """Patient medication adherence summary metrics."""

    patient_id: UUID
    total_doses_scheduled_7d: int = 0
    total_doses_taken_7d: int = 0
    adherence_rate_7d: float = 0.0
    total_doses_scheduled_30d: int = 0
    total_doses_taken_30d: int = 0
    adherence_rate_30d: float = 0.0
    current_streak_days: int = 0


class DoctorPracticeOverview(BaseModel):
    """Aggregated clinical practice metrics across all managed patients (Section 3)."""

    total_patients: int
    active_prescriptions: int
    high_risk_patients_count: int
    average_adherence_rate: float
    care_level_distribution: dict[str, int]
    adherence_distribution: dict[str, int]


class DoctorPatientFullChart(BaseModel):
    """Comprehensive clinical chart bundle for an individual patient (Sections 5, 6, 7)."""

    patient: DoctorPatientSummary
    demographics: dict[str, Any]
    comorbidities: dict[str, Any]
    stage_assessment: Optional[dict[str, Any]] = None
    latest_labs: dict[str, Any] = {}
    biomarker_history: list[dict[str, Any]] = []
    active_prescriptions: list[PrescriptionResponse] = []
    past_prescriptions: list[PrescriptionResponse] = []
    adherence_stats: PatientAdherenceStats
    today_doses: list[TodayDoseItem] = []


class DoctorProfileUpdate(BaseModel):
    """Update doctor qualifications and registration credentials."""

    full_name: Optional[str] = None
    qualification: Optional[str] = None
    medical_registration_id: Optional[str] = None

