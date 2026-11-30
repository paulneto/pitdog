// Injected into a copy of app/index.html for each scenario. Gives a fake, controllable clock
// (race day starts at 09:58 local), auto-confirm dialogs, helpers and a result block.
const __d0 = new Date(); __d0.setHours(9, 58, 0, 0);
const BASE = __d0.getTime(); let OFF = 0; Date.now = () => BASE + OFF;
window.confirm = () => true; window.alert = () => {}; window.prompt = (m, d) => d;
const adv = m => { OFF += m * 60000; update(); };                 // advance race time by m minutes
const click = id => document.getElementById(id).click();
const tap = sel => document.querySelector(sel).click();
const txt = id => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim();
const R = { fails: [], log: [], checks: 0 };
window.addEventListener('error', e => R.fails.push('UNCAUGHT ' + e.message));   // errors inside click handlers don't reach the caller
const expect = (cond, msg) => { R.checks++; if (!cond) R.fails.push(msg); };
const log = m => R.log.push(m);
// the logic tests were written for a car in US gallons; the app's own default is litres (checked in units.js)
const GAL_CAR = { unit: 'gal', cap: 16.4, burn: 0.38, fillRate: 4, jug: 5 };
function fresh(patch) { const s = JSON.parse(JSON.stringify(DEFAULT)); Object.assign(s.car, GAL_CAR); if (patch) patch(s); adoptS(s, 'Test team'); TAP_AT = 0; }   // new team: forget the double-tap guard   // new local team with one race
window.__run = fn => setTimeout(() => {
  try { fn(); } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 300);
// ---- walkthroughs: drive the app the way a person does ----
// ui('Race now') taps the visible control whose text matches (exact first, then contains), ui('#id') a selector.
// The target has to be really tappable: on screen after scrolling, visible, enabled and not covered by anything else.
// A miss fails the walkthrough with what WAS on screen, so a dead end (a step with no way forward) shows up as a failure.
const __vis = e => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; } return true; };
const __norm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
const __CTRL = 'button,a[href],[role=button],.lrow,[data-prep],[data-eid],[data-pid],[data-rid],[data-mid],[data-cid],select,input,label,.chipbtn';
function __find(target, scope) {
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return null;
  if (/^[#.\[]/.test(target)) { const e = root.querySelector(target); return __vis(e) ? e : null; }
  const t = __norm(target), all = [...root.querySelectorAll(__CTRL)].filter(__vis);
  // top layer first: an open sheet or the welcome page hides what's under it
  const layer = ['#sheetBg.on', '#welcome.on', '#pitBoardFS.on'].map(s => document.querySelector(s)).find(Boolean);
  const pool = layer && !scope ? all.filter(e => layer.contains(e)) : all;
  return pool.find(e => __norm(e.innerText || e.value) === t) || pool.find(e => __norm(e.innerText || e.value).startsWith(t)) || pool.find(e => __norm(e.innerText || e.value).includes(t)) || null;
}
const onScreen = () => { const layer = ['#sheetBg.on', '#welcome.on', '#pitBoardFS.on'].map(s => document.querySelector(s)).find(Boolean); return [...(layer || document).querySelectorAll('button,[role=button]')].filter(__vis).map(e => __norm(e.innerText)).filter(Boolean).slice(0, 25).join(' | '); };
function ui(target, scope) {
  const e = __find(target, scope);
  if (!e) throw new Error(`no visible "${target}" to tap. On screen: ${onScreen()}`);
  e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect();
  const hit = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, r.top + r.height / 2));
  if (hit && !(hit === e || e.contains(hit) || hit.contains(e))) throw new Error(`"${target}" is covered by ${hit.id || hit.className || hit.tagName}`);
  if (e.disabled) throw new Error(`"${target}" is disabled`);
  e.click(); TAP_AT = 0; return e;
}
// type into a field found by its label text (or a selector), firing the events the app listens for
function fill(target, value) {
  let e = /^[#.\[]/.test(target) ? document.querySelector(target) : null;
  if (!e) { const lab = [...document.querySelectorAll('label.f')].filter(__vis).find(l => __norm(l.innerText).startsWith(__norm(target))); e = lab && lab.querySelector('input,select,textarea'); }
  if (!e || !__vis(e)) throw new Error(`no visible field "${target}"`);
  e.value = value; ['input', 'change'].forEach(t => e.dispatchEvent(new Event(t, { bubbles: true }))); return e;
}
const seen = text => __norm(document.body.innerText).includes(__norm(text));
const step = (name, fn) => { try { fn(); R.checks++; R.log.push('✓ ' + name); } catch (e) { R.fails.push(name + ': ' + e.message); throw e; } };
