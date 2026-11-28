// @window 500,900
// WALKTHROUGH · New device → RACE NOW → a whole short race by taps → debrief.
// Who: a crew chief opening PitDog for the first time at the track. Every step is a tap on something visible.
__run(() => {
  step('the welcome page offers RACE NOW', () => { if (!welcomeOn()) throw new Error('no welcome'); ui('#wNow'); });
  step('add two drivers by name', () => { fill('#nName', 'Paul'); ui('#nAdd'); fill('#nName', 'Luc'); ui('#nAdd'); if (!seen('Luc')) throw new Error('Luc not listed'); });
  step('pick a 2-hour race', () => { ui('2', '#nHours'); });
  step('start it', () => { ui('RACE NOW', '#sheetF'); if (!DB || $('sheetBg').classList.contains('on')) throw new Error('still on the sheet: ' + txt('sheetT')); });
  step('the race screen is up with GREEN FLAG', () => { if (!$('tab-race').classList.contains('on')) throw new Error('not on race'); if (!/GREEN/i.test(txt('bigBtn'))) throw new Error('big button: ' + txt('bigBtn')); });
  adv(2.5);
  step('tap GREEN FLAG at the start', () => { ui('#bigBtn'); if (!live().started) throw new Error('not started'); });
  adv(20);
  step('yellow comes out and goes in', () => { ui('#yBtn'); adv(3); ui('#yBtn'); });
  const due = () => P.stints[curIdx(P)].end - live().now;
  adv(due() + 0.2);
  step('PIT IN when the car comes in', () => { if (!/PIT IN/i.test(txt('bigBtn'))) throw new Error(txt('bigBtn')); ui('#bigBtn'); if (!live().inPit) throw new Error('not in pit'); });
  step('the pit card shows the timer, fuel stepper and next driver', () => { ['pitTimer', 'jugChips', 'nextDrv'].forEach(id => { if (!__vis($(id))) throw new Error(id + ' hidden'); }); });
  adv(5.2);
  step('PIT OUT after the minimum', () => { ui('#bigBtn'); if (live().inPit) throw new Error('still in pit'); if (!seen('Logged')) log('(no Logged confirmation text found)'); });
  adv(200);
  step('at the flag the big button offers the debrief', () => { if (!/debrief/i.test(txt('bigBtn'))) throw new Error(txt('bigBtn')); ui('#bigBtn'); });
  step('the debrief opens', () => { if (!$('tab-debrief').classList.contains('on')) throw new Error('no debrief'); if (!seen('Pit stops') && !seen('stops')) throw new Error('debrief empty'); });
  step('Home shows the last race', () => { ui('Home', '.tabbar'); if (!/Last race/i.test(txt('homeBody'))) throw new Error(txt('homeBody').slice(0, 120)); });
});
