// @window 500,900
// "Equal seat time" (the default split): fewest stops, then stint lengths that make each driver's whole race as equal as
// the cautious fuel range and stint limits allow. The team picks who drives the last stint when it can't come out even.
// An early stop or an unplanned driver swap is evened out over the rest of the race (it counts time actually driven).
__run(() => {
  const four = s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }, { name: 'Sam', max: 120 }]; s.race.track = 'none'; };
  const seat = () => { const t = S.drivers.map(() => 0); P.stints.forEach(x => { t[x.driver] += x.end - x.start; }); return t; };
  const spread = () => { const t = seat(); return Math.max(...t) - Math.min(...t); };
  const hours = h => { S.race.start = '10:00'; S.race.end = String(10 + h).padStart(2, '0') + ':00'; update(); };
  const legal = () => !P.W.some(w => w[0] === 'bad');

  // the default for a new race, and the old "equal stints" is still there
  fresh(four);
  expect((S.race.weighting || 'seat') === 'seat', 'new races split the time by equal seat time: ' + S.race.weighting);

  // 6 h, 4 drivers: 5 stints, so before one driver got double time. Now it comes out equal with the same number of stops.
  hours(6); S.race.weighting = 'even'; update(); const stopsEven = P.stints.length - 1, spreadEven = spread();
  S.race.weighting = 'seat'; update();
  expect(P.stints.length - 1 === stopsEven, 'equal seat time adds no stops: ' + (P.stints.length - 1) + ' vs ' + stopsEven);
  expect(spreadEven > 60 && spread() < 1, '6 h / 4 drivers: equal stints gave a ' + fmt(spreadEven) + ' gap, equal seat time ' + fmt(spread()));
  expect(legal(), '6 h plan is legal: ' + P.W.filter(w => w[0] === 'bad').map(w => w[1]).join(' | '));

  // 7 h, 4 drivers: a full tank limits the single-stint drivers, so it can't be equal; closer than before, and fuel-safe
  hours(7); S.race.weighting = 'even'; update(); const g7 = spread(); S.race.weighting = 'seat'; update();
  expect(spread() < g7 - 15, '7 h: the gap shrinks (' + fmt(g7) + ' → ' + fmt(spread()) + ')');
  expect(P.stints.every(x => x.end - x.start <= P.capOf(x.driver)[0] + 1e-6) && P.stints.every(x => x.fuelEnd >= -1e-6), 'no stint past its fuel range or running dry');
  expect(legal(), '7 h plan is legal');
  // the team picks who does the spare stint
  const sam = S.drivers[3].mid; S.race.lastBy = sam; update();
  expect(S.drivers[P.stints[P.stints.length - 1].driver].mid === sam && legal(), 'Last stint: Sam drives it: ' + P.stints.map(x => S.drivers[x.driver].name).join(' → '));
  expect(P.stints.length - 1 === 4, 'still the fewest stops');
  S.race.lastBy = ''; update();

  // the Plan screen: the choice sits with the drivers, with each driver's total underneath
  go('plan'); update();
  expect($('weighting').closest('#pcDrivers') && /Equal time/.test($('weighting').selectedOptions[0].textContent), 'Split the time is in the Drivers card');
  expect([...$('lastBy').options].map(o => o.textContent).join() === 'Rotation,Maya,Luc,Marco,Sam', 'Last stint lists this race’s drivers');
  expect(document.querySelectorAll('#seatLine .sr').length === 4 && /Maya/.test(txt('seatLine')) && /stint/.test(txt('seatLine')), 'seat time per driver under the choice: ' + txt('seatLine').slice(0, 80));
  $('weighting').value = 'even'; $('weighting').onchange();
  expect(S.race.weighting === 'even' && getComputedStyle($('lastByF')).display === 'none', 'Equal stints hides the last-stint choice');
  $('weighting').value = 'seat'; $('weighting').onchange();

  // reproject: an early stop. Maya pits 25 min early; the rest of the race evens it out again.
  fresh(four); hours(6); go('race');
  adv(2.5); click('bigBtn'); TAP_AT = 0;
  const planned1 = P.stints[0].end; adv(planned1 - live().now - 25); click('bigBtn'); TAP_AT = 0; adv(5.3); click('bigBtn'); TAP_AT = 0;
  expect(live().stops.length === 1 && spread() < 2, 'after an early stop the plan re-evens seat time: ' + seat().map(fmt).join(' / '));
  expect(legal(), 'still legal after the early stop');

  // reproject: an unplanned driver swap. The plan said Marco next; Sam goes out instead.
  const st = P.stints[curIdx(P)]; adv(st.end - live().now + 0.2); click('bigBtn'); TAP_AT = 0; adv(5.3);
  const planned = S.drivers[P.stints[curIdx(P) + 1] ? P.stints[curIdx(P) + 1].driver : 0].name;
  const other = S.drivers.find(d => d.name !== planned && d.name !== S.drivers[st.driver].name && d.name !== 'Maya');
  [...document.querySelectorAll('#nextDrv button')].find(b => b.textContent.includes(other.name)).click(); click('bigBtn'); TAP_AT = 0;
  expect(S.drivers[P.stints[curIdx(P)].driver].name === other.name, other.name + ' is driving (the plan had ' + planned + ')');
  // a full tank caps somebody here (5 stints for 4 drivers), so "even" means as close as the fuel allows
  const sp = spread();
  S.race.weighting = 'even'; update(); const spE = spread(); S.race.weighting = 'seat'; update();
  expect(sp < 20 && sp < spE / 2 && legal(), 'after an unplanned swap the rest is re-evened: ' + seat().map(fmt).join(' / ') + ' (equal stints would leave ' + fmt(spE) + ')');
});
