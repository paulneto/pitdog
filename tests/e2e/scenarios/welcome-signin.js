// @window 500,900
// A returning racer on a new device: the welcome offers "Already on a team? Sign in", which lands on the Team tab's
// sign-in card (signing in then brings their teams online back). No "create account": signing in with Google is the account.
__run(() => {
  step('the welcome offers sign-in for people already on a team', () => {
    if (!welcomeOn()) throw new Error('no welcome on a new device');
    if (!__find('Already on a team? Sign in')) throw new Error('no sign-in link. On screen: ' + onScreen());
    if (seen('create account')) throw new Error('welcome should not offer "create account"');
  });
  step('tap it: the Team tab, with the Google sign-in card in view', () => {
    ui('Already on a team? Sign in');
    if (welcomeOn()) throw new Error('welcome still open');
    if (!$('tab-team').classList.contains('on')) throw new Error('not on the Team tab: ' + document.body.dataset.tab);
    if (!$('gbtn')) throw new Error('no Google sign-in button on the sync card: ' + txt('syncBody').slice(0, 120));
    if (!/Sign in with Google/.test(txt('syncBody'))) throw new Error('sign-in hint missing');
  });
  step('nothing was lost or invented: an empty local team, still usable offline', () => {
    if (!DB || DB.team.members.length !== 0) throw new Error('expected an empty team');
    go('race'); go('home');
  });
});
