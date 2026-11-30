// @window 500,900
// WALKTHROUGH · New device → Try a simulated race → set it up (demo crew, 4 h, showers) → pause, speed up, watch it run to the flag → End simulation.
// Who: someone curious about PitDog, or a crew practising, before they set anything up. Nothing is saved.
__run(() => {
  const tick = m => { adv(m); simTick(); };   // time passing in the simulator
  step('Try a simulated race: a short setup, a demo crew already picked', () => { ui('Try a simulated race'); if (txt('sheetT') !== 'Simulate a race') throw new Error('no setup sheet: ' + txt('sheetT')); if (document.querySelectorAll('#sPick button.sel').length !== 4) throw new Error('demo crew not picked'); if (!seen('demo crew')) throw new Error('no demo-crew note'); });
  step('pick 4 hours and showers, then START', () => { ui('4 h', '#sHours'); ui('Showers', '#sWx'); ui('START', '#sheetF'); if (!SIM.on || welcomeOn()) throw new Error('sim not running'); if (!__vis($('simHud'))) throw new Error('no SIM bar'); if (raceLen() !== 240 || SIM.wxMode !== 'showers') throw new Error('setup not used: ' + raceLen() + ' min, ' + SIM.wxMode); });
  step('it’s a demo team with a race screen', () => { if (!/Demo/.test(DB.team.name)) throw new Error(DB.team.name); if (!$('tab-race').classList.contains('on') && !document.body.classList.contains('cc-on')) throw new Error('not on the race'); });
  step('pause and play', () => { const sp = SIM.speed; ui('#simPlay'); if (SIM.speed !== 0) throw new Error('not paused'); ui('#simPlay'); if (SIM.speed !== sp) throw new Error('did not resume: ' + SIM.speed); });
  step('change the speed', () => { const sp = SIM.speed; ui('#simSpeed'); if (SIM.speed === sp) throw new Error('speed unchanged'); });
  step('the race moves: green, then laps and stops', () => { for (let i = 0; i < 6; i++) tick(1); if (!live().started) throw new Error('never went green'); });
  step('run to the checkered flag', () => { for (let i = 0; i < 200 && !SIM.done; i++) tick(1); if (!SIM.done) throw new Error('never finished: ' + fmt(live().now)); });
  step('the summary sheet reports the race', () => { if (txt('sheetT') !== 'Simulation complete') throw new Error(txt('sheetT')); if (!seen('laps')) throw new Error('no laps'); });
  step('End simulation goes back to the welcome', () => { ui('End simulation', '#sheetF'); if (SIM.on) throw new Error('still on'); if (!welcomeOn()) throw new Error('not back at the welcome'); });
  step('nothing from the simulation was saved', () => { if (DB) throw new Error('a team exists: ' + DB.team.name); if (localStorage.getItem('pitdog_db')) throw new Error('storage written'); });
  step('the SIM bar is gone', () => { if (__vis($('simHud'))) throw new Error('SIM bar still showing'); });
});
