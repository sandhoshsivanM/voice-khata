// Renders deck.html to ../pitch-deck.pdf with headless Chromium.
// Usage: node docs/deck/build.mjs   (needs the `playwright` package and its Chromium)
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const here = path.dirname(new URL(import.meta.url).pathname);
const { chromium } = await import(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(path.join(here, 'deck.html')).href);
await page.pdf({ path: path.join(here, '..', 'pitch-deck.pdf'), width: '1920px', height: '1080px', printBackground: true });
await browser.close();
console.log('wrote docs/pitch-deck.pdf');
