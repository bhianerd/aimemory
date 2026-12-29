import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readConfig } from '../src/config.js';

describe('readConfig', () => {
  let dir: string;
  before(async () => { dir = await mkdtemp(join(tmpdir(), 'aimemory-config-')); });
  after(async () => { await rm(dir, { recursive: true, force: true }); });

  const writeCfg = (text: string) => writeFile(join(dir, '.aimemory.json'), text);

  it('returns defaults when the file is missing', async () => {
    const config = await readConfig(dir);
    assert.equal(config.tools.length, 5);
  });

  it('reads a valid tools list', async () => {
    await writeCfg('{"tools":["claude"]}');
    assert.deepEqual((await readConfig(dir)).tools, ['claude']);
  });

  it('keeps default tools when the property is omitted', async () => {
    await writeCfg('{}');
    assert.equal((await readConfig(dir)).tools.length, 5);
  });

  it('rejects malformed JSON instead of falling back to defaults', async () => {
    await writeCfg('{"tools": [');
    await assert.rejects(readConfig(dir), /Invalid JSON/);
  });

  it('rejects a tools value that is not an array of strings', async () => {
    for (const bad of ['{"tools":"cursor"}', '{"tools":null}', '{"tools":[1]}', '[]']) {
      await writeCfg(bad);
      await assert.rejects(readConfig(dir), bad);
    }
  });
});
