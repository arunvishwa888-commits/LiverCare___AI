from typing import Any, Optional, List, Dict
from pydantic import BaseModel, Field


class VoiceVoiceItem(BaseModel):
    id: str
    name: str
    gender: str
    accent: str
    recommended: bool = False


class VoiceLanguageInfo(BaseModel):
    code: str
    locale: str
    name: str
    native_name: str
    icon: str
    tts_voice: str
    sample_prompts: list[str]
    available_voices: Optional[list[VoiceVoiceItem]] = None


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
    audio_url: Optional[str] = None


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Text to synthesize to speech")
    language: str = Field("en", description="Language code: en, ta, or hi")
    voice: Optional[str] = Field(None, description="Neural voice identifier, e.g. en-US-JennyNeural")
    rate: Optional[str] = Field(None, description="Speed variation, e.g. +0%, -10%, +15%")
    pitch: Optional[str] = Field(None, description="Pitch variation, e.g. +0Hz")


class VoiceConfigResponse(BaseModel):
    provider: str
    format: str
    sample_rate_hz: int
    languages: Dict[str, Any]
