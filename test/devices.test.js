import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { useClient } from '../src/sync.js';
import { normalizeConfig } from '../src/config.js';
import { CONFIG, fakeWahoo } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();

test('every blueprint exposes the required shape', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(typeof bp.key, 'string');
    assert.equal(typeof bp.deviceExternalId, 'function');
    assert.equal(typeof bp.buildDevice, 'function');
  }
});

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does.
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, config));
  assert.equal(fresh.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  // Stored NOT NULL by Gladys: a missing one fails when the user clicks "Add".
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name ?? feature.external_id}`;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min must not exceed max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the device is polled once a minute', () => {
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('external_ids are unique and stable', () => {
  const ids = buildDiscoveredDevices(gladys, config).flatMap((d) => [
    d.external_id,
    ...d.features.map((f) => f.external_id),
  ]);
  assert.equal(new Set(ids).size, ids.length);
  // Forever: Gladys keys the history and the scenes on it.
  assert.equal(
    DEVICE_BLUEPRINTS[0].deviceExternalId(gladys),
    gladys.externalIds('wahoo-workouts', 'account-last-workout').device,
  );
});

test('findBlueprintByDevice routes an external_id, and ignores an unknown one', () => {
  const [bp] = DEVICE_BLUEPRINTS;
  assert.equal(findBlueprintByDevice(gladys, { external_id: bp.deviceExternalId(gladys) }), bp);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { client } = await fakeWahoo();
  useClient(client);
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(fresh) };
  const every5 = { ...CONFIG, poll_frequency: 300 };

  assert.equal(await pollDevice(fresh, device, every5), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(fresh, device, every5), false, `skipped at ${minute} min`);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(fresh, device, every5), true);
});

test('the poller retries a failed read at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { client, state } = await fakeWahoo();
  useClient(client);
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(fresh) };

  state.tokenStatus = 500;
  await assert.rejects(pollDevice(fresh, device, CONFIG));
  state.tokenStatus = 200;
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(fresh, device, CONFIG), true, 'not delayed by the failure');
});

test('the poller ignores an unknown device, and an unconfigured integration reads nothing', async () => {
  const { client, calls } = await fakeWahoo();
  useClient(client);
  const pollDevice = createPoller();
  assert.equal(await pollDevice(gladys, { external_id: 'nope' }, CONFIG), false);
  const device = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(gladys) };
  await pollDevice(gladys, device, config);
  assert.equal(calls.length, 0, 'no request without credentials');
});

test('manifest action keys are unique across blueprints', () => {
  const keys = DEVICE_BLUEPRINTS.flatMap((bp) => Object.keys(bp.actions ?? {}));
  assert.equal(new Set(keys).size, keys.length);
});

test('the test_connection action reports the last workout in four languages', async () => {
  const { client } = await fakeWahoo();
  useClient(client);
  const message = await DEVICE_BLUEPRINTS[0].actions.test_connection(createFakeGladys(), {
    fields: {},
    config: CONFIG,
  });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /KICKR ride/);
  }
});

test('the test_connection action explains a failure instead of throwing', async () => {
  const { client } = await fakeWahoo();
  useClient(client);
  const message = await DEVICE_BLUEPRINTS[0].actions.test_connection(createFakeGladys(), {
    fields: {},
    config: normalizeConfig(),
  });
  assert.match(message.en, /Fill in/);
});
