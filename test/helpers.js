// Shared test helpers: a temporary state directory and a scripted fake of the
// Wahoo cloud. Tests never touch the network.
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../src/store.js';
import { createWahooClient } from '../src/wahoo.js';
import { normalizeConfig } from '../src/config.js';

export const CONFIG = normalizeConfig({
  client_id: 'client',
  client_secret: 'secret',
  refresh_token: 'seed-token',
});

export const RAW_WORKOUT = {
  id: 42,
  name: 'KICKR ride',
  starts: '2026-12-01T07:00:00.000Z',
  minutes: 45,
  workout_type_id: 12,
  workout_summary: {
    duration_total_accum: '2700.0',
    power_avg: '180.4',
    speed_avg: '8.5',
    distance_accum: '22950.0',
    calories_accum: '640',
    heart_rate_avg: '141',
  },
};

export async function tempStore() {
  return createStore(await mkdtemp(join(tmpdir(), 'wahoo-test-')));
}

const json = (status, body) => ({ ok: status < 400, status, json: async () => body });

/**
 * A fake Wahoo cloud. `workouts` can be changed between calls; `calls` records
 * every request.
 */
export async function fakeWahoo({ workouts = [RAW_WORKOUT], tokenStatus = 200 } = {}) {
  const calls = [];
  const state = { workouts, tokenStatus, workoutStatuses: [] };
  const fetchFn = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith('/oauth/token')) {
      return json(state.tokenStatus, {
        access_token: `access-${calls.length}`,
        refresh_token: `refresh-${calls.length}`,
        expires_in: 7200,
      });
    }
    const status = state.workoutStatuses.shift() ?? 200;
    return json(status, { workouts: state.workouts });
  };
  const store = await tempStore();
  const client = createWahooClient({ fetchFn, store });
  return { client, store, calls, state };
}
