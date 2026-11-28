// @window 500,900
// The simulator bar's buttons hold still and are big enough to hit: the live readout has a fixed width, and the bar
// only redraws what changed (a button whose contents are replaced between press and release loses the tap).
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; });
  startSim({ seed: 4, speed: 0 });
  const ids = ['simPlay', 'simSpeed', 'simAutoBtn', 'simEnd'], pos = () => ids.map(i => { const r = $(i).getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.width); }).join(' ');
  const p0 = pos(), icon = $('simPlay').firstElementChild;
  for (let k = 0; k < 12; k++) { simStep(k < 3 ? 1 : 17); simHud(); }
  expect(pos() === p0, 'buttons stay put while the race runs: ' + p0 + ' → ' + pos());
  expect($('simPlay').firstElementChild === icon, 'the play button’s icon isn’t redrawn every tick');
  expect(ids.every(i => $(i).getBoundingClientRect().height >= 36), 'buttons are at least 36 px tall');
  // speed cycles one step per tap
  SIM.speed = 30; simHud(); const seen = []; for (let k = 0; k < 3; k++) { ui('#simSpeed'); seen.push(SIM.speed); }
  expect(seen.join() === '60,120,200', 'each tap on the speed button moves one step: ' + seen.join());
  endSim(true);
});
