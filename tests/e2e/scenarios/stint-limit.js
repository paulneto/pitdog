// @window 500,900
// What limits a stint, said plainly: the Race tab shows the real max for the driver in the car (fuel range, the driver's
// own max or the series limit, whichever is first), and a driver's max stint on their Team profile reaches the races
// that haven't started (not a finished race).
__run(() => {
  window.confirm = () => true;
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  const [P_, L_] = DB.team.members.map(m => m.id);
  // a car that runs out of fuel before Lucky Dog's 2 hours: 40 L at 1 L a lap, 2:30 laps ≈ 1:37 with the reserve
  Object.assign(S.car, { unit: 'L', cap: 40, burn: 1, reserve: 1, lap: '2:30', useMeasured: 0 }); dbSave(); reloadActive(); go('race'); renderRace();
  const t = txt('stintMax'); expect(/· fuel/i.test(t) && !/2:00/.test(t), 'the Race tab says the stint is limited by fuel: ' + t);
  document.body.classList.add('cc-on'); renderCC(); document.body.classList.remove('cc-on'); expect(/max 1:2\d fuel/.test(txt('ccStintLim')), 'the command center says the same: ' + txt('ccStintLim'));
  // a big tank: the series limit is what stops it
  Object.assign(S.car, { cap: 200 }); dbSave(); reloadActive(); renderRace();
  expect(/max 1:59 · series/i.test(txt('stintMax')), 'a big tank: the series rule (a stop every 2 h) is the limit: ' + txt('stintMax'));
  // the driver's own limit, from the Team profile, reaches this race (not started) and not a finished one
  const done = newRaceObj({ series: 'luckydog', rules: Object.assign(clone(activeRace().rules), { date: addDays(todayISO(), -7) }), carId: DB.team.cars[0].id, drivers: [{ mid: P_, max: 120 }] });
  done.status = 'done'; DB.races.push(done); dbSave();
  go('team'); memberSheet(P_);
  expect(/fuel range and the series limit/.test(txt('sheetB')), 'the profile says what the max stint is for');
  $('mMax').value = '75'; [...document.querySelectorAll('#sheetF button')].find(b => b.textContent === 'Save').click();
  expect(member(P_).maxStint === 75 && activeRace().drivers.find(d => d.mid === P_).max === 75 && S.drivers[0].max === 75, 'the race that hasn’t started picks up 75 min');
  expect(done.drivers[0].max === 120, 'the finished race keeps what it had');
  go('race'); renderRace(); expect(/max 1:15 · driver/i.test(txt('stintMax')), 'Paul’s stint: max 1:15 · driver: ' + txt('stintMax'));
});
