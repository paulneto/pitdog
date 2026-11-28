// @window 500,900
// WALKTHROUGH · Adjust the plan by hand: drag a stop on the timeline, tap a stint to change its driver and nudge its stop,
// split and remove stops, see rule breaks flagged, go back to Automatic; the manual plan carries into the race.
// Who: the team owner fine-tuning Saturday's stints the night before.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Dave', max: 120 }, { name: 'John', max: 120 }]; s.race.track = 'none'; s.race.date = addDaysISO(todayISO(), 1); });
  ui('Plan', '.tabbar');
  const lv = () => live(), PP = () => (P = plan(lv()));
  step('Plan shows the timeline with “drag a stop · tap a stint”', () => { if (!/drag a stop/i.test(txt('tlHead'))) throw new Error(txt('tlHead')); if (PP().manual) throw new Error('already manual'); });
  const auto0 = PP().stints.map(s => s.end), n0 = P.stints.length;
  const drag = (i, dx) => { const h = document.querySelector(`#timeline [data-stop="${i}"]`); if (!h || !h.classList.contains('grab')) throw new Error('stop ' + i + ' not draggable'); h.scrollIntoView({ block: 'center' });
    const r = h.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, ev = (t, cx) => h.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: cx, clientY: y, pointerId: 1, isPrimary: true }));
    ev('pointerdown', x); ev('pointermove', x + dx / 2); ev('pointermove', x + dx); const lbl = txt('tlLbl'); ev('pointerup', x + dx); h.dispatchEvent(new MouseEvent('click', { bubbles: true })); return lbl; };   // a browser sends a click after the release
  step('drag stop 1 earlier', () => { const lbl = drag(0, -60); if (!/Stop 1 at/.test(lbl)) throw new Error('no live label: ' + lbl); if (!(PP().manual && P.stints[0].end < auto0[0] - 3)) throw new Error('not moved: ' + P.stints[0].end + ' vs ' + auto0[0]); });
  step('the timeline says MANUAL with an Automatic button', () => { if (!/MANUAL/.test(txt('tlHead')) || !$('planAuto')) throw new Error(txt('tlHead')); });
  step('dragging past the limit stops at it and says why', () => { const lbl = drag(0, 3000); PP(); const len = P.stints[0].end - P.stints[0].start; if (len > P.capOf(P.stints[0].driver)[0] + 0.01) throw new Error('over the cap: ' + len); if (!/limit/.test(lbl)) throw new Error('no limit note: ' + lbl); });
  step('tap stint 2 to open it', () => { ui('#timeline [data-st="1"]'); if (!/^Stint 2/.test(txt('sheetT'))) throw new Error(txt('sheetT')); });
  step('pick a different driver for stint 2', () => { const want = S.drivers.find((d, k) => k !== P.stints[1].driver); ui(want.name, '#ssDrv'); if (S.drivers[PP().stints[1].driver].name !== want.name) throw new Error('driver not changed'); });
  step('nudge its stop 5 minutes later', () => { const e0 = PP().stints[1].end; ui('+5', '#ssStop'); const e1 = PP().stints[1].end; if (Math.abs(e1 - e0 - 5) > 0.2) throw new Error(e0 + ' → ' + e1); });
  step('split it into two', () => { const n = PP().stints.length; ui('Split', '#sheetF'); if (PP().stints.length !== n + 1) throw new Error('not split'); });
  step('remove that stop again', () => { const n = PP().stints.length; ui('Remove stop', '#sheetF'); if (PP().stints.length !== n - 1) throw new Error('not removed'); ui('Done', '#sheetF'); });
  step('the stint table rows open the same editor', () => { ui('#plan tr[data-st="2"]'); if (!/^Stint 3/.test(txt('sheetT'))) throw new Error(txt('sheetT')); ui('Done', '#sheetF'); });
  step('a rule break is flagged, not hidden', () => { const m = manualFromPlan(PP()); m.ends.splice(0, 1); m.drv.splice(1, 1); S.manual = m; save(); PP(); renderPlan(P, lv());
    if (!P.W.some(w => w[0] === 'bad' || /over/.test(w[1]))) throw new Error(P.W.map(w => w[1]).join(' | ')); if (!/limit|over|range|needs/i.test(txt('warnings'))) throw new Error(txt('warnings')); });
  step('Automatic goes back to the planner’s plan', () => { ui('#planAuto'); PP(); if (P.manual || S.manual || P.stints.length !== n0 || Math.abs(P.stints[0].end - auto0[0]) > 0.2) throw new Error('not reset'); });
  step('a manual plan is saved and reloads', () => { drag(0, -60); const t = PP().stints[0].end; const back = normalizeDB(JSON.parse(localStorage.getItem('pitdog_db'))); const r = back.races.find(x => x.id === DB.activeRaceId);
    if (!r.manual || Math.abs(r.manual.ends[0] - t) > 0.2) throw new Error(JSON.stringify(r.manual)); if (!raceSettings(activeRace()).manual) throw new Error('not in the synced settings'); });
  // into the race: the manual stop times are targets; after the first stop the rest still follow the manual plan
  const target2 = PP().stints[1].end;
  r_day: {
    activeRace().rules.date = todayISO(); ui('Race', '.tabbar'); adv(2.5);
    step('green flag on race day', () => { ui('#bigBtn'); if (!live().started) throw new Error('not started'); });
    adv(PP().stints[0].end - live().now + 0.2);
    step('the first stop is due at the manual time', () => { if (!/PIT IN/.test(txt('bigBtn'))) throw new Error(txt('bigBtn')); ui('#bigBtn'); adv(5.2); ui('#bigBtn'); });
    step('the next stop is still the manual target', () => { if (Math.abs(PP().stints[1].end - target2) > 0.5) throw new Error(P.stints[1].end + ' vs ' + target2); });
  }
});
