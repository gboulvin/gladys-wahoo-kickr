// -----------------------------------------------------------------------------
// Reading the Wahoo cloud and feeding Gladys: device states, the
// `workout_completed` scene trigger and the dashboard widget.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { createWahooClient } from './wahoo.js';
import { workoutIds } from './devices/workouts.js';

const logger = createLogger({ name: 'sync' });

// Keys as declared in the manifest.
export const WORKOUT_COMPLETED_TRIGGER = 'workout_completed';
export const LAST_WORKOUT_WIDGET = 'last_workout';

let client = createWahooClient();
// Last workout read, for the widget (it shows what the integration knows).
let latest = null;

/** Swap the Wahoo client (tests). */
export function useClient(next) {
  client = next;
  latest = null;
}

export const getLatestWorkout = () => latest;

/**
 * Read the latest workout, publish its values and announce a new one.
 *
 * The first read only records a baseline: workouts that already exist are not
 * "new". A scene action passes `fireTrigger: false`: firing a scene event as a
 * consequence of an action could loop through a scene, so the poll announces
 * the workout later instead (the id is only stored when it is announced).
 *
 * Resolves `{ workout, isNew }`; `workout` is null when the account has none.
 */
export async function syncWorkouts(gladys, config, { fireTrigger = true } = {}) {
  const workout = await client.getLatestWorkout(config);
  if (!workout) {
    return { workout: null, isNew: false };
  }
  const ids = workoutIds(gladys);
  // A text feature takes `text`, a numeric one `state`.
  const numeric = [
    [ids.feature.duration, workout.minutes],
    [ids.feature.power, workout.power_avg],
    [ids.feature.speed, workout.speed_avg_kmh],
  ]
    .filter(([, state]) => state !== null)
    .map(([device_feature_external_id, state]) => ({ device_feature_external_id, state }));
  const states = [{ device_feature_external_id: ids.feature.name, text: workout.name }, ...numeric];
  await gladys.publishStates(states);

  const { last_workout_id: lastId } = await client.store.read();
  const isNew = lastId !== undefined && lastId !== workout.id;
  if (fireTrigger && (isNew || lastId === undefined)) {
    if (isNew) {
      // `data` is flat; only the keys declared in the trigger are kept.
      await gladys.publishSceneEvent(WORKOUT_COMPLETED_TRIGGER, {
        device: ids.device,
        workout_id: workout.id,
        workout_type_id: workout.workout_type_id,
        name: workout.name,
        minutes: workout.minutes,
        power_avg: workout.power_avg,
        speed_avg_kmh: workout.speed_avg_kmh,
        distance_km: workout.distance_km,
        calories: workout.calories,
      });
      logger.info('New workout announced to the scenes');
    }
    await client.store.update({ last_workout_id: workout.id });
  }
  if (latest?.id !== workout.id) {
    gladys.requestWidgetRefresh(LAST_WORKOUT_WIDGET);
  }
  latest = workout;
  return { workout, isNew };
}
