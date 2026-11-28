// @window 500,900
// WALKTHROUGH · New device → Skip, go to Home → Plan a race (adding drivers in the sheet) → adjust the plan → share it.
// Who: someone planning next month's race at home, who hasn't set up a team yet.
__run(() => {
  let printed = 0; window.print = () => { printed++; };
  step('Skip, go to Home', () => { ui('Skip, go to Home'); if (!$('tab-home').classList.contains('on') || welcomeOn()) throw new Error('not on Home'); });
  step('Home offers Plan a race', () => { ui('#hNew2'); if (!/New race/.test(txt('sheetT'))) throw new Error(txt('sheetT')); });
  step('add two drivers right in the sheet', () => { fill('#rAddName', 'Paul'); ui('#rAddBtn'); fill('#rAddName', 'Dave'); ui('#rAddBtn'); if (document.querySelectorAll('#rPick button.sel').length !== 2) throw new Error('not both selected: ' + txt('rPick')); });
  step('name, series, track and date', () => { fill('#rName', 'Mosport 8h'); fill('#rSeries', 'wrl'); fill('#rTrack', 'ctmp'); fill('#rDate', addDaysISO(todayISO(), 30)); });
  step('Create race opens the Plan', () => { ui('Create race', '#sheetF'); if (!$('tab-plan').classList.contains('on')) throw new Error('not on Plan'); if (document.querySelectorAll('#plan tr').length < 3) throw new Error('no stints: ' + txt('warnings')); });
  step('the race is WRL at Mosport with Paul then Dave', () => { const r = activeRace(); if (r.series !== 'wrl' || r.rules.track !== 'ctmp' || r.rules.name !== 'Mosport 8h') throw new Error(JSON.stringify([r.series, r.rules.track, r.rules.name])); if (txt('drivers').indexOf('Paul') > txt('drivers').indexOf('Dave')) throw new Error('order: ' + txt('drivers')); });
  const stops0 = P.stints.length;
  step('open Series rules and shorten the max stint', () => { ui('#raceRulesDet summary'); fill('#maxStint', '60'); if (S.race.maxStint !== 60) throw new Error('maxStint ' + S.race.maxStint); if (!(P.stints.length > stops0)) throw new Error(`stints ${stops0} → ${P.stints.length}`); });
  step('lengthen the minimum stop', () => { fill('#minStop', '7'); if (S.race.minStop !== 7) throw new Error('minStop ' + S.race.minStop); });
  step('move Dave first with the arrows', () => { ui('#drivers .drv2:nth-child(2) [data-a="up"]'); if (S.drivers[0].name !== 'Dave') throw new Error(txt('drivers')); });
  step('set Dave’s max stint for this race', () => { fill('#drivers .drv2:nth-child(1) input', '45'); if (S.drivers[0].max !== 45) throw new Error('max ' + S.drivers[0].max); });
  step('Copy schedule', () => { ui('#copySched'); });
  step('Print plan builds the paper sheet', () => { ui('#print'); if (printed !== 1) throw new Error('print not called'); if (!/Mosport 8h/.test($('printSheet').textContent)) throw new Error('sheet missing the race'); });
  step('Send plan to teammates', () => { ui('#share'); });
  step('the plan survives a reload', () => { dbSave(); const back = normalizeDB(JSON.parse(localStorage.getItem('pitdog_db'))); const r = back.races.find(x => x.id === activeRace().id); if (r.rules.maxStint !== 60 || r.rules.minStop !== 7) throw new Error(JSON.stringify(r.rules).slice(0, 120)); });
});
