// @window 500,900
// Opening the app on race day makes today's planned race the one in hand (if the one in hand is for another day and
// nothing's been logged); planning tomorrow's race on race day is respected while the app is open; the "No race today"
// card offers today's race when you're planning another.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }]; });
  const today = activeRace(); today.rules.date = todayISO(); hydrate();
  const sat = newRaceObj({ series: today.series, rules: Object.assign(clone(today.rules), { name: 'Saturday', date: addDaysISO(todayISO(), 5) }), carId: today.carId, drivers: clone(today.drivers) });
  DB.races.push(sat); dbSave(); DB.activeRaceId = sat.id; reloadActive(); go('race'); update();
  expect(activeRace().id === sat.id && /Today/.test(txt('raceDay')) && /Race it/.test(txt('raceDay')), 'planning Saturday on race day: the card offers today’s race: ' + txt('raceDay').slice(0, 90));
  expect(activeRace().id === sat.id, 'a redraw doesn’t switch away from what you’re planning');
  const tab = startTab();   // what the app does when it opens
  expect(activeRace().id === today.id && tab === 'race', 'opening the app on race day: today’s race is in hand, on the Race tab');
  DB.activeRaceId = sat.id; reloadActive(); go('race'); update();
  ui('Race it', '#raceDay');
  expect(activeRace().id === today.id && /GREEN FLAG/.test(txt('bigBtn')), 'Race it switches to today’s race, ready for the green');
});
