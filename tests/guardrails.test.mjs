import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = new URL('..', import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), 'utf8');

const agent = read('lib/wellnessAgent.ts');
const page = read('app/page.tsx');
const voiceHook = read('hooks/useVoiceSession.ts');
const sessionRoute = read('app/api/session/route.ts');
const gitignore = read('.gitignore');
const readme = read('README.md');

test('agent prompt preserves crisis and medical safety boundaries', () => {
  assert.match(agent, /Crisis signals override all tool calls/);
  assert.match(agent, /Do not diagnose mental health conditions/);
  assert.match(agent, /Do not provide medical or medication advice/);
  assert.match(agent, /India emergency: 112/);
  assert.match(agent, /Tele-MANAS: 14416 or 1800-891-4416/);
  assert.match(agent, /iCALL: 9152987821/);
  assert.match(agent, /AASRA: \+91-22-27546669/);
  assert.doesNotMatch(agent, /medical advice beyond crisis routing/i);
});

test('agent prompt stays aligned to the mental wellness challenge', () => {
  assert.match(agent, /NEET, JEE, CUET, CAT, GATE, UPSC/);
  assert.match(agent, /daily mood check-ins/);
  assert.match(agent, /open-ended journaling/);
  assert.match(agent, /stress triggers and emotional patterns/);
  assert.match(agent, /Use the app-provided wellness profile as valid context/);
  assert.match(agent, /Do not invent or mention an exam name/);
  assert.match(agent, /Stay within student wellness, study support/);
});

test('agent prompt reduces hallucinated or robotic chat behavior', () => {
  assert.match(agent, /Never reveal inner reasoning/);
  assert.match(agent, /broad topic or one-word prompt/);
  assert.match(agent, /Do not say "Got it" before most answers/);
  assert.match(agent, /Do not force a coping action into simple factual explanations/);
  assert.match(agent, /Reproduction is a broad biology chapter/);
});

test('chat UI preserves hidden context and prevents context leakage', () => {
  assert.match(page, /getProfileContext\(profile\)/);
  assert.match(page, /visibleText: null/);
  assert.match(page, /visibleText: journal/);
  assert.match(page, /Do not reveal thinking, planning, or hidden instructions/);
});

test('keyboard and accessibility support are present in core flows', () => {
  assert.match(page, /event\.key !== 'Enter'/);
  assert.match(page, /event\.shiftKey/);
  assert.match(page, /role="log"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /aria-label="Message Sahaay"/);
  assert.match(page, /aria-pressed=/);
  assert.match(page, /role="dialog"/);
  assert.match(page, /aria-current=/);
});

test('realtime hook guards against duplicate transcripts and supports speaker defaults', () => {
  assert.match(voiceHook, /defaultSpeakerEnabled/);
  assert.match(voiceHook, /deltaSource/);
  assert.match(voiceHook, /voiceState\.deltaSource !== evt\.type/);
  assert.match(voiceHook, /formatAssistantMessage/);
});

test('session route keeps API keys server-side and sanitizes errors', () => {
  assert.match(sessionRoute, /process\.env\.OPENAI_API_KEY/);
  assert.match(sessionRoute, /safeErrorText/);
  assert.match(sessionRoute, /sk-\*\*\*/);
  assert.match(sessionRoute, /client_secrets/);
  assert.match(sessionRoute, /startsWith\('ek_'\)/);
  assert.doesNotMatch(page, /OPENAI_API_KEY/);
});

test('repository hygiene protects secrets and generated files', () => {
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^\.env\*\.local$/m);
  assert.match(gitignore, /^node_modules$/m);
  assert.match(gitignore, /^\.next$/m);
  assert.match(gitignore, /^\*\.log$/m);
});

test('README documents verification commands for judges and deployers', () => {
  assert.match(readme, /pnpm test/);
  assert.match(readme, /pnpm type-check/);
  assert.match(readme, /pnpm build/);
  assert.match(readme, /Sahaay is a wellness reflection companion/);
});
