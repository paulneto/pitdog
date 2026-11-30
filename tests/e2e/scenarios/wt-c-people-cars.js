// @window 500,900
// WALKTHROUGH · Team tab: people and cars. Add a person (name, role, colour), edit them, remove someone who's in an
// upcoming race, add a second car, edit a car (switching to litres), remove a car.
// Who: the team owner getting the roster and cars right before the season.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; s.race.date = addDaysISO(todayISO(), 3); });
  let said = ''; window.confirm = m => { said = m; return true; };
  step('open the Team tab', () => { ui('Team', '.tabbar'); if (!$('tab-team').classList.contains('on')) throw new Error('not on Team'); });
  step('People → + Add opens the person sheet', () => { ui('#addMember'); if (!/Add person/.test(txt('sheetT'))) throw new Error(txt('sheetT')); });
  step('name, role and colour, then Save', () => {
    fill('Name', 'Sam'); fill('#mRole', 'crew'); ui('#mColors button:nth-child(4)'); ui('Save', '#sheetF');
    const m = DB.team.members.find(x => x.name === 'Sam'); if (!m || m.role !== 'crew' || m.color !== COLORS[3]) throw new Error(JSON.stringify(m));
    if (!/Sam/.test(txt('memberList'))) throw new Error('Sam not in the list');
  });
  step('tap Sam to edit: make them a driver with a 90-min max stint', () => {
    const id = DB.team.members.find(x => x.name === 'Sam').id; ui(`#memberList [data-mid="${id}"]`);
    if (!/Edit person/.test(txt('sheetT'))) throw new Error(txt('sheetT'));
    fill('#mRole', 'driver'); fill('#mMax', '90'); ui('Save', '#sheetF');
    const m = member(id); if (m.role !== 'driver' || m.maxStint !== 90) throw new Error(JSON.stringify(m));
  });
  step('remove Marco, who is in the upcoming race: the confirm says so', () => {
    const id = DB.team.members.find(x => x.name === 'Marco').id; ui(`#memberList [data-mid="${id}"]`);
    ui('Remove', '#sheetF');
    if (!/upcoming race/.test(said)) throw new Error('confirm: ' + said);
    if (member(id) || activeRace().drivers.some(d => d.mid === id)) throw new Error('Marco still there');
  });
  step('Cars → + Add: a second car', () => {
    ui('#addCar'); if (!/Add car/.test(txt('sheetT'))) throw new Error(txt('sheetT'));
    fill('Name', 'Miata #7'); fill('#c_unit', 'gal'); fill('#c_cap', '11.9'); ui('Save', '#sheetF');
    if (DB.team.cars.length !== 2 || !/Miata #7/.test(txt('carList'))) throw new Error('no second car');
  });
  step('edit the Miata: switch to litres, the tank converts', () => {
    const c = DB.team.cars.find(x => x.name === 'Miata #7'); ui(`#carList [data-cid="${c.id}"]`);
    fill('#c_unit', 'L');
    if (Math.abs(+$('c_cap').value - 45) > 0.2) throw new Error('tank shows ' + $('c_cap').value);
    ui('Save', '#sheetF');
    const c2 = carById(c.id); if (c2.unit !== 'L' || Math.abs(c2.cap - 45) > 0.2) throw new Error(JSON.stringify({ u: c2.unit, cap: c2.cap }));
    if (!/L/.test(txt('carList'))) throw new Error('list does not show litres');
  });
  step('remove the Miata (not used by any race)', () => {
    const c = DB.team.cars.find(x => x.name === 'Miata #7'); ui(`#carList [data-cid="${c.id}"]`);
    ui('Remove', '#sheetF'); if (carById(c.id) || DB.team.cars.length !== 1) throw new Error('car still there');
  });
  step("the race's car can't be removed (no Remove offered)", () => {
    ui('#carList [data-cid]'); const rm = [...document.querySelectorAll('#sheetF button')].some(b => b.textContent === 'Remove');
    if (rm) throw new Error('Remove offered for the car in use'); ui('#sheetX');
  });
  window.confirm = () => true;
});
