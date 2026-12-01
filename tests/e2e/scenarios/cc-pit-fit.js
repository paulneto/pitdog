// @window 1024,911
// iPad command center, in the pits, at 1024 wide: nothing in the car panel runs into its padding or under the next
// column (stop-type chips, the fuel stepper's +, Filled to full), and the panel's own text doesn't overflow.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'cc'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }, { name: 'Sam', max: 120 }]; s.car.unit = 'L'; s.car.cap = 62; s.car.burn = 1.44; s.car.jug = 20; });
  applyView(); adv(2.5); click('ccGo'); TAP_AT = 0; adv(60); click('ccGo'); TAP_AT = 0; adv(1); renderCC();
  expect(document.body.classList.contains('cc-on') && live().inPit, 'command center, in the pits');
  const car = $('ccCar'), cs = getComputedStyle(car), inner = car.getBoundingClientRect().right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
  const over = [...car.querySelectorAll('#ccPitView *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > inner + 1; }).map(e => (e.id || e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().right));
  expect(!over.length, 'nothing runs into the car panel’s right padding (' + Math.round(inner) + '): ' + over.slice(0, 5).join(', '));
  const clipped = [...car.querySelectorAll('#ccPitView button')].filter(b => b.scrollWidth > b.clientWidth + 1 && !/ccKinds|ccDrvs/.test(b.parentElement.id)).map(b => __norm(b.innerText).slice(0, 24));
  expect(!clipped.length, 'buttons show their whole text (Filled to full wraps its hint): ' + clipped.join(', '));
});
