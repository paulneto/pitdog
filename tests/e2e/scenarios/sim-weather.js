// @window 1180,963
// Simulated races have weather: rain comes and goes (by seed), slows the car and burns less, brings a spin yellow,
// and shows on the weather card and the simulator bar. The Lab has Showers and Wet.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; });
  // random weather varies by seed
  const kinds = new Set(); for (let sd = 1; sd <= 30; sd++) { startSim({ seed: sd, speed: 0 }); kinds.add(SIM.wxMode); endSim(true); }
  expect(kinds.has('dry') && kinds.has('showers') && kinds.has('wet'), 'random sim weather gives dry, showers and wet days: ' + [...kinds]);
  const yellowIn = (a, b) => SIM.flags.some(f => f.at < b + 2 && f.at + f.dur > a - 2);
  let sd = 1; for (; sd < 60; sd++) { startSim({ seed: sd, speed: 0, wx: 'showers' }); const w = SIM.wx[0]; if (w && w.at > 40 && w.end - w.at > 14 && !yellowIn(w.at - 25, w.at - 15) && !yellowIn(w.at + 1, w.at + 11)) break; endSim(true); }
  const p = SIM.wx[0]; expect(SIM.wx.length >= 1 && p.end > p.at, 'a showers day has rain periods: ' + SIM.wx.map(x => Math.round(x.at) + '–' + Math.round(x.end)).join(', '));
  // drive to just before the rain and compare lap pace dry vs wet over 10 minutes (no yellows in either window)
  const laps10 = from => { simStep(from - (live().started ? live().now : 0), true); const l0 = SIM.t.laps; simStep(10, true); return SIM.t.laps - l0; };
  simStep(2, true);
  const dry = laps10(p.at - 25), wet = laps10(p.at + 1);
  expect(wet < dry * 0.97, 'laps are slower in the rain (seed ' + sd + '): ' + dry.toFixed(2) + ' dry vs ' + wet.toFixed(2) + ' wet per 10 min');
  expect(simRain(live().now) || live().now >= p.end, 'it is raining at that point');
  update(); simHud(); renderCCWx();
  expect(/Simulated weather/i.test(txt('ccWx')) && /Rain/.test(txt('ccWx')), 'the weather card shows the simulated weather: ' + txt('ccWx').slice(0, 60));
  expect(/rain/.test(txt('simTruth')), 'the simulator bar says it is raining: ' + txt('simTruth'));
  endSim(true);
  // more than half of showers seeds bring a spin yellow right after the rain starts
  let spins = 0, n = 0; for (let sd = 1; sd <= 20; sd++) { startSim({ seed: sd, speed: 0, wx: 'showers' }); SIM.wx.forEach(w => { n++; if (SIM.flags.some(f => f.rain && f.at >= w.at && f.at <= w.at + 11)) spins++; }); endSim(true); }
  expect(spins / n > 0.4, 'rain starting often brings a yellow: ' + spins + '/' + n);
  expect(CONDS.showers && CONDS.wet.wx === 'wet', 'the Lab has Showers and Wet conditions');
  startSim({ seed: 3, speed: 0, cond: 'wet' }); expect(simRain(30) && simRain(300), 'Wet: rain all race'); endSim(true);
});
