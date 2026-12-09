// -----------------------------------------------------------------------------
// Dashboard widgets (SDK v0.14+, Gladys 5.1+), declared in the manifest
// `widgets` and registered by index.js (`onWidgetGet` / `onWidgetAction`).
// The content is declarative: the core renders it with its own theme.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { workoutIds } from './devices/workouts.js';
import { describeError } from './wahoo.js';
import { LAST_WORKOUT_WIDGET, getLatestWorkout, syncWorkouts } from './sync.js';

export { LAST_WORKOUT_WIDGET };

const logger = createLogger({ name: 'widgets' });

const ACTIONS = { REFRESH: 'refresh' };

function formatDate(starts, language) {
  const date = new Date(starts);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  return date.toLocaleString(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });
}

export const WIDGETS = {
  [LAST_WORKOUT_WIDGET]: {
    async get(gladys, { language = 'en' }) {
      logger.debug(`onWidgetGet <- ${LAST_WORKOUT_WIDGET}`);
      const ids = workoutIds(gladys);
      const workout = getLatestWorkout();
      return {
        // index.js and src/sync.js nudge the widget when a new workout shows
        // up: the TTL is just a safety net.
        ttl_seconds: 300,
        components: [
          // Device-bound tiles: LIVE, they follow the published states.
          {
            type: 'value',
            label: {
              en: 'Duration',
              fr: 'Durée',
              de: 'Dauer',
              es: 'Duración',
            },
            icon: 'clock',
            device_feature: ids.feature.duration,
          },
          {
            type: 'value',
            label: {
              en: 'Average power',
              fr: 'Puissance moyenne',
              de: 'Ø Leistung',
              es: 'Potencia media',
            },
            icon: 'zap',
            device_feature: ids.feature.power,
          },
          {
            type: 'value',
            label: {
              en: 'Average speed',
              fr: 'Vitesse moyenne',
              de: 'Ø Geschwindigkeit',
              es: 'Velocidad media',
            },
            icon: 'activity',
            device_feature: ids.feature.speed,
          },
          // Computed rows: what no device feature carries.
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Last workout',
                  fr: 'Dernière séance',
                  de: 'Letztes Training',
                  es: 'Última sesión',
                },
                icon: 'bike',
                value: workout
                  ? `${workout.name} (${formatDate(workout.starts, language)} UTC)`
                  : {
                      en: 'No data yet',
                      fr: 'Pas encore de données',
                      de: 'Noch keine Daten',
                      es: 'Aún sin datos',
                    },
                color: workout ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Rafraîchir maintenant',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    // Resolve a toast (≤ 200 characters). Throwing acks the action as failed.
    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${LAST_WORKOUT_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      try {
        const { workout } = await syncWorkouts(gladys, config, { fireTrigger: false });
        return workout
          ? {
              en: `Up to date: ${workout.name}.`,
              fr: `À jour : ${workout.name}.`,
              de: `Aktuell: ${workout.name}.`,
              es: `Al día: ${workout.name}.`,
            }
          : {
              en: 'No workout found yet.',
              fr: "Aucune séance trouvée pour l'instant.",
              de: 'Noch kein Training gefunden.',
              es: 'Todavía no hay ninguna sesión.',
            };
      } catch (err) {
        logger.error(`refresh failed: ${err.message}`);
        throw new Error(describeError(err).en, { cause: err });
      }
    },
  },
};

/** Ask the core to re-pull every widget now (fire-and-forget, rate-limited). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
