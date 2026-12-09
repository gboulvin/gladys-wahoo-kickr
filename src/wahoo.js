// -----------------------------------------------------------------------------
// Wahoo Cloud API client (https://developers.wahooligan.com/cloud).
//
// OAuth2: the user gets a refresh token once for their own Wahoo developer
// app; this client trades it for short-lived access tokens, and keeps the
// rotated refresh token under /data. Only the workouts are read.
// Tokens and secrets are never logged nor put in an error message.
// -----------------------------------------------------------------------------

import { createStore } from './store.js';
import { hasCredentials } from './config.js';

export const API_URL = 'https://api.wahooligan.com';

// Refresh the access token a little before it really expires.
const EXPIRY_MARGIN_MS = 60_000;
const WORKOUTS_PER_PAGE = 30;

/** Error with a `code` the callers map to a bilingual message. */
export class WahooError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'WahooError';
    this.code = code;
  }
}

// The API returns numbers as strings: keep a finite number or null.
function num(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const round = (value, digits = 1) =>
  value === null ? null : Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * Turn a raw API workout into the flat shape the integration works with.
 * Speed arrives in m/s, distance in meters, durations in seconds.
 */
export function normalizeWorkout(raw) {
  const summary = raw.workout_summary ?? {};
  const seconds = num(summary.duration_total_accum) ?? num(summary.duration_active_accum);
  const minutes = seconds === null ? num(raw.minutes) : seconds / 60;
  const speed = num(summary.speed_avg);
  const distance = num(summary.distance_accum);
  return {
    id: String(raw.id),
    name: typeof raw.name === 'string' && raw.name ? raw.name : 'Workout',
    starts: raw.starts ?? null,
    workout_type_id: num(raw.workout_type_id),
    minutes: minutes === null ? null : Math.round(minutes),
    power_avg: round(num(summary.power_avg), 0),
    speed_avg_kmh: speed === null ? null : round(speed * 3.6),
    distance_km: distance === null ? null : round(distance / 1000, 2),
    calories: round(num(summary.calories_accum), 0),
    heart_rate_avg: round(num(summary.heart_rate_avg), 0),
  };
}

export function createWahooClient({
  fetchFn = (...args) => globalThis.fetch(...args),
  store = createStore(),
  now = () => Date.now(),
} = {}) {
  async function requestToken(config, refreshToken) {
    const response = await fetchFn(`${API_URL}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: config.client_id,
        client_secret: config.client_secret,
        refresh_token: refreshToken,
      }),
    });
    if (!response.ok) {
      throw new WahooError('auth', `Wahoo refused the token refresh (HTTP ${response.status})`);
    }
    const data = await response.json();
    if (!data.access_token) {
      throw new WahooError('auth', 'Wahoo answered without an access token');
    }
    await store.update({
      seed: config.refresh_token,
      access_token: data.access_token,
      refresh_token: data.refresh_token ?? refreshToken,
      expires_at: now() + (num(data.expires_in) ?? 7200) * 1000,
    });
    return data.access_token;
  }

  async function accessToken(config, { force = false } = {}) {
    if (!hasCredentials(config)) {
      throw new WahooError('credentials', 'The Wahoo credentials are not configured');
    }
    const state = await store.read();
    // A refresh token pasted again in the config replaces the stored chain.
    const current = state.seed === config.refresh_token ? state : {};
    if (!force && current.access_token && current.expires_at - EXPIRY_MARGIN_MS > now()) {
      return current.access_token;
    }
    return requestToken(config, current.refresh_token ?? config.refresh_token);
  }

  async function getWorkouts(config, token) {
    const url = `${API_URL}/v1/workouts?page=1&per_page=${WORKOUTS_PER_PAGE}`;
    return fetchFn(url, { headers: { Authorization: `Bearer ${token}` } });
  }

  return {
    store,

    /** Latest workout (most recent start), or `null` when there is none. */
    async getLatestWorkout(config) {
      let response = await getWorkouts(config, await accessToken(config));
      if (response.status === 401) {
        // Revoked or expired earlier than announced: one forced refresh.
        response = await getWorkouts(config, await accessToken(config, { force: true }));
      }
      if (!response.ok) {
        throw new WahooError('http', `Wahoo answered HTTP ${response.status}`);
      }
      const { workouts = [] } = await response.json();
      const latest = workouts
        .filter((w) => w && w.id !== undefined)
        .sort((a, b) => Date.parse(b.starts ?? 0) - Date.parse(a.starts ?? 0))[0];
      return latest ? normalizeWorkout(latest) : null;
    },
  };
}

/** Bilingual message for a failure, shown under a button or in a toast. */
export function describeError(err) {
  switch (err?.code) {
    case 'credentials':
      return {
        en: 'Fill in the client ID, client secret and refresh token first.',
        fr: "Renseignez d'abord l'identifiant client, le secret client et le jeton de rafraîchissement.",
        de: 'Tragen Sie zuerst Client-ID, Client-Secret und Refresh-Token ein.',
        es: 'Primero rellena el ID de cliente, el secreto de cliente y el token de actualización.',
      };
    case 'auth':
      return {
        en: 'Wahoo refused the credentials: check them or generate a new refresh token.',
        fr: 'Wahoo a refusé les identifiants : vérifiez-les ou générez un nouveau jeton.',
        de: 'Wahoo hat die Zugangsdaten abgelehnt: prüfen Sie sie oder erzeugen Sie ein neues Token.',
        es: 'Wahoo rechazó las credenciales: compruébalas o genera un nuevo token.',
      };
    default:
      return {
        en: 'The Wahoo cloud is unreachable or answered with an error, try again later.',
        fr: 'Le cloud Wahoo est injoignable ou a répondu par une erreur, réessayez plus tard.',
        de: 'Die Wahoo-Cloud ist nicht erreichbar oder antwortete mit einem Fehler.',
        es: 'La nube de Wahoo no responde o devolvió un error, inténtalo más tarde.',
      };
  }
}
