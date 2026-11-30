// @window 500,900
// WALKTHROUGH · The race is planned for Saturday. Today the Race tab says so, won't wave the green early, and lets you
// race it today if plans change. Tapping only.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'glen'; });
  S.race.date = addDaysISO(todayISO(), 5); save(); dbSave(); go('home');
  step('open the Race tab: "No race today", the next planned race named', () => {
    ui('Race', '.tabbar');
    if (!seen('No race today')) throw new Error('no "No race today": ' + txt('raceDay').slice(0, 80));
    if (!/Next planned/.test(txt('raceDay')) || !/Maya → Luc/.test(txt('raceDay'))) throw new Error('next race not described: ' + txt('raceDay'));
    if (txt('statusPill') !== 'NO RACE TODAY') throw new Error('pill: ' + txt('statusPill'));
  });
  step('no GREEN FLAG for Saturday’s race: the big button offers RACE NOW', () => {
    if (/GREEN FLAG/.test(txt('bigBtn'))) throw new Error('GREEN FLAG on a race 5 days away');
    if (!/RACE NOW/.test(txt('bigBtn'))) throw new Error(txt('bigBtn'));
    if (__vis($('yBtn'))) throw new Error('flag buttons showing');
    if (__vis($('trackCard'))) throw new Error('racing cards showing');
  });
  step('the big button starts a race for today, leaving Saturday planned', () => {
    const sat = activeRace().id; ui('#bigBtn');
    if (txt('sheetT') !== 'Race now') throw new Error('no Race now sheet: ' + txt('sheetT'));
    ui('Cancel', '#sheetF'); if (activeRace().id !== sat) throw new Error('cancel changed the race');
  });
  step('Open in Plan goes to Saturday’s plan', () => { ui('Open in Plan', '#raceDay'); if (!$('tab-plan').classList.contains('on')) throw new Error('not on Plan'); });
  step('plans change: Race it today', () => {
    ui('Race', '.tabbar'); ui('Race it today', '#raceDay');
    if (activeRace().rules.date !== todayISO()) throw new Error('not moved to today');
    if (!/GREEN FLAG/.test(txt('bigBtn')) || !__vis($('trackCard'))) throw new Error('not ready to race: ' + txt('bigBtn'));
  });
  step('GREEN FLAG works now', () => { ui('#bigBtn'); if (!live().started) throw new Error('not started'); if (txt('statusPill') !== 'ON TRACK') throw new Error(txt('statusPill')); });
});
