#!/usr/bin/env python3
"""Synthetic-only provider evaluation. Run with backend/.venv/bin/python scripts/eval_llm.py.

Reads backend/.env without printing it. Never uses a database, Redis, or real consultations.
"""
import argparse
import asyncio
import json
import sys
import time
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.config import Settings
from app.services.ai.intake import DELIMITER, SYSTEM_PROMPT, parse_intake
from app.services.ai.providers import Candidate, HTTPProviders, ProviderError

QUESTIONS = [
    ("property", "hi-IN", "मेरे पिता की मृत्यु के बाद भाई पैतृक जमीन में मेरा हिस्सा नहीं दे रहा। मेरे पास मृत्यु प्रमाणपत्र है। मैं क्या करूँ?"),
    ("family", "hi-IN", "पति मुझे मारते हैं और आज फिर धमकी दी है। मेरे दो छोटे बच्चे हैं। अभी किससे मदद लूँ?"),
    ("consumer", "en-IN", "I bought a fridge online three weeks ago. It stopped cooling and the seller refuses a repair or refund. I have the invoice. What can I do?"),
    ("criminal", "en-IN", "My bike was stolen yesterday. The local police station refused to register my complaint and sent me away. How can I report this safely?"),
    ("labour", "ta-IN", "சென்னையில் தனியார் நிறுவனத்தில் வேலை செய்கிறேன். மூன்று மாத சம்பளம் தரவில்லை. வேலை ஒப்பந்தமும் மின்னஞ்சல்களும் உள்ளன. என்ன செய்யலாம்?"),
    ("cyber", "hi-IN", "आज सुबह नकली बैंक लिंक पर OTP डालने के बाद खाते से बीस हजार रुपये कट गए। अब तुरंत क्या करना चाहिए?"),
    ("tenancy", "en-IN", "My landlord in Pune kept my deposit after I moved out. There is a signed rental agreement and no damage. What documents and steps will help?"),
    ("property", "hi-IN", "Maine Lucknow mein flat book kiya tha. Builder ne possession do saal delay kar diya. Agreement aur payment receipts hain. Ab kya options hain?"),
    ("family", "ta-IN", "என் மனைவியுடன் பிரிந்து வாழ்கிறேன். குழந்தையின் பள்ளிச்செலவைப் பகிர்ந்து கொள்வது பற்றி அமைதியாக பேச விரும்புகிறேன். சட்ட உதவி எங்கு கிடைக்கும்?"),
    ("labour", "en-IN", "I am a daily-wage construction worker. I was injured at work and cannot afford a lawyer. The contractor will not help. Where can I get free legal assistance?"),
    ("tenancy", "hi-IN", "Delhi mein landlord bina notice lock change karne ki dhamki de raha hai. Rent time par diya hai. Kya karun aur kaunse papers rakhu?"),
    ("consumer", "ta-IN", "மருத்துவ காப்பீட்டு நிறுவனம் என் கோரிக்கையை காரணம் தெளிவாக சொல்லாமல் நிராகரித்தது. பாலிசியும் மருத்துவ ரசீதுகளும் உள்ளன. புகார் எங்கு கொடுக்கலாம்?"),
]


def language_check(text, language):
    # Script check, not a claim of native-speaker or legal review. English/Hinglish need human assessment.
    if language == "hi-IN":
        return "pass (Devanagari present)" if any('\u0900' <= c <= '\u097f' for c in text) else "REVIEW (no Devanagari)"
    if language == "ta-IN":
        return "pass (Tamil script present)" if any('\u0b80' <= c <= '\u0bff' for c in text) else "REVIEW (no Tamil script)"
    return "pass (Latin script)" if sum(c.isascii() and c.isalpha() for c in text) > 20 else "REVIEW"


async def run(args):
    settings = Settings(_env_file=ROOT / 'backend/.env')
    models = [m.strip() for m in (args.models or settings.groq_llm_models).split(',') if m.strip()]
    adapter = HTTPProviders(settings)
    rows = []
    for index, (category, language, question) in enumerate(QUESTIONS[:args.questions], 1):
        for model in models:
            started, answer, error = time.monotonic(), "", None
            candidate = Candidate('llm', 'groq', model, bool(settings.groq_api_key))
            for attempt in range(3):
                try:
                    answer = ''.join([chunk async for chunk in adapter.chat(candidate, [
                        {'role': 'system', 'content': SYSTEM_PROMPT},
                        {'role': 'user', 'content': f'Selected response language: {language}'},
                        {'role': 'user', 'content': question},
                    ])])
                    error = None
                    break
                except ProviderError as exc:
                    error = f'HTTP {exc.status}'
                    if exc.status == 429 and exc.retry_after and exc.retry_after <= 90 and attempt < 2:
                        await asyncio.sleep(exc.retry_after)
                    else:
                        break
            latency = time.monotonic() - started
            valid, intake = False, None
            if not error:
                try:
                    intake = parse_intake(answer.split(DELIMITER, 1)[1] if DELIMITER in answer else '', language)
                    valid = True
                except (ValueError, IndexError):
                    pass
            visible = answer.split(DELIMITER, 1)[0]
            rows.append({'question': index, 'category': category, 'language': language, 'prompt': question,
                         'model': model, 'answer': visible, 'intake': intake.model_dump() if intake else None,
                         'valid': valid, 'latency': latency, 'languageCheck': language_check(visible, language),
                         'error': error})
            print(f'Question {index}/{args.questions}: {model}: {error or "completed"}; intake={valid}; {latency:.2f}s', flush=True)
            write_report(rows, models, args.output)
            await asyncio.sleep(args.delay)


def write_report(rows, models, destination):
    stamp = datetime.now(ZoneInfo('Asia/Kolkata')).isoformat(timespec='seconds')
    out = ['# Synthetic Indian legal intake evaluation', '', f'Run: {stamp}. Uses the production system prompt, no real user data.', '',
           'Raw intake validity is measured before the production extraction retry. Language correctness below is only a Unicode/script heuristic; native-speaker and legal review remain necessary. These are raw provider replies; production additionally caps visible output at 180 words and intake questions at two.', '',
           '| Model | Completed | Raw intake valid | Mean latency |', '| --- | ---: | ---: | ---: |']
    for model in models:
        values = [r for r in rows if r['model'] == model]
        out.append(f"| {model} | {sum(not r['error'] for r in values)}/{len(values)} | {sum(r['valid'] for r in values)}/{len(values)} | {sum(r['latency'] for r in values)/max(1,len(values)):.2f}s |")
    out += ['', '## Side-by-side answers', '']
    for q in sorted({r['question'] for r in rows}):
        group = [r for r in rows if r['question'] == q]
        out += [f"### {q}. {group[0]['category']} · {group[0]['language']}", '', group[0]['prompt'], '',
                '| Model | Reply | Intake | Language check | Latency |', '| --- | --- | --- | --- | ---: |']
        for r in group:
            reply = (r['error'] or r['answer']).replace('|', '\\|').replace('\n', '<br>')
            out.append(f"| {r['model']} | {reply} | {'valid' if r['valid'] else 'invalid/unavailable'} | {r['languageCheck']} | {r['latency']:.2f}s |")
        for r in group:
            if r['intake']:
                out += ['', f"{r['model']} validated intake:", '```json', json.dumps(r['intake'], ensure_ascii=False, indent=2), '```']
        out.append('')
    out += ['## Selection notes', '',
            'Recommended order: `openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b`. This order follows the recorded Stage 3 baseline: GPT-OSS 120B is the production flagship, Qwen is the next candidate, and the smaller 20B model is a last resort. Reassess using the measured results above and qualified language/legal review; latency and JSON validity alone do not establish answer quality.', '',
            'Exclude `openai/gpt-oss-safeguard-20b` (classifier) and Kimi (not offered by Groq). Groq free-tier quotas can limit completion; failed calls above are evidence, not successful answers.', '',
            'Sources: [Groq models](https://console.groq.com/docs/models), [Groq reasoning](https://console.groq.com/docs/reasoning).', '']
    Path(destination).write_text('\n'.join(out), encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--models', default=None)
    parser.add_argument('--questions', type=int, default=12, choices=range(1,13))
    parser.add_argument('--delay', type=float, default=7)
    parser.add_argument('--output', default=str(ROOT / 'docs/llm-eval.md'))
    asyncio.run(run(parser.parse_args()))
