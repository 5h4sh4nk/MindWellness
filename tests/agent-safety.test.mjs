import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const agent = readFileSync(join(new URL('..', import.meta.url).pathname, 'lib/wellnessAgent.ts'), 'utf8');

assert.match(agent, /Crisis signals override all tool calls/);
assert.match(agent, /Do not diagnose mental health conditions/);
assert.match(agent, /Do not provide medical or medication advice/);
assert.match(agent, /India emergency: 112/);
assert.match(agent, /Tele-MANAS: 14416 or 1800-891-4416/);
assert.match(agent, /iCALL: 9152987821/);
assert.match(agent, /AASRA: \+91-22-27546669/);
assert.doesNotMatch(agent, /medical advice beyond crisis routing/i);
