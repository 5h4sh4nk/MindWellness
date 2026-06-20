import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const sessionRoute = readFileSync(join(root, 'app/api/session/route.ts'), 'utf8');
const page = readFileSync(join(root, 'app/page.tsx'), 'utf8');

assert.match(sessionRoute, /process\.env\.OPENAI_API_KEY/);
assert.match(sessionRoute, /safeErrorText/);
assert.match(sessionRoute, /sk-\*\*\*/);
assert.match(sessionRoute, /client_secrets/);
assert.match(sessionRoute, /startsWith\('ek_'\)/);
assert.doesNotMatch(page, /OPENAI_API_KEY/);
