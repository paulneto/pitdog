const { launch, openApp, settle, sleep, ROOT } = require('./lib'); const fs = require('fs');
const PH = [430, 900], IP = [1180, 820];
// in-page setup: a litre car, four drivers, Watkins Glen, a believable weather reading
const SETUP = () => {
  const s = clone(DEFAULT);
  s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }, { name: 'Sam', max: 120 }];
  s.race.track = 'glen'; s.race.name = 'Saturday'; s.race.end = '16:00';   // 6 h: four drivers come out equal
  adoptS(s, 'Dawg Days Racing'); TAP_AT = 0;
  DB.team.cars[0].name = '#47 E36'; dbSave();
  const ll = trackLL(); const day = new Date(Date.now()).toISOString().slice(0, 10);
  window.__wx = () => { WX = { key: ll.join(',') + '|' + S.car.unit, at: Date.now(), imp: false, j: { current: { temperature_2m: 21, precipitation: 0, weather_code: 2, wind_speed_10m: 12, wind_direction_10m: 250 }, hourly: { precipitation_probability: [5, 5, 10, 15, 30, 55, 40, 20], time: [...Array(8)].map((_, i) => day + 'T' + String(10 + i).padStart(2, '0') + ':00') }, daily: { sunset: [day + 'T19:42'] } } }; };
  window.A = m => { OFF += m * 60000; __wx(); update(); if (document.body.classList.contains('cc-on')) { renderCC(); renderCCWx(); } };
  window.TAPQ = sel => { const e = typeof sel === 'string' ? document.querySelector(sel) : sel; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); TAP_AT = 0; e.click(); TAP_AT = 0; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  __wx(); update();
};
class Rec {
  constructor(page, name) { this.page = page; this.name = name; this.i = 0; this.taps = []; this.dir = ROOT + '/clips/' + name; fs.rmSync(this.dir, { recursive: true, force: true }); fs.mkdirSync(this.dir, { recursive: true }); }
  async frame(n = 1) { await settle(this.page); const f = `${this.dir}/${String(this.i).padStart(4, '0')}.jpg`; await this.page.screenshot({ path: f, type: 'jpeg', quality: 90 }); for (let k = 1; k < n; k++) fs.copyFileSync(f, `${this.dir}/${String(this.i + k).padStart(4, '0')}.jpg`); this.i += n; }
  async tap(js, ...a) { const p = await this.page.evaluate(js, ...a); this.taps.push({ f: this.i, x: p.x, y: p.y }); }
  async ev(js, ...a) { return this.page.evaluate(js, ...a); }
  done(extra = {}) { fs.writeFileSync(this.dir + '/meta.json', JSON.stringify(Object.assign({ frames: this.i, taps: this.taps }, extra))); console.log(this.name, this.i, 'frames'); }
}
const scenes = {};
scenes.racenow = async b => {
  const p = await openApp(b, ...PH); await p.evaluate(SETUP); const r = new Rec(p, 'racenow');
  await r.ev(() => { go('race'); raceNow(); for (let k = 0; k < 9; k++) { const x = document.querySelector('#nPick button.sel'); if (!x) break; x.click(); } });
  await sleep(500); await r.frame(14);
  for (const n of ['Maya', 'Luc', 'Marco', 'Sam']) { await r.tap(n => TAPQ([...document.querySelectorAll('#nPick button')].find(b => b.textContent.startsWith(n)) || (() => { throw new Error('no ' + n + ' in ' + document.getElementById('nPick').innerText); })()), n); await r.frame(9); }
  await r.tap(() => TAPQ('#nHours [data-h="6"]')); await r.frame(10);
  await r.tap(() => TAPQ('#nGo')); await sleep(450); await r.frame(16);
  await r.ev(() => A(1.6)); await r.frame(6);
  await r.tap(() => TAPQ('#bigBtn')); await r.frame(4);
  for (let k = 0; k < 16; k++) { await r.ev(() => A(1 / 60)); await r.frame(); }
  r.done();
};
scenes.phonestop = async b => {
  const p = await openApp(b, ...PH); await p.evaluate(SETUP); const r = new Rec(p, 'phonestop');
  await r.ev(() => { go('race'); A(2); TAPQ('#bigBtn'); A(P.stints[0].end - live().now - 3.2); });
  for (let k = 0; k < 46; k++) { await r.ev(() => A(4 / 60)); await r.frame(); }        // countdown into the box window
  for (let k = 0; k < 12; k++) { await r.ev(() => A(1 / 60)); await r.frame(); }
  await r.frame(6);
  await r.tap(() => TAPQ('#bigBtn')); await r.frame(3);                                      // PIT IN
  let k = 0;
  for (; k < 70; k++) {
    await r.ev(() => A(4 / 60));
    if (k === 18) await r.tap(() => TAPQ([...document.querySelectorAll('#jugChips button')].pop()));
    if (k === 30) await r.tap(() => TAPQ([...document.querySelectorAll('#nextDrv button')].find(b => b.textContent.includes('Luc'))));
    await r.frame();
  }
  for (let j = 0; j < 40 && !(await r.ev(() => !/too early/i.test(document.getElementById('bigBtn').innerText))); j++) { await r.ev(() => A(4 / 60)); await r.frame(); }
  await r.frame(8);
  await r.tap(() => TAPQ('#bigBtn')); await sleep(300); await r.frame(26);                  // PIT OUT → Logged
  r.done();
};
scenes.pitboard = async b => {
  const p = await openApp(b, ...PH); await p.evaluate(SETUP); const r = new Rec(p, 'pitboard');
  await r.ev(() => { go('race'); A(2); TAPQ('#bigBtn'); A(70); showBoard('BOX +2'); }); await sleep(300); await r.frame(1);
  await r.ev(() => showBoard('LUC NEXT')); await sleep(300); await r.frame(1);
  await r.ev(() => showBoard('PUSH')); await sleep(300); await r.frame(1);
  r.done();
};

scenes.cc = async b => {
  const p = await openApp(b, ...IP, 2, { pitdog_view: 'cc' }); await p.evaluate(SETUP); const r = new Rec(p, 'cc');
  await r.ev(() => { A(2); TAPQ('#ccGo'); A(Math.max(1, P.stints[0].end - live().now - 22)); });   // 22 min before the first planned stop
  for (let k = 0; k < 90; k++) { await r.ev(() => A(12 / 60)); if (k === 45) await r.tap(() => TAPQ('#ccY')); await r.frame(); }
  const al = await r.ev(() => document.getElementById('ccTopAlert').innerText); console.log('alert under yellow:', al);
  await r.frame(6); await r.tap(() => TAPQ('#ccGo')); await r.frame(4);   // PIT IN under the yellow
  r.marks = { pitIn: r.i };
  for (let k = 0; k < 120; k++) { await r.ev(() => A(3 / 60));
    if (k === 25) await r.tap(() => TAPQ([...document.querySelectorAll('#ccDrvs button')].find(b => /Luc/.test(b.textContent)) || document.querySelector('#ccDrvs button')));
    if (k === 70) await r.tap(() => TAPQ('#ccY'));
    const ok = await r.ev(() => !/too early/i.test(document.getElementById('ccGo').innerText)); await r.frame(); if (ok && k > 60) break; }
  await r.frame(10); await r.tap(() => TAPQ('#ccGo')); await sleep(200); r.marks.pitOut = r.i;
  for (let k = 0; k < 40; k++) { await r.ev(() => A(6 / 60)); await r.frame(); }
  r.done({ marks: r.marks });
  // skins: same moment, every livery
  const s = new Rec(p, 'skins'); const ks = await p.evaluate(() => SKINS.map(x => x.k));
  for (const k of ks) { await p.evaluate(k => { setSkin(k); renderCC(); }, k); await sleep(150); await s.frame(); }
  await p.evaluate(() => setSkin('night')); s.done({ skins: ks });
};
const syncScript = async (p, name) => { await p.evaluate(SETUP); const r = new Rec(p, name);
  await r.ev(() => { if (!document.body.classList.contains('cc-on')) go('race'); A(2); TAPQ(document.body.classList.contains('cc-on') ? '#ccGo' : '#bigBtn'); A((P.stints[0].end - live().now) * 0.4); });   // mid-stint
  for (let k = 0; k < 75; k++) { await r.ev(() => A(2 / 60)); await r.frame(); } r.done(); };
scenes.sync = async b => {
  await syncScript(await openApp(b, ...PH), 'syncphone');
  await syncScript(await openApp(b, ...IP, 2, { pitdog_view: 'cc' }), 'syncipad');
};
scenes.lab = async b => {
  const p = await openApp(b, ...PH); await p.evaluate(SETUP); const r = new Rec(p, 'lab');
  await r.ev(() => { go('lab'); renderLab(); window.__rows = labCompareSync(LAB.sel, 40, 'normal'); document.getElementById('labRun').scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); LAB.res = null; renderLabResults(); });
  await r.frame(8);
  await r.tap(() => { const e = document.getElementById('labRun'); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
  const names = await r.ev(() => LAB.sel.map(k => STRATS.find(s => s.key === k).name));
  for (let k = 0; k < 36; k++) { await r.ev((k, names) => { const f = (k + 1) / 36, si = Math.min(3, Math.floor(f * 4)), i = Math.max(1, Math.round((f * 4 - si) * 200));
      document.getElementById('labBar').style.width = (f * 100) + '%'; document.getElementById('labStatus').textContent = `Simulating ${names[si]}: race ${Math.min(200, i)}/200…`; }, k, names); await r.frame(); }
  await r.ev(() => { LAB.res = { rows: __rows.map(x => Object.assign(x, { n: 200 })), cond: 'normal', n: 200, at: Date.now() }; renderLabResults(); document.getElementById('labStatus').textContent = '800 races simulated in 5 s · Normal conditions · same yellows/reds for every strategy'; });
  await r.frame(10);
  const y0 = await r.ev(() => scrollY), y1 = await r.ev(() => document.getElementById('labResults').getBoundingClientRect().top + scrollY - 140);
  for (let k = 0; k < 30; k++) { const e = (1 - Math.cos(Math.PI * (k + 1) / 30)) / 2; await r.ev(y => window.scrollTo(0, y), y0 + (y1 - y0) * e); await r.frame(); }
  await r.frame(30); r.done();
};
scenes.debrief = async b => {
  const p = await openApp(b, ...PH); await p.evaluate(SETUP); const r = new Rec(p, 'debrief');
  await r.ev(() => { go('race'); A(2); TAPQ('#bigBtn'); A(40); TAPQ('#yBtn'); A(5); TAPQ('#yBtn');
    for (let k = 0; k < 8 && P.stints[curIdx(P) + 1]; k++) { A(Math.max(0.2, P.stints[curIdx(P)].end - live().now - 0.5 + (k % 3) * 0.4)); const st0 = P.stints[curIdx(P)]; const used = (live().now - st0.start) / 2.333 * 1.44 * 0.97; TAPQ('#bigBtn'); A(5.2 + (k % 2) * 0.8); pend.jugs = Math.round(used / 20 * 2) / 2; TAPQ('#bigBtn'); if (k === 2) { A(20); TAPQ('#yBtn'); A(6); TAPQ('#yBtn'); } }
    A(600); TAPQ('#bigBtn'); window.scrollTo(0, 0); });
  await sleep(300); await r.frame(10);
  const H = await r.ev(() => document.documentElement.scrollHeight - innerHeight);
  const N = 150; for (let k = 0; k < N; k++) { const e = (1 - Math.cos(Math.PI * (k + 1) / N)) / 2; await r.ev(y => window.scrollTo(0, y), Math.min(H, 2600) * e); await r.frame(); }
  r.done();
};

const MONEY = () => {
  const ids = DB.team.members.map(m => m.id); const [My, Lu, Ma, Sa] = ids;
  const roles = ['owner', 'driver', 'driver', 'driver']; DB.team.members.forEach((m, i) => { m.role = roles[i] || m.role; });
  const r = activeRace(); r.status = 'done'; r.rules.name = 'Saturday'; r.summary = { seat: { [My]: 150, [Lu]: 95, [Ma]: 95, [Sa]: 80 }, stops: 4, fuel: 200, laps: 170 }; dbSave();
  const d = todayISO();
  [[120000, My, 'entry', 'Entry fee, Watkins Glen'], [34000, Lu, 'fuel', 'Race fuel, 8 jugs'], [88000, Ma, 'tyres', 'Tyres, 4 + 2 spares'], [42000, Sa, 'travel', 'Hotel, two rooms'], [16000, My, 'parts', 'Front brake pads']]
    .forEach(([amt, by, cat, note]) => moneyAdd({ k: 'exp', amt, by, cat, note, date: d, race: r.id, split: { m: 'seat' } }));
  dbSave();
};
scenes.team = async b => {
  const p = await openApp(b, ...PH); await p.evaluate(SETUP); await p.evaluate(MONEY); const r = new Rec(p, 'team');
  await r.ev(() => { go('team'); renderTeamTab(); window.scrollTo(0, 0); }); await sleep(300); await r.frame(20);
  const y1 = await r.ev(() => document.getElementById('moneyCard').getBoundingClientRect().top + scrollY - 90);
  for (let k = 0; k < 18; k++) { const e = (1 - Math.cos(Math.PI * (k + 1) / 18)) / 2; await r.ev(y => window.scrollTo(0, y), y1 * e); await r.frame(); }
  await r.frame(10);
  await r.tap(() => TAPQ('#openMoney')); await sleep(300); await r.ev(() => window.scrollTo(0, 0)); await r.frame(30);
  const y2 = await r.ev(() => Math.max(0, document.getElementById('moneyBal').getBoundingClientRect().bottom + scrollY - innerHeight + 110));
  for (let k = 0; k < 20; k++) { const e = (1 - Math.cos(Math.PI * (k + 1) / 20)) / 2; await r.ev(y => window.scrollTo(0, y), y2 * e); await r.frame(); }
  await r.frame(30); r.done();
};
// stills for the front page (site/media): the QR sheet, framed for a phone
scenes.qr = async b => {
  const p = await openApp(b, ...PH); await p.evaluate(SETUP); const r = new Rec(p, 'qr');
  await r.ev(() => { DB.team.sid = 't-demo'; DB.team.joinCode = 'DAWG4721'; DB.team.role = 'owner'; activeRace().sid = 'r-demo'; go('plan'); qrSheet('race'); document.querySelector('#sheetB .qrbox').innerHTML = qrSVG('https://pitdogracecontrol.com/app/'); });   // the code may get scanned off the website, so it opens the real app
  await sleep(300); await r.frame(1); r.done();
};
(async () => {
  const b = await launch();
  for (const n of process.argv.slice(2)) await scenes[n](b);
  await b.close();
})();
