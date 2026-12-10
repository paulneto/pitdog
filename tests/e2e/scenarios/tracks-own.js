// @window 500,900
// @budget 8000
// Your own tracks: a team adds a track PitDog doesn't list (name, lap length, location), it joins every track list,
// gives the weather location, counts distance (season, car service), syncs in the team doc, can't be removed while a
// race uses it, and only the owner / pit wall edit it. The place search and "use my location" are faked.
__run(() => {});
setTimeout(async () => {
  document.getElementById('RESULT') && document.getElementById('RESULT').remove();
  try {
  let alerted = ''; window.alert = m => { alerted = m; }; window.confirm = () => true;
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); });
  const car = DB.team.cars[0];
  const listed = Object.keys(TRACKS).filter(k => !['none', 'custom'].includes(k));
  expect(listed.length >= 50 && listed.every(k => lapKm(k) > 0.5 && lapKm(k) < 10), 'every listed track has a lap length: ' + listed.filter(k => !(lapKm(k) > 0.5)).join(','));
  expect(Object.keys(TRACKMAP).every(k => TRACKS[k]) && listed.every(k => TRACKS[k][1] != null), 'every outline belongs to a listed track; every listed track has a location');
  go('team');
  expect($('tracksCard') && /PitDog doesn’t list/.test(txt('trackList')), 'Team tab: a Your tracks card that says what it’s for');

  // + Add: validation, then save in miles
  click('addTrack'); expect(/Add your own track/.test(txt('sheetT')) && val('tkU') === 'mi', 'the sheet opens, in miles for a gallon car');
  click('tkSave'); expect(/Name the track/.test(alerted), 'a name is needed'); alerted = '';
  $('tkName').value = 'Grand Bend <b>'; click('tkSave'); expect(/lap length or where it is/.test(alerted), 'a lap length or a location is needed'); alerted = '';
  $('tkLen').value = '2.5'; $('tkLat').value = '43.29'; click('tkSave'); expect(/both the latitude and the longitude/.test(alerted), 'latitude without longitude is refused'); alerted = '';
  // the place search (faked)
  const realFetch = window.fetch; window.fetch = async u => ({ json: async () => (/geocoding/.test(u) ? { results: [{ name: 'Grand Bend', admin1: 'Ontario', country: 'Canada', latitude: 43.2524, longitude: -81.7577 }] } : {}) });
  $('tkQ').value = 'Grand Bend'; click('tkFind'); await new Promise(r => setTimeout(r, 50));
  expect(/Ontario, Canada/.test(txt('tkRes')), 'Find lists places: ' + txt('tkRes'));
  document.querySelector('#tkRes [data-gi="0"]').click(); expect(val('tkLat') === '43.2524' && val('tkLon') === '-81.7577', 'tapping a place sets the location');
  window.fetch = realFetch;
  click('tkSave');
  const t = (DB.team.tracks || [])[0];
  expect(t && t.name === 'Grand Bend <b>' && Math.abs(t.km - 2.5 * KM_MI) < 1e-6 && t.lat === 43.2524, 'saved: lap length in km, location');
  expect(TRACKS[t.id] && TRACKS[t.id][0] === 'Grand Bend <b>' && lapKm(t.id) === t.km, 'registered as a track with its lap length');
  expect(!document.querySelector('#trackList b b') && /2\.5 mi a lap/.test(txt('trackList')) && /weather on/.test(txt('trackList')), 'listed on the Team tab, escaped: ' + txt('trackList'));

  // it joins the track lists: Plan (with + Add), Race now, new race; not the simulator
  go('plan'); const opts = [...$('track').options].map(o => o.value);
  expect(opts[0] === 'none' && opts[1] === t.id && opts.includes('calabogie') && opts[opts.length - 1] === '__add', 'Plan’s list: none, your tracks, every listed track, + Add your own track');
  expect($('track').querySelector('optgroup[label="Your tracks"]'), 'grouped under Your tracks');
  $('track').value = t.id; $('track').onchange();
  expect(S.race.track === t.id && JSON.stringify(trackLL()) === JSON.stringify([43.2524, -81.7577]), 'picked for the race: the weather uses its location');
  expect(trackOptsHTML('glen', { none: false, builtin: true }).indexOf(t.id) < 0, 'the simulator keeps to listed tracks');
  // + Add your own track… from the Plan list
  $('track').value = '__add'; $('track').onchange();
  expect(/Add your own track/.test(txt('sheetT')) && S.race.track === t.id, '“+ Add your own track…” opens the sheet and keeps the current track meanwhile');
  $('tkName').value = 'Club circuit'; $('tkU').value = 'km'; $('tkLen').value = '1.8'; click('tkSave');
  const t2 = DB.team.tracks.find(x => x.name === 'Club circuit');
  expect(t2 && t2.km === 1.8 && t2.lat === undefined && S.race.track === t2.id && activeRace().rules.track === t2.id, 'the new track is saved and picked for this race');
  expect(trackLL() === null, 'no location: no weather, and nothing breaks');

  // distance counts from the lap length: season and car service
  const r = activeRace(); r.status = 'done'; r.summary = { laps: 100, stops: 2, fuel: 30, seat: { [DB.team.members[0].id]: 120 } }; r.date = Date.now() - 864e5; dbSave();
  expect(Math.abs(carUse(car.id)[0].km - 180) < 1e-6, 'car service counts 100 laps × 1.8 km');
  // the stored team survives a reload with the race on its own track
  const db2 = normalizeDB(JSON.parse(JSON.stringify(DB)));
  expect(db2.races.find(x => x.id === r.id).rules.track === t2.id && db2.team.tracks.length === 2, 'normalizeDB keeps your tracks and the races on them');
  const bad = normalizeDB(JSON.parse(JSON.stringify(Object.assign({}, DB, { team: Object.assign({}, DB.team, { tracks: [{ id: 'nope', name: 'x' }, { id: 'uabcdef', name: '', km: -1, lat: 200, lon: 5 }] }) }))));
  expect(bad.team.tracks.length === 1 && bad.team.tracks[0].name === 'Track' && bad.team.tracks[0].km === 0 && bad.team.tracks[0].lat === undefined, 'bad tracks are cleaned');

  // sync: the team doc carries them, and only when there are some
  expect(teamDoc().tracks.length === 2, 'the team doc carries your tracks');
  const noT = Object.assign({}, DB.team); delete noT.tracks; expect(!('tracks' in docOf(noT)), 'a team without tracks has the same doc as before (no needless push)');

  // removing: not while a race uses it; an unused one goes, and leaves the lists
  go('team'); document.querySelector(`[data-tk="${t2.id}"]`).click();
  expect(/Used by 1 race/.test(txt('sheetB')) && ![...document.querySelectorAll('#sheetF button')].some(b => b.textContent === 'Remove'), 'a track in use can’t be removed');
  closeSheet(); document.querySelector(`[data-tk="${t.id}"]`).click(); [...document.querySelectorAll('#sheetF button')].find(b => b.textContent === 'Remove').click();
  expect(DB.team.tracks.length === 1 && !TRACKS[t.id], 'an unused track is removed everywhere');
  // edit: the unit converts back
  document.querySelector(`[data-tk="${t2.id}"]`).click(); expect(val('tkU') === 'mi' && Math.abs(+val('tkLen') - 1.8 / KM_MI) < 0.01, 'editing shows the lap in the car’s unit');
  $('tkLat').value = '45.0'; $('tkLon').value = '-75.0'; click('tkSave'); expect(DB.team.tracks[0].lat === 45 && Math.abs(DB.team.tracks[0].km - 1.8) < 0.001, 'edited: location added, lap length unchanged');

  // crew on a shared team: read-only
  DB.team.sid = '33333333-3333-4333-8333-333333333333'; DB.team.role = 'crew'; renderTeamTab();
  expect($('addTrack').style.display === 'none', 'crew: no + Add');
  document.querySelector(`[data-tk="${t2.id}"]`).click(); expect($('tkName').disabled && /owner or pit wall/.test(txt('sheetB')), 'crew: the track opens read-only');
  closeSheet(); delete DB.team.sid; delete DB.team.role;
  } catch (e) { R.fails.push('EXCEPTION ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
  const p = document.createElement('pre'); p.id = 'RESULT'; p.textContent = JSON.stringify(R); document.body.appendChild(p);
}, 400);
