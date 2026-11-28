// @window 500,900
// Race analytics for a finished race: insights, the race story (stints, stops, flags, fuel, closest-to-empty), seat
// time, stints vs limits, pit stops vs the minimum, plan vs actual; every mark has a tooltip; tables kept below.
// A simulation ends with "Race analytics", which adds the simulator truth (true fuel line, rain, grading).
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; });
  adv(2.5); click('bigBtn'); TAP_AT = 0;
  adv(30); click('yBtn'); adv(4); click('yBtn');
  for (let k = 0; k < 2; k++) { adv(P.stints[curIdx(P)].end - live().now + 0.3); click('bigBtn'); TAP_AT = 0; adv(5 + (k ? 0.1 : 0.9)); click('bigBtn'); TAP_AT = 0; }
  adv(500); click('bigBtn');   // flag → finish → debrief
  const box = $('debriefBody');
  expect($('tab-debrief').classList.contains('on'), 'the debrief opens at the flag');
  ['story', 'seat', 'stints', 'stops', 'plan'].forEach(c => expect(box.querySelector(`.achart[data-ch="${c}"] svg`), 'chart drawn: ' + c));
  expect(box.querySelectorAll('.aninsight').length >= 4, 'at least four insights: ' + box.querySelectorAll('.aninsight').length);
  expect(/drove the most/.test(txt('debriefBody')) && /Closest to empty/.test(txt('debriefBody')), 'insights name the top driver and the closest-to-empty moment');
  const story = box.querySelector('[data-ch="story"] svg');
  expect(story.querySelector('.afuel') && story.querySelector('.alow') && story.querySelectorAll('.ayel').length === 1 && story.querySelectorAll('.astop').length === 2, 'story: fuel line, lowest point, one yellow band, two stops');
  expect(box.querySelector('[data-ch="stops"] .aover'), 'pit stops: time over the minimum shows in amber (the 54 s stop)');
  // tooltips: hover a stint
  const seg = story.querySelector('rect[data-tip]'); const r = seg.getBoundingClientRect();
  seg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + 2, clientY: r.top + 2 }));
  expect($('achTip') && $('achTip').classList.contains('on') && $('achTip').textContent.length > 3, 'a tooltip shows on hover: ' + ($('achTip') || {}).textContent);
  expect(box.querySelector('[data-help="debrief_stops"] details table'), 'the stop table is kept under the chart');
  expect(box.querySelectorAll('svg.ach').length >= 5 && [...box.querySelectorAll('svg.ach')].every(s => s.getBoundingClientRect().right <= innerWidth + 1), 'no chart runs off the phone screen');
  // the simulator: run to the flag on a wet day, open Race analytics from the summary
  startSim({ seed: 9, speed: 0, wx: 'showers' }); simStep(raceLen() + 25); simSummary();
  expect($('simAnalytics'), 'the simulation summary offers Race analytics');
  click('simAnalytics');
  expect($('tab-debrief').classList.contains('on') && /Simulator truth/i.test(txt('debriefBody')), 'analytics open with the simulator truth card');
  const s2 = box.querySelector('[data-ch="story"] svg');
  expect(s2.querySelector('.atruth') && s2.querySelectorAll('.arain').length >= 1, 'the race story shows the true fuel line and the rain');
  expect(/Rain for/.test(txt('debriefBody')), 'an insight says how much the rain cost');
  expect($('dbEndSim') && !$('dbNext'), 'in a simulation the debrief offers End simulation, not Race now');
  click('dbEndSim'); expect(!SIM.on, 'ending the simulation from the analytics');
});
