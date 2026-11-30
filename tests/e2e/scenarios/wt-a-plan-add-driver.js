// @window 500,900
// WALKTHROUGH · A new team with nobody on it → Plan says "add a driver" → add them right there, no trip to the Team tab.
__run(() => {
  step('new device, skip the welcome, open Plan: it asks for a driver', () => { ui('Skip, go to Home'); ui('Plan', '.tabbar'); if (!P.err || !/driver/i.test(P.err)) throw new Error('no prompt: ' + P.err); });
  step('the Drivers card has an Add box', () => { if (!__find('#pAddName') || !__find('#pAddBtn')) throw new Error('no add box. On screen: ' + onScreen()); });
  step('add Maya, then Luc with Enter', () => {
    fill('#pAddName', 'Maya'); ui('#pAddBtn');
    fill('#pAddName', 'Luc'); $('pAddName').onkeydown({ key: 'Enter', preventDefault() {} });
    if (S.drivers.map(d => d.name).join() !== 'Maya,Luc') throw new Error('race drivers: ' + S.drivers.map(d => d.name));
    if (DB.team.members.map(m => m.name).join() !== 'Maya,Luc') throw new Error('team: ' + DB.team.members.map(m => m.name));
    if (DB.team.members[0].role !== 'owner' || DB.team.members[1].role !== 'driver') throw new Error('roles: ' + DB.team.members.map(m => m.role));
  });
  step('the plan works now', () => { if (P.err) throw new Error(P.err); if (!/Maya/.test(txt('plan'))) throw new Error('stints table has no Maya'); });
  step('adding a name that is already on the team does not duplicate it', () => { fill('#pAddName', 'maya'); ui('#pAddBtn'); if (DB.team.members.length !== 2 || S.drivers.length !== 2) throw new Error(DB.team.members.length + ' members, ' + S.drivers.length + ' drivers'); });
  step('it is saved', () => { const back = JSON.parse(localStorage.getItem('pitdog_db')); if (back.team.members.length !== 2 || back.races.find(r => r.id === back.activeRaceId).drivers.length !== 2) throw new Error('not saved'); });
});
