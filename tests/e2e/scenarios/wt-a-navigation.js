// @window 500,900
// WALKTHROUGH · Where things live: every race is on Season (a tab of its own), Plan is one race with ‹ Season to get back,
// Race day is today, Team is people, cars, money and settings (no race list). The iPad command center's PLAN opens the plan.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'glen'; s.race.name = 'Watkins Sat'; s.race.date = todayISO(); });
  const r = activeRace(); dbSave();
  step('the tab bar reads Home · Season · Plan · Race day · Team', () => { const t = [...document.querySelectorAll('.tabbar button')].map(b => __norm(b.innerText)).join(' · '); if (t !== 'home · season · plan · race day · team') throw new Error(t); });
  step('Season: every race, with + New race up top', () => { ui('Season', '.tabbar'); if (!/Watkins Sat/.test(txt('seasonBody')) || !/New race/.test(txt('seasonAdd'))) throw new Error(txt('seasonBody').slice(0, 120)); if (document.querySelector('#tab-season [data-back]')) throw new Error('Season still has a back button'); });
  step('Plan this race → the plan, with ‹ Season', () => { ui(`[data-spl="${r.id}"]`); if (!$('tab-plan').classList.contains('on') || !__vis($('pcSeason'))) throw new Error('no ‹ Season on Plan'); });
  step('‹ Season goes back to every race', () => { ui('#pcSeason'); if (!$('tab-season').classList.contains('on')) throw new Error('not on Season'); });
  step('the Season tab stays lit on the debrief of a finished race', () => { show('debrief'); if (!document.querySelector('.tabbar [data-tab="season"]').classList.contains('on')) throw new Error('season not lit'); });
  step('Team: people, cars, money and settings, no race list', () => { ui('Team', '.tabbar'); const h = [...document.querySelectorAll('#tab-team .card > h2')].map(e => __norm(e.innerText)); if (h.some(x => /^season/.test(x))) throw new Error(h.join(' | ')); if (!h.some(x => /^people/.test(x)) || !h.some(x => /^team money/.test(x))) throw new Error(h.join(' | ')); });
  step('Race day is today’s race', () => { ui('Race day', '.tabbar'); if (!$('tab-race').classList.contains('on') || !/GREEN FLAG/.test(txt('bigBtn'))) throw new Error(txt('bigBtn')); });
  step('the command center’s PLAN button opens the plan', () => { if (txt('ccSetup') !== 'PLAN') throw new Error(txt('ccSetup')); $('ccSetup').onclick(); if (!$('tab-plan').classList.contains('on')) throw new Error('not on Plan'); });
});
