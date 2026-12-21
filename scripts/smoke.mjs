#!/usr/bin/env node
/**
 * Headless smoke: no console errors, tour controls, highlight class, no horizontal overflow.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

function contentType(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.mp3')) return 'audio/mpeg';
  if (filePath.endsWith('.json')) return 'application/json';
  return 'application/octet-stream';
}

function startServer() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      let rel = decodeURIComponent(url.pathname);
      if (rel === '/') rel = '/index.html';
      const filePath = path.join(ROOT, rel.replace(/^\//, ''));
      if (!filePath.startsWith(ROOT)) {
        res.writeHead(403);
        res.end();
        return;
      }
      try {
        const body = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': contentType(filePath) });
        res.end(body);
      } catch {
        res.writeHead(404);
        res.end();
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function assertNoOverflow(page, width) {
  await page.setViewportSize({ width, height: 800 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  if (overflow) throw new Error(`horizontal overflow at ${width}px`);
}

async function main() {
  const { server, baseUrl } = await startServer();
  const errors = [];
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));

  try {
    await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await assertNoOverflow(page, 1280);
    await assertNoOverflow(page, 390);

    await page.click('#audio-tour-play');
    await page.waitForTimeout(600);
    const tourOn = await page.evaluate(() => document.body.classList.contains('audio-tour-on'));
    if (!tourOn) throw new Error('audio-tour-on not set after play');

    const hasGlow = await page.waitForFunction(
      () => document.getElementById('hl')?.classList.contains('tour-glow'),
      { timeout: 5000 }
    );
    if (!hasGlow) throw new Error('tour-glow not applied');

    await page.click('#audio-tour-play');
    await page.waitForTimeout(300);
    const pausedOk = await page.evaluate(() => {
      const btn = document.getElementById('audio-tour-play');
      const a = document.querySelector('audio') || { paused: true };
      return btn?.getAttribute('aria-pressed') === 'false' && a.paused;
    });
    if (!pausedOk) throw new Error('tour did not pause');
    await page.evaluate(() => window.SkeletonAudioTour?.stop());

    await page.click('.audio-speak');
    await page.waitForTimeout(400);
    await page.evaluate(() => window.SkeletonAudioTour?.stop());

    await page.click('#btn-check');
    const score = await page.locator('#score').textContent();
    if (!score || !score.includes('/')) throw new Error('quiz check broken');

    if (errors.length) {
      throw new Error('Console errors:\n' + errors.join('\n'));
    }
    console.log('Smoke OK:', baseUrl);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});