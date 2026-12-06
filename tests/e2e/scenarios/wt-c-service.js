// @window 500,900
// @budget 8000
// WALKTHROUGH · Looking after the car, by taps: set up a service plan from the starter list, log when the oil was last
// changed (with its cost), add a test day, race, log a fix from the debrief, and see Home warn before the next race.
// Who: the team member who wrenches on the car between races.
__run(() => {
  window.confirm = () => true;
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); s.race.name = 'Saturday'; });
  const [P_, L_] = DB.team.members.map(m => m.id), rid = activeRace().id, car = DB.team.cars[0];
  step('Team → Car service card → Service log and what’s due', () => {
    ui('Team', '.tabbar'); if (!/No service plan yet/.test(txt('svcSum'))) throw new Error(txt('svcSum'));
    ui('Service log and what’s due'); if (!$('tab-service').classList.contains('on')) throw new Error('not on Car service');
  });
  step('Add a starter list', () => { ui('Add a starter list'); if (!seen('Engine oil and filter') || !seen('Brake fluid bleed')) throw new Error('no starter jobs'); });
  step('tap Brake fluid bleed: make it every 3 races, Save', () => {
    ui('Brake fluid bleed', '#svcDue'); if (!/Edit service item/.test(txt('sheetT'))) throw new Error(txt('sheetT'));
    fill('Races', '3'); ui('Save', '#sheetF'); if (car.svc.find(i => /fluid/i.test(i.name)).races !== 3) throw new Error('not saved');
  });
  step('+ Item: gearbox oil every 20 hours in the car', () => {
    ui('+ Item'); fill('Job', 'Gearbox oil'); fill('Hours in the car', '20'); ui('Save', '#sheetF');
    if (!car.svc.some(i => i.name === 'Gearbox oil' && i.hrs === 20)) throw new Error('not added');
  });
  step('Done on the oil: last week at the home garage, $60 paid by Luc', () => {
    const oil = car.svc.find(i => /oil and filter/i.test(i.name));
    ui(`[data-sdone="${oil.id}"]`); fill('Date', addDays(todayISO(), -7)); fill('Where', 'Home garage'); fill('Done by', P_);
    fill('Amount', '60'); fill('Paid by', L_); ui('Save', '#sheetF');
    if (svcStatus(car, oil).st !== 'ok') throw new Error('oil not ok after logging');
    if (!moneyItems().some(e => e.k === 'exp' && e.amt === 6000 && e.car === car.id && e.by === L_)) throw new Error('cost not in Team money');
  });
  step('+ Track session: a test day, 80 mi and 1.5 h', () => {
    ui('+ Track session'); fill('#tsDist', '80'); fill('Hours in the car', '1.5'); fill('Note', 'test day'); ui('Save', '#sheetF');
    if (!/Track session · test day/.test(txt('svcList'))) throw new Error(txt('svcList'));
    if (!/80/.test(txt('svcTop'))) throw new Error('counter: ' + txt('svcTop'));
  });
  step('run the race: GREEN, a Fix stop, then Menu → End the race now', () => {
    ui('‹ Team'); ui('Race', '.tabbar'); adv(2.5); ui('#bigBtn'); adv(70); ui('#bigBtn');
    if (__find('Fix', '#pitCard')) ui('Fix', '#pitCard');
    adv(5.2); ui('#bigBtn'); adv(50);
    ui('#menuBtn'); ui('End the race now', '#sheetB');
    if (!$('tab-debrief').classList.contains('on')) throw new Error('no debrief');
  });
  step('debrief: The car → Log work: other work, a new wheel stud', () => {
    if (!$('dbCar')) throw new Error('no car card on the debrief');
    ui('#dbSvc'); fill('What', ''); fill('Work done', 'Replaced a wheel stud'); fill('Where', 'At the track'); ui('Save', '#sheetF');
    if (!svcEntries(car.id).some(e => e.what === 'Replaced a wheel stud' && e.race === rid)) throw new Error('not logged against the race');
  });
  step('plan Sunday’s race; Home warns: oil before this race', () => {
    const r = DB.races.find(x => x.id === rid);
    DB.races.push(newRaceObj({ series: r.series, rules: Object.assign(clone(r.rules), { name: 'Sunday', date: addDays(todayISO(), 1) }), carId: car.id, drivers: clone(r.drivers) })); dbSave();
    ui('#dbHome'); if (!$('hSvc') || !/Engine oil and filter/.test(txt('hSvc'))) throw new Error('no warning on Home: ' + txt('homeBody').slice(0, 300));
  });
  step('tap the warning: Car service shows the oil due now, with the race in the log', () => {
    ui('#hSvc'); if (!$('tab-service').classList.contains('on')) throw new Error('not on Car service');
    const first = document.querySelector('#svcDue [data-sit] b'); if (!first || !/Engine oil/.test(first.innerText)) throw new Error('oil not first');
    if (!/Due now/.test(txt('svcDue')) || !/Race: Saturday/.test(txt('svcList'))) throw new Error(txt('svcDue'));
  });
  step('Team card: the car shows what’s due', () => { ui('‹ Team'); if (!/due: Engine oil/i.test(txt('svcSum'))) throw new Error(txt('svcSum')); });
});
