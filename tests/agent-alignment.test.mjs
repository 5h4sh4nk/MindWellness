import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const agent = readFileSync(join(new URL('..', import.meta.url).pathname, 'lib/wellnessAgent.ts'), 'utf8');

assert.match(agent, /NEET, JEE, CUET, CAT, GATE, UPSC/);
assert.match(agent, /daily mood check-ins/);
assert.match(agent, /open-ended journaling/);
assert.match(agent, /stress triggers and emotional patterns/);
assert.match(agent, /Use the app-provided wellness profile as valid context/);
assert.match(agent, /Do not invent or mention an exam name/);
assert.match(agent, /Stay within student wellness, study support/);
