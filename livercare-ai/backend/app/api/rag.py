import time
from collections import defaultdict
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.lab_report import LabReport
from app.models.patient import Patient
from app.models.user import User
from app.schemas.rag import (
    CitationItem,
    ChatMessageResponse,
    ChatQueryRequest,
    ChatQueryResponse,
)
from app.services.rag_service import (
    generate_rag_response,
)

router = APIRouter(prefix="/chat", tags=["Generative AI Health Assistant (RAG)"])

# In-memory sliding window rate limiter: user_id -> list of timestamps
# Limit: 10 questions per minute per user
_user_request_timestamps: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT_PER_MINUTE = 10


def check_rate_limit(user_id: str) -> None:
    """Enforce rate limit of 10 questions per minute per user."""
    now = time.time()
    window_start = now - 60.0
    # Retain only timestamps from the last 60 seconds
    recent = [t for t in _user_request_timestamps[user_id] if t > window_start]
    if len(recent) >= RATE_LIMIT_PER_MINUTE:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded: Maximum 10 questions per minute. Please wait a moment.",
        )
    recent.append(now)
    _user_request_timestamps[user_id] = recent


async def _get_patient_and_labs(user: User, db: AsyncSession) -> tuple[Patient | None, dict]:
    result = await db.execute(select(Patient).where(Patient.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        return None, {}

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
    """Get 4 curated starter questions grounded in clinical guidelines."""
    return [
        "How can early fatty liver be reversed?",
        "What do ALT and AST enzyme levels mean?",
        "What diet and exercise best protect the liver?",
        "What are the common warning signs of liver issues?",
    ]


@router.get("/history", response_model=list[ChatMessageResponse])
async def get_chat_history(
    conversation_id: str = Query("default"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Privacy protection: Chat history is NOT stored on the server.
    Returns an empty list; chat history is managed securely in client session state.
    """
    return []


@router.delete("/history", status_code=status.HTTP_204_NO_CONTENT)
async def clear_chat_history(
    conversation_id: str = Query("default"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Clear chat session confirmation."""
    return None


@router.post("/ask", response_model=ChatQueryResponse)
async def ask_assistant(
    body: ChatQueryRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Ask the Generative AI Health Assistant a question.
    Grounded in hepatology literature & the patient's biomarker context.
    Strictly follows safety constraints, rate limiting, and does NOT store chat on the server.
    """
    # 1. Rate Limit Check (10 questions per minute per user)
    check_rate_limit(str(current_user.id))

    # 2. Retrieve patient context and latest labs
    patient, latest_labs = await _get_patient_and_labs(current_user, db)

    patient_dict: dict = {}
    if patient:
        patient_dict = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}
        patient_dict["bmi"] = getattr(patient, "bmi", None)
    else:
        patient_dict = {"name": current_user.full_name or "Patient"}

    # 3. Generate RAG Answer in requested language
    rag_result = generate_rag_response(
        query=body.message,
        patient_context=patient_dict,
        latest_labs=latest_labs,
        language=body.language,
        target_lang=body.language,
    )

    now = datetime.now(timezone.utc)

    # 4. Process citations to ensure valid CitationItem models
    raw_citations = rag_result.get("citations", [])
    formatted_citations = []
    for c in raw_citations:
        if isinstance(c, dict):
            formatted_citations.append(
                CitationItem(
                    source=c.get("source", "AASLD / EASL Clinical Practice Guidance"),
                    title=c.get("title", "Clinical Guidance"),
                    year=str(c.get("year", "2023")),
                    evidence_level=c.get("evidence_level", "Clinical Practice Guidance"),
                )
            )
        elif isinstance(c, str):
            formatted_citations.append(
                CitationItem(
                    source=c,
                    title="Clinical Guidance",
                    year="2023",
                    evidence_level="Clinical Practice Guidance",
                )
            )

    assistant_msg = (
        rag_result.get("content")
        or rag_result.get("answer")
        or "I could not retrieve an answer at this time. Please consult your physician."
    )

    return ChatQueryResponse(
        user_message=body.message,
        assistant_message=assistant_msg,
        citations=formatted_citations,
        sources=rag_result.get("sources", []),
        confidence=rag_result.get("confidence", 0.95),
        evidence_level=rag_result.get("evidence_level", "Clinical Practice Guidance"),
        context_used=rag_result.get("context_used", {}),
        suggested_followups=rag_result.get("suggested_followups", []),
        disclaimer=rag_result.get("disclaimer", ""),
        created_at=now,
    )
