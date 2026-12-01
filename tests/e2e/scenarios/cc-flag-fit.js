// @window 1024,911
// The command center's flag label never wraps onto two lines, even on a 1024-wide iPad, in the simulator, with an
// alert beside it: it tightens, then shortens (YELLOW), keeping the colour.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'cc'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Maya', max: 120 }, { name: 'Luc', max: 120 }]; }); applyView();
  startSim({ demo: true, speed: 0, seed: 42, auto: true });
  for (let k = 0; k < 600 && !SIM.flags.some(f => f.on && !f.off); k++) simStep(0.5);
  update(); renderCC();
  const fl = $('ccFlag'), bar = $('ccFlagBar'), one = () => { const r = document.createRange(); r.selectNodeContents(fl); const tops = new Set([...r.getClientRects()].map(q => Math.round(q.top))); return tops.size <= 1 && fl.scrollHeight <= fl.clientHeight + 1 && fl.scrollWidth <= fl.clientWidth + 1 && fl.getBoundingClientRect().right <= bar.getBoundingClientRect().right + 1; };
  expect(live().yellow && /YELLOW/.test(fl.textContent) && fl.classList.contains('y'), 'a yellow is out, on the command center: ' + fl.textContent);
  expect(one(), 'the label fits on one line at 1024 wide: "' + fl.textContent + '" ' + fl.scrollWidth + '/' + fl.clientWidth);
  // with an alert sharing the bar
  $('ccFlagBar').classList.add('has'); $('ccTopAlert').textContent = 'Pit NOW under yellow · stop due in 4:00'; renderCC();
  expect(one(), 'still one line with an alert beside it: "' + fl.textContent + '"');
  endSim(true);
});
