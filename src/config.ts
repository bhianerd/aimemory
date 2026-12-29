import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Config } from './types.js';

const CONFIG_NAME = '.aimemory.json';

const DEFAULTS: Config = {
  tools: ['cursor', 'claude', 'codex', 'windsurf', 'copilot'],
};

export async function readConfig(projectDir: string): Promise<Config> {
  const configPath = join(projectDir, CONFIG_NAME);
  let raw: string;
  try {
    raw = await readFile(configPath, 'utf-8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { ...DEFAULTS };
    throw err;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON in ${CONFIG_NAME}: ${(err as Error).message}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${CONFIG_NAME} must contain a JSON object`);
  }
  const tools = (parsed as { tools?: unknown }).tools;
  if (tools !== undefined && (!Array.isArray(tools) || !tools.every((t) => typeof t === 'string'))) {
    throw new Error(`"tools" in ${CONFIG_NAME} must be an array of strings`);
  }
  return { ...DEFAULTS, ...(parsed as Partial<Config>) } as Config;
}

export async function writeConfig(projectDir: string, config: Config): Promise<void> {
  const configPath = join(projectDir, CONFIG_NAME);
  await writeFile(configPath, JSON.stringify(config, null, 2) + '\n');
}
