import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const SCAN_DIRS = ['catalogs', 'enums', 'manifests', 'prompts', 'schemas'];
const DISALLOWED_PATTERNS = [
  /\bModelArk\b/i,
  /\bVolcengine\b/i,
  /\bRunware\b/i,
  /\bBytePlus\b/i,
  /\bMioRouter\b/i,
  /\bmtree\b/i,
  /\bStrawberry1\.0\b/i
];

function walkJsonFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      results.push(...walkJsonFiles(fullPath));
    } else if (entry.endsWith('.json')) {
      results.push(fullPath);
    }
  }
  return results;
}

test('published protocol artifacts contain valid JSON and omit upstream API-provider wording', () => {
  const violations = [];
  for (const dir of SCAN_DIRS) {
    for (const file of walkJsonFiles(join(rootDir, dir))) {
      const raw = readFileSync(file, 'utf8');
      assert.doesNotThrow(() => JSON.parse(raw), `Invalid JSON in ${relative(rootDir, file)}`);
      for (const pattern of DISALLOWED_PATTERNS) {
        if (pattern.test(raw)) {
          violations.push(`${relative(rootDir, file)} matched ${pattern}`);
        }
      }
    }
  }
  assert.deepEqual(violations, []);
});
