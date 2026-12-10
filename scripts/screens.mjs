// Captures every view at the QA widths, reports horizontal overflow and console errors.
// Usage: npm run build && npx vite preview --port 4173 &  then  npm run screens [outDir]
import { chromium } from 'playwright';
const base = process.env.BASE_URL ?? 'http://localhost:4173/';
const out = process.argv[2] ?? 'screens';
const widths = (process.env.WIDTHS ?? '1440,390').split(',').map(Number);
const views = [
  ['overview', '#/overview'],
  ['explore', '#/explore?sel=claude-sonnet-5-5,gpt-6-2-sol'],
  ['compare', '#/compare?m=claude-sonnet-5-5,gpt-6-2-sol,gemini-4-hydrogen'],
  ['decide', '#/decide'],
  ['costs', '#/costs'],
  ['method', '#/method'],
  ['style', '#/style'],
];
const b = await chromium.launch();
let problems = 0;
for (const w of widths) {
  const p = await b.newPage({ viewport: { width: w, height: w < 500 ? 844 : 960 } });
  await p.addInitScript(() => sessionStorage.setItem('prism-intro', '1'));
  p.on('console', (m) => { if (m.type() === 'error') { problems++; console.log(`console error @${w}: ${m.text()}`); } });
  p.on('pageerror', (e) => { problems++; console.log(`page error @${w}: ${e.message}`); });
  for (const [name, hash] of views) {
    await p.goto(base + hash, { waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) { problems++; console.log(`overflow ${overflow}px: ${w} ${name}`); }
    await p.screenshot({ path: `${out}/${w}-${name}.png`, fullPage: process.env.FULL === '1' });
  }
  await p.close();
}
await b.close();
console.log(problems ? `${problems} problem(s)` : 'no overflow or console errors');
process.exit(problems ? 1 : 0);
