import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), 'utf8');

const agent = read('lib/wellnessAgent.ts');
const page = read('app/page.tsx');
const sessionRoute = read('app/api/session/route.ts');

assert.match(agent, /Crisis signals override all tool calls/);
assert.match(agent, /Do not diagnose mental health conditions/);
assert.match(agent, /Do not invent or mention an exam name/);
assert.match(agent, /Use the app-provided wellness profile as valid context/);
assert.match(agent, /Stay within student wellness, study support/);
assert.match(agent, /India emergency: 112/);
assert.match(agent, /Tele-MANAS: 14416 or 1800-891-4416/);
assert.match(agent, /iCALL: 9152987821/);
assert.match(agent, /AASRA: \+91-22-27546669/);
assert.doesNotMatch(agent, /medical advice beyond crisis routing/i);

assert.match(page, /getProfileContext\(profile\)/);
assert.match(page, /visibleText: null/);
assert.match(page, /event\.key !== 'Enter'/);
assert.match(page, /event\.shiftKey/);
assert.match(page, /role="log"/);
assert.match(page, /aria-label="Message Sahaay"/);
assert.match(page, /aria-pressed=/);

assert.match(sessionRoute, /safeErrorText/);
assert.match(sessionRoute, /sk-\*\*\*/);
assert.match(sessionRoute, /startsWith\('ek_'\)/);

console.log('Guardrail tests passed');
