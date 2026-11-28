// @window 500,900
// WALKTHROUGH · A whole Lucky Dog day on a phone, by taps: green, a cheap stop under yellow (PIT NOW), fuel stepper and
// filled-to-full, choosing who goes out, fixing a logged stop, a driver-only stop, a red flag, UNDO of a mistaken tap,
// the race log, the checkered flag, the debrief and its notes.
// Who: the crew member holding the pit-wall phone. Every action is a tap or typing on something visible.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  go('race');
  const due = () => P.stints[curIdx(P)].end - live().now;
  const stops = () => live().stops.length;
  adv(2.5);
  step('GREEN FLAG at the start', () => { if (!/GREEN/i.test(txt('bigBtn'))) throw new Error(txt('bigBtn')); ui('#bigBtn'); if (!live().started) throw new Error('not started'); });
  step('the hero counts down to the first stop', () => { if (!/\d+:\d\d/.test(txt('nextStop'))) throw new Error('hero: ' + txt('nextStop')); });

  // ---- stop 1: a yellow 8 min before it is due → cheap stop
  adv(due() - 8);
  step('YELLOW comes out', () => { ui('#yBtn'); if (!live().yellow) throw new Error('no yellow'); });
  step('the hero says PIT NOW (cheap stop under yellow)', () => { if (!/PIT NOW/.test(txt('nextStop'))) throw new Error('hero: ' + txt('nextStop')); });
  step('PIT IN under the yellow', () => { ui('#bigBtn'); if (!live().inPit) throw new Error('not in the pits'); });
  step('the pit card shows timer, stop type, fuel and next driver', () => { ['pitTimer', 'kindChips', 'jugChips', 'fullTgl', 'nextDrv'].forEach(id => { if (!__vis($(id))) throw new Error(id + ' not visible'); }); });
  let j0;
  step('fuel stepper: + then − then + (half jugs)', () => { j0 = +document.querySelector('#jugChips [data-j]').dataset.j;
    ui('#jugChips [data-step="0.5"]'); ui('#jugChips [data-step="-0.5"]'); ui('#jugChips [data-step="0.5"]');
    const j = +document.querySelector('#jugChips [data-j]').dataset.j; if (j !== Math.min(j0 + 0.5, jugSteps(S.car).slice(-1)[0])) throw new Error('jugs ' + j0 + ' → ' + j); });
  step('filled-to-full: tap off, tap back on', () => { ui('#fullTgl button'); if (curFull()) throw new Error('still full'); ui('#fullTgl button'); if (!curFull()) throw new Error('not full'); });
  step('choose Marco to go out (not the planned driver)', () => { ui('Marco', '#nextDrv'); if (!document.querySelector('#nextDrv .sel') || !/Marco/.test(document.querySelector('#nextDrv .sel').innerText)) throw new Error('Marco not selected'); });
  adv(5.2);
  step('PIT OUT once the minimum is served', () => { if (!/PIT OUT/.test(txt('bigBtn'))) throw new Error(txt('bigBtn')); ui('#bigBtn'); if (live().inPit) throw new Error('still in pit');
    const e = S.events.filter(x => x.type === 'out').pop(); if (S.drivers[e.driver].name !== 'Marco' || !e.full || e.kind !== 'fuel') throw new Error(JSON.stringify(e)); });
  step('a "Logged" confirmation with Fix shows', () => { if (!/Logged/.test(txt('banners'))) throw new Error('banners: ' + txt('banners')); });
  let fuel0;
  step('Fix the stop: one more half jug, Save', () => { fuel0 = S.events.filter(x => x.type === 'out').pop().fuel; ui('Fix', '#banners');
    if (!/Fix last stop/.test(txt('sheetT'))) throw new Error('sheet: ' + txt('sheetT')); ui('#sheetB [data-step="0.5"]'); ui('Save', '#sheetF');
    const f = S.events.filter(x => x.type === 'out').pop().fuel; if (!(f > fuel0)) throw new Error('fuel ' + fuel0 + ' → ' + f); });
  step('YELLOW cleared', () => { ui('#yBtn'); if (live().yellow) throw new Error('still yellow'); });

  // ---- stop 2: a driver-only stop
  adv(due() + 0.2);
  step('PIT IN for stop 2', () => { ui('#bigBtn'); if (!live().inPit) throw new Error('not in pit'); });
  step('stop type: Driver (only)', () => { ui('Driver', '#kindChips'); if (__vis($('fuelBox'))) throw new Error('fuel box still shown for a driver-only stop'); });
  step('Paul goes out', () => { ui('Paul', '#nextDrv'); });
  adv(minFor('driver') + 0.2);
  step('PIT OUT', () => { ui('#bigBtn'); const e = S.events.filter(x => x.type === 'out').pop(); if (e.kind !== 'driver' || e.fuel) throw new Error(JSON.stringify(e)); });

  // ---- red flag
  adv(15);
  step('RED flag (confirms first)', () => { let asked = false; const c = window.confirm; window.confirm = () => (asked = true); ui('#rBtn'); window.confirm = c; if (!asked || !live().red) throw new Error('red not logged (asked=' + asked + ')'); });
  step('RED cleared', () => { ui('#rBtn'); if (live().red) throw new Error('still red'); });

  // ---- a mistaken PIT IN, undone
  adv(5);
  step('a mistaken PIT IN …', () => { ui('#bigBtn'); if (!live().inPit) throw new Error('not in pit'); });
  step('… UNDO takes it back', () => { const n = S.events.length; ui('#undoBtn'); if (S.events.length !== n - 1 || live().inPit) throw new Error('undo failed'); });

  // ---- the race log
  step('open the race log from the race screen', () => { ui('#openLog'); if (!$('tab-log').classList.contains('on')) throw new Error('no log'); });
  step('the log lists the stops and flags', () => { const L = txt('logList'); ['Green flag', 'Pit in', 'Fuel stop', 'Driver stop', 'Red flag', 'Full course yellow'].forEach(w => { if (!L.includes(w)) throw new Error('missing "' + w + '": ' + L.slice(0, 200)); }); });
  step('back to the race', () => { ui('‹ Race'); if (!$('tab-race').classList.contains('on')) throw new Error('not back'); });

  // ---- remaining stops by the plan, to the flag
  let guard = 0;
  while (!live().finished && guard++ < 12) { const t = due(); if (t > 0) adv(Math.min(t + 0.2, 7 * 60)); if (live().finished) break; if (!live().inPit) { ui('#bigBtn'); adv(5.2); ui('#bigBtn'); } }
  adv(30);
  step('at the flag the big button offers the debrief', () => { if (!live().finished || !/debrief/i.test(txt('bigBtn'))) throw new Error(txt('bigBtn')); ui('#bigBtn'); if (!$('tab-debrief').classList.contains('on')) throw new Error('no debrief'); });
  step('the debrief has the stops table and plan vs actual', () => { const D = txt('debriefBody'); if (!/Plan at the green vs what happened/i.test(D) || !document.querySelector('[data-help="debrief_stops"] table')) throw new Error(D.slice(0, 200)); });
  step('type notes; they are saved with the race', () => { fill('#dbNotes', 'Marco great in traffic'); if (DB.races.find(r => r.status === 'done').notes !== 'Marco great in traffic') throw new Error('notes not saved'); });
});
