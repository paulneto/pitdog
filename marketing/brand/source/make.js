// PitDog brand kit: renders every asset from HTML in headless Chrome (Inter from app/fonts), so it can be regenerated.
// node make.js   → ../*.png   (uses puppeteer-core from marketing/promo/source)
const pp = require('../../promo/source/node_modules/puppeteer-core');
const path = require('path'), ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '..');
const F = 'file://' + ROOT + '/app/fonts/';
const C = { bg: '#0b0d11', ink: '#eef0f5', red: '#ff3b30', mute: '#9aa3b2', teal: '#2ee6c5' };
const head = `<style>
@font-face{font-family:Inter;font-weight:400;src:url(${F}inter-latin-400-normal.woff2)}
@font-face{font-family:Inter;font-weight:600;src:url(${F}inter-latin-600-normal.woff2)}
@font-face{font-family:Inter;font-weight:800;src:url(${F}inter-latin-800-normal.woff2)}
@font-face{font-family:Inter;font-weight:800;font-style:italic;src:url(${F}inter-latin-800-italic.woff2)}
*{margin:0;box-sizing:border-box}html,body{background:transparent;font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased}
.chk{display:grid;grid-auto-flow:column;grid-template-rows:1fr 1fr}.chk i{background:var(--chk,${C.ink})}.chk i:nth-child(4n+2),.chk i:nth-child(4n+3){background:transparent}
</style>`;
// a checkered band: n columns, two rows
const chk = (n, w, h, col) => `<div class="chk" style="${col ? '--chk:' + col + ';' : ''}width:${w}px;height:${h}px;grid-template-columns:repeat(${n},1fr)">${'<i></i>'.repeat(n * 2)}</div>`;
const stack = (s, ink = C.ink) => `<div style="display:flex;flex-direction:column;align-items:center;gap:${s * .06}px">
  <div style="font-weight:800;font-size:${s * .36}px;line-height:.8;letter-spacing:-${s * .008}px;color:${ink}">PIT</div>
  ${chk(8, s * .62, s * .12, ink)}
  <div style="font-weight:800;font-size:${s * .2}px;line-height:.8;letter-spacing:${s * .012}px;color:${C.red}">DOG</div></div>`;
const word = (s, ink) => `<div style="font-weight:800;font-size:${s}px;letter-spacing:${s * .2}px;line-height:1;color:${ink};padding-left:${s * .2}px">PIT<span style="color:${C.red}">DOG</span></div>`;
const A = {
  // square icon / profile picture, safe inside a circle crop
  'pitdog-avatar-1024': [1024, 1024, `<div style="width:1024px;height:1024px;background:${C.bg};display:grid;place-items:center">${stack(640)}</div>`],
  // the same on transparent, for light pages
  'pitdog-mark-on-light-1024': [1024, 1024, `<div style="width:1024px;height:1024px;display:grid;place-items:center">${stack(760, C.bg)}</div>`],
  'pitdog-mark-on-dark-1024': [1024, 1024, `<div style="width:1024px;height:1024px;display:grid;place-items:center">${stack(760)}</div>`],
  // horizontal wordmark, for dark and for light backgrounds (transparent)
  'pitdog-wordmark-on-dark': [1600, 400, `<div style="width:1600px;height:400px;display:grid;place-items:center">${word(150, C.ink)}</div>`],
  'pitdog-wordmark-on-light': [1600, 400, `<div style="width:1600px;height:400px;display:grid;place-items:center">${word(150, C.bg)}</div>`],
  // wide cover / banner (Ko-fi cover, Stripe, social headers)
  'pitdog-cover-1500x500': [1500, 500, cover(1500, 500)],
  'pitdog-cover-1920x480': [1920, 480, cover(1920, 480)],
  // link preview card (1200×630)
  'pitdog-card-1200x630': [1200, 630, cover(1200, 630, true)],
};
function cover(w, h, card) {
  const phone = 'file://' + ROOT + '/site/media/race.jpg', s = Math.min(w / 1500, h / 500) * (card ? 1.15 : 1);
  return `<div style="width:${w}px;height:${h}px;background:radial-gradient(ellipse at 78% 30%,rgba(255,59,48,.28),transparent 55%),radial-gradient(ellipse at 10% 100%,rgba(46,230,197,.10),transparent 50%),${C.bg};position:relative;overflow:hidden">
    <div style="position:absolute;left:0;right:0;bottom:0">${chk(Math.round(w / 40), w, 28 * s)}</div>
    <div style="position:absolute;left:${w * .07}px;top:50%;transform:translateY(-58%)">
      ${word(30 * s, C.ink)}
      <div style="font-weight:800;font-size:${86 * s}px;letter-spacing:-.03em;line-height:1;color:${C.ink};margin-top:${22 * s}px">Run the <span style="font-style:italic;color:${C.red}">pit wall.</span></div>
      <div style="font-weight:400;font-size:${26 * s}px;color:${C.mute};margin-top:${16 * s}px;max-width:${card ? 640 : 760}px;line-height:1.35">Stints, fuel and driver changes for endurance racing. Free for every crew.</div>
    </div>
    <img src="${phone}" style="position:absolute;right:${w * .07}px;top:${h * .1}px;width:${(card ? 300 : 280) * s}px;border-radius:${34 * s}px;border:${8 * s}px solid #1b2028;box-shadow:0 30px 80px rgba(0,0,0,.6);transform:rotate(4deg)">
  </div>`;
}
(async () => {
  const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage();
  for (const [name, [w, h, body]] of Object.entries(A)) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await p.goto('file://' + __dirname + '/blank.html'); await p.setContent(head + body, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${OUT}/${name}.png`, omitBackground: true });
    console.log(name);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
