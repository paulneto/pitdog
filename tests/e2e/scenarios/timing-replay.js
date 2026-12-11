// @window 500,900
// @budget 8000
// Live timing from a replayed Orbits scoreboard feed (RMonitor): the team's car is found by its race number, and the
// Race tab, command center and Team card show position in class and overall, laps, last/best lap, the cars around it,
// the flag and stops spotted from slow laps. The Timing view shows the race: a dot per car on the map, the running order
// (all, a class, one car), a timeline to drag through, and one car's laps as bars. A made-up feed (no real teams): 4 cars in 2 classes, a yellow, a red, one
// 6-minute stop for #55, and a team name with a comma in it. Replay is display-only: nothing saved, no race log change.
__run(() => {});
setTimeout(async () => {
  document.getElementById('RESULT') && document.getElementById('RESULT').remove();
  try {
  let alerted = ''; window.alert = m => { alerted = m; };
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  const hms = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`; };
  // the feed: green at 60 s, a yellow 20–26 min, a red 40–44 min, chequered at 60 min
  const cars = [['7', 'Alpha Racing', 'BMW E36', 1, 98], ['12', 'Bravo, Inc', 'Civic', 1, 99], ['55', 'Our Team', 'Miata', 2, 104], ['66', 'Delta', 'RSX', 2, 105]];
  const L = ['0\t$I,"09:00:00.000","05 Jul 25"', '0\t$E,"TRACKNAME","Test Park"', '0\t$B,1,"Saturday Race"', '0\t$C,1,"GT1"', '0\t$C,2,"GT2"'];
  cars.forEach(([n, t, c, k]) => { L.push(`0\t$A,"${n}","${n}",100${n},"${t}","${c}","",${k}`); L.push(`0\t$COMP,"${n}","${n}",${k},"${t}","${c}","",""`); });
  const flagAt = s => s < 60 ? 'Warmup' : s >= 3660 ? 'Finish' : s >= 1260 && s < 1620 ? 'Yellow' : s >= 2460 && s < 2700 ? 'Red' : 'Green';
  for (let s = 0; s <= 3700; s += 5) L.push(`${s * 1000}\t$F,9999,"00:00:00","09:${String(Math.floor(s / 60)).padStart(2, '0')}:00","${hms(Math.max(0, s - 60))}","${flagAt(s).padEnd(6)}"`);
  const ev = [];
  cars.forEach(([n, , , , pace], ci) => { let t = 60 + ci; const best = {};
    for (let lap = 1; t < 3640; lap++) { let lt = pace + (lap % 3) * 0.4; if (n === '55' && lap === 10) lt += 360; if (flagAt(t) === 'Yellow') lt += 30;
      t += lt; ev.push({ ms: Math.round(t * 1000), n, lap, lt, tot: t - 60 }); } });
  ev.sort((a, b) => a.ms - b.ms); const laps = {}, tot = {};
  const t2 = s => `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`;
  ev.forEach(e => { laps[e.n] = e.lap; tot[e.n] = e.tot; const order = Object.keys(laps).sort((a, b) => laps[b] - laps[a] || tot[a] - tot[b]);
    L.push(`${e.ms}\t$J,"${e.n}","${t2(e.lt)}","${hms(e.tot)}"`); L.push(`${e.ms}\t$G,${order.indexOf(e.n) + 1},"${e.n}",${e.lap},"${hms(e.tot)}"`); });
  L.sort((a, b) => +a.split('\t')[0] - +b.split('\t')[0]);
  const feed = L.join('\n');

  // the parser on its own: quoted commas, times, unknown lines
  TIMING = null; expect(rmonLine('$A,"12","12",10012,"Bravo, Inc","Civic","",1') && TIMING.cars['12'].team === 'Bravo, Inc', 'a quoted comma stays in the team name');
  expect(rmT('01:02:03.500') === 3723.5 && rmT('01:39.5') === 99.5 && !rmonLine('hello') && !rmonLine('$ZZ,1'), 'times read; other lines ignored');

  // Team tab: the card says what it is; the car's race number is set in Team → Cars
  go('team'); expect(/scoreboard feed/.test(txt('tmBody')) && $('tmOpen'), 'Team tab: a Live timing card with Replay a recorded feed');
  carSheet(DB.team.cars[0].id); $('cNum').value = '#55 '; [...document.querySelectorAll('#sheetF button')].find(b => b.textContent === 'Save').click();
  expect(DB.team.cars[0].num === '55' && normalizeDB(JSON.parse(JSON.stringify(DB))).team.cars[0].num === '55', 'race number saved (cleaned to 55) and kept by normalizeDB');

  // load the recorded feed: it follows our car by its number and skips the warm-up
  const before = JSON.stringify(activeRace().events), stored = localStorage.getItem('pitdog_db');
  tmPickFile(new File([feed], 'test-park.rmon')); await new Promise(r => setTimeout(r, 60));
  expect(TREPLAY.lines.length > 1000 && TIMING.follow === '55' && TREPLAY.base >= 50000 && TREPLAY.timer, 'loaded, playing from the green, following #55');
  // the Timing view opens on load: no map for "Test Park", so it asks for the track; then every car is a dot on it
  tmStop(); tmAt(15 * 60 * 1000); renderTV(true);
  expect(document.body.dataset.tab === 'timing' && __vis($('tvBody')) && $('tvTrk') && !$('tvDots'), 'Timing view opens on load; no map for an unknown track, so it asks which');
  expect(tvTrackKey({ track: 'Canadian Tire Motorsport Park' }) === 'ctmp' && tvTrackKey({ track: 'Shannonville Motorsport Park' }) === 'shannonville', 'track names from the feed find their maps');
  $('tvTrk').value = 'ctmp'; $('tvTrk').onchange(); tvFrame();
  expect(document.querySelectorAll('#tvDots .tvd').length === 4 && document.querySelector('#tvDots .tvd.me[data-reg="55"]') && [...document.querySelectorAll('#tvDots .tvd')].every(d => /translate\(/.test(d.getAttribute('transform') || '')), 'four dots on the CTMP map, ours marked');
  expect(document.querySelectorAll('.tvlist .r[data-reg]').length === 4 && /Our Team/.test(txt('tvList')) && /leader/.test(txt('tvList')), 'the running order: all four cars');
  [...document.querySelectorAll('#tvFilt [data-f]')].find(x => x.dataset.f === '2').click();
  expect(document.querySelectorAll('.tvlist .r[data-reg]').length === 2 && document.querySelectorAll('#tvDots .tvd.dim').length === 2, 'GT2 only: two rows, the other class dimmed on the map');
  expect(TREPLAY.fl.some(f => /yellow/i.test(f.flag)) && TREPLAY.fl.some(f => /red/i.test(f.flag)) && $('tvTL').querySelector('i.y') && $('tvTL').querySelector('i.r'), 'the timeline shows the yellow and the red');
  // drag the timeline to the middle of #55's stop: it's shown in the pit lane, #66 isn't
  tvSeek(tvRtToMs(1240)); expect(Math.abs(TIMING.raceTime - 1240) < 6, 'seeking jumps the race to that time: ' + TIMING.raceTime);
  expect(tvWhere(TIMING.cars['55'], tvNowRt(), false).pit && !tvWhere(TIMING.cars['66'], tvNowRt(), false).pit, 'mid-stop, #55 is in the pit lane; #66 on track');
  tvSeek(tvRtToMs(32 * 60)); document.querySelector('.tvlist .r[data-reg="55"]').click();
  const bars = document.querySelectorAll('.tvchart rect');
  expect(TV.filter === 'one' && bars.length === TIMING.cars['55'].pass.length && document.querySelectorAll('.tvchart rect.s').length === 1 && /Stop 1 · lap 10/.test(txt('tvList')), 'tap a car: its laps as bars, the stop highlighted and listed');
  expect(/is 2nd of 2/.test(txt('tvList')) && $('tvFollow') && $('tvTL').querySelector('.mk'), 'one car: a plain sentence, a car picker, the stop marked on the timeline');
  TV.filter = 'all';
  tmStop(); tmAt(15 * 60 * 1000); go('race'); renderTiming(true);
  const v = tmView();
  expect(__vis($('timingCard')) && v.me.num === '55' && v.cpos === 1 && v.ccount === 2 && v.me.pos === 3, 'Race tab: P1 in GT2, P3 overall: ' + txt('timingCard').slice(0, 120));
  expect(/P1/.test(txt('timingCard')) && /GT2/.test(txt('timingCard')) && /GREEN/i.test(txt('timingCard')), 'the card shows the class position and the green flag');
  expect(v.stops.length === 0 && /No stops yet/.test(txt('timingCard')), 'no stops yet');
  expect(v.ahead === null && v.behind && v.behind.num === '66' && /Delta/.test(txt('timingCard')), 'leading the class, with #66 Delta behind');
  expect(Math.abs(v.me.best - 104) < 0.01 && /1:44\.0/.test(txt('timingCard')), 'best lap 1:44.0');
  // after the 6-minute stop on lap 10 (about 24 min in), #66 is ahead in class
  tmAt(32 * 60 * 1000); renderTiming(true); const w = tmView();
  expect(w.stops.length === 1 && w.stops[0].lapNo === 10 && w.since === w.me.pass.length - 10 && /last on lap 10/.test(txt('timingCard')), 'the stop on lap 10 is spotted; laps since the stop');
  expect(w.cpos === 2 && w.ahead && w.ahead.num === '66' && /\+\d/.test(txt('timingCard')), 'P2 in class now, #66 ahead');
  // a yellow and a red come through as the flag
  tmAt(22 * 60 * 1000); renderTiming(true); expect(/YELLOW/.test(txt('timingCard')) && $('timingCard').querySelector('.tmflag.y'), 'a yellow shows as the flag');
  tmAt(42 * 60 * 1000); renderTiming(true); expect($('timingCard').querySelector('.tmflag.r') && tmView().stops.length === 1, 'a red shows; laps under red aren’t counted as stops');
  // follow another car from the picker
  $('tmFollow').value = '7'; $('tmFollow').onchange(); expect(TIMING.follow === '7' && tmView().cpos === 1 && /GT1/.test(txt('timingCard')) && /Bravo, Inc/.test(txt('timingCard')), 'picking #7 follows it (GT1, Bravo behind)');
  $('tmFollow').value = '55'; $('tmFollow').onchange();
  // command center shows it too
  document.body.classList.add('cc-on'); renderTiming(true); expect($('ccTiming').style.display === 'block' && /P\d/.test($('ccTiming').textContent) && /Since stop/.test($('ccTiming').textContent), 'command center: the Timing panel'); document.body.classList.remove('cc-on');
  expect($('tmTV') && (click('tmTV'), document.body.dataset.tab === 'timing'), 'the Race tab card opens the Timing view'); go('race');
  // replay pacing: ×60 plays a minute of the feed per real second; the end stops it at the chequered flag
  tmPlay(60); const b0 = TREPLAY.base; OFF += 10000; tmTick(); expect(Math.abs(TREPLAY.base - b0 - 600000) < 2000, '×60: 10 s plays 10 min of the feed');
  OFF += 3600000; tmTick(); expect(!TREPLAY.timer && /CHEQUERED/.test(txt('timingCard')), 'the end: the chequered flag, replay stopped');
  // Team card controls, then Close
  go('team'); renderTmCard(); expect(/Test Park/.test(txt('tmBody')) && document.querySelectorAll('#tmSpeeds button').length === 4 && $('tmFollow2'), 'Team card: the feed, speeds and your car');
  click('tmEnd'); expect(!TIMING && !__vis($('timingCard')) && $('tmOpen'), 'Close: the timing card goes');
  // nothing saved, the race log untouched
  expect(JSON.stringify(activeRace().events) === before && localStorage.getItem('pitdog_db') === stored, 'display only: the race log and storage are untouched');
  // plain RMonitor lines (a raw capture) load all at once; anything else is refused
  expect(tmLoad(L.map(l => l.split('\t')[1]).join('\n'), 'raw.txt') && (tmAt(0), Object.keys(TIMING.cars).length === 4), 'a raw capture (no timestamps) loads');
  tmClose(); tmPickFile(new File(['hello\nworld'], 'notes.txt')); await new Promise(r => setTimeout(r, 60));
  expect(/isn’t a timing feed/.test(alerted) && !TIMING, 'a file that isn’t a feed is refused');
  } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 400);
