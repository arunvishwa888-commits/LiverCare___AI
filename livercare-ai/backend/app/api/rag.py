from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.rag_chat import ChatMessage
from app.models.user import User
from app.schemas.rag import (
    ChatMessageResponse,
    ChatQueryRequest,
    ChatQueryResponse,
)
from app.services.rag_service import (
    DEFAULT_SUGGESTED_TOPICS,
    generate_rag_response,
)

router = APIRouter(prefix="/chat", tags=["Generative AI Health Assistant (RAG)"])


async def _get_patient_and_labs(user: User, db: AsyncSession) -> tuple[Patient, dict]:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found. Complete registration first.",
        )

    # Fetch latest lab report
    labs_res = await db.execute(
        select(LabReport)
        .where(LabReport.patient_id == patient.id)
        .order_by(LabReport.report_date.desc())
    )
    latest_report = labs_res.scalars().first()
    latest_labs = latest_report.extracted_values if latest_report else {}

    return patient, latest_labs


@router.get("/suggested-topics", response_model=list[str])
async def get_suggested_topics():
    """Get curated starter questions grounded in clinical guidelines."""
    return DEFAULT_SUGGESTED_TOPICS


@router.get("/history", response_model=list[ChatMessageResponse])
async def get_chat_history(
    conversation_id: str = Query("default"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve chat message history for the patient."""
    patient, _ = await _get_patient_and_labs(current_user, db)

    result = await db.execute(
        select(ChatMessage)
        .where(
            ChatMessage.patient_id == patient.id,
            ChatMessage.conversation_id == conversation_id,
        )
        .order_by(ChatMessage.created_at.asc())
    )
    return list(result.scalars().all())


@router.delete("/history", status_code=status.HTTP_204_NO_CONTENT)
async def clear_chat_history(
    conversation_id: str = Query("default"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Clear conversation history."""
    patient, _ = await _get_patient_and_labs(current_user, db)
    await db.execute(
        delete(ChatMessage).where(
            ChatMessage.patient_id == patient.id,
            ChatMessage.conversation_id == conversation_id,
        )
    )


@router.post("/ask", response_model=ChatQueryResponse)
async def ask_assistant(
    body: ChatQueryRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Ask the Generative AI Health Assistant a question.
    Grounded in hepatology literature & the patient's biomarker context.
    """
    patient, latest_labs = await _get_patient_and_labs(current_user, db)

    patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
    patient_dict["bmi"] = patient.bmi

    # 1. Generate RAG Answer
    rag_result = generate_rag_response(
        query=body.message,
        patient_context=patient_dict,
        latest_labs=latest_labs,
    )

    now = datetime.now(timezone.utc)

    # 2. Persist User Message
    user_chat = ChatMessage(
        patient_id=patient.id,
        conversation_id=body.conversation_id,
        role="user",
        content=body.message,
        citations=[],
        confidence=1.0,
        context_used={},
        suggested_followups=[],
        created_at=now,
    )
    db.add(user_chat)

    # 3. Persist Assistant Message
    assistant_chat = ChatMessage(
        patient_id=patient.id,
        conversation_id=body.conversation_id,
        role="assistant",
        content=rag_result["content"],
        citations=rag_result["citations"],
        confidence=rag_result["confidence"],
        context_used=rag_result["context_used"],
        suggested_followups=rag_result["suggested_followups"],
        created_at=now,
    )
    db.add(assistant_chat)

    await db.flush()

    return ChatQueryResponse(
        user_message=body.message,
        assistant_message=rag_result["content"],
        citations=rag_result["citations"],
        confidence=rag_result["confidence"],
        evidence_level=rag_result["evidence_level"],
        context_used=rag_result["context_used"],
        suggested_followups=rag_result["suggested_followups"],
        disclaimer=rag_result["disclaimer"],
        created_at=now,
    )
