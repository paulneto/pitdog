const puppeteer = require('puppeteer-core'); const fs = require('fs'); const { spawn } = require('child_process');
const ROOT = __dirname, FPS = 30, V = process.env.V === '1', VW = V ? 1080 : 1920, VH = V ? 1920 : 1080;
(async () => {
  const META = {}; for (const d of fs.readdirSync(ROOT + '/clips')) { const f = `${ROOT}/clips/${d}/meta.json`; if (fs.existsSync(f)) META[d] = JSON.parse(fs.readFileSync(f)); }
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--allow-file-access-from-files', '--hide-scrollbars', '--force-color-profile=srgb'] });
  const p = await b.newPage(); await p.setViewport({ width: VW, height: VH, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log('LOG', m.text()));
  await p.evaluateOnNewDocument(m => { window.META = m; }, META);
  await p.goto('file://' + ROOT + '/stage.html' + (V ? '#v' : '')); await p.evaluate(() => document.fonts.ready);
  fs.writeFileSync(ROOT + '/taps.json', JSON.stringify(await p.evaluate(() => tapTimes())));
  const mode = process.argv[2];
  if (mode === 'stills') { fs.mkdirSync(ROOT + '/stills', { recursive: true });
    for (const t of process.argv[3].split(',').map(Number)) { await p.evaluate(t => render(t), t); await p.screenshot({ path: `${ROOT}/stills/${V ? 'v' : 't'}${t.toFixed(2)}.jpg`, type: 'jpeg', quality: 85 }); } }
  else { const N = Math.round(76 * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ROOT + (V ? '/video-v.mp4' : '/video.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let i = 0; i < N; i++) { await p.evaluate(t => render(t), i / FPS); const buf = await p.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (i % 300 === 0) console.log(i, '/', N, Math.round((Date.now() - t0) / 1000) + 's'); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await b.close();
})();
