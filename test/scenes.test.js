import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { syncWorkouts, useClient } from '../src/sync.js';
import { CONFIG, RAW_WORKOUT, fakeWahoo } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declared = manifest.scene_actions.find((a) => a.key === 'refresh_workouts').outputs;

test('refresh_workouts returns the declared outputs', async () => {
  const { client } = await fakeWahoo();
  useClient(client);
  const outputs = await SCENE_ACTIONS.refresh_workouts(createFakeGladys(), {
    fields: {},
    config: CONFIG,
  });
  assert.deepEqual(outputs, { found: true, is_new: false, name: 'KICKR ride', minutes: 45 });
  const keys = declared.map((o) => o.key);
  for (const key of Object.keys(outputs)) {
    assert.ok(keys.includes(key), `output "${key}" is not declared, the core would drop it`);
  }
});

test('refresh_workouts flags a workout the scenes were not told about, without firing', async () => {
  const wahoo = await fakeWahoo();
  useClient(wahoo.client);
  const gladys = createFakeGladys();
  await syncWorkouts(gladys, CONFIG);
  wahoo.state.workouts = [{ ...RAW_WORKOUT, id: 99, name: 'New one' }];
  const outputs = await SCENE_ACTIONS.refresh_workouts(gladys, { fields: {}, config: CONFIG });
  assert.equal(outputs.is_new, true);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no event as a consequence of an action');
});

test('refresh_workouts reports an empty account through its outputs', async () => {
  const { client } = await fakeWahoo({ workouts: [] });
  useClient(client);
  const outputs = await SCENE_ACTIONS.refresh_workouts(createFakeGladys(), {
    fields: {},
    config: CONFIG,
  });
  assert.deepEqual(outputs, { found: false, is_new: false, name: '', minutes: 0 });
});

test('refresh_workouts fails the action when the cloud refuses', async () => {
  const { client, state } = await fakeWahoo();
  state.tokenStatus = 401;
  useClient(client);
  await assert.rejects(
    SCENE_ACTIONS.refresh_workouts(createFakeGladys(), { fields: {}, config: CONFIG }),
  );
});
