// @window 500,900
// Team → Start a simulated race asks first: drivers (the team, in this race's order), hours, series, track, weather,
// speed and who runs the stops, all prefilled. The simulation uses exactly that, Run again keeps it, nothing is saved.
// A team with no drivers yet gets a demo crew instead of an error.
__run(() => {
  // a new device that skipped the welcome: an empty team
  skipToHome(); go('team');
  step('empty team: the setup offers a demo crew, not an error', () => {
    ui('Start a simulated race');
    if (txt('sheetT') !== 'Simulate a race') throw new Error('no setup sheet: ' + txt('sheetT'));
    if (document.querySelectorAll('#sPick button.sel').length !== 4 || !seen('demo crew')) throw new Error('no demo crew');
    ui('START', '#sheetF');
    if (!SIM.on || P.err) throw new Error('sim did not start cleanly: ' + (P.err || ''));
    if (S.drivers.some(d => /^Driver [A-D]$/.test(d.name))) throw new Error('placeholder drivers: ' + S.drivers.map(d => d.name));
    endSim(); });

  // a real team: four drivers, an 8 h Lucky Dog race at Watkins Glen being planned
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }, { name: 'Sam', max: 120 }]; s.race.track = 'glen'; });
  dbSave(); const before = localStorage.getItem('pitdog_db'); go('team');   // baseline after a normal save (it fills in empty defaults)
  step('prefilled from the race being planned', () => {
    ui('Start a simulated race');
    const sel = [...document.querySelectorAll('#sPick button.sel')].map(b => b.textContent.replace(/\d+$/, ''));
    if (sel.join() !== 'Maya,Luc,Marco,Sam') throw new Error('drivers: ' + sel);
    if (txt('sHours').indexOf('8 h') < 0 || !document.querySelector('#sHours .sel') || document.querySelector('#sHours .sel').dataset.v !== '8') throw new Error('hours not 8');
    if (val('sSeries') !== 'luckydog' || val('sTrack') !== 'glen') throw new Error('series/track: ' + val('sSeries') + ' ' + val('sTrack'));
  });
  step('change it: three drivers, 3 h, Lemons, Road America, wet, 120×, you run the stops', () => {
    ui('Sam', '#sPick'); ui('3 h', '#sHours');
    $('sSeries').value = 'lemons'; $('sSeries').onchange(); $('sTrack').value = 'roadamerica'; $('sTrack').onchange();
    ui('Wet', '#sWx'); ui('120×', '#sSpeed'); ui('You run them', '#sAuto'); ui('START', '#sheetF');
  });
  expect(SIM.on && S.drivers.map(d => d.name).join() === 'Maya,Luc,Marco', 'simulates with the drivers picked: ' + S.drivers.map(d => d.name));
  expect(raceLen() === 180 && S.series === 'lemons' && S.race.track === 'roadamerica', 'a 3 h Lemons race at Road America: ' + raceLen() + ' ' + S.series + ' ' + S.race.track);
  expect(SIM.wxMode === 'wet' && SIM.speed === 120 && SIM.auto === false, 'wet, 120×, you run the stops');
  expect(!P.err && !P.W.some(w => w[0] === 'bad'), 'a legal plan for the simulation');
  // run it to the flag, then Run again keeps the setup
  SIM.speed = 0; SIM.auto = true; simStep(raceLen() + 25);
  step('Run again keeps the setup', () => { ui('Run again', '#sheetF'); if (!SIM.on || raceLen() !== 180 || S.series !== 'lemons' || S.drivers.length !== 3) throw new Error('lost the setup: ' + raceLen() + ' ' + S.series + ' ' + S.drivers.length); });
  endSim();
  const norm = x => JSON.stringify(normalizeDB(JSON.parse(x)));   // reloading the team after a simulation fills in empty defaults
  expect(norm(localStorage.getItem('pitdog_db')) === norm(before) && !DB.races.some(r => r.sim) && DB.team.members.length === 4, 'nothing from the simulations was saved');
  step('Cancel leaves without starting', () => { go('team'); ui('Start a simulated race'); ui('Cancel', '#sheetF'); if (SIM.on) throw new Error('started anyway'); });
});
