from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class CitationItem(BaseModel):
    source: str
    title: str
    year: str = ""
    evidence_level: str = "Clinical Practice Guidance"


class ChatQueryRequest(BaseModel):
    message: str = Field(..., min_length=1)
    conversation_id: str = "default"
    include_patient_context: bool = True
    language: str = "en"  # "en", "ta", or "hi"


class ChatMessageResponse(BaseModel):
    id: UUID
    role: str
    content: str
    citations: list[CitationItem] = []
    sources: list[str] = []
    confidence: float = 0.95
    context_used: dict = {}
    suggested_followups: list[str] = []
    disclaimer: str = ""
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatQueryResponse(BaseModel):
    user_message: str
    assistant_message: str
    citations: list[CitationItem] = []
    sources: list[str] = []
    confidence: float = 0.95
    evidence_level: str = "Clinical Practice Guidance"
    context_used: dict = {}
    suggested_followups: list[str] = []
    disclaimer: str
    created_at: datetime
