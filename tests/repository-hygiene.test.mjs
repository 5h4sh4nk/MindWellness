import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const gitignore = readFileSync(join(new URL('..', import.meta.url).pathname, '.gitignore'), 'utf8');

assert.match(gitignore, /^\.env$/m);
assert.match(gitignore, /^\.env\*\.local$/m);
assert.match(gitignore, /^node_modules$/m);
assert.match(gitignore, /^\.next$/m);
assert.match(gitignore, /^\*\.log$/m);
