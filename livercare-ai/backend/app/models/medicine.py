import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class MedicineCategory(Base):
    """
    Therapeutic / Pharmacological Category for Medicine Library.
    """

    __tablename__ = "medicine_categories"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    category_id: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default="")
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        onupdate=_utcnow,
        nullable=False,
    )

    # Relationship to Medicine
    medicines = relationship("Medicine", back_populates="category_rel", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<MedicineCategory {self.category_id}: {self.name}>"


class Medicine(Base):
    """
    Section 10 Medicine Library Model.
    Complete clinical formulary reference with fatty liver relevance and safety metadata.
    """

    __tablename__ = "medicines"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    medicine_id: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    generic_name: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    brand_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, default="")

    category_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("medicine_categories.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    category: Mapped[str] = mapped_column(String(150), index=True, nullable=False)
    therapeutic_class: Mapped[str] = mapped_column(String(255), nullable=False)

    # Clinical indications & prescribing specifications
    indications: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    available_dosages: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    common_frequencies: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    default_duration_options: Mapped[list] = mapped_column(JSON, nullable=False, default=list)

    route: Mapped[str] = mapped_column(String(100), nullable=False, default="Oral")
    form: Mapped[str] = mapped_column(String(100), nullable=False, default="Tablet")

    # Section 11 Fatty Liver-Specific Filtering & Relevance
    # Values: 'primary_masld', 'cardiometabolic_support', 'antioxidant_hepatoprotective',
    #         'lipid_management', 'cautious_hepatotoxic', 'symptomatic_support'
    liver_relevance: Mapped[str] = mapped_column(String(100), index=True, nullable=False)

    requires_lab_monitoring: Mapped[bool] = mapped_column(Boolean, index=True, nullable=False, default=False)
    monitoring_parameters: Mapped[list] = mapped_column(JSON, nullable=False, default=list)

    # Safety, contraindications & interaction groups
    contraindications: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    warnings: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    interaction_groups: Mapped[list] = mapped_column(JSON, nullable=False, default=list)

    # Lifecycle & Development status
    active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_development_data: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    data_notice: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="DEMO / DEVELOPMENT DATA — not a validated clinical formulary",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        onupdate=_utcnow,
        nullable=False,
    )

    # Relationship to category
    category_rel = relationship("MedicineCategory", back_populates="medicines")

    def __repr__(self) -> str:
        return f"<Medicine {self.medicine_id}: {self.name} ({self.liver_relevance})>"
