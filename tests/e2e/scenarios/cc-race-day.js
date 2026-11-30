// @window 1180,963
// The iPad command center shows the same race-day card: no race today (RACE NOW, the next planned race), or who's
// driving (add a driver there); never GREEN FLAG for those.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'cc'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }]; }); S.race.date = addDaysISO(todayISO(), 3); save(); dbSave(); applyView(); update(); renderCC();
  expect(document.body.classList.contains('cc-on') && __vis($('ccDay')) && /No race today/.test(txt('ccDay')) && /RACE NOW/.test(txt('ccDay')), 'another day: the card over the command center');
  expect(!/GREEN FLAG/.test(txt('ccGo')), 'no GREEN FLAG on the command center: ' + txt('ccGo'));
  click('cdGo'); expect(txt('sheetT') === 'Race now', 'its RACE NOW opens Race now'); closeSheet();
  activeRace().rules.date = todayISO(); S.race.date = todayISO(); S.drivers = []; save(); dbSave(); update(); renderCC();
  expect(__vis($('ccDay')) && /Who’s driving/.test(txt('ccDay')) && $('cdName'), 'no drivers: who’s driving, with a name box');
  expect(!/Driver [A-D]/.test(document.getElementById('ccDay').innerText), 'no placeholder drivers');
  $('cdName').value = 'Maya'; click('cdBtn'); renderCC();
  expect(!__vis($('ccDay')) && /GREEN FLAG/.test(txt('ccGo')) && /Maya/.test(txt('ccRoster')), 'after adding a driver: the panels and GREEN FLAG');
});
