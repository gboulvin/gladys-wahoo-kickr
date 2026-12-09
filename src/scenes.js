// -----------------------------------------------------------------------------
// Scene actions (SDK v0.14+, Gladys 5.1+), declared in the manifest
// `scene_actions` and registered by index.js with `gladys.onSceneAction`.
//
// Rules: `fields` arrive resolved; resolve an object of the declared scalar
// `outputs`; throwing fails THIS action only; never fire a scene event as a
// consequence of an action (see `fireTrigger: false` in src/sync.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { syncWorkouts } from './sync.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the Wahoo cloud now instead of waiting for the next poll.
  async refresh_workouts(gladys, { config }) {
    logger.info('Scene action refresh_workouts');
    const { workout, isNew } = await syncWorkouts(gladys, config, { fireTrigger: false });
    return {
      found: workout !== null,
      is_new: isNew,
      name: workout?.name ?? '',
      minutes: workout?.minutes ?? 0,
    };
  },
};
