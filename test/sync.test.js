import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  LAST_WORKOUT_WIDGET,
  WORKOUT_COMPLETED_TRIGGER,
  syncWorkouts,
  useClient,
} from '../src/sync.js';
import { workoutIds } from '../src/devices/workouts.js';
import { CONFIG, RAW_WORKOUT, fakeWahoo } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const NEXT_WORKOUT = { ...RAW_WORKOUT, id: 43, name: 'Sweet spot', starts: '2026-12-08T07:00:00Z' };

async function setup(options) {
  const wahoo = await fakeWahoo(options);
  useClient(wahoo.client);
  return { ...wahoo, gladys: createFakeGladys() };
}

test('the states of the last workout are published', async () => {
  const { gladys } = await setup();
  const ids = workoutIds(gladys);
  await syncWorkouts(gladys, CONFIG);
  assert.equal(gladys.fake.lastState(ids.feature.name), 'KICKR ride');
  assert.equal(gladys.fake.lastState(ids.feature.duration), 45);
  assert.equal(gladys.fake.lastState(ids.feature.power), 180);
  assert.equal(gladys.fake.lastState(ids.feature.speed), 30.6);
});

test('the first read records a baseline and fires nothing', async () => {
  const { gladys, store } = await setup();
  const { isNew } = await syncWorkouts(gladys, CONFIG);
  assert.equal(isNew, false);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.equal((await store.read()).last_workout_id, '42');
});

test('a new workout fires workout_completed once, with declared keys only', async () => {
  const { gladys, state } = await setup();
  await syncWorkouts(gladys, CONFIG);
  state.workouts = [RAW_WORKOUT, NEXT_WORKOUT];
  assert.equal((await syncWorkouts(gladys, CONFIG)).isNew, true);
  await syncWorkouts(gladys, CONFIG);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'announced once');

  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, WORKOUT_COMPLETED_TRIGGER);
  assert.equal(event.data.device, workoutIds(gladys).device);
  const trigger = manifest.scene_triggers.find((t) => t.key === WORKOUT_COMPLETED_TRIGGER);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const [key, value] of Object.entries(event.data)) {
    if (key === 'workout_id') {
      continue; // not declared on purpose: the core drops it, kept for the logs
    }
    assert.ok(declared.includes(key), `data.${key} is not declared`);
    assert.ok(value === null || typeof value !== 'object');
  }
});

test('a scene action never fires the trigger, the next poll announces the workout', async () => {
  const { gladys, state } = await setup();
  await syncWorkouts(gladys, CONFIG);
  state.workouts = [NEXT_WORKOUT];
  const viaAction = await syncWorkouts(gladys, CONFIG, { fireTrigger: false });
  assert.equal(viaAction.isNew, true);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await syncWorkouts(gladys, CONFIG);
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('the widget is nudged when a workout shows up, not on every read', async () => {
  const { gladys, state } = await setup();
  await syncWorkouts(gladys, CONFIG);
  await syncWorkouts(gladys, CONFIG);
  assert.deepEqual(gladys.fake.widgetRefreshes, [LAST_WORKOUT_WIDGET]);
  state.workouts = [NEXT_WORKOUT];
  await syncWorkouts(gladys, CONFIG);
  assert.equal(gladys.fake.widgetRefreshes.length, 2);
});

test('an account without workout publishes nothing', async () => {
  const { gladys } = await setup({ workouts: [] });
  assert.deepEqual(await syncWorkouts(gladys, CONFIG), { workout: null, isNew: false });
  assert.equal(gladys.fake.states.length, 0);
});
