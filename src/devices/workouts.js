// -----------------------------------------------------------------------------
// Device: the LAST WORKOUT of the Wahoo account (a KICKR session or any other
// workout synced to the Wahoo cloud). Read-only sensors refreshed by polling;
// a new workout also fires the `workout_completed` scene trigger (src/sync.js).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { describeError } from '../wahoo.js';
import { hasCredentials } from '../config.js';

const DEVICE_TYPE = 'wahoo-workouts';
const logger = createLogger({ name: DEVICE_TYPE });

// The integration reads ONE Wahoo account (the one of the credentials), so the
// platform id is a fixed key. Forever: Gladys keys history and scenes on it.
const PLATFORM_DEVICE_ID = 'account-last-workout';

const FEATURE = { NAME: 'name', DURATION: 'duration', POWER: 'power-avg', SPEED: 'speed-avg' };

/** External ids of the device and of its features. */
export function workoutIds(gladys) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  return {
    device: ids.device,
    feature: {
      name: ids.feature(FEATURE.NAME),
      duration: ids.feature(FEATURE.DURATION),
      power: ids.feature(FEATURE.POWER),
      speed: ids.feature(FEATURE.SPEED),
    },
  };
}

export const workouts = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: ['workout_completed'],

  deviceExternalId(gladys) {
    return workoutIds(gladys).device;
  },

  buildDevice(gladys) {
    const ids = workoutIds(gladys);
    return {
      name: 'Wahoo last workout',
      external_id: ids.device,
      // Gladys polls once a minute at most; the user's interval is applied by
      // the poller (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Workout name',
          external_id: ids.feature.name,
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
        },
        {
          name: 'Workout duration',
          external_id: ids.feature.duration,
          category: DEVICE_FEATURE_CATEGORIES.DURATION,
          type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
          unit: DEVICE_FEATURE_UNITS.MINUTES,
          min: 0,
          max: 1440,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Average power',
          external_id: ids.feature.power,
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
          unit: DEVICE_FEATURE_UNITS.WATT,
          min: 0,
          max: 3000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Average speed',
          external_id: ids.feature.speed,
          category: DEVICE_FEATURE_CATEGORIES.SPEED_SENSOR,
          type: DEVICE_FEATURE_TYPES.SPEED_SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.KILOMETER_PER_HOUR,
          min: 0,
          max: 120,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  // Manifest actions owned by this device (button in the Configuration screen).
  actions: {
    async test_connection(gladys, { config }) {
      logger.info('Action test_connection -> live request to the Wahoo cloud');
      // Imported here: src/sync.js imports this module.
      const { syncWorkouts } = await import('../sync.js');
      try {
        const { workout } = await syncWorkouts(gladys, config, { fireTrigger: false });
        if (!workout) {
          return {
            en: 'Connected to Wahoo, but no workout was found yet.',
            fr: "Connecté à Wahoo, mais aucune séance n'a encore été trouvée.",
            de: 'Mit Wahoo verbunden, aber noch kein Training gefunden.',
            es: 'Conectado a Wahoo, pero todavía no se encontró ninguna sesión.',
          };
        }
        return {
          en: `Connected to Wahoo. Last workout: ${workout.name}.`,
          fr: `Connecté à Wahoo. Dernière séance : ${workout.name}.`,
          de: `Mit Wahoo verbunden. Letztes Training: ${workout.name}.`,
          es: `Conectado a Wahoo. Última sesión: ${workout.name}.`,
        };
      } catch (err) {
        logger.error(`test_connection failed: ${err.message}`);
        return describeError(err);
      }
    },
  },

  async onPoll(gladys, config) {
    if (!hasCredentials(config)) {
      return; // not configured yet: nothing to read
    }
    const { syncWorkouts } = await import('../sync.js');
    await syncWorkouts(gladys, config);
  },
};
