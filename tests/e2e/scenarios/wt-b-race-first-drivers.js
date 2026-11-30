// @window 500,900
// WALKTHROUGH · A brand-new team goes straight to the Race tab: it asks who's driving, takes names right there, then
// races; mid-race a late driver is added from Crew today. Tapping only.
__run(() => {
  step('new device, skip the welcome, Race tab: "Who’s driving?" and no GREEN FLAG', () => {
    ui('Skip, go to Home'); ui('Race', '.tabbar');
    if (!/Who’s driving\?/.test(txt('raceDay'))) throw new Error('no prompt: ' + txt('raceDay').slice(0, 80));
    if (/GREEN FLAG/.test(txt('bigBtn')) || !/ADD A DRIVER/.test(txt('bigBtn'))) throw new Error('big button: ' + txt('bigBtn'));
    if (seen('Driver A') || seen('Driver B')) throw new Error('placeholder drivers on screen');
  });
  step('the big button points at the name box', () => { ui('#bigBtn'); });
  step('add Maya right there: the race is ready', () => { fill('#rdName', 'Maya'); ui('#rdBtn'); if (S.drivers.map(d => d.name).join() !== 'Maya') throw new Error(S.drivers.map(d => d.name)); });
  step('+ Driver on the race card adds the rest: Luc and Marco in one go', () => {
    ui('+ Driver', '#raceSwitch'); if (txt('sheetT') !== 'Add a driver') throw new Error(txt('sheetT'));
    fill('#adSName', 'Luc'); ui('#adSBtn'); fill('#adSName', 'Marco'); $('adSName').onkeydown({ key: 'Enter', preventDefault() {} }); ui('Done', '#sheetF');
    if (S.drivers.map(d => d.name).join() !== 'Maya,Luc,Marco') throw new Error(S.drivers.map(d => d.name));
  });
  step('ready: the racing screen and GREEN FLAG appear', () => { if (!/GREEN FLAG/.test(txt('bigBtn')) || !__vis($('trackCard')) || __vis($('raceDay'))) throw new Error(txt('bigBtn')); if (!/Maya/.test(txt('drvName'))) throw new Error(txt('drvName')); });
  step('wave the green', () => { adv(2.5); ui('#bigBtn'); if (txt('statusPill') !== 'ON TRACK') throw new Error(txt('statusPill')); TAP_AT = 0; });
  step('half an hour in, Sam turns up: Crew today → + Add', () => {
    adv(30); ui('+ Add', '#tab-race'); if (txt('sheetT') !== 'Add a driver') throw new Error(txt('sheetT'));
    fill('#adSName', 'Sam'); ui('#adSBtn'); ui('Done', '#sheetF');
    if (S.drivers.map(d => d.name).join() !== 'Maya,Luc,Marco,Sam') throw new Error(S.drivers.map(d => d.name));
    if (!P.stints.some(x => S.drivers[x.driver].name === 'Sam')) throw new Error('Sam not in the plan');
    if (!/Sam/.test(txt('teamList'))) throw new Error('Sam not in Crew today');
  });
  step('the race carries on', () => { if (txt('statusPill') !== 'ON TRACK' || !live().started) throw new Error('race state lost'); });
});
