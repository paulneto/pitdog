// @window 844,533
// WALKTHROUGH · A phone on its side (about 844×390, an iPhone in landscape): on track and in a pit stop, by taps. What the crew
// needs at a glance is on screen without scrolling: the countdown, the big button, YELLOW / RED / UNDO; in the pits the timer,
// the fuel stepper and the next driver. The stop type is one scroll away.
// Who: a crew member who propped the phone sideways on the pit cart.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'auto'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  applyView(); go('race');
  const bar = () => document.querySelector('.tabbar').getBoundingClientRect().top;
  const inView = id => { const r = $(id).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= bar() + 1 && r.left >= 0 && r.right <= innerWidth + 1; };
  const due = () => P.stints[curIdx(P)].end - live().now;
  step('landscape phone layout (no command center) at ' + innerWidth + '×' + innerHeight, () => { if (document.body.classList.contains('cc-on') || !document.body.classList.contains('land')) throw new Error('layout: ' + document.body.className); });
  adv(2.5);
  step('GREEN FLAG', () => { ui('#bigBtn'); if (!live().started) throw new Error('not started'); });
  step('on track: countdown, big button, YELLOW, RED, UNDO all on screen', () => { window.scrollTo(0, 0); ['nextStop', 'bigBtn', 'yBtn', 'rBtn', 'undoBtn'].forEach(id => { if (!inView(id)) throw new Error(id + ' off screen'); }); });
  adv(due() + 0.2);
  step('PIT IN', () => { ui('#bigBtn'); if (!live().inPit) throw new Error('not in pit'); });
  step('in the pits: timer, fuel stepper, next driver and PIT OUT on screen', () => { window.scrollTo(0, 0); ['pitTimer', 'jugChips', 'nextDrv', 'bigBtn'].forEach(id => { if (!inView(id)) throw new Error(id + ' off screen (bar at ' + Math.round(bar()) + ')'); }); });
  step('add half a jug and pick Luc', () => { ui('#jugChips [data-step="0.5"]'); ui('Luc', '#nextDrv'); if (pend.driver !== 1) throw new Error('pend.driver ' + pend.driver); });
  step('stop type is reachable (scroll) and tappable', () => { ui('Driver', '#kindChips'); if (pend.kind !== 'driver') throw new Error(pend.kind); ui('Fuel', '#kindChips'); });
  adv(5.2);
  step('PIT OUT, still on screen after scrolling', () => { if (!inView('bigBtn')) throw new Error('big button off screen'); ui('#bigBtn'); if (live().inPit) throw new Error('still in pit'); });
  step('Home and back use the full width', () => { ui('Home', '.tabbar'); if (getComputedStyle($('actionBar')).display !== 'none') throw new Error('action bar on Home'); ui('Race', '.tabbar'); if (!inView('bigBtn')) throw new Error('no big button'); });
});
