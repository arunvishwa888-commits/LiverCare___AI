from typing import Any, Optional
from pydantic import BaseModel, Field


class VoiceLanguageInfo(BaseModel):
    code: str
    locale: str
    name: str
    native_name: str
    icon: str
    tts_voice: str
    sample_prompts: list[str]


class VoiceCommandRequest(BaseModel):
    transcript: str = Field(..., min_length=1)
    language: str = Field("en", pattern="^(en|ta|hi)$")


class VoiceCommandResponse(BaseModel):
    intent: str
    transcribed_text: str
    answer_text: str
    language: str
    action_type: str
    action_data: Optional[dict] = None
    disclaimer: str
