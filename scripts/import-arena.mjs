// Imports Arena (LMArena) ratings for the models listed in data/sources.json.
// Source: https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset (CC-BY-4.0),
// read through the public Hugging Face datasets-server API. No scraping, no API key.
// Usage: npm run data:arena   → writes data/arena-snapshot.json
import { readFile, writeFile } from 'node:fs/promises';

const API = 'https://datasets-server.huggingface.co/filter?dataset=lmarena-ai/leaderboard-dataset&split=latest';
const ARENAS = {
  text: { config: 'text_style_control', categories: ['overall', 'coding', 'creative_writing', 'hard_prompts', 'math', 'instruction_following', 'multi_turn', 'longer_query', 'non_english', 'expert'] },
  vision: { config: 'vision_style_control', categories: ['overall'] },
  webdev: { config: 'webdev', categories: ['overall'] },
};

async function rows(config, where) {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const url = `${API}&config=${config}&where=${encodeURIComponent(where)}&offset=${offset}&length=100`;
    let res;
    for (let attempt = 1; ; attempt++) {
      res = await fetch(url);
      if (res.ok) break;
      if (attempt === 5) throw new Error(`${res.status} for ${url}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt)); // transient 5xx: back off and retry
    }
    const data = await res.json();
    out.push(...data.rows.map((r) => r.row));
    if (out.length >= data.num_rows_total) return out;
  }
}

const sources = JSON.parse(await readFile(new URL('../data/sources.json', import.meta.url), 'utf8'));
const snapshot = { source: 'lmarena-ai/leaderboard-dataset', license: 'CC-BY-4.0', importedAt: new Date().toISOString(), arenas: {}, models: {} };

for (const [arena, { config, categories }] of Object.entries(ARENAS)) {
  // Field size per category (how many models were ranked), useful context for a rank.
  snapshot.arenas[arena] = { config, categories: {} };
  for (const category of categories) {
    const all = await rows(config, `"category"='${category}'`);
    snapshot.arenas[arena].categories[category] = { modelsRanked: all.length, publishDate: all[0]?.leaderboard_publish_date ?? null };
  }
  for (const m of sources.models) {
    const name = m.arena[arena];
    snapshot.models[m.id] ??= {};
    if (!name) { snapshot.models[m.id][arena] = null; continue; }
    const found = await rows(config, `"model_name"='${name.replace(/'/g, "''")}'`);
    if (!found.length) console.warn(`! ${arena}: no rows for "${name}"`);
    snapshot.models[m.id][arena] = Object.fromEntries(
      found.filter((r) => categories.includes(r.category)).map((r) => [r.category, {
        rating: Math.round(r.rating * 10) / 10,
        lower: Math.round(r.rating_lower * 10) / 10,
        upper: Math.round(r.rating_upper * 10) / 10,
        votes: r.vote_count,
        rank: r.rank,
        publishDate: r.leaderboard_publish_date,
        variant: name,
      }]),
    );
    console.log(`${arena.padEnd(6)} ${m.id.padEnd(22)} ${Object.keys(snapshot.models[m.id][arena]).length} categories`);
  }
}
// Keep the previous import date when Arena has not changed, so a daily run with no news
// leaves the file untouched (and the scheduled workflow opens no pull request).
const file = new URL('../data/arena-snapshot.json', import.meta.url);
const previous = await readFile(file, 'utf8').then(JSON.parse, () => null);
const strip = (s) => JSON.stringify({ ...s, importedAt: null });
if (previous && strip(previous) === strip(snapshot)) {
  console.log(`Arena unchanged since ${previous.importedAt}: nothing written.`);
} else {
  await writeFile(file, JSON.stringify(snapshot, null, 2) + '\n');
  console.log('wrote data/arena-snapshot.json');
}
