import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, hasCredentials, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the credentials', () => {
  const config = normalizeConfig({ client_id: ' id ', client_secret: 's\n', refresh_token: 't ' });
  assert.equal(config.client_id, 'id');
  assert.equal(config.client_secret, 's');
  assert.equal(config.refresh_token, 't');
});

test('normalizeConfig coerces the interval and falls back when it is not a number', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 900);
});

test('hasCredentials needs the three credentials', () => {
  const full = { client_id: 'a', client_secret: 'b', refresh_token: 'c' };
  assert.equal(hasCredentials(normalizeConfig(full)), true);
  assert.equal(hasCredentials(normalizeConfig({ ...full, refresh_token: '' })), false);
  assert.equal(hasCredentials(normalizeConfig()), false);
});
