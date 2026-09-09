from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class CitationItem(BaseModel):
    source: str
    title: str
    year: str
    evidence_level: str


class ChatQueryRequest(BaseModel):
    message: str = Field(..., min_length=1)
    conversation_id: str = "default"
    include_patient_context: bool = True


class ChatMessageResponse(BaseModel):
    id: UUID
    role: str
    content: str
    citations: list[CitationItem] = []
    confidence: float = 0.95
    context_used: dict = {}
    suggested_followups: list[str] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatQueryResponse(BaseModel):
    user_message: str
    assistant_message: str
    citations: list[CitationItem]
    confidence: float
    evidence_level: str
    context_used: dict
    suggested_followups: list[str]
    disclaimer: str
    created_at: datetime
