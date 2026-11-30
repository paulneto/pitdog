// @window 500,900
// The Team tab is already open when the Google session comes back in the background (app start-up, or the 30 s retry):
// the team card, the sync card header and the sync card body must all switch to "Signed in" together, and back on a
// sign-out event. (They used to stay on "Not signed in" while the menu said you were signed in.)
setTimeout(async () => {
  try {
    fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }]; });
    let cb = null, session = null;
    sbClient = () => ({ auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: f => { cb = f; return { data: {} }; }, signOut: async () => {} },
      channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, from: () => ({ select: () => ({ eq: async () => ({ data: [], error: null }) }) }), rpc: async () => ({ data: null, error: null }) });
    window.loadGIS = async () => { throw new Error('(no Google button in tests)'); };
    SYNC.user = null; SYNC.authSub = null; go('team'); renderTeamTab();
    const state = () => [txt('acctTeam'), txt('syncWho').toLowerCase(), txt('syncBody')];
    let [a, w] = state();
    expect(/Not signed in/.test(a) && w === 'not signed in', 'starts signed out: ' + a + ' / ' + w);
    session = { user: { id: 'u1', email: 'maya@example.com' } };
    await restoreSession();                                   // the session comes back while the Team tab is open
    let [a2, w2, b2] = state();
    expect(/Signed in as maya@example\.com/.test(a2), 'team card follows the restored session: ' + a2);
    expect(w2 === 'signed in', 'sync card header follows it: ' + w2);
    expect(/Signed in as/.test(b2) && !/Sign in with Google/.test(b2), 'sync card body follows it: ' + b2.slice(0, 80));
    cb && cb('SIGNED_OUT', null);                            // Supabase says the session ended
    let [a3, w3] = state();
    expect(/Not signed in/.test(a3) && w3 === 'not signed in', 'and back on a sign-out event: ' + a3 + ' / ' + w3);
    expect(!!cb, 'the app listens to auth events');
  } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 300);
