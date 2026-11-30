// @window 500,900
// Sign out from the ☰ menu: only when signed in, this device only, the local team stays; the welcome lists every
// series and its sample race screen uses litres (the app's default).
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }]; });
  const rows = () => [...document.querySelectorAll('#sheetB .mrow b')].map(b => b.textContent);
  step('signed out: no Sign out in the menu', () => { SYNC.user = null; click('menuBtn'); if (rows().includes('Sign out')) throw new Error('Sign out shown while signed out'); closeSheet(); });
  step('signed in: Sign out in the menu, naming the account and this device', () => {
    SYNC.user = { id: 'u1', email: 'maya@example.com' }; click('menuBtn');
    if (!rows().includes('Sign out')) throw new Error('no Sign out row: ' + rows().join(', '));
    const row = [...document.querySelectorAll('#sheetB .mrow')].find(r => /Sign out/.test(r.textContent));
    if (!/maya@example\.com/.test(row.textContent) || !/this device only/.test(row.textContent)) throw new Error('row text: ' + row.textContent);
    if (row.classList.contains('dng')) throw new Error('Sign out should not look like a danger action');
  });
  step('tap it: signed out', () => { ui('Sign out'); if (SYNC.user) throw new Error('still signed in'); });
  expect(DB && DB.team.members.length === 2, 'the local team is untouched');
  // the welcome page
  startOnboarding();
  const w = document.getElementById('welcome');
  expect(w && w.classList.contains('on'), 'welcome shown');
  expect(/Enduro Elite/.test(w.querySelector('.wl-series').innerText), 'the welcome lists Enduro Elite');
  expect(!/\bgal\b/.test(w.querySelector('.wl-show').innerText) && /\d L\b/.test(w.querySelector('.wl-show').innerText), 'the sample race screen uses litres: ' + w.querySelector('.wl-show').innerText.slice(0, 80));
});
