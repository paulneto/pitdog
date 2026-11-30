const puppeteer = require('puppeteer-core'); const fs = require('fs'); const path = require('path');
const ROOT = __dirname;
function buildPage() {
  const app = fs.readFileSync(ROOT + '/app/index.html', 'utf8');
  let h = fs.readFileSync('/Users/paul/Docs/data/pitdog/tests/e2e/harness.js', 'utf8');
  const css = `<style>#simHud{display:none!important} .pwa-banner,#updBar{display:none!important}</style>`;
  const i = app.lastIndexOf('</body>');
  fs.writeFileSync(ROOT + '/app/promo.html', app.slice(0, i) + css + '<script>\n' + h + '\n</script>' + app.slice(i));
}
async function launch() {
  buildPage();
  return puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--no-first-run', '--disable-gpu', '--hide-scrollbars', '--force-color-profile=srgb'] });
}
async function openApp(browser, w, h, dsf = 2, ls = {}) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dsf, isMobile: w < 800, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', r => r.url().startsWith('file:') ? r.continue() : r.abort());
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.evaluateOnNewDocument(ls => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {} }, ls);
  await page.goto('file://' + ROOT + '/app/promo.html', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 400));
  return page;
}
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
async function shot(page, file) { await settle(page); fs.mkdirSync(path.dirname(file), { recursive: true }); await page.screenshot({ path: file, type: 'jpeg', quality: 92 }); }
async function clip(page, name, n, fn) {
  const dir = ROOT + '/clips/' + name; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < n; i++) { if (fn) await fn(i); await shot(page, `${dir}/${String(i).padStart(4, '0')}.jpg`); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { launch, openApp, shot, clip, settle, sleep, ROOT };
