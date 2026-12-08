"""
Text-To-Speech (TTS) Service using High-Quality Neural Voices.

Generates studio-grade 24kHz neural audio (MP3) matching the requested language,
with voice selection, speed adjustments, caching, and text preprocessing.
"""

import asyncio
import hashlib
import logging
import re
from typing import Optional

from app.core.voice_config import (
    AUDIO_FORMAT,
    AUDIO_SAMPLE_RATE_HZ,
    TTS_PROVIDER,
    VOICE_PROFILES,
    get_voice_profile,
)

logger = logging.getLogger(__name__)

# In-memory LRU audio cache for fast response times
_AUDIO_MEMORY_CACHE: dict[str, bytes] = {}
_MAX_CACHE_ITEMS = 200


def clean_text_for_speech(text: str) -> str:
    """
    Cleans markdown, asterisks, citations, and symbols from LLM responses
    so speech flows naturally without reading punctuation artifacts.
    """
    if not text:
        return ""

    # Remove code blocks
    cleaned = re.sub(r"```[\s\S]*?```", "", text)
    # Remove inline code
    cleaned = re.sub(r"`[^`]*`", "", cleaned)
    # Remove markdown links [text](url) -> text
    cleaned = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", cleaned)
    # Remove bold / italic markers (**text**, *text*, __text__)
    cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", cleaned)
    cleaned = re.sub(r"\*([^*]+)\*", r"\1", cleaned)
    cleaned = re.sub(r"__([^_]+)__", r"\1", cleaned)
    cleaned = re.sub(r"_([^_]+)_", r"\1", cleaned)
    # Remove markdown headers (#, ##, ###)
    cleaned = re.sub(r"^#{1,6}\s+", "", cleaned, flags=re.MULTILINE)
    # Remove bullet markers
    cleaned = re.sub(r"^\s*[-*•]\s+", "", cleaned, flags=re.MULTILINE)
    # Remove numerical citations like [1], [2], [AASLD 2023]
    cleaned = re.sub(r"\[\s*[\w\s\d,.-]+\s*\]", "", cleaned)
    # Remove emoji symbols that TTS engines may mangle or speak weirdly
    cleaned = re.sub(
        r"[\U00010000-\U0010ffff]",
        "",
        cleaned,
    )
    # Replace multiple spaces / newlines with a single space
    cleaned = re.sub(r"\s+", " ", cleaned).strip()

    return cleaned


async def generate_speech_audio(
    text: str,
    language: str = "en",
    voice: Optional[str] = None,
    rate: Optional[str] = None,
    pitch: Optional[str] = None,
) -> bytes:
    """
    Synthesizes speech audio bytes using Microsoft Edge Neural TTS (24kHz MP3).

    Args:
        text: Raw text to synthesize
        language: Language code ('en', 'ta', 'hi')
        voice: Specific neural voice name (e.g. 'en-US-JennyNeural')
        rate: Speed offset string (e.g. '+0%', '-10%', '+15%')
        pitch: Pitch offset string (e.g. '+0Hz', '+5Hz')

    Returns:
        bytes: MP3 audio stream bytes
    """
    cleaned_text = clean_text_for_speech(text)
    if not cleaned_text:
        cleaned_text = "I am ready to assist you."

    profile = get_voice_profile(language)

    # Determine voice, rate, pitch
    target_voice = voice or profile["default_voice"]
    target_rate = rate or profile["default_rate"]
    target_pitch = pitch or profile["default_pitch"]

    # Normalize rate parameter if passed as float string (e.g. "1.0", "1.2")
    if target_rate and not target_rate.endswith("%"):
        try:
            rate_val = float(target_rate)
            pct = int(round((rate_val - 1.0) * 100))
            target_rate = f"+{pct}%" if pct >= 0 else f"{pct}%"
        except ValueError:
            target_rate = "+0%"

    # Compute cache key
    cache_key = hashlib.md5(
        f"{target_voice}:{target_rate}:{target_pitch}:{cleaned_text}".encode("utf-8")
    ).hexdigest()

    if cache_key in _AUDIO_MEMORY_CACHE:
        logger.debug("TTS cache hit for voice=%s", target_voice)
        return _AUDIO_MEMORY_CACHE[cache_key]

    try:
        import edge_tts

        communicate = edge_tts.Communicate(
            text=cleaned_text,
            voice=target_voice,
            rate=target_rate,
            pitch=target_pitch,
        )

        audio_chunks = []
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_chunks.append(chunk["data"])

        audio_bytes = b"".join(audio_chunks)

        if not audio_bytes:
            raise RuntimeError("Edge TTS returned zero audio bytes")

        # Save to memory cache
        if len(_AUDIO_MEMORY_CACHE) >= _MAX_CACHE_ITEMS:
            # Pop oldest item
            _AUDIO_MEMORY_CACHE.pop(next(iter(_AUDIO_MEMORY_CACHE)))
        _AUDIO_MEMORY_CACHE[cache_key] = audio_bytes

        logger.info(
            "Synthesized %d bytes of neural audio for voice=%s, lang=%s",
            len(audio_bytes),
            target_voice,
            language,
        )
        return audio_bytes

    except Exception as exc:
        logger.warning(
            "Edge TTS failed for voice %s (%s). Falling back to Google TTS engine...",
            target_voice,
            exc,
        )
        try:
            from gtts import gTTS
            import io

            lang_code = language.lower() if language else "en"
            if lang_code not in ["en", "ta", "hi"]:
                lang_code = "en"

            # Run synchronous gTTS in thread pool
            def _synthesize_gtts():
                tts = gTTS(text=cleaned_text, lang=lang_code)
                fp = io.BytesIO()
                tts.write_to_fp(fp)
                fp.seek(0)
                return fp.read()

            audio_bytes = await asyncio.to_thread(_synthesize_gtts)

            if audio_bytes:
                if len(_AUDIO_MEMORY_CACHE) >= _MAX_CACHE_ITEMS:
                    _AUDIO_MEMORY_CACHE.pop(next(iter(_AUDIO_MEMORY_CACHE)))
                _AUDIO_MEMORY_CACHE[cache_key] = audio_bytes
                logger.info(
                    "Fallback gTTS successfully synthesized %d bytes for lang=%s",
                    len(audio_bytes),
                    language,
                )
                return audio_bytes

        except Exception as fallback_exc:
            logger.error("Both Edge TTS and gTTS fallback failed: %s", fallback_exc)
            raise RuntimeError(f"Text-To-Speech synthesis failed: {str(fallback_exc)}") from fallback_exc

        raise RuntimeError(f"Text-To-Speech synthesis failed: {str(exc)}") from exc
