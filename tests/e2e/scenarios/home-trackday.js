// @window 500,900
// Home's track day card: the next race's circuit with a car lapping it, the countdown, race distance at your pace,
// season distance, and a racing quote that changes on tap.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Dave', max: 120 }]; s.race.track = 'roadamerica'; s.race.date = addDaysISO(todayISO(), 3); });
  go('home');
  const card = document.querySelector('#homeBody .td');
  expect(card && /Road America/.test(card.innerText) && /green in 3 days/i.test(card.innerText), 'track day card: the circuit and the countdown: ' + (card ? card.innerText.slice(0, 80) : ''));
  expect(card.querySelector('svg .tdcar'), 'a car is on the track map');
  expect(/laps,/.test(card.innerText) && /km a lap/.test(card.innerText), 'race distance at your pace');
  const q0 = txt('hQuote'); ui('#hQuote'); expect(txt('hQuote') !== q0 && /tap for another/.test(txt('hQuote')), 'tapping the quote shows another');
  // after a finished race at the track, the season distance shows
  const r = activeRace(); r.status = 'done'; r.summary = { laps: 160, stops: 4, fuel: 60, seat: {} }; DB.races.push(newRaceObj({ series: 'luckydog', rules: Object.assign(clone(r.rules), { date: addDaysISO(todayISO(), 7), name: 'Next' }), carId: r.carId, drivers: clone(r.drivers) })); dbSave(); renderHome();
  expect(/Season so far: [\d,]+ km raced/.test(document.querySelector('#homeBody .td').innerText), 'season distance raced: ' + document.querySelector('#homeBody .td').innerText.split('\n').find(l => /Season/.test(l)));
});
