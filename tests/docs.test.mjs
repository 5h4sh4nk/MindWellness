import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const readme = readFileSync(join(new URL('..', import.meta.url).pathname, 'README.md'), 'utf8');

assert.match(readme, /pnpm test/);
assert.match(readme, /pnpm type-check/);
assert.match(readme, /pnpm build/);
assert.match(readme, /Sahaay is a wellness reflection companion/);
