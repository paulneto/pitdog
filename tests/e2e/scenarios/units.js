// @window 500,900
// Switching gallons ↔ litres converts the numbers (tank, burn, fill rate, jug, measured burn), in Plan, the car editor,
// onboarding and Race now, instead of keeping 16.4 and calling it litres.
__run(() => {
  expect(convVol('cap', 16.4, 'gal', 'L') === 62.1 && convVol('burn', 0.38, 'gal', 'L') === 1.438 && convVol('jug', 5, 'gal', 'L') === 19, 'conversions: 16.4 gal = 62.1 L, 0.38 gal = 1.438 L, a 5-gal jug = 19 L');
  expect(convVol('cap', 62.1, 'L', 'gal') === 16.4, 'and back');
  // onboarding (new device)
  click('wSetup'); $('oName').value = 'T'; [...document.querySelectorAll('#sheetF button')].find(b => /Next/.test(b.textContent)).click();
  expect(val('oUnit') === 'L' && +$('oCap').value === 62, 'a new team starts in litres (62 L tank)');
  const c0 = +$('oCap').value; $('oUnit').value = 'gal'; $('oUnit').dispatchEvent(new Event('change'));
  expect(+$('oCap').value === convVol('cap', c0, 'L', 'gal') && +$('oBurn').value < 1, 'onboarding: choosing gallons converts the tank and burn: ' + $('oCap').value + ' / ' + $('oBurn').value);
  expect(DEFAULT.car.unit === 'L' && DEFAULT.car.jug === 20, 'the default car is in litres with 20 L jugs');
  closeSheet();
  // Plan tab
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }]; s.race.track = 'none'; });
  const car = carById(activeRace().carId); car.measured = { glen: 0.4 }; dbSave(); reloadActive();
  go('plan'); const cap0 = S.car.cap, jug0 = S.car.jug;
  $('unit').value = 'L'; $('unit').onchange();
  expect(S.car.unit === 'L' && S.car.cap === convVol('cap', cap0, 'gal', 'L') && +$('cap').value === S.car.cap && S.car.jug === convVol('jug', jug0, 'gal', 'L'), 'Plan: switching to litres converts tank and jug: ' + S.car.cap + ' L, jug ' + S.car.jug);
  expect(Math.abs(S.car.measured.glen - 1.514) < 0.002, 'measured burn converts too: ' + S.car.measured.glen);
  $('unit').value = 'gal'; $('unit').onchange(); expect(Math.abs(S.car.cap - cap0) < 0.11, 'and back to gallons: ' + S.car.cap);
  // car editor
  go('team'); document.querySelector('#carList [data-cid]').click();
  const cc = +$('c_cap').value; $('c_unit').value = 'L'; $('c_unit').dispatchEvent(new Event('change'));
  expect(+$('c_cap').value === convVol('cap', cc, 'gal', 'L') && +$('c_jug').value === 19, 'car editor: litres converts tank and jug as you switch');
  [...document.querySelectorAll('#sheetF button')].find(b => b.textContent === 'Save').click();
  expect(carById(activeRace().carId).unit === 'L' && carById(activeRace().carId).cap === convVol('cap', cc, 'gal', 'L'), 'saved in litres');
  // series fuel limits are US gallons: a 62 L tank is under Lucky Dog's 24 gal (91 L); 95 L is over
  fresh(s => { Object.assign(s.car, { unit: 'L', cap: 62, burn: 1.44, fillRate: 15, jug: 20 }); s.race.track = 'none'; });
  P = plan(live()); expect(!P.W.some(w => /limits total onboard fuel/.test(w[1])), 'a 62 L tank is legal for Lucky Dog (24 US gal = 91 L)');
  S.car.cap = 95; P = plan(live()); expect(P.W.some(w => /limits total onboard fuel to 24 US gal \(91 L\)/.test(w[1])), 'a 95 L tank is flagged, with the limit in both units');
});
