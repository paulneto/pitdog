// @window 1180,963
// WALKTHROUGH · Race day on the iPad command center (landscape, 1180×820 viewport), by taps: GREEN, a yellow, a fuel stop with
// stop type / fuel stepper / filled-to-full / next driver, Fix from the flag bar, a red flag, UNDO, the skin list, the menu,
// HOME and back to the COMMAND CENTER.
// Who: the pit-wall lead with the iPad on the wall table.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'auto'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  applyView(); go('race');
  const due = () => P.stints[curIdx(P)].end - live().now;
  step('the command center is on at ' + innerWidth + '×' + innerHeight, () => { if (!document.body.classList.contains('cc-on')) throw new Error('no command center'); });
  adv(2.5);
  step('GREEN FLAG', () => { ui('#ccGo'); if (!/GREEN/.test(txt('ccFlag'))) throw new Error(txt('ccFlag')); });
  step('YELLOW on and off', () => { ui('#ccY'); if (!/YELLOW/.test(txt('ccFlag'))) throw new Error(txt('ccFlag')); ui('#ccY'); if (/YELLOW/.test(txt('ccFlag'))) throw new Error('still yellow'); });
  adv(due() + 0.2);
  step('PIT IN', () => { ui('#ccGo'); if (!/IN PITS/.test(txt('ccState'))) throw new Error(txt('ccState')); });
  step('stop type: Fix (mechanical), then back to Fuel', () => { ui('Fix', '#ccKinds'); if ((pend.kind || 'fuel') !== 'mech') throw new Error(pend.kind); ui('Fuel', '#ccKinds'); if (pend.kind !== 'fuel') throw new Error(pend.kind); });
  step('fuel stepper − and +', () => { const j = () => +document.querySelector('#ccJugs [data-j]').dataset.j; const a = j(); ui('#ccJugs [data-step="-0.5"]'); if (j() !== a - 0.5) throw new Error(a + '→' + j()); ui('#ccJugs [data-step="0.5"]'); if (j() !== a) throw new Error('back ' + j()); });
  step('filled-to-full toggles', () => { ui('#ccFull button'); if (curFull()) throw new Error('still full'); ui('#ccFull button'); if (!curFull()) throw new Error('not full'); });
  step('next driver: Marco', () => { ui('Marco', '#ccDrvs'); if (pend.driver !== 2) throw new Error('pend.driver ' + pend.driver); });
  adv(5.2);
  step('PIT OUT', () => { ui('#ccGo'); if (!/ON TRACK/.test(txt('ccState'))) throw new Error(txt('ccState')); const e = S.events.filter(x => x.type === 'out').pop(); if (S.drivers[e.driver].name !== 'Marco') throw new Error('driver ' + e.driver); });
  step('Fix from the flag bar: no fuel was added after all', () => { ui('Fix', '#ccTopAlert'); if (!/Fix last stop/.test(txt('sheetT'))) throw new Error(txt('sheetT'));
    let g = 0; while (document.querySelector('#sheetB [data-step="-0.5"]:not([disabled])') && g++ < 40) ui('#sheetB [data-step="-0.5"]'); ui('Save', '#sheetF');
    const e = S.events.filter(x => x.type === 'out').pop(); if (e.fuel !== 0) throw new Error('fuel ' + e.fuel); });
  adv(10);
  step('RED on (confirm) and off', () => { ui('#ccR'); if (!live().red) throw new Error('no red'); ui('#ccR'); if (live().red) throw new Error('still red'); });
  step('UNDO the last entry', () => { const n = S.events.length; ui('#ccU'); if (S.events.length !== n - 1) throw new Error('undo failed'); });
  step('SKIN opens the looks; pick Sunlight', () => { ui('#ccSkin'); if (!/Look/.test(txt('sheetT'))) throw new Error(txt('sheetT')); ui('Sunlight', '#sheetB'); if (document.documentElement.dataset.skin !== 'sunlight') throw new Error(document.documentElement.dataset.skin); ui('Done', '#sheetF'); });
  step('MENU opens the menu', () => { ui('#ccMenu'); if (!/Menu/.test(txt('sheetT'))) throw new Error(txt('sheetT')); ui('Close', '#sheetF'); });
  step('HOME leaves the command center for Home', () => { ui('#ccHome'); if (document.body.classList.contains('cc-on') || !$('tab-home').classList.contains('on')) throw new Error('still on cc'); });
  step('COMMAND CENTER brings it back', () => { ui('Race', '.tabbar'); ui('#ccOpen'); if (!document.body.classList.contains('cc-on')) throw new Error('no cc'); if (!/ON TRACK/.test(txt('ccState'))) throw new Error(txt('ccState')); });
});
