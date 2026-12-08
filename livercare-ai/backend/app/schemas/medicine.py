import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class MedicineCategoryResponse(BaseModel):
    id: uuid.UUID
    category_id: str
    name: str
    description: Optional[str] = ""
    display_order: int = 0
    active: bool = True
    medicines_count: Optional[int] = 0

    model_config = ConfigDict(from_attributes=True)


class MedicineResponse(BaseModel):
    id: uuid.UUID
    medicine_id: str
    name: str
    generic_name: str
    brand_name: Optional[str] = ""
    category_id: Optional[uuid.UUID] = None
    category: str
    therapeutic_class: str

    indications: List[str] = []
    available_dosages: List[str] = []
    common_frequencies: List[str] = []
    default_duration_options: List[str] = []

    route: str = "Oral"
    form: str = "Tablet"

    liver_relevance: str
    requires_lab_monitoring: bool = False
    monitoring_parameters: List[str] = []

    contraindications: List[str] = []
    warnings: List[str] = []
    interaction_groups: List[str] = []

    active: bool = True
    is_development_data: bool = True
    data_notice: str = "DEMO / DEVELOPMENT DATA — not a validated clinical formulary"

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MedicineSummaryResponse(BaseModel):
    total_medicines: int
    categories_count: int
    masld_specific_count: int
    requires_monitoring_count: int
    data_notice: str = "DEMO / DEVELOPMENT DATA — not a validated clinical formulary"
