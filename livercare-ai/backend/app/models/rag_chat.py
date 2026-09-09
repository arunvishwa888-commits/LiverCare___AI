import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ChatMessage(Base):
    """Chat message history for the Generative AI Health Assistant (RAG)."""

    __tablename__ = "chat_messages"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    patient_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    patient = relationship("Patient", backref="chat_messages")

    conversation_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="default",
        index=True,
    )
    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False,  # "user" or "assistant"
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)

    # Citations list: [{"source": "AASLD 2023 Guidelines", "title": "MASLD Clinical Practice Guidance", "evidence_level": "Level 1A"}]
    citations: Mapped[list] = mapped_column(JSON, default=list)

    confidence: Mapped[float] = mapped_column(Float, default=0.95)

    # Snapshot of patient biomarkers used to ground response
    context_used: Mapped[dict] = mapped_column(JSON, default=dict)

    suggested_followups: Mapped[list] = mapped_column(JSON, default=list)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        index=True,
    )

    def __repr__(self) -> str:
        return f"<ChatMessage {self.role} ({self.created_at})>"
