#!/usr/bin/env python3
"""Compare STT v3/v4 on a synthetic Hindi/Hinglish recording, and try one Sarvam TTS sentence.

Only synthetic audio is authorised here. Normal application traffic still requires the Sarvam training opt-out.
"""
import argparse
import asyncio
import hashlib
import re
import sys
import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
from app.core.config import Settings
from app.services.ai.audio import duration_seconds
from app.services.ai.providers import Candidate, HTTPProviders, ProviderError

REFERENCE = 'मेरे मकान मालिक ने rent agreement के बाद भी deposit वापस नहीं किया। मुझे क्या करना चाहिए?'
TTS_TEXT = 'यह सामान्य कानूनी जानकारी है। किराए का समझौता और भुगतान की रसीदें संभालकर रखें।'


def wer(reference, actual):
    normalise = lambda text: re.sub(r'[^\w\s]', '', text.lower()).split()
    left, right = normalise(reference), normalise(actual)
    row = list(range(len(right) + 1))
    for i, a in enumerate(left, 1):
        next_row = [i]
        for j, b in enumerate(right, 1):
            next_row.append(min(next_row[-1] + 1, row[j] + 1, row[j-1] + (a != b)))
        row = next_row
    return row[-1] / len(left)


async def run(args):
    settings = Settings(_env_file=ROOT / 'backend/.env')
    adapter = HTTPProviders(settings)
    audio = Path(args.sample).read_bytes()
    seconds = duration_seconds(audio)
    out = ['# Synthetic speech evaluation', '', f'Run: {datetime.now(ZoneInfo("Asia/Kolkata")).isoformat(timespec="seconds")}', '',
           f'Sample: {seconds} seconds, mono 16 kHz PCM WAV; SHA-256 `{hashlib.sha256(audio).hexdigest()}`. Synthetic speech generated locally by macOS Lekha; no citizen data.', '',
           f'Reference: {REFERENCE}', '', '| Provider / model | Status | Latency | Transcript | WER |', '| --- | --- | ---: | --- | ---: |']
    exhausted = False
    for provider, model in [('sarvam', 'saaras:v3'), ('sarvam', 'saaras:v4'), ('groq', settings.groq_stt_model)]:
        started = time.monotonic()
        if exhausted and provider == 'sarvam':
            out.append(f'| {provider}/{model} | skipped: Sarvam credit exhausted | — | — | — |')
            continue
        try:
            text = await adapter.transcribe(Candidate('stt', provider, model, True), audio, 'hi-IN')
            out.append(f'| {provider}/{model} | success | {time.monotonic()-started:.2f}s | {text} | {wer(REFERENCE,text):.1%} |')
            print(f'{provider}/{model}: success', flush=True)
        except ProviderError as error:
            exhausted = exhausted or error.exhausted
            out.append(f'| {provider}/{model} | HTTP {error.status}; exhausted={error.exhausted} | {time.monotonic()-started:.2f}s | unavailable | — |')
            print(f'{provider}/{model}: HTTP {error.status}; exhausted={error.exhausted}', flush=True)
    out += ['', '## One Hindi sentence via Sarvam TTS', '', f'Text: {TTS_TEXT}', '']
    if exhausted:
        out.append('Skipped: Sarvam credit exhausted; production would enter the shared 24-hour cooldown and return browser synthesis fallback.')
    else:
        started = time.monotonic()
        try:
            result = await adapter.synthesize(Candidate('tts', 'sarvam', settings.sarvam_tts_model, True), TTS_TEXT, 'hi-IN')
            Path('/private/tmp/nyaylink-stage3-tts.wav').write_bytes(result)
            out.append(f'Success: `{settings.sarvam_tts_model}`, {time.monotonic()-started:.2f}s, {len(result)} WAV bytes. Audio kept only in a temporary local evaluation artifact, never application storage.')
            print('Sarvam TTS: success', flush=True)
        except ProviderError as error:
            out.append(f'HTTP {error.status}; exhausted={error.exhausted}. No successful TTS result claimed.')
            print(f'Sarvam TTS: HTTP {error.status}', flush=True)
    out += ['', 'WER is a literal word-error metric: transliteration/normalisation differences in Hinglish can inflate it. A synthetic TTS sample does not establish recognition quality for human accents or noisy recordings.', '',
            'Default: configurable `saaras:v4`; `mode=transcribe` is sent only for v3. TTS defaults to configurable `bulbul:v3` with the `text` request field; no audio is persisted by the application.', '',
            'Sources: [Sarvam STT REST](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Sarvam TTS REST](https://docs.sarvam.ai/api-reference/text-to-speech/convert).', '']
    Path(args.output).write_text('\n'.join(out), encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sample', required=True)
    parser.add_argument('--output', default=str(ROOT / 'docs/speech-eval.md'))
    asyncio.run(run(parser.parse_args()))
