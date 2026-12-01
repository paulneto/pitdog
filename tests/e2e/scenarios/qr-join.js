// @window 500,900
// @budget 15000
// QR codes to join on another device: the team code (?join=CODE) and the race code (&race=<id>). A second phone scans the
// race code: it joins the team and lands on that race. A phone already on the team opens it with no signal. A team that
// is not online can only hand over a copy of the plan, and the sheet says the copy does not sync.
// (The fake Supabase server below is the one from sync.js.)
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
// each device has its own storage: the team in use plus any parked teams (pitdog_team_*)
function park(name) { dbSave(); stopSync(); const snap = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('pitdog_')) snap[k] = localStorage.getItem(k); } DEV[name] = snap; }
function become(name) { SRV.user = U[name]; SYNC.user = U[name]; SRV.subs = []; [...Array(localStorage.length)].map((_, i) => localStorage.key(i)).filter(k => k && k.startsWith('pitdog_')).forEach(k => localStorage.removeItem(k)); Object.entries(DEV[name] || {}).forEach(([k, v]) => localStorage.setItem(k, v)); DB = null; loadDB(); if (DB) hydrate(); bind(); update(); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const n = () => S.events.length;

const qrOf = () => { const q = document.querySelector('#sheetB svg.qr'); return q ? q.dataset.qr : null; };
__run(() => {});
setTimeout(async () => {
  document.getElementById('RESULT') && document.getElementById('RESULT').remove();
  try {
    // --- a local team: the race code is a copy of the plan, and the sheet says so
    fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.name = 'Saturday 8 h'; });
    menuSheet(); ui('Join on another device', '#sheetB');
    expect(/Join on another device/.test(txt('sheetT')) && /#/.test(qrOf() || '') && /doesn’t sync/.test(txt('sheetB')), 'not online: the race QR is a copy of the plan, and it says the copy doesn’t sync');
    expect(document.querySelector('#sheetB svg.qr path').getAttribute('d').length > 500, 'the QR is drawn');
    ui('The team', '#sheetB');
    expect(!qrOf() && /Put the team online/.test(txt('sheetB') + txt('sheetF')), 'not online: no team code yet, and a way to put the team online');
    closeSheet();

    // --- online: the owner shows the team code and the race code
    SRV.user = U.A; SYNC.user = U.A; await putTeamOnline(); await wait(40);
    const r = activeRace();
    expect(r.sid && teamOnline(), 'team online, race has a server id');
    show('team'); renderTeamTab();
    expect(/\?join=K7QM3XPA$/.test(($('syncQR').querySelector('svg.qr') || {dataset:{}}).dataset.qr || ''), 'Team sync shows the join code as a QR');
    go('plan'); ui('#pcShare');
    expect(qrOf() === location.origin + location.pathname + '?join=K7QM3XPA&race=' + r.sid, 'Plan → Share: the race QR joins the team and opens this race: ' + qrOf());
    ui('The team', '#sheetB');
    expect(/\?join=K7QM3XPA$/.test(qrOf()) && /K7QM3XPA/.test(txt('sheetB')), 'the team tab of the sheet: the join code');
    closeSheet();
    go('race'); ui('#crewQR');
    expect(/race=/.test(qrOf() || ''), 'Race day → Crew today → QR opens the race code');
    closeSheet();
    // a second race, so landing on the right one means something
    dbSave(); const r2 = newRaceObj({ series: r.series, rules: Object.assign(clone(r.rules), { name: 'Sunday 4 h', date: addDaysISO(todayISO(), 1) }), carId: r.carId, drivers: clone(r.drivers) });
    DB.races.push(r2); r2.sid = uuid(); r2.isNew = true; dbSave(); await pushAll(); await wait(30);
    park('A');

    // --- B, a fresh phone, scans Saturday's race code and signs in
    become('B'); SYNC.joinCode = 'K7QM3XPA'; SYNC.joinRace = r.sid;
    await afterSignIn(); await wait(40);
    expect(teamOnline() && DB.team.role === 'crew', 'the phone joins the team as crew');
    expect(activeRace() && activeRace().sid === r.sid && document.body.dataset.tab === 'race', 'and lands on Saturday’s race, on Race day: ' + (activeRace() || {}).rules?.name);
    expect(!SYNC.joinRace && !SYNC.joinCode, 'the scanned codes are used once');
    // crew can show the race code (for a phone already on the team) but not the team code
    qrSheet('race'); expect(/race=/.test(qrOf() || '') && !/join=/.test(qrOf() || ''), 'crew: the race QR has no join code: ' + qrOf());
    ui('The team', '#sheetB'); expect(!qrOf() && /owner or pit wall/.test(txt('sheetB')), 'crew: no team code, ask the owner or pit wall');
    closeSheet();

    // --- B again, no signal, already on the team: scanning Sunday's race code opens it straight away
    dbSave(); DB.activeRaceId = DB.races.find(x => x.sid === r.sid).id; reloadActive();
    SRV.down = true; const ok = openRaceSid(r2.sid);
    expect(ok && activeRace().sid === r2.sid && /Sunday/.test(activeRace().rules.name), 'no signal: a race already on this phone opens from its code');
    SRV.down = false;
    expect(!openRaceSid('00000000-0000-4000-8000-000000000000'), 'a race that isn’t here yet: says so, nothing changes');
  } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 400);
