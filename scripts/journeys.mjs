// Browser tests for the core journeys, against a running build.
// Usage: npm run build && npx vite preview --port 4173 &  then  npm run test:e2e
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.BASE_URL ?? 'http://localhost:4173/';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const results = [];
async function journey(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

await journey('Overview: picking a task updates the tiers and URL', async () => {
  await p.goto(base + '#/overview', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /^Coding/ }).click();
  await p.getByRole('heading', { name: 'Coding chats' }).waitFor();
  assert.match(p.url(), /task=coding/);
});

await journey('Explore: filter, select two models from the table, go to Compare', async () => {
  await p.goto(base + '#/explore', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'DeepSeek', exact: true }).click();
  assert.match(p.url(), /p=anthropic,openai,google/);
  assert.equal(await p.locator('tbody tr').count(), 10);
  await p.getByRole('button', { name: 'Clear filters' }).first().click();
  assert.equal(await p.locator('tbody tr').count(), 11);
  await p.getByLabel('Select Claude Sonnet 5.5 for comparison').check();
  await p.getByLabel('Select GPT-6.2 Sol for comparison').check();
  await p.getByRole('link', { name: /Compare selected/ }).click();
  await p.getByRole('heading', { name: 'Price and limits' }).waitFor();
  assert.match(p.url(), /compare\?m=claude-sonnet-5-5,gpt-6-2-sol/);
});

await journey('Explore: keyboard selects a chart point', async () => {
  await p.goto(base + '#/explore', { waitUntil: 'networkidle' });
  const point = p.locator('.chart .mark').first();
  await point.focus();
  await p.keyboard.press('Enter');
  assert.equal(await point.getAttribute('aria-pressed'), 'true');
  assert.match(p.url(), /sel=/);
});

await journey('Explore: missing data is listed, not plotted', async () => {
  await p.goto(base + '#/explore?y=aa.index', { waitUntil: 'networkidle' });
  await p.getByText(/Not plotted \(no data\).*Gemini 3\.8 Flash/).waitFor();
  assert.equal(await p.locator('.chart .mark').count(), 10);
});

await journey('Explore: CSV download', async () => {
  await p.goto(base + '#/explore', { waitUntil: 'networkidle' });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Download table/ }).click()]);
  assert.match(dl.suggestedFilename(), /\.csv$/);
});

await journey('Compare: shared link restores three models and shows ties', async () => {
  await p.goto(base + '#/compare?m=claude-sonnet-5-5,gpt-6-2-sol,gemini-4-hydrogen', { waitUntil: 'networkidle' });
  assert.equal(await p.locator('article.panel').count(), 3);
  assert.ok((await p.getByText('Tied at the top').count()) + (await p.getByText('Clearly ahead').count()) > 0);
});

await journey('Decision lab: price-only weights put a budget model first', async () => {
  await p.goto(base + '#/decide?w=0,0,5,0,0,0', { waitUntil: 'networkidle' });
  const first = await p.getByRole('list', { name: 'Ranked shortlist' }).locator('li').first().innerText();
  assert.match(first, /Haiku|Luna/);
  await p.getByRole('button', { name: 'Reset weights' }).click();
  assert.doesNotMatch(p.url(), /w=/);
});

await journey('Cost calculator: preset and long-prompt tier', async () => {
  await p.goto(base + '#/costs', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Long-document review' }).click();
  assert.match(p.url(), /in=150000/);
  await p.getByText(/long-prompt rate/).first().waitFor();
  await p.getByLabel('Tokens sent per request').fill('2000000');
  await p.getByText('Over the limit').first().waitFor();
});

await journey('Unknown route shows a 404 with a way back', async () => {
  await p.goto(base + '#/nowhere', { waitUntil: 'networkidle' });
  await p.getByRole('link', { name: 'Go to the overview' }).click();
  await p.getByRole('heading', { level: 1 }).first().waitFor();
});

await journey('Mobile: menu opens and navigates', async () => {
  await p.setViewportSize({ width: 375, height: 800 });
  await p.goto(base + '#/overview', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Menu' }).click();
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Cost calculator' }).click();
  await p.getByRole('heading', { name: /What would a month cost/ }).waitFor();
});

await journey('Language: switching to Spanish translates the page and is remembered', async () => {
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.goto(base + '#/costs', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'ES', exact: true }).click();
  await p.getByRole('heading', { name: '¿Cuánto costaría un mes?' }).waitFor();
  assert.equal(await p.evaluate(() => document.documentElement.lang), 'es');
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByRole('heading', { name: '¿Cuánto costaría un mes?' }).waitFor();
  await p.getByRole('button', { name: 'EN', exact: true }).click();
  await p.getByRole('heading', { name: 'What would a month cost?' }).waitFor();
});

await journey('Guide: steps show by default and can be hidden', async () => {
  await p.goto(base + '#/explore', { waitUntil: 'networkidle' });
  await p.getByRole('complementary', { name: 'How to use this page' }).waitFor();
  await p.getByRole('button', { name: 'Hide the guide' }).click();
  assert.equal(await p.getByRole('complementary', { name: 'How to use this page' }).count(), 0);
  await p.getByRole('button', { name: /Guide/ }).click();
  await p.getByRole('complementary', { name: 'How to use this page' }).waitFor();
});

await journey('Intro: plays once per session on the home, then gets out of the way', async () => {
  const q = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await q.goto(base + '#/overview');
  await q.locator('.intro').waitFor();
  await q.locator('.intro').waitFor({ state: 'detached', timeout: 4000 });
  await q.reload({ waitUntil: 'networkidle' });
  assert.equal(await q.locator('.intro').count(), 0);
  await q.close();
});

await b.close();
console.log(results.join('\n'));
if (errors.length) console.log('Console/page errors:\n' + errors.join('\n'));
const failed = results.some((r) => r.startsWith('FAIL')) || errors.length > 0;
process.exit(failed ? 1 : 0);
