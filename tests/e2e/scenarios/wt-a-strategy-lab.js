// @window 500,900
// @budget 30000
// WALKTHROUGH · Home → Strategy Lab → compare strategies over simulated races → Use this plan → back on the Plan.
// Who: a crew chief deciding before race day whether to pit on yellows or favour the faster drivers.
__run(() => {});
setTimeout(async () => {
  document.getElementById('RESULT') && document.getElementById('RESULT').remove();
  const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }, { name: 'Sam', max: 120 }]; s.race.track = 'none'; s.race.date = addDaysISO(todayISO(), 3); });
    go('home');
    step('Home → Strategy Lab', () => { ui('#hLab'); if (!$('tab-lab').classList.contains('on')) throw new Error('not in the lab'); });
    step('the drivers’ profiles are listed and editable', () => { if (document.querySelectorAll('#labDrivers input').length < 4) throw new Error('no profile inputs'); });
    step('pick two strategies and 20 races each', () => {
      const boxes = [...document.querySelectorAll('#labStrats input[type=checkbox]')].filter(b => !b.disabled);
      if (boxes.length < 2) throw new Error('fewer than two strategies');
      boxes.forEach(b => { if (b.checked) ui(`#labStrats input[data-k="${b.dataset.k}"]`); });
      ui(`#labStrats input[data-k="${boxes[0].dataset.k}"]`); ui(`#labStrats input[data-k="${boxes[1].dataset.k}"]`);
      fill('#labN', '20');
    });
    step('Compare', () => { ui('#labRun'); });
    for (let i = 0; i < 400 && LAB.running; i++) await wait(50);
    step('results compare the strategies', () => { if (LAB.running) throw new Error('still running'); const rows = document.querySelectorAll('#labResults [data-use]'); if (rows.length < 2) throw new Error('results: ' + txt('labResults').slice(0, 120)); });
    const usable = [...document.querySelectorAll('#labResults [data-use]')].find(b => !b.disabled);
    step('Use this plan applies a strategy and opens the Plan', () => { if (!usable) throw new Error('no strategy can be applied'); ui(`#labResults [data-use="${usable.dataset.use}"]`); if (!$('tab-plan').classList.contains('on')) throw new Error('not on Plan'); });
    step('back to the lab and back again', () => { ui('#openLab'); ui('‹ Plan', '#tab-lab'); if (!$('tab-plan').classList.contains('on')) throw new Error('back did not return to Plan'); });
  } catch (e) { if (!R.fails.some(f => f.includes(e.message))) R.fails.push('EXCEPTION ' + e.message); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 400);
