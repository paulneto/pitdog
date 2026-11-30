// @window 500,900
// WALKTHROUGH · New device → Set up my team (team, series, car in litres, three people incl. crew) → Home → Plan.
// Who: a team owner setting PitDog up properly the week before a race.
__run(() => {
  step('the welcome page offers Set up my team', () => { if (!welcomeOn()) throw new Error('no welcome'); ui('Set up my team'); });
  step('step 1: team name and series', () => { if (!/Your team/.test(txt('sheetT'))) throw new Error(txt('sheetT')); fill('#oName', 'Dawg Days'); fill('#oSeries', 'champcar'); ui('Next', '#sheetF'); });
  let gal;
  step('step 2: the car starts in litres; gallons and back converts the numbers', () => {
    if (!/Your car/.test(txt('sheetT'))) throw new Error(txt('sheetT'));
    if (val('oUnit') !== 'L') throw new Error('default unit is ' + val('oUnit'));
    fill('#oCar', 'E30 #42'); const l0 = +$('oCap').value; fill('#oUnit', 'gal'); gal = +$('oCap').value;
    if (Math.abs(gal - l0 / 3.785) > 0.2) throw new Error(`tank ${l0} L became ${gal} gal`);
    fill('#oUnit', 'L'); const l = +$('oCap').value; if (Math.abs(l - gal * 3.785) > 0.2) throw new Error(`tank ${gal} gal became ${l} L`);
    if (!(+$('oBurn').value > 1)) throw new Error('burn not converted: ' + $('oBurn').value);
    ui('Next', '#sheetF');
  });
  step('step 3: add two drivers and a crew member', () => {
    if (!/Your people/.test(txt('sheetT'))) throw new Error(txt('sheetT'));
    fill('#oPerson', 'Paul'); ui('#oAdd');
    fill('#oPerson', 'Luc'); ui('#oAdd');
    fill('#oPerson', 'Kim'); fill('#oRole', 'crew'); ui('#oAdd');
    ['Paul', 'Luc', 'Kim'].forEach(n => { if (!seen(n)) throw new Error(n + ' not listed'); });
  });
  step('Create team', () => { ui('Create team', '#sheetF'); if (!DB || welcomeOn() || $('sheetBg').classList.contains('on')) throw new Error('not created'); });
  step('the team has the car in litres and Kim as crew', () => {
    const c = DB.team.cars[0]; if (c.unit !== 'L' || c.name !== 'E30 #42') throw new Error(JSON.stringify([c.unit, c.name]));
    const k = DB.team.members.find(m => m.name === 'Kim'); if (!k || k.role !== 'crew') throw new Error('Kim: ' + (k && k.role));
    if (activeRace().drivers.some(d => member(d.mid).name === 'Kim')) throw new Error('crew member put in the rotation');
  });
  step('Home shows the next race with its drivers', () => { ui('Home', '.tabbar'); const H = txt('homeBody'); if (!/Next race|Race day/i.test(H) || !/Paul/.test(H) || !/Luc/.test(H)) throw new Error(H.slice(0, 160)); if (!/ChampCar/.test(H)) throw new Error('series not shown'); });
  step('Plan tab shows a legal plan in litres', () => { ui('Plan', '.tabbar'); if (document.querySelectorAll('#plan tr').length < 3) throw new Error('no stints'); if (!/ L/.test(txt('kpis'))) throw new Error('kpis: ' + txt('kpis')); });
});
