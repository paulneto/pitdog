// @window 500,900
// WALKTHROUGH · A race weekend's money, by taps: finish the race (so seat time exists), log expenses from the Team
// money card, split this race by seat time, give one expense its own fixed shares, record a payment, settle up,
// edit and delete an entry, filter by race and car, and change the currency symbol.
// Who: the team member who keeps the books after a race weekend.
__run(() => {
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }, { name: 'Marco', max: 120 }]; s.race.track = 'none'; s.race.date = todayISO(); s.race.name = 'Saturday'; });
  const [P_, L_, M_] = DB.team.members.map(m => m.id), rid = activeRace().id;
  // --- a short race run by taps, ended from the menu
  step('run the race: GREEN, a stop, then Menu → End the race now', () => {
    ui('Race', '.tabbar'); adv(2.5); ui('#bigBtn'); adv(70); ui('#bigBtn'); adv(5.2); ui('#bigBtn'); adv(50);
    ui('#menuBtn'); ui('End the race now', '#sheetB');
    if (!$('tab-debrief').classList.contains('on')) throw new Error('no debrief');
    const r = DB.races.find(x => x.id === rid); if (!(r.status === 'done' && r.summary && r.summary.seat)) throw new Error('race not saved with seat time');
  });
  step('Team → Team money card → + Expense', () => { ui('Team', '.tabbar'); ui('#addExpense'); if (!/Add expense/.test(txt('sheetT'))) throw new Error(txt('sheetT')); });
  step('entry fee for Saturday, paid by Paul', () => {
    fill('#xAmt', '600'); fill('#xCat', 'entry'); fill('#xNote', 'Saturday entry'); fill('#xBy', P_); fill('#xFor', 'race:' + rid);
    if (!/Paul \$200\.00/.test(txt('xPrev'))) throw new Error('preview: ' + txt('xPrev'));
    ui('Save', '#sheetF'); if (!moneyItems().some(e => e.amt === 60000 && e.race === rid)) throw new Error('not saved');
  });
  step('open the money screen', () => { ui('Expenses, balances and settle up'); if (!$('tab-money').classList.contains('on')) throw new Error('not on money'); });
  step('show Saturday and split its costs by seat time', () => {
    fill('#mFilter', 'race:' + rid); ui('By seat time', '#mRuleChips');
    const r = ruleFor(rid); if (!r || r.m !== 'seat') throw new Error('rule not set');
    const s = splitOf(moneyItems().find(e => e.cat === 'entry')); const seat = raceSeat(rid);
    if (s.m !== 'seat' || !seat) throw new Error('entry not split by seat time');
    if (!/each person’s share of this race/i.test(txt('moneyBody'))) throw new Error('no per-person share for the race');
  });
  step('fuel, paid by Luc, with its own fixed shares (Paul 2, Luc 1, Marco 1)', () => {
    ui('#mAdd'); if (val('xFor') !== 'race:' + rid) throw new Error('For did not default to the race');
    fill('#xAmt', '200'); fill('#xCat', 'fuel'); fill('#xBy', L_); fill('#xSplit', 'shares');
    fill(`[data-xsh="${P_}"]`, '2'); fill(`[data-xsh="${L_}"]`, '1'); fill(`[data-xsh="${M_}"]`, '1');
    if (!/Paul \$100\.00/.test(txt('xPrev'))) throw new Error('preview: ' + txt('xPrev'));
    ui('Save', '#sheetF');
    const s = splitOf(moneyItems().find(e => e.cat === 'fuel')); if (s.src !== 'own' || s.parts[P_] !== 10000) throw new Error(JSON.stringify(s.parts));
  });
  step('back to the whole season; Record a payment: Marco paid Paul $50', () => {
    fill('#mFilter', 'all'); ui('Record a payment');
    fill('#yFrom', M_); fill('#yTo', P_); fill('#yAmt', '50'); ui('Save', '#sheetF');
    if (!moneyItems().some(e => e.k === 'pay' && e.amt === 5000)) throw new Error('payment not saved');
  });
  step('Settle up → Paid on each suggested payment: everyone square', () => {
    const n = document.querySelectorAll('#moneyBal [data-settle]').length; if (!n) throw new Error('no settle-up suggestions');
    for (let i = 0; i < n; i++) ui('Paid', '#moneyBal');
    if (!Object.values(balances()).every(v => v === 0)) throw new Error('not square: ' + JSON.stringify(balances()));
    if (!/square/.test(txt('moneyBal'))) throw new Error('balances card does not say square');
  });
  step('tap the entry fee to edit it: $650', () => {
    const e = moneyItems().find(x => x.cat === 'entry'); ui(`#moneyList [data-eid="${e.id}"]`);
    fill('#xAmt', '650'); ui('Save', '#sheetF');
    if (!moneyItems().some(x => x.cat === 'entry' && x.amt === 65000) || moneyItems().some(x => x.id === e.id)) throw new Error('edit not applied');
  });
  step('a car expense, then delete it', () => {
    ui('#mAdd'); fill('#xAmt', '80'); fill('#xCat', 'repairs'); fill('#xFor', 'car:' + activeRace().carId); ui('Save', '#sheetF');
    fill('#mFilter', 'car:' + activeRace().carId);
    if (!/Repairs/.test(txt('moneyBody')) || !/Entry fees/.test(txt('moneyBody'))) throw new Error('car view should show its repairs and its race costs');
    const e = moneyItems().find(x => x.cat === 'repairs'); ui(`#moneyList [data-eid="${e.id}"]`); ui('Delete', '#sheetF');
    if (moneyItems().some(x => x.id === e.id)) throw new Error('not deleted');
  });
  step('currency symbol € shows everywhere', () => {
    fill('#mFilter', 'all'); fill('#mCur', '€');
    if (!/€/.test(txt('moneyBal')) || !/€/.test(txt('moneyList'))) throw new Error('no € on screen');
  });
  step('the Team card sums it up', () => { ui('‹ Team'); if (!/logged/.test(txt('moneySum'))) throw new Error(txt('moneySum')); });
});
