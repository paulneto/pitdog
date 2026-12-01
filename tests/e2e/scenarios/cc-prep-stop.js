// @window 1180,963
// On the iPad the stop brief is where the next stop is set up: tap it for the Next stop sheet.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'cc'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; }); applyView();
  adv(2.5); click('ccGo'); TAP_AT = 0; adv(20); renderCC();
  expect(/TAP TO SET UP/.test(txt('ccBrief')), 'the brief says it can be tapped: ' + txt('ccBrief').slice(0, 60));
  $('ccBrief').click();
  expect(txt('sheetT') === 'Next stop' && document.querySelectorAll('#sheetB [data-pk]').length === 3 && document.querySelectorAll('#sheetB [data-pd]').length === 2, 'tapping it opens Next stop: three stop types, the two other drivers');
  const marco = [...document.querySelectorAll('#sheetB [data-pd]')].find(b => /Marco/.test(b.textContent)); marco.click(); closeSheet(); renderCC();
  expect(/Marco/.test(txt('ccBrief')) && /set up/i.test(txt('ccBrief')), 'the brief shows it: ' + txt('ccBrief'));
});
