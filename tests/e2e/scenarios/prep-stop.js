// @window 500,900
// Set up the next stop before the car comes in: the type and who goes out. The plan follows straight away; PIT IN
// picks it up (still changeable in the pits); a choice that breaks a rule (no fuel for the next stint) is refused.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.car.unit = 'L'; s.car.cap = 62; s.car.burn = 1.44; s.car.jug = 20; });
  go('race'); adv(2.5); click('bigBtn'); TAP_AT = 0; adv(20);
  const planned = S.drivers[P.stints[1].driver].name, other = S.drivers.find((d, i) => i !== P.stints[0].driver && d.name !== planned);
  step('the phone shows the next stop under the countdown and opens it', () => { if (!/Stop 1: Fuel/.test(txt('prepBtn'))) throw new Error(txt('prepBtn')); ui('#prepBtn'); if (txt('sheetT') !== 'Next stop') throw new Error(txt('sheetT')); });
  step('a driver-only stop the fuel can’t cover is refused, with the reason', () => {
    ui('Driver', '#sheetB');
    if (S.race.prep && S.race.prep.kind === 'driver') throw new Error('accepted a stop that runs the next stint dry');
    if (P.stints[0].stop.kind !== 'fuel') throw new Error('plan changed anyway');
  });
  step('pick who goes out: ' + other.name + ' instead of ' + planned, () => {
    ui(other.name, '#sheetB'); if (S.drivers[P.stints[1].driver].name !== other.name) throw new Error('plan still says ' + S.drivers[P.stints[1].driver].name);
    if (P.W.some(w => w[0] === 'bad')) throw new Error('plan not legal: ' + P.W.filter(w => w[0] === 'bad').map(w => w[1]));
    ui('Done', '#sheetF'); if (!/✓/.test(txt('prepBtn')) || !new RegExp(other.name).test(txt('heroSub'))) throw new Error(txt('heroSub'));
  });
  step('PIT IN picks it up: ' + other.name + ' is selected in the pits', () => {
    adv(P.stints[0].end - live().now - 5); ui('#bigBtn'); TAP_AT = 0;
    const sel = document.querySelector('#nextDrv .sel'); if (!sel || !sel.textContent.includes(other.name)) throw new Error('selected: ' + (sel && sel.textContent));
  });
  step('PIT OUT logs it', () => { adv(5.3); ui('#bigBtn'); TAP_AT = 0; const out = S.events.filter(e => e.type === 'out').pop(); if (S.drivers[out.driver].name !== other.name) throw new Error('logged ' + S.drivers[out.driver].name); });
  // a big tank: a driver-only stop is fine, and PIT IN preselects it
  fresh(s => { s.drivers = [{ name: 'Maya', max: 60 }, { name: 'Luc', max: 60 }]; s.race.maxStint = 0; s.car.unit = 'L'; s.car.cap = 400; s.car.burn = 1.44; s.car.jug = 20; });
  go('race'); adv(2.5); click('bigBtn'); TAP_AT = 0; adv(10); update();
  step('big tank: Driver only is accepted; the plan adds no fuel there', () => { ui('#prepBtn'); ui('Driver', '#sheetB'); if (!S.race.prep || S.race.prep.kind !== 'driver') throw new Error('refused: ' + txt('toast2')); if (P.stints[0].stop.kind !== 'driver' || P.stints[0].stop.add !== 0) throw new Error('plan: ' + JSON.stringify(P.stints[0].stop)); closeSheet(); });
  step('PIT IN preselects Driver only', () => { adv(P.stints[0].end - live().now - 1); ui('#bigBtn'); TAP_AT = 0; if (pend.kind !== 'driver' || !/driver/i.test(txt('pitKindLbl'))) throw new Error(pend.kind + ' / ' + txt('pitKindLbl')); });
  step('it is still changeable in the pits', () => { ui('Fuel', '#kindChips'); if (pend.kind !== 'fuel') throw new Error(pend.kind); });
});
