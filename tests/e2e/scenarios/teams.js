// @window 500,900
// @budget 15000
// One account, several teams: a device keeps every team you're in (one in use, the others parked whole and offline),
// joining adds a team instead of replacing yours, a new device offers your teams after sign-in, and unsent entries
// wait with their team until you switch back. Same in-memory fake server as sync.js.
const SRV = { teams: [], team_codes: [], memberships: [], history: [], races: [], events: [], ledger: [], down: false, user: null, subs: [], delay: 0, dead: false };
// like Postgres jsonb: objects come back with their keys in a different order than they were written
const jsonb = v => Array.isArray(v) ? v.map(jsonb) : v && typeof v === 'object' ? Object.keys(v).sort().reverse().reduce((o, k) => (o[k] = jsonb(v[k]), o), {}) : v;
const out = r => { const o = JSON.parse(JSON.stringify(r)); ['settings', 'doc', 'payload'].forEach(k => { if (o[k]) o[k] = jsonb(o[k]); }); return o; };
const U = { A: { id: '11111111-1111-4111-8111-111111111111', email: 'paul@neto.me' }, B: { id: '22222222-2222-4222-8222-222222222222', email: 'luc@example.com' } };
const roleOf = (tid) => (SRV.memberships.find(m => m.team_id === tid && m.user_id === SRV.user.id) || {}).role;
function broadcast(table, row) { SRV.subs.forEach(s => s.table === table && s.cb({ new: out(row) })); }
function Q(table) {
  const st = { table, filters: [], op: 'select', single: false };
  const q = {
    select() { return q; }, eq(c, v) { st.filters.push([c, v]); return q; }, single() { st.single = true; return q; },
    insert(rows) { st.op = 'insert'; st.rows = [].concat(rows); return q; }, upsert(rows, o) { st.op = 'upsert'; st.rows = [].concat(rows); return q; },
    update(obj) { st.op = 'update'; st.obj = obj; return q; }, delete() { st.op = 'delete'; return q; },
    then(res, rej) { return new Promise(r => setTimeout(r, SRV.delay)).then(() => run(st)).then(res, rej); },
  };
  return q;
}
function run(st) {
  if (SRV.down) return { data: null, error: { message: 'TypeError: Failed to fetch' } };
  const T = SRV[st.table], match = r => st.filters.every(([c, v]) => r[c] === v);
  const visible = r => !SRV.dead && (st.table === 'teams' ? roleOf(r.id) : st.table === 'team_codes' ? ['owner', 'pitwall'].includes(roleOf(r.team_id)) : st.table === 'memberships' ? roleOf(r.team_id) : roleOf(r.team_id));
  if (st.op === 'select') { const d = T.filter(match).filter(visible).map(out); if (st.single && !d.length) return { data: null, error: { code: 'PGRST116', message: 'Cannot coerce the result to a single JSON object' } }; return { data: st.single ? d[0] : d, error: null }; }
  if (st.op === 'insert' || st.op === 'upsert') {
    for (const r of st.rows) {
      if (st.table === 'events' && !['owner', 'pitwall', 'crew'].includes(roleOf(r.team_id))) return { data: null, error: { message: 'new row violates row-level security policy for table "events"' } };
      if (st.table === 'ledger') { const role = roleOf(r.team_id), plan = ['owner', 'pitwall'].includes(role), tg = r.kind === 'void' && SRV.ledger.find(x => x.id === (r.payload || {}).target);
        if (!role || (r.kind === 'rule' && !plan) || (r.kind === 'void' && (!tg || (tg.created_by !== SRV.user.id && !plan)))) return { data: null, error: { message: 'new row violates row-level security policy for table "ledger"' } }; }
      if (st.table === 'races' && !['owner', 'pitwall'].includes(roleOf(r.team_id))) return { data: null, error: { message: 'new row violates row-level security policy for table "races"' } };
      if (T.some(x => x.id === r.id)) { if (st.op === 'upsert') continue; return { data: null, error: { message: 'duplicate key value' } }; }
      const row = Object.assign({ created_by: SRV.user.id }, r, st.table === 'races' ? { updated_at: new Date().toISOString() } : {}); T.push(row); broadcast(st.table, row);
    }
    return { data: null, error: null };
  }
  if (st.op === 'update') {
    T.filter(match).forEach(r => { const tid = st.table === 'teams' ? r.id : r.team_id; if (!['owner', 'pitwall'].includes(roleOf(tid))) return; Object.assign(r, st.obj); broadcast(st.table, r); });
    return { data: null, error: null };
  }
  if (st.op === 'delete') {
    const del = T.filter(match).filter(r => st.table !== 'teams' || roleOf(r.id) === 'owner').filter(r => st.table !== 'memberships' || r.role !== 'owner' || SRV.memberships.filter(m => m.team_id === r.team_id && m.role === 'owner').length > 1);
    del.forEach(r => SRV.history.push({ team_id: r.team_id, user_id: r.user_id, last_role: r.role, removed: r.user_id !== SRV.user.id }));
    SRV[st.table] = T.filter(r => !del.includes(r)); return { data: del.map(out), error: null }; }
}
window.PITDOG_SB = {
  auth: { getSession: async () => ({ data: { session: SRV.user && !SRV.dead ? { user: SRV.user } : null } }), getUser: async () => SRV.dead ? { data: { user: null }, error: { message: 'invalid JWT' } } : { data: { user: SRV.user }, error: null }, signOut: async () => {}, signInWithIdToken: async () => ({ data: { user: SRV.user }, error: null }) },
  rpc: async (fn, a) => {
    if (SRV.down) return { data: null, error: { message: 'Failed to fetch' } };
    if (fn === 'create_team') { const code = SRV.teams.length ? 'Z9XW8VUT' : 'K7QM3XPA'; const t = { id: uuid(), name: a.p_name, doc: {}, doc_updated_at: null }; SRV.teams.push(t); SRV.team_codes.push({ team_id: t.id, join_code: code }); SRV.memberships.push({ team_id: t.id, user_id: SRV.user.id, role: 'owner' }); return { data: { id: t.id, name: t.name, join_code: code }, error: null }; }
    if (fn === 'join_team') { const c = SRV.team_codes.find(x => x.join_code === a.p_code); if (!c) return { data: null, error: { message: 'no team with that code' } };
      if (!SRV.memberships.some(m => m.team_id === c.team_id && m.user_id === SRV.user.id)) { const h = SRV.history.filter(x => x.team_id === c.team_id && x.user_id === SRV.user.id).pop();
        if (h && h.removed) return { data: null, error: { message: 'removed from this team: ask the owner to add you back' } };
        SRV.memberships.push({ team_id: c.team_id, user_id: SRV.user.id, role: h ? (h.last_role === 'owner' ? 'pitwall' : h.last_role) : 'crew' }); }
      return { data: c.team_id, error: null }; }
    if (fn === 'team_members') { const r = roleOf(a.p_team); if (!r) return { data: null, error: { message: 'not a member of this team' } }; const own = r === 'owner';
      const em = id => Object.values(U).find(u => u.id === id).email, last = {}; SRV.history.filter(h => h.team_id === a.p_team).forEach(h => { last[h.user_id] = h; });
      const cur = SRV.memberships.filter(m => m.team_id === a.p_team).map(m => ({ user_id: m.user_id, name: em(m.user_id).split('@')[0], email: own || m.user_id === SRV.user.id ? em(m.user_id) : null, role: m.role, device: 'phone', removed: false, is_me: m.user_id === SRV.user.id }));
      const gone = own ? Object.values(last).filter(h => h.removed && !cur.some(c => c.user_id === h.user_id)).map(h => ({ user_id: h.user_id, name: em(h.user_id).split('@')[0], email: em(h.user_id), role: h.last_role, removed: true, is_me: false })) : [];
      return { data: cur.concat(gone), error: null }; }
    if (fn === 'rotate_join_code') { if (roleOf(a.p_team) !== 'owner') return { data: null, error: { message: 'owner only' } }; const c = SRV.team_codes.find(x => x.team_id === a.p_team); c.join_code = 'N3WC0DE9'; return { data: c.join_code, error: null }; }
    if (fn === 'set_member_role') { if (roleOf(a.p_team) !== 'owner') return { data: null, error: { message: 'owner only' } }; SRV.memberships.find(m => m.team_id === a.p_team && m.user_id === a.p_user).role = a.p_role; return { data: null, error: null }; }
    if (fn === 'allow_rejoin') { if (roleOf(a.p_team) !== 'owner') return { data: null, error: { message: 'owner only' } }; SRV.history.filter(h => h.team_id === a.p_team && h.user_id === a.p_user).forEach(h => { h.removed = false; }); return { data: null, error: null }; }
  },
  from: t => Q(t),
  channel: () => { const ch = { on(ev, f, cb) { SRV.subs.push({ table: f.table, cb }); return ch; }, subscribe() { return ch; } }; return ch; },
  removeChannel: () => { SRV.subs = []; },
};
// device switching: each device = its own localStorage DB + signed-in user
const DEV = {};
function park(name) { dbSave(); stopSync(); const snap = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("pitdog_")) snap[k] = localStorage.getItem(k); } DEV[name] = snap; }
function become(name) { SRV.user = U[name]; SYNC.user = U[name]; SRV.subs = []; [...Array(localStorage.length)].map((_, i) => localStorage.key(i)).filter(k => k && k.startsWith("pitdog_")).forEach(k => localStorage.removeItem(k)); Object.entries(DEV[name] || {}).forEach(([k, v]) => localStorage.setItem(k, v)); DB = null; loadDB(); if (DB) hydrate(); bind(); update(); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const n = () => S.events.length;

__run(() => {});
setTimeout(async () => {
  document.getElementById('RESULT') && document.getElementById('RESULT').remove();
  try {
    // --- A owns two teams on one device
    fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; }); DB.team.name = 'Alpha'; dbSave();
    SRV.user = U.A; SYNC.user = U.A; await putTeamOnline(); await wait(20);
    const alphaSid = DB.team.sid, alphaCode = DB.team.joinCode;
    moneyAdd({ k: 'exp', amt: 5000, by: DB.team.members[0].id, cat: 'fuel', date: todayISO(), split: { m: 'auto' } }); await pushAll();
    const next = () => [...document.querySelectorAll('#sheetF button')].find(b => /Next/.test(b.textContent)).click();
    await newTeam();
    expect(DB && DB.team.name === 'Alpha' && txt('sheetT') === 'Your team' && !welcomeOn(), 'New team: straight to its setup, not the welcome; Alpha stays in use until Create');
    [...document.querySelectorAll('#sheetF button')].find(b => /Cancel/.test(b.textContent)).click();
    expect(DB.team.name === 'Alpha' && !$('sheetBg').classList.contains('on') && !parkedTeams().length, 'Cancel: still Alpha, nothing parked');
    await newTeam(); $('oName').value = 'Bravo'; next(); next(); $('oPerson').value = 'Zed'; await finishOnboarding(); await wait(20);
    expect(DB.team.name === 'Bravo' && DB.team.members.map(m => m.name).join() === 'Zed' && $('tab-team').classList.contains('on'), 'Create team: Bravo in use, on its Team tab');
    await putTeamOnline(); await wait(20); const bravoSid = DB.team.sid;
    expect(DB.team.name === 'Bravo' && parkedTeams().length === 1 && parkedTeams()[0].name === 'Alpha', 'Bravo in use, Alpha parked on this device');
    await teamsSheet(); await wait(20);
    expect(/Your teams/.test(txt('sheetT')) && /Alpha/.test(txt('sheetB')) && /Bravo/.test(txt('sheetB')) && /IN USE/.test(txt('sheetB')), 'Your teams lists both, the one in use marked');
    document.querySelector('#sheetB [data-tk]').click(); await wait(30);
    expect(DB.team.name === 'Alpha' && DB.team.sid === alphaSid && moneyItems().length === 1 && parkedTeams()[0].name === 'Bravo', 'switching to Alpha brings back its races and money; Bravo is parked');
    expect(teamOnline() && SYNC.user, 'the team switched to syncs');
    park('A');
    // --- B has a local team of their own and joins Alpha with the code: it's added, not replaced
    become('B'); fresh(s => { s.drivers = [{ name: 'Bea', max: 120 }]; s.race.track = 'none'; }); DB.team.name = 'Charlie'; dbSave();
    SYNC.user = U.B; await joinTeam(alphaCode.toLowerCase()); await wait(30);
    expect(DB.team.name === 'Alpha' && DB.team.role === 'crew' && parkedTeams().some(t => t.name === 'Charlie' && !t.sid), 'B joins Alpha as crew; their own team Charlie stays on the device');
    // logs an entry with no signal, then switches away: it waits with Alpha
    SRV.down = true; adv(1); click('bigBtn'); TAP_AT = 0; await pushAll();
    const nEv = SRV.events.length;
    await switchTeam(parkedTeams().find(t => t.name === 'Charlie').key); await wait(20);
    const al = parkedTeams().find(t => t.name === 'Alpha');
    expect(DB.team.name === 'Charlie' && al && al.pending >= 1, 'switched to Charlie; Alpha shows its unsent entry (' + (al || {}).pending + ')');
    SRV.down = false; await switchTeam(al.key); await wait(60); await pushAll();
    expect(DB.team.name === 'Alpha' && SRV.events.length > nEv && pendingCount() === 0, 'back in Alpha with signal: the entry reaches the team');
    park('B');
    // --- A on a new device: sign in, and the teams online are offered
    DEV.A2 = {}; become('A2'); SRV.user = U.A; SYNC.user = U.A;
    if (!DB) startOnboarding();   /* what the app does when it opens with no team */
    expect(!DB && welcomeOn(), 'a new device starts at the welcome');
    click('wHome'); await afterSignIn(); await wait(40);
    expect(/Your teams/.test(txt('sheetT')) && /Alpha/.test(txt('sheetB')) && /Bravo/.test(txt('sheetB')) && /tap to download/.test(txt('sheetB')), 'after sign-in, your teams online are offered');
    document.querySelector(`#sheetB [data-ts="${bravoSid}"]`).click(); await wait(60);
    expect(DB.team.name === 'Bravo' && DB.team.role === 'owner' && DB.team.members.some(m => m.name === 'Zed'), 'opening Bravo downloads it whole (you’re its owner)');
    expect(!parkedTeams().length, 'the blank team from Skip wasn’t kept');
    await teamsSheet(); await wait(20); document.querySelector(`#sheetB [data-ts="${alphaSid}"]`).click(); await wait(60);
    expect(DB.team.name === 'Alpha' && parkedTeams().length === 1 && parkedTeams()[0].name === 'Bravo', 'then Alpha too: two teams on this device');
    // remove one from the device
    await teamsSheet(); await wait(10); [...document.querySelectorAll('#sheetF button')].find(b => /Remove from this device/.test(b.textContent)).click();
    document.querySelector('#sheetB [data-rm]').click();
    expect(!parkedTeams().length && SRV.teams.some(t => t.id === bravoSid), 'Remove from this device forgets Bravo here; it stays online');
    // the menu has Your teams
    closeSheet(); click('menuBtn'); expect([...document.querySelectorAll('#sheetB .mrow b')].some(b => /Your teams/.test(b.textContent)), 'Menu → Your teams'); closeSheet();
  } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 400);
