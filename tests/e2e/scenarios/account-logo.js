// @window 500,900
// It's always clear whether you're signed in: the Team tab, the sync card and the top of the menu all say so, and
// "Sign in" takes you to the Google button. The PitDog logo goes Home (phone layout).
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }]; });
  SYNC.user = null; go('team'); renderTeamTab();
  step('signed out: the Team tab and the sync card say so', () => {
    if (!/Not signed in/.test(txt('acctTeam'))) throw new Error('team card: ' + txt('acctTeam'));
    if (txt('syncWho').toLowerCase() !== 'not signed in') throw new Error('sync card: ' + txt('syncWho'));
  });
  step('signed out: the menu says so, and Sign in goes to the Google button', () => {
    go('home'); click('menuBtn');
    if (!/Not signed in/.test(txt('sheetB'))) throw new Error('menu: ' + txt('sheetB').slice(0, 80));
    ui('Sign in', '#sheetB');
    if (!$('tab-team').classList.contains('on') || !$('gbtn')) throw new Error('not at the sign-in card');
  });
  step('signed in: every place shows the account', () => {
    SYNC.user = { id: 'u1', email: 'maya@example.com' }; renderTeamTab();
    if (!/Signed in as maya@example\.com/.test(txt('acctTeam'))) throw new Error('team card: ' + txt('acctTeam'));
    if (txt('syncWho').toLowerCase() !== 'signed in') throw new Error('sync card: ' + txt('syncWho'));
    click('menuBtn'); if (!/Signed in as maya@example\.com/.test(txt('sheetB'))) throw new Error('menu: ' + txt('sheetB').slice(0, 80)); closeSheet();
  });
  step('signing out updates it straight away', () => { signOut(); go('team'); if (!/Not signed in/.test(txt('acctTeam')) || txt('syncWho').toLowerCase() !== 'not signed in') throw new Error(txt('acctTeam') + ' / ' + txt('syncWho')); });
  step('the logo goes Home', () => { go('plan'); ui('#logoHome'); if (!$('tab-home').classList.contains('on')) throw new Error('on ' + document.body.dataset.tab); });
});
