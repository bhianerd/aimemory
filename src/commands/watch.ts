import { watch as fsWatch } from 'node:fs';
import { readConfig } from '../config.js';
import { getMemoryPath } from '../memory.js';
import { getAdapters } from '../adapters/index.js';
import { sync } from './sync.js';
import * as log from '../log.js';

export async function watch(projectDir: string): Promise<void> {
  const config = await readConfig(projectDir);
  const adapters = getAdapters(projectDir, config.tools);

  let isSyncing = false;
  let pending = false;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const watched = new Set<string>();

  const runSync = async (): Promise<void> => {
    if (isSyncing) {
      // A change arrived mid-sync; run again once the current sync finishes.
      pending = true;
      return;
    }
    isSyncing = true;
    try {
      do {
        pending = false;
        log.dim(`[${new Date().toLocaleTimeString()}] Syncing...`);
        await sync(projectDir);
        await registerWatchers();
      } while (pending);
    } catch (err) {
      log.error(`Sync failed: ${(err as Error).message}`);
    } finally {
      isSyncing = false;
    }
  };

  const triggerSync = (): void => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      void runSync();
    }, 500);
  };

  const watchFile = (absPath: string, label: string): void => {
    if (watched.has(absPath)) return;
    try {
      fsWatch(absPath, triggerSync);
      watched.add(absPath);
      log.info(`Watching ${label}`);
    } catch {
      // File may not exist yet; it is picked up after a later sync creates it.
    }
  };

  // Watch canonical memory and adapter files; called again after each sync
  // so files created by sync are watched too.
  const memoryPath = getMemoryPath();
  async function registerWatchers(): Promise<void> {
    watchFile(memoryPath, memoryPath);
    for (const adapter of adapters) {
      if (await adapter.exists()) watchFile(adapter.filePath, adapter.relPath);
    }
  }

  await registerWatchers();
  if (!watched.has(memoryPath)) {
    log.warn(`Cannot watch ${memoryPath} — run \`aimemory init\` first`);
  }

  log.success('Watching for changes. Press Ctrl+C to stop.');

  // Keep process alive
  process.on('SIGINT', () => {
    log.info('Stopping watch.');
    process.exit(0);
  });

  await new Promise<never>(() => {}); // hang forever
}
