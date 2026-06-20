import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const voiceHook = readFileSync(join(new URL('..', import.meta.url).pathname, 'hooks/useVoiceSession.ts'), 'utf8');

assert.match(voiceHook, /defaultSpeakerEnabled/);
assert.match(voiceHook, /deltaSource/);
assert.match(voiceHook, /voiceState\.deltaSource !== evt\.type/);
assert.match(voiceHook, /formatAssistantMessage/);
