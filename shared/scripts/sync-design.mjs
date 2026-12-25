// Copies the shared look (page-it-my-way's design.css and its fonts) into each page skill,
// because APM installs each skill folder on its own.
// Usage: node shared/scripts/sync-design.mjs           write the copies
//        node shared/scripts/sync-design.mjs --check   list copies that differ from the source; exit 1 if any
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = 'writing/page-it-my-way';
export const skills = ['teaching/explain-it-my-way', 'review/see-the-change', 'teaching/show-it-in-3d'];
const files = ['design.css', 'fonts/space-grotesk-latin-400-normal.woff2', 'fonts/space-grotesk-latin-600-normal.woff2', 'fonts/space-grotesk-OFL.txt'];
const header = `/* Copied from ${source}/design.css by shared/scripts/sync-design.mjs. Do not edit this copy. */\n`;

// Every copy as [path from the repo root, the bytes it must hold].
export function copies(base = root) {
  return skills.flatMap(skill => files.map(f => {
    const bytes = readFileSync(join(base, source, f));
    return [join(skill, 'assets', f), f === 'design.css' ? Buffer.concat([Buffer.from(header), bytes]) : bytes];
  }));
}

export function stale(base = root) {
  return copies(base).filter(([path, want]) => !existsSync(join(base, path)) || !readFileSync(join(base, path)).equals(want)).map(([path]) => path);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const bad = stale();
    for (const p of bad) console.log(`differs from the source: ${p}`);
    process.exit(bad.length ? 1 : 0);
  }
  for (const [path, bytes] of copies()) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), bytes); }
  console.log(`copied ${files.length} files into ${skills.length} skills`);
}
