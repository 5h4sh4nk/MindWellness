import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const page = readFileSync(join(new URL('..', import.meta.url).pathname, 'app/page.tsx'), 'utf8');

assert.match(page, /event\.key !== 'Enter'/);
assert.match(page, /event\.shiftKey/);
assert.match(page, /role="log"/);
assert.match(page, /aria-live="polite"/);
assert.match(page, /aria-label="Message Sahaay"/);
assert.match(page, /aria-pressed=/);
assert.match(page, /role="dialog"/);
assert.match(page, /aria-current=/);
