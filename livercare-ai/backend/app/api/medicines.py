import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.medicine import MedicineCategoryResponse, MedicineResponse, MedicineSummaryResponse
from app.services import medicine_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/medicines", tags=["Medicines"])


@router.get("/categories", response_model=List[MedicineCategoryResponse])
async def get_categories(db: AsyncSession = Depends(get_db)):
    """
    List all active therapeutic categories for the Medicine Library (Section 10).
    """
    return await medicine_service.list_categories(db)


@router.get("/", response_model=List[MedicineResponse])
async def list_medicines(
    q: Optional[str] = Query(None, description="Search keyword matching name, generic, brand, or therapeutic class"),
    category: Optional[str] = Query(None, description="Category code or name filter"),
    clinical_context: Optional[str] = Query(
        None,
        description="Fatty liver clinical context: 'primary_masld', 'cardiometabolic_support', 'lipid_management', 'antioxidant_hepatoprotective', 'cautious_hepatotoxic', 'requires_monitoring'",
    ),
    requires_monitoring: Optional[bool] = Query(None, description="Filter for medicines requiring lab monitoring"),
    db: AsyncSession = Depends(get_db),
):
    """
    Search and filter the Medicine Library with fatty liver clinical context (Sections 10 & 11).
    All data returned is labeled as developmental/demo data.
    """
    return await medicine_service.search_medicines(
        db=db,
        q=q,
        category=category,
        clinical_context=clinical_context,
        requires_monitoring=requires_monitoring,
    )


@router.get("/summary", response_model=MedicineSummaryResponse)
async def get_library_summary(db: AsyncSession = Depends(get_db)):
    """
    Retrieve summary statistics for the Medicine Library catalog.
    """
    all_meds = await medicine_service.search_medicines(db=db)
    cats = await medicine_service.list_categories(db=db)

    masld_count = sum(1 for m in all_meds if m.liver_relevance in ["primary_masld", "cardiometabolic_support"])
    monitoring_count = sum(1 for m in all_meds if m.requires_lab_monitoring)

    return MedicineSummaryResponse(
        total_medicines=len(all_meds),
        categories_count=len(cats),
        masld_specific_count=masld_count,
        requires_monitoring_count=monitoring_count,
        data_notice="DEMO / DEVELOPMENT DATA — not a validated clinical formulary",
    )


@router.get("/{identifier}", response_model=MedicineResponse)
async def get_medicine(identifier: str, db: AsyncSession = Depends(get_db)):
    """
    Retrieve full clinical details for a single medicine by UUID or medicine_id.
    """
    med = await medicine_service.get_medicine_by_id(db, identifier)
    if not med:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Medicine '{identifier}' not found in the library.",
        )
    return med


@router.post("/seed", status_code=status.HTTP_201_CREATED)
async def seed_medicines(db: AsyncSession = Depends(get_db)):
    """
    Seed initial development medicines dataset (Section 32).
    """
    result = await medicine_service.seed_medicine_library(db)
    return {
        "message": "Medicine library seed executed successfully.",
        "details": result,
        "data_notice": "DEMO / DEVELOPMENT DATA — not a validated clinical formulary",
    }
