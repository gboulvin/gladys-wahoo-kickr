// -----------------------------------------------------------------------------
// Small JSON state kept across restarts. The container rootfs is read-only:
// everything is written under /data, the one writable volume.
//
// It holds the live OAuth tokens (Wahoo rotates the refresh token at every
// refresh, so the one typed in the config goes stale) and the id of the last
// workout already announced to the scenes.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const DATA_DIR = process.env.GLADYS_DATA_DIR ?? '/data';

export function createStore(dir = DATA_DIR) {
  const file = join(dir, 'wahoo-state.json');
  return {
    async read() {
      try {
        return JSON.parse(await readFile(file, 'utf8'));
      } catch {
        // Missing or corrupted: start from scratch, the config has the seed.
        return {};
      }
    },
    /** Merge `patch` into the stored state. */
    async update(patch) {
      const next = { ...(await this.read()), ...patch };
      await mkdir(dir, { recursive: true });
      // 0600: the file holds a refresh token.
      await writeFile(file, JSON.stringify(next), { mode: 0o600 });
      return next;
    },
  };
}
