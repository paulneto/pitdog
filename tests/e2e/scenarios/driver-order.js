// @window 500,900
// The driver order can change at any time. Before the green the list itself moves; once racing it's the rotation from
// now on (the log, which records drivers by position, never changes), it survives a reload, and the Crew today card
// opens it. A change that breaks a rule is refused.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; });
  go('plan'); update();
  reorderDriver(2, -1);
  expect(S.drivers.map(d => d.name).join() === 'Maya,Marco,Luc' && !S.race.rot, 'before the green: the list itself moves');
  // race: Maya, then the planned next driver
  go('race'); adv(2.5); click('bigBtn'); TAP_AT = 0;
  adv(P.stints[0].end - live().now + 0.2); click('bigBtn'); TAP_AT = 0; adv(5.3); click('bigBtn'); TAP_AT = 0;
  const firstOut = S.drivers[P.stints[1].driver].name, logBefore = JSON.stringify(S.events), nextBefore = S.drivers[P.stints[2].driver].name;
  // mid-race: swap the two after the current driver
  const RI = rotIdx(), pos = RI.findIndex(i => S.drivers[i].name === nextBefore);
  expect(pos > 0, 'the next driver is in the rotation: ' + nextBefore);
  const ok = reorderDriver(pos, pos === RI.length - 1 ? -1 : 1);
  expect(ok && Array.isArray(S.race.rot), 'racing: the rotation changes (refused only if it breaks a rule)');
  expect(JSON.stringify(S.events) === logBefore && S.drivers[P.stints[1].driver].name === firstOut, 'nothing already driven changes');
  expect(S.drivers[P.stints[2].driver].name !== nextBefore, 'the next stint goes to someone else now: ' + S.drivers[P.stints[2].driver].name);
  expect(!P.W.some(w => w[0] === 'bad'), 'the plan is still legal');
  // survives a reload
  const rot = S.race.rot.join(); dbSave(); hydrate(); update();
  expect((S.race.rot || []).join() === rot, 'the order survives a reload');
  // the Crew today card opens it
  click('crewOrder'); expect(txt('sheetT') === 'Driver order' && document.querySelectorAll('#sheetB [data-ou]').length === 3, 'Crew today → Order opens the driver order'); closeSheet();
  // a change that breaks a rule is refused: one driver can't take every stint (2 h max stint, 60 min rest)
  const before = rotIdx().join(); const realPlan = plan;
  plan = lv => { const x = realPlan(lv); if (S.race.rot && S.race.rot.join() !== rot) { x.W = x.W.concat([['bad', 'Luc gets only 10:00 rest before stint 4.']]); } return x; };
  const refused = !reorderDriver(0, 1); plan = realPlan; update();
  expect(refused && rotIdx().join() === before && (S.race.rot || []).join() === rot, 'a change that breaks a rule is undone');
});
