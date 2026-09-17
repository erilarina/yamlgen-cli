import test from 'node:test';
import assert from 'node:assert/strict';
import { renderTemplate } from '../src/template.ts';

test('replaces environment values', () => {
  const result = renderTemplate('service: ${SERVICE}\n', {
    env: { SERVICE: 'payments' },
  });

  assert.equal(result.output, 'service: payments\n');
  assert.deepEqual(result.missing, []);
  assert.equal(result.replacements, 1);
});

test('uses fallback when key is unset', () => {
  const result = renderTemplate('image: ${IMAGE:-ghcr.io/acme/api:latest}\n', {
    env: {},
  });

  assert.equal(result.output, 'image: ghcr.io/acme/api:latest\n');
  assert.deepEqual(result.missing, []);
});

test('keeps unresolved placeholders outside strict mode', () => {
  const result = renderTemplate('token: ${TOKEN}\n', { env: {} });

  assert.equal(result.output, 'token: ${TOKEN}\n');
  assert.deepEqual(result.missing, ['TOKEN']);
});

test('records unique missing keys in sorted order', () => {
  const result = renderTemplate('${ZONE}\n${APP}\n${ZONE}\n', { env: {} });

  assert.deepEqual(result.missing, ['APP', 'ZONE']);
  assert.equal(result.replacements, 0);
});

test('prefers an empty value over a fallback', () => {
  const result = renderTemplate('value: ${VALUE:-fallback}\n', {
    env: { VALUE: '' },
  });

  assert.equal(result.output, 'value: \n');
  assert.deepEqual(result.missing, []);
});
