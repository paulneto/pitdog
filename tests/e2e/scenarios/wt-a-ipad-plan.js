// @window 1180,963
// WALKTHROUGH · iPad in landscape (1180×820): the command center opens; go Home, plan on the wide layout, back to the wall.
// Who: the pit-wall iPad the night before, set up on the table.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'auto'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'glen'; s.race.date = addDaysISO(todayISO(), 1); });
  applyView(); go('race');
  const noSideScroll = () => { if (document.scrollingElement.scrollWidth > innerWidth + 1) throw new Error('page scrolls sideways: ' + document.scrollingElement.scrollWidth + ' > ' + innerWidth); };
  step('viewport is an iPad in landscape', () => { if (innerWidth !== 1180 || Math.abs(innerHeight - 820) > 2) throw new Error(innerWidth + 'x' + innerHeight); });
  step('the command center is up on the race screen', () => { if (!document.body.classList.contains('cc-on')) throw new Error('no command center'); });
  step('HOME leaves the command center for Home', () => { ui('#ccHome'); if (document.body.classList.contains('cc-on') || !$('tab-home').classList.contains('on')) throw new Error('not on Home'); });
  step('Home cards sit side by side', () => { const lefts = new Set([...document.querySelectorAll('#homeBody>.card')].map(e => Math.round(e.getBoundingClientRect().left))); if (lefts.size < 2) throw new Error('one column'); noSideScroll(); });
  step('Plan: six headline numbers in one row, timeline full width', () => {
    ui('Plan', '.tabbar');
    const k = [...document.querySelectorAll('#kpis>*')]; if (new Set(k.map(e => Math.round(e.getBoundingClientRect().top))).size !== 1) throw new Error('kpis wrap');
    if (document.querySelector('#tab-plan .card').getBoundingClientRect().width < 1000) throw new Error('timeline narrow');
    noSideScroll();
  });
  step('change a rule and the timeline follows', () => { const n = P.stints.length; ui('#raceRulesDet summary'); fill('#maxStint', '75'); if (!(P.stints.length > n)) throw new Error(`${n} → ${P.stints.length} stints`); });
  step('Team tab: three columns, nothing cut off', () => { ui('Team', '.tabbar'); const lefts = new Set([...document.querySelectorAll('#tab-team>.card')].map(e => Math.round(e.getBoundingClientRect().left))); if (lefts.size < 3) throw new Error(lefts.size + ' columns'); noSideScroll(); });
  step('back to the command center from the top bar', () => { ui('Race', '.tabbar'); if (!document.body.classList.contains('cc-on')) { ui('#ccOpen'); } if (!document.body.classList.contains('cc-on')) throw new Error('no command center'); });
});
