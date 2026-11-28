// @window 820,1323
// WALKTHROUGH · The command center on an iPad in portrait (820×1180 viewport): green, a pit stop with every control, back out.
// Who: a pit wall that stands the iPad upright.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'auto'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  applyView(); go('race');
  const due = () => P.stints[curIdx(P)].end - live().now;
  const inView = id => { const r = $(id).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight + 1; };
  step('portrait command center at ' + innerWidth + '×' + innerHeight, () => { if (!document.body.classList.contains('cc-on') || innerHeight < innerWidth) throw new Error('no portrait cc'); });
  adv(2.5);
  step('GREEN FLAG', () => { ui('#ccGo'); if (!live().started) throw new Error('not started'); });
  adv(due() + 0.2);
  step('PIT IN', () => { ui('#ccGo'); if (!live().inPit) throw new Error('not in pit'); });
  step('timer, stop type, fuel, filled-to-full, next driver and PIT OUT all on screen', () => { ['ccPitT', 'ccKinds', 'ccJugs', 'ccFull', 'ccDrvs', 'ccGo', 'ccY', 'ccR', 'ccU'].forEach(id => { if (!inView(id)) throw new Error(id + ' off screen'); }); });
  step('a full fill, Luc out', () => { ui('#ccJugs [data-step="0.5"]'); ui('Luc', '#ccDrvs'); });
  adv(5.2);
  step('PIT OUT', () => { ui('#ccGo'); if (live().inPit) throw new Error('still in pit'); if (S.drivers[S.events.filter(x => x.type === 'out').pop().driver].name !== 'Luc') throw new Error('wrong driver'); });
  step('the next stops list shows the plan', () => { if (!/#2/.test(txt('ccStopsList'))) throw new Error(txt('ccStopsList').slice(0, 80)); });
});
