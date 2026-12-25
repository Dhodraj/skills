import { test } from 'node:test';
import assert from 'node:assert';
import { cpSync, mkdtempSync, appendFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root, skills, stale } from './sync-design.mjs';

test('every page skill holds an unchanged copy of design.css and its fonts', () => {
  assert.deepStrictEqual(stale(), [], 'run: node shared/scripts/sync-design.mjs');
});

test('a source change the copies lack is reported', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sync-design-'));
  try {
    for (const d of ['writing/page-it-my-way', ...skills]) cpSync(join(root, d), join(dir, d), { recursive: true });
    appendFileSync(join(dir, 'writing/page-it-my-way/design.css'), ':root{--new:#000}\n');
    assert.deepStrictEqual(stale(dir), skills.map(s => join(s, 'assets/design.css')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
