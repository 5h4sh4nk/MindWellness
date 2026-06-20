import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const REALTIME_MODEL = (process.env.OPENAI_REALTIME_MODEL ?? 'gpt-realtime-2').trim();

function safeErrorText(text: string) {
  return text.replace(/sk-[A-Za-z0-9_-]+/g, 'sk-***').slice(0, 500);
}

function jsonError(error: string, status: number, details?: string) {
  return NextResponse.json(
    { error, ...(details ? { details } : {}) },
    { status }
  );
}

export async function GET() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return jsonError('OPENAI_API_KEY not configured', 503);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    const response = await fetch(
      'https://api.openai.com/v1/realtime/client_secrets',
      {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expires_after: { anchor: 'created_at', seconds: 600 },
          session: {
            type: 'realtime',
            model: REALTIME_MODEL,
          },
        }),
      }
    );
    clearTimeout(timeout);

    if (!response.ok) {
      const text = await response.text();
      const details = safeErrorText(text || response.statusText);
      console.error(`OpenAI realtime session error ${response.status}: ${details}`);
      return jsonError(
        `OpenAI realtime session failed (${response.status})`,
        502,
        details
      );
    }

    const payload = (await response.json()) as {
      value?: string;
      client_secret?: { value?: string };
      session?: { client_secret?: { value?: string } };
    };

    const ephemeral_key =
      payload.value ?? payload.client_secret?.value ?? payload.session?.client_secret?.value;

    if (!ephemeral_key || !ephemeral_key.startsWith('ek_')) {
      console.error('OpenAI response missing ephemeral key shape');
      return jsonError('Missing valid ephemeral key in OpenAI response', 502);
    }

    return NextResponse.json({ ephemeral_key, model: REALTIME_MODEL });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Session creation error:', message);
    return jsonError('Internal error creating realtime session', 500, message);
  }
}
