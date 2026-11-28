// @window 820,1323
// WALKTHROUGH · iPad in portrait (820×1180): command center, Home and Plan readable without sideways scrolling.
// Who: the pit-wall iPad propped up in portrait.
__run(() => {
  try { localStorage.setItem('pitdog_view', 'auto'); } catch (e) {}
  fresh(s => { s.drivers = [{ name: 'Paul', max: 120 }, { name: 'Luc', max: 120 }]; s.race.track = 'glen'; s.race.date = addDaysISO(todayISO(), 1); });
  applyView(); go('race');
  const noSideScroll = () => { if (document.scrollingElement.scrollWidth > innerWidth + 1) throw new Error('page scrolls sideways: ' + document.scrollingElement.scrollWidth); };
  step('viewport is an iPad in portrait', () => { if (innerWidth !== 820 || Math.abs(innerHeight - 1180) > 2) throw new Error(innerWidth + 'x' + innerHeight); });
  step('the command center fits in portrait', () => { if (!document.body.classList.contains('cc-on')) throw new Error('no command center'); noSideScroll(); });
  step('HOME → Home', () => { ui('#ccHome'); if (!$('tab-home').classList.contains('on')) throw new Error('not on Home'); noSideScroll(); });
  step('Plan: the stints table fits', () => { ui('Plan', '.tabbar'); if (document.querySelectorAll('#plan tr').length < 3) throw new Error('no stints'); noSideScroll(); const t = $('plan').getBoundingClientRect(); if (t.right > innerWidth) throw new Error('table runs off the right edge'); });
  step('Plan a race from Home opens the sheet, readable', () => { ui('Home', '.tabbar'); ui('#hNew2'); if (!/New race/.test(txt('sheetT'))) throw new Error(txt('sheetT')); const sh = document.querySelector('.sheet').getBoundingClientRect(); if (sh.right > innerWidth || sh.left < 0) throw new Error('sheet off screen'); ui('Cancel', '#sheetF'); });
});
