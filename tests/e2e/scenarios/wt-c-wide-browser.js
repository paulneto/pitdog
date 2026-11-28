// @window 1440,1043
// WALKTHROUGH · A laptop browser (1440×900 inside the window): Home → Team → Team money → Plan → back to Home.
// On each screen the cards sit in aligned rows (cards side by side share the same top and height) and every button
// in view can be tapped (nothing covers it).
// Who: the team owner planning the season at a desk.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'phone'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Dave', max: 120 }, { name: 'John', max: 120 }, { name: 'Adam', max: 120 }]; s.race.track = 'none'; s.race.date = addDaysISO(todayISO(), 2); });
  applyView();
  const [P_, D_] = DB.team.members.map(m => m.id);
  moneyAdd({ k: 'exp', amt: 65000, by: P_, cat: 'entry', note: 'entry', date: todayISO(), split: { m: 'auto' } });
  moneyAdd({ k: 'exp', amt: 18000, by: D_, cat: 'fuel', note: 'gas', date: todayISO(), split: { m: 'auto' } });
  const bar = () => document.querySelector('.tabbar').getBoundingClientRect().top;
  // cards in a row: same top and same height; at least two cards share a row (a card spanning two rows, like Look, is left out)
  const rows = sel => { const cs = [...document.querySelectorAll(sel)].filter(__vis).filter(e => !/span/.test(getComputedStyle(e).gridRowStart + getComputedStyle(e).gridRowEnd)).map(e => e.getBoundingClientRect()).filter(r => r.width < innerWidth * 0.9);
    const by = {}; cs.forEach(r => { const k = Math.round(r.top); (by[k] = by[k] || []).push(r); }); return Object.values(by); };
  const aligned = (sel, name) => { const rs = rows(sel); if (!rs.some(r => r.length >= 2)) throw new Error(name + ': no two cards side by side');
    const bad = rs.filter(r => r.length > 1 && new Set(r.map(x => Math.round(x.height))).size > 1); if (bad.length) throw new Error(name + ': cards in a row have different heights: ' + bad.map(r => r.map(x => Math.round(x.left) + '@' + Math.round(x.height)).join('/')).join(' ; '));
    const tops = [...document.querySelectorAll(sel)].filter(__vis).map(e => Math.round(e.getBoundingClientRect().top));
    const near = tops.filter((t, i) => tops.some((u, j) => j !== i && Math.abs(t - u) > 0 && Math.abs(t - u) < 12)); if (near.length) throw new Error(name + ': card tops off by a few px: ' + near.join(','));
  };
  const uncovered = name => { const b = bar(); const bad = [...document.querySelectorAll('main button')].filter(__vis).filter(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= b - 2; })
      .filter(e => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && !(h === e || e.contains(h) || h.contains(e)); });
    if (bad.length) throw new Error(name + ': covered: ' + bad.map(e => e.id || e.innerText.trim().slice(0, 20)).join(', ')); };
  step('Home: cards in aligned rows, nothing covered', () => { ui('Home', '.tabbar'); aligned('#homeBody>.card', 'Home'); uncovered('Home'); });
  step('Team: aligned rows, team name across the top', () => { ui('Team', '.tabbar'); aligned('#tab-team>.card', 'Team'); uncovered('Team');
    const h = document.querySelector('#tab-team>.card').getBoundingClientRect(); if (h.width < 1000) throw new Error('team header not full width: ' + Math.round(h.width)); });
  step('Team money: aligned rows', () => { ui('Expenses, balances and settle up'); aligned('#moneyBody>.card', 'Money'); uncovered('Money'); });
  step('back to Team, then Plan: headline numbers in one row, the timeline across the page', () => {
    ui('‹ Team'); ui('Plan', '.tabbar'); const k = [...document.querySelectorAll('#kpis>*')].map(e => Math.round(e.getBoundingClientRect().top));
    if (new Set(k).size !== 1) throw new Error('KPIs on ' + new Set(k).size + ' rows'); uncovered('Plan');
    const tl = document.querySelector('#tab-plan>.card').getBoundingClientRect(); if (tl.width < 1000) throw new Error('timeline width ' + Math.round(tl.width));
  });
  step('back to Home', () => { ui('Home', '.tabbar'); if (!$('tab-home').classList.contains('on')) throw new Error('not home'); });
});
