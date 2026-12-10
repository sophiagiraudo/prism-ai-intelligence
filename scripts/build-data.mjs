// Merges the hand-curated registry (data/sources.json) with the imported Arena
// snapshot (data/arena-snapshot.json) into the single file the app reads:
// src/data/dataset.json. Run after editing sources.json or re-importing Arena:
//   npm run data:arena   (optional, refreshes Arena ratings)
//   npm run data:build
// The script fails loudly on broken references instead of writing a bad file.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));

const registry = read('data/sources.json');
const arena = read('data/arena-snapshot.json');
const errors = [];

for (const m of registry.models) {
  if (!registry.providers[m.provider]) errors.push(`${m.id}: unknown provider ${m.provider}`);
  for (const ref of [m.spec.source, m.pricing.source]) {
    if (!registry.sources[ref]) errors.push(`${m.id}: unknown source ${ref}`);
  }
  if (!(m.pricing.input >= 0 && m.pricing.output >= 0)) errors.push(`${m.id}: missing list price`);
  if (!arena.models[m.id]) errors.push(`${m.id}: not present in arena snapshot (re-run npm run data:arena)`);
}
if (errors.length) {
  console.error('Dataset build failed:\n  ' + errors.join('\n  '));
  process.exit(1);
}

const dataset = {
  generatedAt: new Date().toISOString().slice(0, 10),
  snapshot: registry.snapshot,
  sources: registry.sources,
  providers: registry.providers,
  arena: {
    source: arena.source,
    license: arena.license,
    importedAt: arena.importedAt,
    arenas: arena.arenas,
  },
  models: registry.models.map((m) => ({ ...m, arenaScores: arena.models[m.id] })),
};

writeFileSync(resolve(root, 'src/data/dataset.json'), JSON.stringify(dataset, null, 2) + '\n');
console.log(`Wrote src/data/dataset.json — ${dataset.models.length} models, snapshot ${registry.snapshot.accessed}`);
