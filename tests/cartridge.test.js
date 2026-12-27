import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('..', import.meta.url);
test('offline copy includes every game file, and every listed file exists', () => {
  const list = readFileSync(new URL('sw.js', root), 'utf8').match(/'[^']+\.(js|css|html|png|webmanifest)'/g).map(s => s.slice(1, -1));
  for (const f of list) assert.ok(existsSync(new URL(f, root)), `${f} is missing`);
  for (const f of readdirSync(new URL('src', root), { recursive: true })) if (f.endsWith('.js')) assert.ok(list.includes('src/' + f), `src/${f} is not saved for offline`);
});
