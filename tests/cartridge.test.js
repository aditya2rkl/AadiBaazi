import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('..', import.meta.url);
test('offline copy includes every game file, and every listed file exists', () => {
  const list = readFileSync(new URL('sw.js', root), 'utf8').match(/'[^']+\.(js|css|html|png|webmanifest)'/g).map(s => s.slice(1, -1));
  for (const f of list) assert.ok(existsSync(new URL(f, root)), `${f} is missing`);
  for (const f of readdirSync(new URL('src', root), { recursive: true })) if (f.endsWith('.js')) assert.ok(list.includes('src/' + f), `src/${f} is not saved for offline`);
  for (const f of readdirSync(new URL('games', root), { recursive: true })) if (/\.(js|css|html)$/.test(f)) assert.ok(list.includes('games/' + f), `games/${f} is not saved for offline`);
});

test('every borrowed game keeps its licence and is credited', () => {
  const credits = readFileSync(new URL('CREDITS.md', root), 'utf8');
  for (const d of readdirSync(new URL('games', root), { withFileTypes: true })) if (d.isDirectory()) {
    assert.match(readFileSync(new URL(`games/${d.name}/LICENSE`, root), 'utf8'), /MIT License[\s\S]*Copyright \(c\)/);
    assert.ok(credits.includes(`games/${d.name}`), `${d.name} is missing from CREDITS.md`);
  }
});
test('borrowed games load nothing from the internet', () => {
  for (const f of readdirSync(new URL('games', root), { recursive: true })) if (/\.(js|css|html)$/.test(f))
    assert.doesNotMatch(readFileSync(new URL('games/' + f, root), 'utf8'), /(src|href)=["']?https?:|@import|url\(["']?https?:|\bfetch\(|XMLHttpRequest|WebSocket\(|sendBeacon/, f);
});
