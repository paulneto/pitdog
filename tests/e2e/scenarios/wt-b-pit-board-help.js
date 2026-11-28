// @window 500,900
// WALKTHROUGH · The pit board (a giant message for the driver), help mode, and the menu during a race: sound alerts on/off and
// ending the race early.
// Who: a crew member at the wall who needs to signal the driver, a new crew member learning the screen, and the race lead
// when the organisers end the race early.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  go('race'); adv(2.5); ui('#bigBtn'); adv(30);
  // ---- pit board
  step('PIT BOARD opens the message list', () => { ui('#pbOpen'); if (!/Pit board/.test(txt('sheetT'))) throw new Error(txt('sheetT')); if (!/BOX \+\d+/.test(txt('sheetB'))) throw new Error('no BOX +N suggestion: ' + txt('sheetB').slice(0, 120)); });
  step('tap STAY OUT: it fills the screen', () => { ui('STAY OUT', '#sheetB'); const b = $('pitBoardFS'); if (!b || !b.classList.contains('on') || !/STAY OUT/.test(b.innerText)) throw new Error('board not shown'); });
  step('tap the board to close it', () => { ui('#pitBoardFS'); if ($('pitBoardFS').classList.contains('on')) throw new Error('still showing'); });
  step('a custom message', () => { ui('#pbOpen'); fill('#pbText', 'push hard'); ui('#pbShow'); if (!/PUSH HARD/.test($('pitBoardFS').innerText)) throw new Error($('pitBoardFS').innerText); ui('#pitBoardFS'); });
  // ---- help mode
  const n0 = S.events.length;
  step('? turns help mode on', () => { ui('#helpBtn'); if (!HELP_ON) throw new Error('help off'); });
  step('tapping PIT IN in help mode explains it and logs nothing', () => { ui('#bigBtn'); if (S.events.length !== n0) throw new Error('an event was logged in help mode'); if (!$('helpCard').classList.contains('on') || !/big button/i.test(txt('helpCard'))) throw new Error('no help card: ' + txt('helpCard')); });
  // the help card opens at the top of the phone race screen, so the next control can be tapped to explain it
  step('YELLOW can be tapped while the help card is open', () => { ui('#yBtn'); });
  step('tapping YELLOW explains YELLOW', () => { if (!/YELLOW/.test(txt('helpCard')) || live().yellow) throw new Error(txt('helpCard')); });
  step('the help bar’s exit turns help mode off; PIT IN works again', () => { ui('#helpExit'); if (HELP_ON) throw new Error('still on'); ui('#bigBtn'); if (!live().inPit) throw new Error('PIT IN did not log'); ui('#undoBtn'); });
  // ---- menu
  step('menu: sound alerts toggle', () => { const was = SND.on; ui('#menuBtn'); ui('Sound alerts', '#sheetB'); if (SND.on === was) throw new Error('sound unchanged'); ui('#menuBtn'); ui('Sound alerts', '#sheetB'); if (SND.on !== was) throw new Error('sound not restored'); });
  step('menu: End the race now → saved and the debrief opens', () => { ui('#menuBtn'); ui('End the race now', '#sheetB'); const r = DB.races.find(x => x.status === 'done'); if (!r || !$('tab-debrief').classList.contains('on')) throw new Error('race not ended'); });
});
