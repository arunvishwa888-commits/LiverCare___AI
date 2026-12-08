"""
Centralized Voice AI & Text-To-Speech (TTS) Configuration.

This single configuration file controls:
1. TTS Engine / Provider ('edge-tts', 'google', 'openai', 'browser')
2. Voice profiles per language (English, Tamil, Hindi) with high-quality neural voices
3. Speech rate (speed), pitch, and volume adjustments
4. Audio encoding settings (MP3, 24kHz sample rate)
"""

import os
from typing import Dict, Any, List

# Primary TTS Provider: 'edge-tts' provides studio-quality 24kHz Microsoft Neural voices without API keys.
TTS_PROVIDER = os.getenv("TTS_PROVIDER", "edge-tts")

# Audio Streaming Settings
AUDIO_FORMAT = "audio/mpeg"
AUDIO_SAMPLE_RATE_HZ = 24000  # 24 kHz high-definition studio speech
AUDIO_CACHE_ENABLED = True

# Voice profiles per language code
# Easily customize default voice, speed, pitch, or add new voices here
VOICE_PROFILES: Dict[str, Dict[str, Any]] = {
    "en": {
        "language_name": "English",
        "locale": "en-US",
        "default_voice": os.getenv("TTS_VOICE_EN", "en-US-JennyNeural"),
        "default_rate": os.getenv("TTS_RATE_EN", "+0%"),
        "default_pitch": os.getenv("TTS_PITCH_EN", "+0Hz"),
        "available_voices": [
            {
                "id": "en-US-JennyNeural",
                "name": "Jenny (US Female • Natural & Clear)",
                "gender": "Female",
                "accent": "US",
                "recommended": True,
            },
            {
                "id": "en-US-GuyNeural",
                "name": "Guy (US Male • Professional Doctor)",
                "gender": "Male",
                "accent": "US",
                "recommended": False,
            },
            {
                "id": "en-US-AriaNeural",
                "name": "Aria (US Female • Crisp Clinical Guide)",
                "gender": "Female",
                "accent": "US",
                "recommended": False,
            },
            {
                "id": "en-US-ChristopherNeural",
                "name": "Christopher (US Male • Warm & Grounded)",
                "gender": "Male",
                "accent": "US",
                "recommended": False,
            },
            {
                "id": "en-GB-SoniaNeural",
                "name": "Sonia (UK Female • Precise & Caring)",
                "gender": "Female",
                "accent": "UK",
                "recommended": False,
            },
        ],
    },
    "ta": {
        "language_name": "Tamil",
        "locale": "ta-IN",
        "default_voice": os.getenv("TTS_VOICE_TA", "ta-IN-PallaviNeural"),
        "default_rate": os.getenv("TTS_RATE_TA", "+0%"),
        "default_pitch": os.getenv("TTS_PITCH_TA", "+0Hz"),
        "available_voices": [
            {
                "id": "ta-IN-PallaviNeural",
                "name": "Pallavi (Tamil Female • Natural)",
                "gender": "Female",
                "accent": "IN",
                "recommended": True,
            },
            {
                "id": "ta-IN-ValluvarNeural",
                "name": "Valluvar (Tamil Male • Reassuring)",
                "gender": "Male",
                "accent": "IN",
                "recommended": False,
            },
        ],
    },
    "hi": {
        "language_name": "Hindi",
        "locale": "hi-IN",
        "default_voice": os.getenv("TTS_VOICE_HI", "hi-IN-SwaraNeural"),
        "default_rate": os.getenv("TTS_RATE_HI", "+0%"),
        "default_pitch": os.getenv("TTS_PITCH_HI", "+0Hz"),
        "available_voices": [
            {
                "id": "hi-IN-SwaraNeural",
                "name": "Swara (Hindi Female • Clear & Warm)",
                "gender": "Female",
                "accent": "IN",
                "recommended": True,
            },
            {
                "id": "hi-IN-MadhurNeural",
                "name": "Madhur (Hindi Male • Empathetic)",
                "gender": "Male",
                "accent": "IN",
                "recommended": False,
            },
        ],
    },
}


def get_voice_profile(lang: str = "en") -> Dict[str, Any]:
    """Retrieve voice profile for a language code, falling back to English."""
    return VOICE_PROFILES.get(lang, VOICE_PROFILES["en"])


def get_voice_config_summary() -> Dict[str, Any]:
    """Summary of all voice configs for frontend settings and status."""
    return {
        "provider": TTS_PROVIDER,
        "format": AUDIO_FORMAT,
        "sample_rate_hz": AUDIO_SAMPLE_RATE_HZ,
        "languages": {
            code: {
                "name": prof["language_name"],
                "locale": prof["locale"],
                "default_voice": prof["default_voice"],
                "default_rate": prof["default_rate"],
                "default_pitch": prof["default_pitch"],
                "available_voices": prof["available_voices"],
            }
            for code, prof in VOICE_PROFILES.items()
        },
    }
