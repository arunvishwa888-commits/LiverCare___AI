from datetime import datetime
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class LabValueItem(BaseModel):
    """A single extracted lab parameter."""
    value: float | str
    unit: str = ""
    confidence: float = Field(0.0, ge=0.0, le=1.0)
    flagged: bool = False  # True if extraction was uncertain


class LabReportCreate(BaseModel):
    """Schema for manually creating a lab report (without file upload)."""
    report_type: str = Field(
        "blood",
        pattern="^(blood|LFT|ultrasound|fibroscan|CT|MRI|biopsy|prescription|other)$",
    )
    report_date: Optional[datetime] = None
    extracted_values: dict[str, LabValueItem] = {}
    notes: str = ""


class LabReportResponse(BaseModel):
    """Schema returned when reading a lab report."""
    id: UUID
    patient_id: UUID
    report_type: str
    report_date: datetime
    source_file_url: Optional[str]
    original_filename: Optional[str]
    extracted_values: dict
    extraction_confidence: float
    raw_text: Optional[str]
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class LabTrendItem(BaseModel):
    """A single parameter's trend between two reports."""
    parameter: str
    previous_value: Optional[float] = None
    current_value: Optional[float] = None
    unit: str = ""
    direction: str = "unchanged"  # increased / decreased / unchanged
    delta: Optional[float] = None
    previous_date: Optional[datetime] = None
    current_date: Optional[datetime] = None


class LabTimelineResponse(BaseModel):
    """Timeline of lab reports with computed trends."""
    reports: list[LabReportResponse]
    trends: list[LabTrendItem]


class OCRExtractionResult(BaseModel):
    """Result from OCR extraction service."""
    extracted_values: dict[str, LabValueItem]
    raw_text: str
    overall_confidence: float
    flagged_parameters: list[str] = []
