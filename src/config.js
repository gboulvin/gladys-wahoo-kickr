// -----------------------------------------------------------------------------
// Integration configuration.
//
// Filled in by the user in Gladys from the `config_schema` of the manifest. The
// SDK fetches it (`gladys.getConfig()`) and notifies every change through
// `gladys.onConfigUpdated()`. This module provides defaults and normalizes the
// received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  client_id: '',
  client_secret: '',
  // Token obtained once through the Wahoo OAuth consent screen. Wahoo rotates
  // it at every refresh: the live value is kept under /data (see src/store.js).
  refresh_token: '',
  // Seconds between two reads of the Wahoo cloud. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller
  // in src/devices/index.js). The Wahoo API is rate limited, hence the 15 min.
  poll_frequency: 900,
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    client_id: text(raw.client_id),
    client_secret: text(raw.client_secret),
    refresh_token: text(raw.refresh_token),
    // Config may arrive as a string from a form.
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the three credentials needed to reach the Wahoo cloud are set. */
export function hasCredentials(config) {
  return Boolean(config.client_id && config.client_secret && config.refresh_token);
}
