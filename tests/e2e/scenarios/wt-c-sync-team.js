// @window 500,900
// @budget 15000
// WALKTHROUGH · A team goes online and a crew member joins: owner puts the team online and sees the code and invite
// link; a crew phone joins from the welcome page with the code; the owner changes their role and makes a new code
// (the old one stops working); the crew logs an expense the owner sees; the crew stops syncing; the owner deletes the team.
// Who: the team owner on the iPad and a crew member on their phone. Google sign-in itself is simulated (SYNC.user).
// In-memory fake Supabase server and device switching, copied from sync.js.
// which take turns in this page by swapping their local state. RLS itself is tested for real in supabase/tests.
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
function park(name) { dbSave(); stopSync(); DEV[name] = localStorage.getItem('pitdog_db'); }
function become(name) { SRV.user = U[name]; SYNC.user = U[name]; SRV.subs = []; if (DEV[name]) localStorage.setItem('pitdog_db', DEV[name]); else localStorage.removeItem('pitdog_db'); DB = null; loadDB(); if (DB) hydrate(); bind(); update(); }
const wait = ms => new Promise(r => setTimeout(r, ms));

let STEPS_OK = true;
async function astep(name, fn) { if (!STEPS_OK) return; try { await fn(); R.checks++; R.log.push('✓ ' + name); } catch (e) { STEPS_OK = false; R.fails.push(name + ': ' + e.message); } }
__run(() => {});
setTimeout(async () => {
  document.getElementById('RESULT') && document.getElementById('RESULT').remove();
  try {
    let code0 = '';
    // --- owner's iPad: a local team, signed in
    fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; });
    SRV.user = U.A; SYNC.user = U.A;
    await astep('owner: Team → Team sync → Put the team online', async () => {
      ui('Team', '.tabbar'); ui('#syncCreate'); await wait(60);
      if (!teamOnline() || DB.team.role !== 'owner') throw new Error('team not online');
    });
    await astep('owner sees the join code and the invite link button', async () => {
      code0 = DB.team.joinCode; if (!code0 || !seen(code0)) throw new Error('no code on screen'); ui('#syncInvite');
    });
    park('A');
    // --- crew phone: first open, join with the code
    await astep('crew: the welcome page → "Have a join code? Join your team"', async () => {
      become('B'); startOnboarding(); if (!welcomeOn()) throw new Error('no welcome'); ui('#wJoin');
      if (!$('tab-team').classList.contains('on') || !__vis($('joinCode'))) throw new Error('no join code field on screen');
    });
    await astep('crew types the code and taps Join', async () => {
      fill('#joinCode', code0.toLowerCase()); ui('#syncJoin'); await wait(80);
      if (!teamOnline() || DB.team.role !== 'crew' || DB.team.members.length !== 2) throw new Error('not joined as crew: ' + (DB.team.role || 'none'));
    });
    park('B'); become('A'); await pull(false);
    await astep('owner: the members list shows the crew; make them pit wall', async () => {
      ui('Team', '.tabbar'); renderTeamTab(); await loadMembers(); renderSyncCard(); await wait(20);
      const sel = document.querySelector(`#syncMembers [data-role="${U.B.id}"]`); if (!sel) throw new Error('no role picker for the crew member');
      fill(`#syncMembers [data-role="${U.B.id}"]`, 'pitwall'); await wait(60);
      if (SRV.memberships.find(m => m.user_id === U.B.id).role !== 'pitwall') throw new Error('role not changed');
    });
    await astep('owner taps New code: the old code stops working', async () => {
      ui('#syncRotate'); await wait(40);
      if (DB.team.joinCode === code0 || !seen(DB.team.joinCode)) throw new Error('code not replaced on screen');
      if (SRV.team_codes.some(c => c.join_code === code0)) throw new Error('old code still valid');
    });
    park('A');
    await astep('owner: Team → Car service → Add a starter list (it syncs with the team)', async () => {
      become('A'); ui('Team', '.tabbar'); ui('Service log and what’s due'); ui('Add a starter list'); await pushAll();
      const t = SRV.teams[0]; if (!((t.doc.cars || [])[0] || {}).svc || t.doc.cars[0].svc.length !== SVC_STARTER.length) throw new Error('plan not in the team doc');
    });
    await astep('owner: Team → Your tracks → + Add: Grand Bend, 2.5 mi a lap', async () => {
      ui('‹ Team'); ui('#addTrack'); fill('Name', 'Grand Bend'); fill('Lap length', '2.5'); ui('Save', '#sheetF'); await pushAll();
      if (!((SRV.teams[0].doc.tracks || [])[0] || {}).name) throw new Error('track not in the team doc');
    });
    await astep('crew (now pit wall) adds an expense from the Team tab', async () => {
      become('B'); await pull(false); ui('Team', '.tabbar'); ui('#addExpense');
      fill('#xAmt', '45'); fill('#xCat', 'food'); fill('#xNote', 'pizza'); ui('Save', '#sheetF'); await pushAll();
      if (!SRV.ledger.some(r => r.kind === 'exp' && r.payload.note === 'pizza')) throw new Error('expense not on the server');
    });
    await astep('crew sees the plan and logs the oil change from Car service', async () => {
      ui('Team', '.tabbar'); ui('Service log and what’s due'); const it = DB.team.cars[0].svc.find(i => /oil/i.test(i.name)); if (!it) throw new Error('no plan on the crew phone'); if (!(DB.team.tracks || []).some(x => x.name === 'Grand Bend') || !seen) throw new Error('no track on the crew phone'); if (!trackOptsHTML('none').includes('Grand Bend')) throw new Error('track not in the lists');
      ui(`[data-sdone="${it.id}"]`); fill('#sWhere', 'Paddock'); ui('Save', '#sheetF'); await pushAll();
      if (!SRV.ledger.some(r => r.kind === 'svc' && r.payload.item === it.id && r.payload.where === 'Paddock')) throw new Error('service entry not on the server');
      ui('‹ Team');
    });
    await astep('crew taps Stop syncing here', async () => {
      ui('#syncLeave'); await wait(40); if (teamOnline()) throw new Error('still syncing');
      if (SRV.memberships.some(m => m.user_id === U.B.id)) throw new Error('membership not removed');
    });
    park('B'); become('A'); await pull(false);
    await astep('owner sees the crew’s expense in Team money', async () => {
      ui('Team', '.tabbar'); ui('Expenses, balances and settle up'); if (!/pizza/.test(txt('moneyList'))) throw new Error('no pizza: ' + txt('moneyList'));
    });
    await astep('owner sees the crew’s oil change in Car service', async () => {
      ui('‹ Team'); ui('Service log and what’s due'); if (!/Engine oil and filter/.test(txt('svcList')) || !/Paddock/.test(txt('svcList'))) throw new Error('no oil change: ' + txt('svcList'));
    });
    await astep('owner: Team → Edit → Delete team, typing the name', async () => {
      ui('Team', '.tabbar'); window.prompt = () => DB.team.name; ui('#teamEdit'); ui('Delete team', '#sheetF'); await wait(60);
      window.prompt = (m, d) => d;
      if (SRV.teams.length !== 0 || DB || !welcomeOn()) throw new Error('team not deleted / no welcome');
    });
  } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 400);
