// @window 500,900
// @budget 8000
// WALKTHROUGH · Data on this device: export a file, import a file, restore a backup, reset everything back to the
// welcome; change the look by tapping a skin; turn sound alerts off and on from the menu.
// Who: a crew member moving to a new phone, or tidying up a test device.
let STEPS_OK = true;
async function astep(name, fn) { if (!STEPS_OK) return; try { await fn(); R.checks++; R.log.push('✓ ' + name); } catch (e) { STEPS_OK = false; R.fails.push(name + ': ' + e.message); } }
const wait = ms => new Promise(r => setTimeout(r, ms));
__run(() => {});
setTimeout(async () => {
  document.getElementById('RESULT') && document.getElementById('RESULT').remove();
  try {
    fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.name = 'Saturday'; });
    // downloads: catch the file the app hands to the browser
    let dl = null; const realClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download) dl = { name: this.download, href: this.href }; else realClick.call(this); };
    let file = '';
    await astep('Team → Data on this device → Export all data (file)', async () => {
      ui('Team', '.tabbar'); ui('#exportDb'); if (!dl || !/^pitdog-test-team-\d{4}-\d{2}-\d{2}\.json$/.test(dl.name)) throw new Error('no download: ' + JSON.stringify(dl));
      file = await (await fetch(dl.href)).text(); const j = JSON.parse(file); if (j.app !== 'pitdog' || j.db.team.name !== 'Test team') throw new Error('bad export');
    });
    HTMLAnchorElement.prototype.click = realClick;
    await astep('change something, then Import data from a file (the exported one)', async () => {
      DB.team.name = 'Changed'; dbSave();
      ui('#importDb');                                     // opens the file picker; choose the export:
      const inp = $('importFile'), dt = new DataTransfer(); dt.items.add(new File([file], dl.name, { type: 'application/json' })); inp.files = dt.files; inp.dispatchEvent(new Event('change'));
      for (let k = 0; k < 40 && DB.team.name !== 'Test team'; k++) await wait(50);   /* reading the file takes longer on a slow machine (CI) */
      if (DB.team.name !== 'Test team') throw new Error('import did not replace the team: ' + DB.team.name);
    });
    await astep('Restore a backup: the copy taken before the import', async () => {
      renderTeamTab(); ui('#restoreBk'); if (!/Restore a backup/.test(txt('sheetT'))) throw new Error(txt('sheetT'));
      const row = [...document.querySelectorAll('#sheetB [data-bk]')].find(b => /before import/.test(b.textContent)); if (!row) throw new Error('no "before import" backup listed');
      ui(`#sheetB [data-bk="${row.dataset.bk}"]`); await wait(20);
      if (DB.team.name !== 'Changed') throw new Error('restore did not bring back the earlier copy: ' + DB.team.name);
    });
    await astep('Look: tap the Sunlight skin, then Night', async () => {
      ui('Team', '.tabbar'); ui('Sunlight', '#skinTiles'); if (document.documentElement.dataset.skin !== 'sunlight') throw new Error('skin: ' + document.documentElement.dataset.skin);
      ui('Night race', '#skinTiles'); if (document.documentElement.dataset.skin !== 'night') throw new Error('back to night failed');
    });
    await astep('Menu → Sound alerts off, then on', async () => {
      const was = SND.on; ui('#menuBtn'); ui('Sound alerts', '#sheetB'); if (SND.on === was) throw new Error('sound did not toggle');
      ui('#menuBtn'); ui('Sound alerts', '#sheetB'); if (SND.on !== was) throw new Error('sound did not toggle back');
    });
    await astep('Reset everything → back to the welcome page (a backup is kept)', async () => {
      const nb = backups().length; ui('Team', '.tabbar'); ui('#reset'); await wait(10);
      if (DB || !welcomeOn() || backups().length !== nb + 1) throw new Error('not reset to welcome');
    });
  } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 400);
