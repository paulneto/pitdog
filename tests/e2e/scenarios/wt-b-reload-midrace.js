// @window 500,900
// WALKTHROUGH · The phone is closed or reloads mid-race (battery, a swipe, an update): reopening carries on exactly where it was.
// The reload is rebuilt the way startup does it (read storage → loadDB → hydrate → bind → update).
// Who: any crew member whose phone went to sleep or restarted during a stop.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  go('race'); const due = () => P.stints[curIdx(P)].end - live().now;
  adv(2.5); ui('#bigBtn'); adv(due() + 0.2); ui('#bigBtn'); ui('Marco', '#nextDrv'); adv(5.2); ui('#bigBtn');
  adv(due() + 0.2); ui('#bigBtn'); adv(1.5);    // in the pits for stop 2 when the phone dies
  const before = { ev: JSON.stringify(S.events), stops: live().stops.length, inPit: live().inPit, el: live().now - live().stops[live().stops.length - 1].in };
  const reload = () => { dbSave(); DB = null; S = null; P = null; pend = { driver: null, kind: null, jugs: null, full: null }; loadDB(); if (DB) hydrate(); else S = clone(DEFAULT); bind(); update(); show(startTab()); };
  step('reopen mid-stop: it lands on the race screen', () => { reload(); if (!$('tab-race').classList.contains('on')) throw new Error('opened on ' + document.body.dataset.tab); });
  step('still in the pits, same stop, the timer kept running', () => { const lv = live(); if (!lv.inPit || lv.stops.length !== before.stops) throw new Error('state lost'); const el = lv.now - lv.stops[lv.stops.length - 1].in; if (Math.abs(el - before.el) > 0.01) throw new Error('timer ' + fmt(before.el) + ' → ' + fmt(el)); if (!/1:30/.test(txt('pitTimer'))) throw new Error('timer shows ' + txt('pitTimer')); });
  step('the race log is intact', () => { if (stable(S.events) !== stable(JSON.parse(before.ev))) throw new Error('events changed'); });
  adv(4);
  step('finish the stop after the reload', () => { ui('#bigBtn'); if (live().inPit) throw new Error('still in pit'); });
  step('the countdown to the next stop and who is next are shown', () => { if (!/\d+:\d\d/.test(txt('nextStop'))) throw new Error(txt('nextStop')); if (!/then/.test(txt('heroSub'))) throw new Error(txt('heroSub')); });
  step('reload on track: same countdown', () => { const h = txt('nextStop'); reload(); if (txt('nextStop') !== h) throw new Error(h + ' → ' + txt('nextStop')); });
  step('Marco is still recorded as having gone out at stop 1', () => { const e = S.events.find(x => x.type === 'out'); if (S.drivers[e.driver].name !== 'Marco') throw new Error('driver ' + e.driver); });
});
