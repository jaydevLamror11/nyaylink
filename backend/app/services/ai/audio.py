"""Validate real PCM duration. Browser recordings are converted locally to mono 16 kHz WAV."""
import io
import math
import wave

from app.core.errors import AppError

MAX_AUDIO_BYTES = 60 * 16000 * 2 + 4096


def duration_seconds(audio: bytes) -> int:
    if len(audio) > MAX_AUDIO_BYTES:
        raise AppError(413, "audio_too_large", "Record at most 60 seconds.")
    try:
        with wave.open(io.BytesIO(audio), "rb") as wav:
            if (wav.getnchannels(), wav.getframerate(), wav.getsampwidth(), wav.getcomptype()) != (1, 16000, 2, "NONE"):
                raise ValueError
            frames = wav.getnframes()
            if frames < 1600 or frames > 60 * 16000:
                raise ValueError
            if len(wav.readframes(frames)) != frames * 2:
                raise ValueError
            return math.ceil(frames / 16000)
    except (wave.Error, EOFError, ValueError):
        raise AppError(422, "invalid_audio", "Use a mono 16 kHz PCM WAV recording between 0.1 and 60 seconds.") from None
