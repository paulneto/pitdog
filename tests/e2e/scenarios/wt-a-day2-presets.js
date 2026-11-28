// @window 500,900
// WALKTHROUGH · An existing team: Race now → save the setup as a preset → end the race → Race now again from the preset;
// then Team → Races → Same team, new day (day 2 of a double-header).
// Who: a team that races the same event format often, and runs Saturday + Sunday weekends.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'calabogie'; s.race.date = todayISO(); });
  window.prompt = (m, d) => /preset/i.test(m) ? 'Calabogie 4 h' : d;   // the crew types a name
  step('Menu → Race now', () => { ui('#menuBtn'); ui('Race now', '#sheetB'); if (!$('nHours')) throw new Error('no Race now sheet: ' + txt('sheetT')); });
  step('pick 4 hours', () => { ui('4', '#nHours'); });
  step('Save as a preset', () => { ui('#nSave'); if (!(DB.team.presets || []).some(p => p.name === 'Calabogie 4 h' && p.hours === 4)) throw new Error('preset not saved: ' + JSON.stringify(DB.team.presets)); });
  step('RACE NOW starts it', () => { ui('RACE NOW', '#sheetF'); if ($('sheetBg').classList.contains('on')) throw new Error('sheet still open'); });
  adv(1);
  step('GREEN FLAG', () => { ui('#bigBtn'); if (!live().started) throw new Error('not started'); });
  adv(30);
  step('Menu → End the race now', () => { ui('#menuBtn'); ui('End the race now', '#sheetB'); if (!DB.races.some(r => r.status === 'done')) throw new Error('not finished'); });
  step('the preset is listed on the Team tab', () => { ui('Team', '.tabbar'); if (!/Calabogie 4 h/.test(txt('presetList'))) throw new Error(txt('presetList')); });
  step('Race now again: the preset is offered', () => { ui('#menuBtn'); ui('Race now', '#sheetB'); if (!$('nPresets') || !/Calabogie 4 h/.test(txt('nPresets'))) throw new Error('no preset chip'); });
  step('tap the preset and start', () => { ui('Calabogie 4 h', '#nPresets'); ui('RACE NOW', '#sheetF'); const r = activeRace(); if (!r || r.status === 'done') throw new Error('no new race'); if (Math.abs(lenOfRace(r) - 240) > 1) throw new Error('length ' + lenOfRace(r)); if (r.rules.track !== 'calabogie') log('preset track: ' + r.rules.track); });
  const sat = activeRace();
  step('Team → Races → the race → Same team, new day', () => { ui('Team', '.tabbar'); ui(`#raceList [data-rid="${sat.id}"]`); ui('Same team, new day', '#sheetF'); if (!/new day/i.test(txt('sheetT'))) throw new Error(txt('sheetT')); });
  step('day 2 keeps the drivers and is dated the next day', () => { const sel = document.querySelectorAll('#rPick button.sel').length; if (sel !== sat.drivers.length) throw new Error(`${sel} of ${sat.drivers.length} drivers selected`); if ($('rDate').value !== addDaysISO(sat.rules.date || todayISO(), 1)) throw new Error('date ' + $('rDate').value); });
  step('Create day 2', () => { ui('Create day 2', '#sheetF'); const r = activeRace(); if (r === sat || r.drivers.length !== sat.drivers.length || r.carId !== sat.carId) throw new Error('day 2 wrong'); if (!$('tab-plan').classList.contains('on')) throw new Error('not on Plan'); });
});
