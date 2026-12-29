import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WindsurfAdapter } from '../src/adapters/windsurf.js';
import { CursorAdapter } from '../src/adapters/cursor.js';
import { getAdapters } from '../src/adapters/index.js';
import { parse } from '../src/markdown.js';

describe('WindsurfAdapter', () => {
  it('converts plain text to markdown', () => {
    const adapter = new WindsurfAdapter('/tmp/test');
    const md = adapter.toMarkdown('Use 2-space indentation\nPrefer const over let\n');
    const doc = parse(md);
    assert.equal(doc.sections.length, 1);
    assert.equal(doc.sections[0].bullets.length, 2);
    assert.equal(doc.sections[0].bullets[0], '- Use 2-space indentation');
  });

  it('converts markdown to plain text', () => {
    const adapter = new WindsurfAdapter('/tmp/test');
    const md = `# AI Memory

## Prefs
- Use 2-space indentation
- Prefer const

## Facts
- Project uses ESM
`;
    const result = adapter.fromMarkdown(md);
    const lines = result.trim().split('\n');
    assert.equal(lines.length, 3);
    assert.equal(lines[0], 'Use 2-space indentation');
    assert.equal(lines[2], 'Project uses ESM');
  });

  it('keeps text that only looks like a list marker', () => {
    const adapter = new WindsurfAdapter('/tmp/test');
    const doc = parse(adapter.toMarkdown('-5 is the default offset\n*.ts files use strict mode\n- Real bullet\n'));
    assert.deepEqual(doc.sections[0].bullets, [
      '- -5 is the default offset',
      '- *.ts files use strict mode',
      '- Real bullet',
    ]);
  });

  it('round-trips multiline bullets', () => {
    const adapter = new WindsurfAdapter('/tmp/test');
    const canonical = '## Learned User Preferences\n\n- Use this command:\n  npm test\n';
    const doc = parse(adapter.toMarkdown(adapter.fromMarkdown(canonical)));
    assert.deepEqual(doc.sections[0].bullets, ['- Use this command:\n  npm test']);
  });
});

describe('getAdapters', () => {
  it('ignores names inherited from Object.prototype', () => {
    assert.deepEqual(getAdapters('/tmp/test', ['toString', 'constructor', 'nope']), []);
    assert.equal(getAdapters('/tmp/test', ['codex'])[0].name, 'codex');
  });
});

describe('CursorAdapter', () => {
  it('strips MDC frontmatter when reading', () => {
    const adapter = new CursorAdapter('/tmp/test');
    const mdc = `---
description: My rules
alwaysApply: true
---

## Code Style
- Use 2-space indentation
`;
    const md = adapter.toMarkdown(mdc);
    assert.equal(md, '## Code Style\n- Use 2-space indentation\n');
    const doc = parse(md);
    assert.equal(doc.sections.length, 1);
    assert.equal(doc.sections[0].heading, 'Code Style');
    assert.equal(doc.sections[0].bullets[0], '- Use 2-space indentation');
  });

  it('strips MDC frontmatter with CRLF line endings', () => {
    const adapter = new CursorAdapter('/tmp/test');
    const mdc = '---\r\ndescription: My rules\r\nalwaysApply: true\r\n---\r\n\r\n## Code Style\r\n';
    assert.equal(adapter.toMarkdown(mdc), '## Code Style\r\n');
  });

  it('adds MDC frontmatter when writing', () => {
    const adapter = new CursorAdapter('/tmp/test');
    const md = `# AI Memory

## Prefs
- Use tabs
`;
    const result = adapter.fromMarkdown(md);
    assert.ok(result.startsWith('---\n'));
    assert.ok(result.includes('alwaysApply: true'));
    assert.ok(result.includes('- Use tabs'));
  });

  it('uses .cursor/rules/aimemory.mdc path', () => {
    const adapter = new CursorAdapter('/tmp/test');
    assert.equal(adapter.relPath, '.cursor/rules/aimemory.mdc');
  });
});
