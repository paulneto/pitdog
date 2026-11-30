// @window 1180,963
// On the command center the PitDog logo does what HOME does.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'cc'); } catch (e) {}
  fresh(); applyView();
  expect(document.body.classList.contains('cc-on'), 'command center on');
  click('ccLogo');
  expect(!document.body.classList.contains('cc-on') && $('tab-home').classList.contains('on'), 'the logo leaves the command center for Home');
});
