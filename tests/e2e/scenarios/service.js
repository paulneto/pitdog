// @window 500,900
// @budget 8000
// Car service: a car's plan (every N races / distance / hours / months, or by a date), the log of work done riding the
// team ledger (cost → Team money for that car), counters from finished races (laps × track length) plus track sessions,
// the due states (due now, due before the next race, soon, ok, not logged yet), Home's warning, the debrief card,
// miles for a gallon car, and the plan never being overwritten by the race's copy of the car.
__run(() => {
  window.confirm = () => true;
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'calabogie'; s.race.name = 'Saturday'; s.race.date = addDays(todayISO(), -1); });
  const [P_, L_] = DB.team.members.map(m => m.id), car = DB.team.cars[0], today = todayISO();
  expect(distU(car) === 'mi', 'a gallon car counts in miles');

  // the Team tab card, then the service screen
  go('team');
  expect($('svcCard') && /No service plan yet/.test(txt('svcSum')), 'Team tab: a Car service card, no plan yet: ' + txt('svcSum'));
  click('openSvc');
  expect($('tab-service').classList.contains('on') && $('svcStarter'), 'the service screen offers a starter list');
  click('svcStarter');
  expect((car.svc || []).length === SVC_STARTER.length && svcAll(car).every(s => s.st === 'new'), 'starter list added; nothing logged yet, so every job is "not logged yet"');
  expect(/Log when each job was last done/.test(txt('svcDue')), 'it says how to start the counters');
  const oil = car.svc.find(i => /oil/i.test(i.name)), fluid = car.svc.find(i => /fluid/i.test(i.name)), pads = car.svc.find(i => /pads/i.test(i.name)),
    ext = car.svc.find(i => /extinguisher/i.test(i.name)), belts = car.svc.find(i => /harness/i.test(i.name));

  // the plan survives a save from the race's copy of the car (S.car is the same object here; force a stale copy too)
  dbSave(); expect(carById(car.id).svc.length === 6, 'dbSave keeps the plan');
  S.car = Object.assign(clone(S.car), { svc: [] }); dbSave(); expect(carById(car.id).svc.length === 6, 'a stale race copy of the car can’t wipe the plan'); hydrate();

  // Done on the oil: three days ago, at home, with a cost
  document.querySelector(`[data-sdone="${oil.id}"]`).click();
  expect(/Log work on/.test(txt('sheetT')) && val('sItem') === oil.id && $('sWhatF').style.display === 'none', 'Done opens the log sheet on that job');
  $('sDate').value = addDays(today, -3); $('sWhere').value = 'Home garage <b>'; $('sBy').value = P_; $('sNote').value = '5W-50';
  $('sCost').value = '45'; $('sCost').oninput(); expect($('sCostF').style.display === '', 'a cost asks who paid');
  $('sPaid').value = L_; click('sSave');
  const oilE = svcEntries(car.id).find(e => e.item === oil.id), oilX = moneyItems().find(e => e.k === 'exp' && e.car === car.id);
  expect(oilE && oilE.what === 'Engine oil and filter' && oilE.where === 'Home garage <b>' && oilE.by === P_, 'the work is logged');
  expect(oilX && oilX.amt === 4500 && oilX.by === L_ && oilX.cat === 'parts' && oilE.exp === oilX.id, 'its cost went to Team money for this car, paid by Luc');
  expect(!document.querySelector('#svcList b b') && /Home garage <b>/.test(txt('svcList')), 'log text is escaped');
  expect(balances()[L_] > 0 && moneyScope('car:' + car.id).length === 1, 'the cost counts in balances and the car’s spending');
  expect(svcStatus(car, oil).st === 'ok', 'freshly changed oil: ok');
  // the same for fluid and pads (pads every 400 mi as well as every race), and the extinguisher 13 months ago
  [fluid, pads].forEach(it => moneyAdd({ k: 'svc', kind: 'work', car: car.id, item: it.id, what: it.name, date: addDays(today, -3) }));
  moneyAdd({ k: 'svc', kind: 'work', car: car.id, item: ext.id, what: ext.name, date: addMonths(today, -13) });
  expect(svcStatus(car, ext).st === 'due' && /due /.test(svcLine(svcStatus(car, ext), car)), 'extinguisher serviced 13 months ago: due (12-month interval)');

  // yesterday's race at Calabogie counts: 100 laps × 4.97 km, 3 hours in the car
  const r = activeRace(); r.status = 'done'; r.summary = { laps: 100, stops: 2, fuel: 30, seat: { [P_]: 120, [L_]: 60 } }; r.date = noonTs(r.rules.date); dbSave();
  const use = carUse(car.id); expect(use.length === 1 && Math.abs(use[0].km - 497) < 0.01 && use[0].hrs === 3, 'race counted: 497 km, 3 h');
  let s = svcStatus(car, oil);
  expect(s.st === 'due' && s.u.races === 1 && /Due now/.test(svcLine(s, car)) && /1 of 1 race/.test(svcLine(s, car)), 'oil every race: due after the race: ' + svcLine(s, car));
  s = svcStatus(car, fluid); expect(s.st === 'ok' && /1 of 2 races/.test(svcLine(s, car)), 'fluid every 2 races: one used, ok');

  // the next race (tomorrow, same car): pads at 400 mi would run out during it
  const nr = newRaceObj({ series: 'luckydog', rules: Object.assign(clone(r.rules), { name: 'Sunday', date: addDays(today, 1) }), carId: car.id, drivers: clone(r.drivers) }); DB.races.push(nr); dbSave();
  expect(nextRaceFor(car.id) === nr, 'the car’s next race is Sunday');
  const est = raceEst(nr, car); expect(est.km > 0 && est.races === 1, 'next race estimate: ' + Math.round(est.km) + ' km');
  pads.km = 497 + est.km / 2; dbSave();
  s = svcStatus(car, pads); expect(s.st === 'due', 'pads: every race too, so due now (whichever comes first)');
  pads.races = null; delete pads.races; s = svcStatus(car, pads);
  expect(s.st === 'next' && /Due before Sunday/.test(svcLine(s, car)) && / mi of /.test(svcLine(s, car)), 'pads by distance: due before Sunday, in miles: ' + svcLine(s, car));
  s = svcStatus(car, fluid); expect(s.st === 'ok', 'fluid: 1 + Sunday = 2 races, not over: still ok');

  // dates: belts expire in 20 days (soon), and before the race if it’s before the race date
  belts.due = addDays(today, 20); s = svcStatus(car, belts); expect(s.st === 'soon' && /expires/.test(svcLine(s, car)), 'belts expiring in 20 days: soon');
  belts.due = today; s = svcStatus(car, belts); expect(s.st === 'due', 'belts expired today: due');
  moneyAdd({ k: 'svc', kind: 'work', car: car.id, item: belts.id, what: belts.name, date: today, next: addDays(today, 730) });
  s = svcStatus(car, belts); expect(s.st === 'ok' && s.due === addDays(today, 730), 'new belts logged with their expiry: ok until then');

  // Home: the next race warns about what's due before it, and the warning opens the service screen
  go('home');
  expect($('hSvc') && /Before this race/.test(txt('hSvc')) && /Engine oil/.test(txt('hSvc')) && /Brake pads/.test(txt('hSvc')) && /extinguisher/.test(txt('hSvc')), 'Home: before this race: ' + ($('hSvc') ? txt('hSvc') : 'none'));
  click('hSvc'); expect($('tab-service').classList.contains('on'), 'the warning opens Car service');
  const order = [...document.querySelectorAll('#svcDue [data-sit]')].map(e => e.dataset.sit);
  expect(order.indexOf(oil.id) < order.indexOf(pads.id) && order.indexOf(pads.id) < order.indexOf(fluid.id), 'due first, then due-before-the-race, then ok');
  expect(/1 races|^1$/.test(document.querySelector('#svcTop .stat .v').innerText) || document.querySelector('#svcTop .stat .v').innerText === '1', 'counters: 1 race');
  expect(/309/.test(txt('svcTop')) && /mi raced/i.test(txt('svcTop')), 'counters: 309 mi raced: ' + txt('svcTop'));
  expect(/Race: Saturday/.test(txt('svcList')), 'the log shows the race between the jobs');

  // a track session adds to the counters
  click('svcSess'); $('tsDist').value = '50'; $('tsHrs').value = '1'; $('tsNote').value = 'test day'; click('tsSave');
  const ss = svcEntries(car.id).find(e => e.kind === 'sess');
  expect(ss && Math.abs(ss.km - 50 * KM_MI) < 0.01 && ss.hrs === 1, 'session saved in km');
  expect(/359/.test(txt('svcTop')), 'counters: 359 mi with the session: ' + txt('svcTop'));
  click('svcSess'); click('tsSave'); expect(svcEntries(car.id).filter(e => e.kind === 'sess').length === 1, 'an empty session isn’t saved');
  closeSheet();

  // other work (not on the plan), linked to nothing
  click('svcLog'); $('sItem').value = ''; $('sItem').onchange(); expect($('sWhatF').style.display === '', 'Other work… asks what was done');
  click('sSave'); expect(/Log work/.test(txt('sheetT')), 'nothing saved without saying what');
  $('sWhat').value = 'New door bar padding'; click('sSave');
  expect(svcEntries(car.id).some(e => e.what === 'New door bar padding' && !e.item), 'other work logged');

  // edit the oil entry, then delete it with its expense
  document.querySelector(`[data-slog="${oilE.id}"]`).click();
  expect(/Edit service entry/.test(txt('sheetT')) && /\$45\.00, in Team money/.test(txt('sheetB')), 'editing shows the cost is in Team money');
  $('sNote').value = '5W-50, 6 qt'; click('sSave');
  const oilE2 = svcEntries(car.id).find(e => e.item === oil.id);
  expect(oilE2 && oilE2.id !== oilE.id && oilE2.note === '5W-50, 6 qt' && oilE2.exp === oilX.id, 'an edit replaces the entry and keeps the cost link');
  document.querySelector(`[data-slog="${oilE2.id}"]`).click(); [...document.querySelectorAll('#sheetF button')].find(b => b.textContent === 'Delete').click();
  expect(!svcEntries(car.id).some(e => e.item === oil.id) && !moneyItems().some(e => e.id === oilX.id), 'deleting the entry also deletes its expense (after asking)');

  // the plan item sheet: change intervals, see when it was done; remove an item
  document.querySelector(`[data-sit="${fluid.id}"]`).click();
  expect(/Edit service item/.test(txt('sheetT')) && $('si_races').value === '2' && /Done/.test(txt('sheetB')), 'item sheet: intervals and its history');
  $('si_races').value = '3'; $('si_km').value = '1000'; click('siSave');
  const f2 = car.svc.find(i => i.id === fluid.id); expect(f2.races === 3 && Math.abs(f2.km - 1000 * KM_MI) < 0.01, 'every 3 races or 1,000 mi (stored in km)');
  click('svcAddItem'); $('siName').value = 'Gearbox oil'; $('si_hrs').value = '20'; click('siSave');
  expect(car.svc.some(i => i.name === 'Gearbox oil' && i.hrs === 20), 'a new item by hours in the car');

  // permissions: crew on a shared team can log but not change the plan
  DB.team.sid = '33333333-3333-4333-8333-333333333333'; DB.team.role = 'crew';
  expect(!canSvcPlan() && canMoney(), 'crew: log yes, plan no'); renderService();
  expect(!$('svcAddItem') && $('svcLog') && !$('svcLog').disabled, 'crew sees no + Item but can log work');
  delete DB.team.sid; delete DB.team.role; DB.ledger.outbox = []; renderService();

  // data hygiene
  expect(cleanMoneyItem({ id: 'a1', k: 'svc', car: car.id, kind: 'work', what: '' }) === null, 'work without a description is rejected');
  expect(cleanMoneyItem({ id: 'a2', k: 'svc', kind: 'work', what: 'x' }) === null, 'svc without a car is rejected');
  expect(cleanMoneyItem({ id: 'a3', k: 'svc', car: car.id, kind: 'sess', km: 0, hrs: 0 }) === null, 'an empty session is rejected');
  const db2 = normalizeDB(JSON.parse(JSON.stringify(Object.assign({}, DB, { team: Object.assign({}, DB.team, { cars: [Object.assign({}, car, { svc: [{ name: '<x>', races: 'abc', km: -3, due: 'soon' }, 7] })] }) }))));
  expect(db2.team.cars[0].svc.length === 1 && db2.team.cars[0].svc[0].name === '<x>' && !('races' in db2.team.cars[0].svc[0]) && !('km' in db2.team.cars[0].svc[0]) && !db2.team.cars[0].svc[0].due, 'normalizeDB cleans a bad plan');
  const db3 = normalizeDB(JSON.parse(JSON.stringify(Object.assign({}, DB, { team: Object.assign({}, DB.team, { cars: [Object.assign({}, car, { svc: [] })] }) }))));
  expect(!('svc' in db3.team.cars[0]), 'an empty plan isn’t stored (the team doc stays as it was)');
  expect(moneySummaryHTML().indexOf('svc') < 0 && !moneyItems().filter(i => i.k === 'svc').some(i => balances()[i.by]), 'service entries don’t move money balances');

});
