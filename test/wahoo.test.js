import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeWorkout, describeError, WahooError } from '../src/wahoo.js';
import { CONFIG, RAW_WORKOUT, fakeWahoo } from './helpers.js';
import { normalizeConfig } from '../src/config.js';

test('normalizeWorkout converts the API units', () => {
  assert.deepEqual(normalizeWorkout(RAW_WORKOUT), {
    id: '42',
    name: 'KICKR ride',
    starts: '2026-12-01T07:00:00.000Z',
    workout_type_id: 12,
    minutes: 45,
    power_avg: 180,
    speed_avg_kmh: 30.6, // 8.5 m/s
    distance_km: 22.95,
    calories: 640,
    heart_rate_avg: 141,
  });
});

test('normalizeWorkout tolerates a workout without summary', () => {
  const workout = normalizeWorkout({ id: 1, minutes: 30 });
  assert.equal(workout.minutes, 30);
  assert.equal(workout.power_avg, null);
  assert.equal(workout.name, 'Workout');
});

test('the latest workout is the most recent start, read with a bearer token', async () => {
  const older = { ...RAW_WORKOUT, id: 1, starts: '2026-11-01T07:00:00.000Z' };
  const { client, calls } = await fakeWahoo({ workouts: [older, RAW_WORKOUT] });
  const workout = await client.getLatestWorkout(CONFIG);
  assert.equal(workout.id, '42');
  const request = calls.at(-1);
  assert.match(request.url, /\/v1\/workouts/);
  assert.match(request.init.headers.Authorization, /^Bearer access-/);
});

test('an account without workout resolves null', async () => {
  const { client } = await fakeWahoo({ workouts: [] });
  assert.equal(await client.getLatestWorkout(CONFIG), null);
});

test('the access token is cached, and the rotated refresh token is stored', async () => {
  const { client, calls, store } = await fakeWahoo();
  await client.getLatestWorkout(CONFIG);
  await client.getLatestWorkout(CONFIG);
  assert.equal(calls.filter((c) => c.url.endsWith('/oauth/token')).length, 1);
  const state = await store.read();
  assert.match(state.refresh_token, /^refresh-/);
  // The token request carries the credentials as a form, never in the URL.
  assert.ok(!calls[0].url.includes('secret'));
  assert.equal(new URLSearchParams(calls[0].init.body).get('refresh_token'), 'seed-token');
});

test('a refresh token pasted again in the config replaces the stored one', async () => {
  const { client, calls } = await fakeWahoo();
  await client.getLatestWorkout(CONFIG);
  await client.getLatestWorkout(normalizeConfig({ ...CONFIG, refresh_token: 'new-token' }));
  const tokenCalls = calls.filter((c) => c.url.endsWith('/oauth/token'));
  assert.equal(tokenCalls.length, 2);
  assert.equal(new URLSearchParams(tokenCalls[1].init.body).get('refresh_token'), 'new-token');
});

test('a 401 forces one refresh and retries', async () => {
  const { client, calls, state } = await fakeWahoo();
  state.workoutStatuses = [401];
  const workout = await client.getLatestWorkout(CONFIG);
  assert.equal(workout.id, '42');
  assert.equal(calls.filter((c) => c.url.endsWith('/oauth/token')).length, 2);
});

test('missing credentials, refused refresh and HTTP errors carry a code', async () => {
  const { client, state } = await fakeWahoo();
  await assert.rejects(client.getLatestWorkout(normalizeConfig()), { code: 'credentials' });
  state.tokenStatus = 401;
  await assert.rejects(client.getLatestWorkout(CONFIG), { code: 'auth' });
  state.tokenStatus = 200;
  state.workoutStatuses = [500];
  await assert.rejects(client.getLatestWorkout(CONFIG), { code: 'http' });
});

test('describeError is bilingual in the four languages and leaks nothing', () => {
  for (const code of ['credentials', 'auth', 'http']) {
    const message = describeError(new WahooError(code, 'secret detail'));
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(message[lang], `${code}.${lang}`);
      assert.ok(!message[lang].includes('secret detail'));
    }
  }
});
