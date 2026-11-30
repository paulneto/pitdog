// @window 1180,963
// @budget 20000
// DEAD-END SWEEP (iPad) · the command center and every tab (wide layout), in every situation a team is in, checked for screens that leave you stuck:
//  · placeholder drivers ("Driver A") on screen
//  · a problem message ("add at least one driver", "fix it…") with no control on the same screen to fix it
//  · GREEN FLAG offered when the race can't start (another day, nobody to drive)
//  · an empty card (a heading and nothing else)
//  · a button that does nothing (no handler on it or on the list it belongs to)
// Situations: new device (welcome) · empty team · no drivers · planned for another day · race day before the green ·
// on track · in the pits · finished · simulator.
const SWEEP_TABS = ['home', 'race', 'team', 'plan', 'lab', 'money', 'season', 'records'];
const visEls = sel => [...document.querySelectorAll(sel)].filter(e => __vis(e) && !e.closest('.tab:not(.on)'));
const screenText = () => visEls(welcomeOn() ? '#welcome, #sheetBg.on' : document.body.classList.contains('cc-on') ? (__vis($('ccDay')) ? '#ccDay, .cc-top, #sheetBg.on' : '#cc, #sheetBg.on') : 'main .tab.on, #actionBar, #sheetBg.on, .appbar').map(e => e.innerText).join('\n');
function deadButtons() {
  const out = [];
  visEls('button,[role=button]').forEach(b => {
    if (b.disabled) return;
    let n = b, ok = false;
    for (; n && n !== document.body; n = n.parentElement) { if (typeof n.onclick === 'function' || typeof n.onpointerdown === 'function' || (n === b ? Object.keys(n.dataset || {}).some(k => k !== 'help') : Object.keys(n.dataset || {}).some(k => !['help', 'k', 'tab', 'skin', 'rday'].includes(k)) && n.matches('[id]'))) { ok = true; break; } }
    if (!ok && (b.closest('.tabbar') || b.closest('#sheetF') || b.closest('details'))) ok = true;
    if (document.body.classList.contains('cc-on') && !b.closest('#cc') && !b.closest('#sheetBg')) return;   // covered by the command center   // tab bar and sheet footers wire by listener
    if (!ok) out.push((b.id ? '#' + b.id : '') + ' "' + __norm(b.innerText).slice(0, 30) + '"');
  });
  return out;
}
function emptyCards() {
  return visEls('main .tab.on .card').filter(c => {
    if (c.querySelector('input,select,textarea,svg,canvas,img,button,table')) return false;
    const h = c.querySelector('h2'); const rest = __norm(c.innerText).replace(__norm(h ? h.innerText : ''), '').trim();
    return rest.length < 2;
  }).map(c => (c.id ? '#' + c.id : '') + ' ' + __norm((c.querySelector('h2') || {}).innerText || '').slice(0, 30));
}
function checkScreen(where) {
  const t = screenText(), bad = [];
  if (/\bDriver [A-D]\b/.test(t)) bad.push('placeholder driver names on screen');
  if (/add at least one driver/i.test(t)) {
    const fix = visEls('input').some(i => /driver|name/i.test(i.placeholder || '')) || visEls('button').some(b => /^\+? ?add\b|add a driver|\+ driver/i.test(__norm(b.innerText)));
    if (!fix) bad.push('"add at least one driver" with no way to add one on this screen');
  }
  const green = visEls('#bigBtn,#ccGo').some(b => /GREEN FLAG/.test(b.innerText) && !b.disabled);
  if (green && DB && !SIM.on) { const rs = typeof raceDayState === 'function' ? raceDayState() : (!S.drivers.length ? 'nodrivers' : S.race.date && S.race.date !== todayISO() ? 'away' : 'ready'); if (rs !== 'ready') bad.push('GREEN FLAG offered while the race is “' + rs + '”'); }
  emptyCards().forEach(c => bad.push('empty card ' + c));
  deadButtons().forEach(b => bad.push('button with nothing wired: ' + b));
  bad.forEach(b => R.fails.push(where + ': ' + b)); R.checks++;
}
function sweepTabs(state) {
  SWEEP_TABS.forEach(tab => { try { closeSheet(); go(tab); update(); checkScreen(state + ' › ' + tab); } catch (e) { R.fails.push(state + ' › ' + tab + ': EXCEPTION ' + e.message); } });
  try { closeSheet(); click('menuBtn'); checkScreen(state + ' › menu'); closeSheet(); } catch (e) { R.fails.push(state + ' › menu: EXCEPTION ' + e.message); }
}
const crew = s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'glen'; };
const STATES = [
  ['new device', () => { if (!welcomeOn()) startOnboarding(); }, 'welcome'],
  ['empty team', () => { skipToHome(); }],
  ['no drivers', () => { fresh(crew); S.race.date = todayISO(); S.drivers = []; save(); dbSave(); }],
  ['planned for another day', () => { fresh(crew); S.race.date = addDaysISO(todayISO(), 5); save(); dbSave(); }],
  ['race day, before the green', () => { fresh(crew); S.race.date = todayISO(); save(); dbSave(); }],
  ['on track', () => { fresh(crew); S.race.date = todayISO(); save(); dbSave(); go('race'); adv(2.5); click('bigBtn'); TAP_AT = 0; adv(30); }],
  ['in the pits', () => { fresh(crew); S.race.date = todayISO(); save(); dbSave(); go('race'); adv(2.5); click('bigBtn'); TAP_AT = 0; adv(40); click('bigBtn'); TAP_AT = 0; adv(1); }],
  ['finished', () => { fresh(crew); S.race.date = todayISO(); save(); dbSave(); go('race'); adv(2.5); click('bigBtn'); TAP_AT = 0; adv(500); click('bigBtn'); TAP_AT = 0; }],
  ['simulator', () => { fresh(crew); startSim({ speed: 0, seed: 3 }); simStep(40); }],
];
const view = v => { store.set('pitdog_view', v); applyView(); update(); if (document.body.classList.contains('cc-on')) renderCC(); };
__run(() => {
  STATES.forEach(([name, setup, only]) => {
    try { view('auto'); setup(); } catch (e) { R.fails.push(name + ': setup failed: ' + e.message); return; }
    if (only === 'welcome') { checkScreen(name + ' › welcome'); return; }
    try { view('cc'); if (!document.body.classList.contains('cc-on')) R.fails.push(name + ': no command center at iPad size'); closeSheet(); checkScreen(name + ' › command center');
      click('ccMenu'); checkScreen(name + ' › command center menu'); closeSheet(); } catch (e) { R.fails.push(name + ' › command center: EXCEPTION ' + e.message); }
    view('phone'); sweepTabs(name + ' (wide)');
    if (SIM.on) endSim(true);
  });
  view('auto'); log(R.checks + ' screens swept');
});
