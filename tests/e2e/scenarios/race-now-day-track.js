// @window 500,900
// The Race now sheet picks the track and the day. Today: the race is ready on the Race tab (nothing starts until GREEN
// FLAG). Another day: saved as a planned race; the Race tab says "No race today" and names it.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }]; });
  go('race'); raceNow();
  expect($('nTrack') && $('nDay') && val('nDay') === todayISO(), 'Track and Day in the sheet, Day = today');
  expect([...document.querySelectorAll('#sheetF button')].some(b => b.textContent.trim() === 'Save') && /Nothing starts until you tap GREEN FLAG/.test(txt('sheetB')), 'the button saves; nothing starts until GREEN FLAG');
  $('nTrack').value = 'glen'; $('nTrack').onchange(); [...document.querySelectorAll('#sheetF button')].find(b => b.textContent.trim() === 'Save').click();
  expect(S.race.track === 'glen' && S.race.date === todayISO() && !live().started && /GREEN FLAG/.test(txt('bigBtn')), 'today at Watkins Glen: ready, not started');
  // another day
  raceNow(); $('nDay').value = addDaysISO(todayISO(), 4); $('nDay').onchange();
  expect(/Saved for/.test(txt('sheetB')), 'the note says where a race for another day goes');
  [...document.querySelectorAll('#sheetF button')].find(b => b.textContent.trim() === 'Save').click();
  const r = activeRace();
  expect(r.rules.date === addDaysISO(todayISO(), 4) && raceDayState() === 'away' && /No race today/.test(txt('raceDay')) && /Next planned/.test(txt('raceDay')), 'another day: planned; the Race tab says No race today and names it');
  expect(!/GREEN FLAG/.test(txt('bigBtn')), 'no GREEN FLAG for it');
});
