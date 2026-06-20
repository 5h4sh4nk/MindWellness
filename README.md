# Sahaay — Mental Wellness Tracker

Sahaay is a Generative AI-powered mental wellness tracker for students preparing for high-stakes exams such as NEET, JEE, CUET, CAT, GATE, UPSC, and board exams.

It supports daily mood check-ins, open-ended journaling, text conversation, optional voice conversation, and AI-generated wellness insights.

## Features

- Text-first daily journaling
- Optional realtime voice companion
- Default dark-mode chat workspace with a light-mode toggle
- Mood, stress, and energy check-ins
- Hidden stress trigger and pattern reflection
- Short personalized coping exercises
- Gentle daily reflection cards
- Safety-aware prompt boundaries

## Local Development

```bash
cd MindWellness
pnpm install
cp .env.example .env.local
pnpm dev
```

Set your environment variables:

```bash
OPENAI_API_KEY=your_openai_api_key
OPENAI_REALTIME_MODEL=gpt-realtime-2
```

The app uses a server-side route at `/api/session` to mint short-lived Realtime client secrets. The browser never receives your long-lived OpenAI API key.

## Verification

Run these before submitting or deploying:

```bash
pnpm test
pnpm type-check
pnpm build
```

The test suite checks Sahaay's safety prompt, India crisis contacts, hidden profile-context handling, anti-hallucination guardrails, keyboard support, accessibility markers, API-key sanitization, and repository hygiene.

## Deploy On Vercel

Import this folder as a Vercel project and set the root directory to:

```text
MindWellness
```

Add the same environment variables in Vercel Project Settings.

## Safety Note

Sahaay is a wellness reflection companion, not a medical or crisis service. It is designed to provide supportive check-ins, pattern reflection, and small coping steps without diagnosing conditions or replacing professional support.
