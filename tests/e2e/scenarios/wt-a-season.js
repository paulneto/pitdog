// @window 500,900
// WALKTHROUGH · The season and the Plan tab: see every race in one place, pick one to plan, and the Plan tab says
// which race it is and that changes save themselves (nothing to apply).
// Who: the team owner laying out the year, then planning one weekend at a time.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Dave', max: 120 }]; s.race.track = 'roadamerica'; s.race.date = addDaysISO(todayISO(), 10); s.race.name = 'Road America Sat'; });
  const base = activeRace();
  const add = (name, days, done) => { const r = newRaceObj({ series: 'luckydog', rules: Object.assign(clone(base.rules), { name, date: addDaysISO(todayISO(), days) }), carId: base.carId, drivers: clone(base.drivers) }); if (done) { r.status = 'done'; r.summary = { stops: 4, laps: 160, fuel: 60, seat: {} }; } DB.races.push(r); return r; };
  const vir = add('VIR Sunday', 40), past = add('Sebring', -20, true); dbSave();
  step('Team → Season → Calendar', () => { ui('Team', '.tabbar'); ui('#seasonOpen'); if (!$('tab-season').classList.contains('on')) throw new Error('no season screen'); });
  step('the season lists races coming up in date order, then finished ones', () => { const names = [...document.querySelectorAll('#seasonBody .stitle')].map(e => e.textContent); if (!/Road America/.test(names[0]) || !/VIR/.test(names[1]) || !/Sebring/.test(names[2])) throw new Error(names.join(' | ')); if (!/Coming up/i.test(txt('seasonBody')) || !/Finished/i.test(txt('seasonBody'))) throw new Error('no sections'); });
  step('Plan this race on the VIR card', () => { ui(`[data-spl="${vir.id}"]`); if (!$('tab-plan').classList.contains('on') || DB.activeRaceId !== vir.id) throw new Error('not planning VIR'); });
  step('the Plan tab says which race and that nothing needs applying', () => { const t = txt('planCtx'); if (!/VIR Sunday/.test(t) || !/in 40 days/.test(t) || !/nothing to apply/i.test(t)) throw new Error(t.slice(0, 160)); });
  step('the numbered steps jump to Drivers, Race & rules, Car and the timeline', () => { ui('Car', '#planCtx'); if (!$('pcCar').classList.contains('pflash')) throw new Error('no jump to Car'); ui('Drivers', '#planCtx'); });
  step('Switch race lists the races coming up and switches the plan', () => { ui('#pcSwitch'); if (!/Which race/.test(txt('sheetT'))) throw new Error(txt('sheetT')); ui(`#sheetB [data-pr="${base.id}"]`); if (DB.activeRaceId !== base.id || !/Road America Sat/.test(txt('planCtx'))) throw new Error('did not switch'); });
  step('a finished race opens its debrief from the season', () => { ui('Team', '.tabbar'); ui('#seasonOpen'); ui(`[data-sdb="${past.id}"]`); if (!$('tab-debrief').classList.contains('on')) throw new Error('no debrief'); });
  step('Home → Season', () => { ui('Home', '.tabbar'); ui('Season', '#homeBody'); if (!$('tab-season').classList.contains('on')) throw new Error('no season'); });
  step('+ Add race from the season', () => { ui('#seasonAdd'); if (!/New race/.test(txt('sheetT'))) throw new Error(txt('sheetT')); ui('Cancel', '#sheetF'); });
});
