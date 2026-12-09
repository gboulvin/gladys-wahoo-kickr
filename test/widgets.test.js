import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { LAST_WORKOUT_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { syncWorkouts, useClient } from '../src/sync.js';
import { CONFIG, fakeWahoo } from './helpers.js';

const widget = WIDGETS[LAST_WORKOUT_WIDGET];
const gladys = createFakeGladys();
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: CONFIG });

test('the content is rendered exactly as sent, before and after the first workout', async () => {
  useClient((await fakeWahoo()).client);
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  const status = (await getContent()).components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'neutral', 'no data yet');

  await syncWorkouts(gladys, CONFIG);
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const after = content.components.find((c) => c.type === 'status');
  assert.match(after.items[0].value, /KICKR ride/);
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, CONFIG).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button reads the cloud and answers a short toast', async () => {
  useClient((await fakeWahoo()).client);
  const buttons = (await getContent()).components.filter((c) => c.type === 'button' && c.action);
  assert.ok(buttons.length > 0);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params ?? {},
      settings: {},
      config: CONFIG,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
});

test('a refresh that fails shows the reason to the user', async () => {
  const { client, state } = await fakeWahoo();
  state.tokenStatus = 401;
  useClient(client);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'refresh', params: {}, settings: {}, config: CONFIG }),
    /refused the credentials/,
  );
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config: CONFIG }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
