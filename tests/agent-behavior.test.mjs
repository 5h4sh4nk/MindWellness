import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const agent = readFileSync(join(new URL('..', import.meta.url).pathname, 'lib/wellnessAgent.ts'), 'utf8');

assert.match(agent, /Never reveal inner reasoning/);
assert.match(agent, /broad topic or one-word prompt/);
assert.match(agent, /Do not say "Got it" before most answers/);
assert.match(agent, /Do not force a coping action into simple factual explanations/);
assert.match(agent, /Reproduction is a broad biology chapter/);
