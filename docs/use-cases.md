# PitDog use cases and walkthroughs
*28 Nov 2026.* Every use case below is a walkthrough a person would do, step by step, with the button names as they appear.
Each one has an automated test that does exactly those taps in headless Chrome: a step fails if its button isn't on
screen, is covered by something else or is disabled, so a dead end (a screen with no way forward) shows up as a failure.

Run them all with the rest of the suite (`tests/e2e/run.sh`), or one group: `tests/e2e/run.sh wt-a-` (first run and
planning), `wt-b-` (race day), `wt-c-` (team, money, data). `wt-first-race` is the shortest end-to-end path.

**What isn't tapped, and why:** Google sign-in (can't run in a test; simulated, against an in-memory copy of the server)
and the browser's file picker on import (the test hands the chosen file to the app). Time passes on a fake clock.

## Quick path: first race on a new device
**Who / goal:** a crew chief opening PitDog for the first time at the track.
1. On the welcome page, tap **RACE NOW**.
2. Type each driver's name and tap **Add**. Pick the race length (e.g. **2** hours). Tap **RACE NOW**.
3. At the start, tap **GREEN FLAG**. Tap **YELLOW** when a yellow comes out and again when it clears.
4. When the car comes in, tap **PIT IN**: the timer, fuel stepper and next driver show. Tap **PIT OUT** when it leaves.
5. At the checkered flag, tap the big button to see the **debrief**; **Home** then shows it as the last race.

**Expected:** the race is logged and saved, the debrief opens, Home shows the last race.
**Test:** `tests/e2e/scenarios/wt-first-race.js`

## A. First run and planning

### A1. Set up my team (new device)
**Who / goal:** a team owner setting PitDog up properly the week before a race.
1. Open PitDog. On the welcome page, tap **Set up my team**.
2. **Your team:** type the team name, pick the series, tap **Next**.
3. **Your car:** type the car's name. Switch **Fuel unit** to litres if you use litres: the tank and burn numbers convert. Tap **Next**.
4. **Your people:** type each name and tap **Add**. Choose **Crew** for anyone who doesn't drive.
5. Tap **Create team ✓**.
6. Tap **Home**: the next race shows with its drivers and series. Tap **Plan**: the stints are worked out, in your fuel unit.

**Expected:** the team, car (in your unit) and people are saved; crew members aren't put in the driving rotation.
**Test:** `tests/e2e/scenarios/wt-a-setup-team.js`

### A2. Skip setup and plan a race
**Who / goal:** someone planning next month's race at home, before setting up a team.
1. On the welcome page, tap **Skip, go to Home**.
2. Tap **Plan a race**.
3. Under "Who's driving?", type a driver's name and tap **+ Add**. Repeat for each driver.
4. Set the race name, **Series**, **Track** and **Date**. Tap **Create race**.
5. On **Plan**, open **Series rules** to change the max stint or minimum stop: the timeline and stints update.
6. Under **Drivers this race**, use ↑ ↓ to change the rotation and type a driver's max stint for this race.
7. Tap **Copy schedule** (for the team chat), **Print plan** (the paper backup) or **Send plan to teammates**.

**Expected:** a legal plan for the chosen series and track; changes are saved on the device.
**Test:** `tests/e2e/scenarios/wt-a-skip-plan.js`

### A3. Try a simulated race
**Who / goal:** someone curious about PitDog, or a crew practising. Nothing is saved.
1. On the welcome page, tap **Try a simulated race**.
2. The race runs with a demo team. In the SIM bar: tap ▶/⏸ to pause and play, and the speed button (30× → 60× → 120× → 200×) to change speed.
3. Let it run to the checkered flag. The **Simulation complete** summary shows laps, stops, fuel and any rule breaks.
4. Tap **End simulation**.

**Expected:** back on the welcome page; no team or race was saved; the SIM bar is gone.
**Test:** `tests/e2e/scenarios/wt-a-simulator.js`

### A4. Presets and day 2
**Who / goal:** a team that races the same format often and runs Saturday + Sunday weekends.
1. Tap **☰ Menu → Race now**. Pick the hours (e.g. **4**).
2. Tap **☆ Save as a preset** and give it a name (e.g. "Calabogie 4 h"). Tap **RACE NOW**.
3. Race it (or **☰ Menu → End the race now**). The preset is listed on the **Team** tab under Race presets.
4. Next time, tap **☰ Menu → Race now**, tap the preset, then **RACE NOW**: series, hours, track, car and drivers come from the preset.
5. For day 2: **Team → Races**, tap the race, tap **Same team, new day**. The drivers are kept and the date is the next day. Tap **Create day 2**.

**Expected:** the preset starts a race with its saved setup; day 2 copies drivers and car, dated the following day, and opens on Plan.
**Test:** `tests/e2e/scenarios/wt-a-day2-presets.js`

### A5. Strategy Lab
**Who / goal:** a crew chief deciding before race day how to run the stops.
1. On **Home**, tap **Strategy Lab**.
2. Check the drivers' lap times and fuel use in the profile table (edit them if you know better).
3. Tick the strategies to compare, choose **Races per strategy** (20 is quick), tap **Compare**.
4. Read the results. Tap **Use this plan** on the one you want: it's applied and the **Plan** opens.
5. **‹ Plan** returns from the lab.

**Expected:** every ticked strategy is simulated over the same races; the chosen one becomes the race's plan.
**Test:** `tests/e2e/scenarios/wt-a-strategy-lab.js`

### A6. Planning on the iPad
**Who / goal:** the pit-wall iPad the night before, in landscape or portrait.
1. Open PitDog on the iPad: the command center shows the race.
2. Tap **HOME** to leave it. On a landscape iPad, Home's cards sit side by side.
3. Tap **Plan**: the six headline numbers sit in one row and the timeline runs the full width. Change a rule and the timeline follows.
4. **Team** shows its cards in three columns.
5. Tap **⊞ COMMAND CENTER** to go back to the wall view.
6. In portrait, the command center, Home, Plan and the Plan-a-race sheet all fit without scrolling sideways.

**Expected:** nothing cut off or scrolling sideways at 1180×820 or 820×1180.
**Tests:** `tests/e2e/scenarios/wt-a-ipad-plan.js`, `tests/e2e/scenarios/wt-a-ipad-plan-portrait.js`

# Race day: use cases and walkthroughs

Each walkthrough is also an automated test that taps through the app the way a person would. A step fails if the button
isn't on screen, is covered or is disabled, so a dead end shows up as a failing test.

### A7. Adjust the plan by hand
**Who / goal:** the team owner fine-tuning the stints the night before (or the pit wall during the race).
1. Tap **Plan**. The timeline says "drag a stop · tap a stint".
2. Drag a pit stop's handle left or right: both stints change length, and a label shows the stop time. It stops at the
   limit (max stint, fuel range, the mandatory stop) and says which.
3. Tap a stint (or its row in the stint table): pick its **Driver**, move its stop with **−5 / +5**, **Split** it in two
   or **Remove stop**. The timeline now says **MANUAL**.
4. Anything that breaks a rule shows as a warning under the timeline; it isn't silently fixed.
5. Tap **Automatic** to go back to the planner's plan.

**Expected:** the manual plan is saved and shared with the team; on race day its stop times are the targets, and stops
already made stay fixed.
**Test:** `tests/e2e/scenarios/wt-a-plan-edit.js`

### A8. Lay out the season, then plan one race at a time
**Who / goal:** the team owner putting the year's races in, then planning each weekend.
1. Tap **Team**, then **Calendar ›** on the Season card (or **Home → Season**).
2. Races coming up are listed by date, finished ones below. Tap **+ Add race** to add one.
3. On a race, tap **Plan this race**. The Plan tab opens with "Plan for" and the race's name, date and track.
4. Follow the numbered steps: **Drivers**, **Race & rules**, **Car**, then **Fine-tune stints** on the timeline.
   Changes save as you make them; there's nothing to apply.
5. Tap **Switch race** to plan a different one. A finished race's card opens its **Debrief**.

**Expected:** each race keeps its own plan; the Plan tab always says which race it's showing.
**Test:** `tests/e2e/scenarios/wt-a-season.js`

## B. Race day

### B1. A whole race day on a phone
**Who / goal:** the crew member holding the pit-wall phone runs a Lucky Dog day from green flag to debrief.

1. On the race screen, tap **GREEN FLAG** at the start. The big number counts down to the first stop.
2. A yellow comes out about 8 minutes before the stop is due: tap **YELLOW**. The big number turns to **PIT NOW**, because a stop under yellow costs less.
3. When the car comes in, tap **PIT IN**. The pit card shows the stop timer, the stop type, the fuel and the next driver.
4. Adjust the fuel with **+** and **−** (half a jug at a time).
5. Tap **Filled to full** off and back on.
6. Tap **Marco** under Next driver.
7. Once the minimum stop time is served, tap **PIT OUT**.
8. A **Logged** line appears at the top. Tap **Fix**, add half a jug, then tap **Save**.
9. Tap **YELLOW** again when the yellow clears.
10. At the next stop, tap **PIT IN**, choose **Driver** (driver change only, no fuel), tap **Paul**, then tap **PIT OUT**.
11. Tap **RED** and confirm. Tap **RED** again when the race restarts.
12. If you tap **PIT IN** by mistake, tap **UNDO** to remove it.
13. Tap **Race log** to see every stop and flag, then tap **‹ Race** to go back.
14. Run the remaining stops. At the flag the big button offers the debrief: tap it.
15. Type notes in the debrief. They're saved with the race.

**Expected:** every stop, flag and driver change is logged as tapped. The fix changes the logged fuel. The debrief shows the stops table and the plan at the green against what happened.
**Test:** `tests/e2e/scenarios/wt-b-phone-race-day.js`

### B2. Race day on the iPad command center
**Who / goal:** the pit-wall lead runs the race from an iPad in landscape (1180×820).

1. Tap **GREEN FLAG**.
2. Tap **YELLOW**, then **YELLOW** again to clear it.
3. Tap **PIT IN**.
4. Under Stop type, tap **Fix** and then **Fuel**.
5. Use the fuel **−** and **+**, and toggle **Filled to full**.
6. Tap **Marco** under Next driver, then tap **PIT OUT**.
7. In the flag bar, tap **Fix**. Take the fuel down to none and tap **Save**.
8. Tap **RED** and confirm, then tap **RED** again. Tap **UNDO** to remove the last entry.
9. Tap **SKIN**, choose **Sunlight**, then tap **Done**.
10. Tap **MENU**, then **Close**.
11. Tap **HOME** to leave the command center. Tap **Race**, then **COMMAND CENTER** to come back.

**Expected:** the command center drives the race exactly like the phone. The skin changes, and leaving and coming back keeps the race state.
**Test:** `tests/e2e/scenarios/wt-b-ipad-command-center.js`

### B3. A phone on its side
**Who / goal:** a crew member props the phone sideways (about 844×390).

1. Tap **GREEN FLAG**. The countdown, the big button and **YELLOW**, **RED** and **UNDO** are all on screen.
2. Tap **PIT IN**. The stop timer, the fuel stepper, the next driver and **PIT OUT** are on screen without scrolling.
3. Tap **+** for half a jug, then tap **Luc**.
4. Scroll down to Stop type, tap **Driver**, then tap **Fuel**.
5. Tap **PIT OUT**.
6. Tap **Home**, then **Race**.

**Expected:** no command center on a phone. The race controls stay on screen in landscape, and other tabs use the full width.
**Test:** `tests/e2e/scenarios/wt-b-phone-landscape.js`

### B4. The command center on an iPad in portrait
**Who / goal:** the pit wall stands the iPad upright (820×1180).

1. Tap **GREEN FLAG**, then **PIT IN** when the car comes in.
2. Every pit control is on screen at once: the timer, stop type, fuel, Filled to full, the next driver, **PIT OUT**, **YELLOW**, **RED** and **UNDO**.
3. Tap **+**, tap **Luc**, then tap **PIT OUT**.

**Expected:** Luc is logged as going out, and the next-stops list shows the plan.
**Test:** `tests/e2e/scenarios/wt-b-ipad-portrait.js`

### B5. Pit board, help mode and the race menu
**Who / goal:** a crew member signals the driver, a new crew member learns the screen, and the race lead ends the race early.

1. Tap **PIT BOARD**. It suggests **BOX +N** laps and who's next.
2. Tap **STAY OUT**. The message fills the screen; tap it to close.
3. Type your own message and tap **Show**.
4. Tap **?** to turn on help mode.
5. Tap **PIT IN**. It explains the big button and logs nothing.
6. Tap **YELLOW** to see what YELLOW means.
7. Tap **Done** on the help bar. **PIT IN** works again.
8. Open the menu (**☰**) and tap **Sound alerts** to turn them off, then on again.
9. In the menu, tap **End the race now**. The race is saved and the debrief opens.

**Expected:** board messages show full screen, help mode never logs anything, and ending early saves the race.
**Test:** `tests/e2e/scenarios/wt-b-pit-board-help.js`
**Known issue:** on a phone the help card opens over the bottom buttons, covering **YELLOW**, **RED** and **UNDO**. You have to close the card (**✕**) before you can tap the next thing you want explained.

### B6. The phone reloads mid-race
**Who / goal:** a crew member's phone sleeps, restarts or updates during a stop.

1. Log the green, a stop (Marco out) and PIT IN for stop 2.
2. Close and reopen the app 1:30 into that stop.
3. It opens on the race screen, still in the pits for stop 2. The timer reads 1:30 and keeps running, and the log is unchanged.
4. Tap **PIT OUT** when the stop is done.
5. Reload again on track. The countdown to the next stop is the same.

**Expected:** nothing is lost or reset by closing the app at any point in the race.
**Test:** `tests/e2e/scenarios/wt-b-reload-midrace.js`

## C. Team, money, sync and device data

Each use case below is walked through in a test by tapping only what's on screen. If a step has no visible way forward, the test fails.

### C1. Set up people and cars
**Who / goal:** the team owner gets the roster and cars right before the season.
1. Tap **Team** in the tab bar.
2. Under People, tap **+ Add**. Enter a **Name**, pick a **Role** and a colour, then tap **Save**.
3. Tap the person to edit them (role, max stint), then tap **Save**.
4. Tap someone who's in an upcoming race, then tap **Remove**. The confirm says which upcoming races they'll come off.
5. Under Cars, tap **+ Add**, enter a name and tank size, then tap **Save**.
6. Tap the new car and switch **Fuel unit** to litres. The tank and burn convert as you switch. Tap **Save**.
7. Tap the car again, then tap **Remove**. A car used by a race offers no Remove.

**Expected:** the lists update straight away. A removed person comes off upcoming races, while finished races and team money keep their name. Car numbers stay correct in the new unit.
**Test:** `tests/e2e/scenarios/wt-c-people-cars.js`

### C1b. Add a track PitDog doesn't list
**Who / goal:** a team racing at a local circuit that isn't in the list.
1. Tap **Team**. On the Your tracks card, tap **+ Add** (or in **Plan → Race → Track**, pick **+ Add your own track…**).
2. Type the **Name** and the **Lap length** (pick km or miles).
3. For the weather: type the nearest town and tap **Find**, then tap the right place; or at the track tap **Use my location**; or type the latitude and longitude. The location is optional.
4. Tap **Save**. The track is at the top of every track list (Plan, Race now, new race) for the whole team; from Plan it's picked for the race straight away.

**Expected:** races there count distance (season, car service) from the lap length and get the forecast and radar from the location. A track used by a race can't be removed; crew see tracks read-only.
**Test:** `tests/e2e/scenarios/tracks-own.js`; syncing in `wt-c-sync-team.js`

### C2. Do the books after a race weekend
**Who / goal:** the team member who keeps the books records what everyone paid and squares the team up.
1. Run the race. To finish early: **Menu (☰) → End the race now**. Seat time is now known.
2. Tap **Team**. On the Team money card, tap **+ Expense**.
3. Enter the amount, **What for** (e.g. Entry fees), a note, **Paid by** and **For** (the race), then tap **Save**. The sheet previews each person's share before you save.
4. Tap **Expenses, balances and settle up**.
5. Set **Show** to the race. Under "How this race's costs are split", tap **By seat time**.
6. Tap **+ Expense** for a fuel bill, set **Split** to **Fixed shares** and give the shares (e.g. 2 / 1 / 1), then tap **Save**. The **For** field starts on the race you're viewing.
7. Set **Show** back to Whole season. Tap **Record a payment** (who paid whom, how much), then tap **Save**.
8. In Settle up, tap **Paid** on each suggested payment. The balances read "square".
9. Tap an entry to edit it (change the amount, then **Save**), or tap it and **Delete**.
10. Set **Show** to a car. It includes the car's own costs and the costs of the races it ran.
11. Change the **Currency symbol** (e.g. €).

**Expected:** shares follow the most specific rule: the expense's own split, then the race's rule, then the team rule, then equal. Balances add up to zero, and Settle up uses the fewest payments.
**Test:** `tests/e2e/scenarios/wt-c-money.js`

### C2b. Look after the car: service plan and log
**Who / goal:** the team member who wrenches on the car between races keeps a record and knows what's due.
1. Tap **Team**. On the Car service card, tap **Service log and what's due**.
2. Tap **Add a starter list** (oil and filter, brake pads, nut and bolt check, brake fluid, extinguisher, harness expiry). Tap a job to change it: every N **races**, **km/mi raced**, **hours in the car**, **months**, or **by a date** (an expiry); whichever comes first. **+ Item** adds your own.
3. Tap **Done** on a job. Set the **Date** (backdate it to log the last time it was done), **Where**, **Done by** and a note. An **Amount** goes to Team money for this car, with who paid. Tap **Save**.
4. Tap **+ Track session** for a test day: distance and hours add to the counters.
5. Race. Finished races count by themselves: races, distance (laps × track length) and time in the car.
6. On the debrief, the car card offers **Log work on** the car (a Fix stop is a reminder).
7. On **Home**, the next race warns **Before this race:** with any job that's due, or would run out during that race. Tap it to open Car service.

**Expected:** each job counts from the last time it was logged; due now is red, due before the next race or soon is amber. Anyone on the team logs work; only the owner and pit wall change the plan. On a shared team it syncs like Team money.
**Test:** `tests/e2e/scenarios/wt-c-service.js`, `service.js`; syncing in `wt-c-sync-team.js`

### C3. Put the team online and bring in the crew
**Who / goal:** the team owner on the iPad shares the team, and a crew member joins on their phone.
1. Owner, signed in with Google: tap **Team**, then **Put "team" online**. The join code and **Send the invite link** appear.
2. Crew, opening PitDog for the first time: on the welcome page, tap **Have a join code? Join your team**. Sign in, type the code (any case), then tap **Join**. They join as crew.
3. Owner: in the members list on the Team sync card, change the crew member's role (e.g. Pit wall).
4. Owner: tap **New code (the old one stops working)**. The old code and invite links stop working, and current members stay on.
5. Crew: on the Team tab, tap **+ Expense** and save it. The owner sees it in Team money. The owner's service plan (Car service → Add a starter list) reaches the crew phone; the crew taps **Done** on the oil, and the owner sees it in the service log.
6. Crew: tap **Stop syncing here**. The phone keeps its copy and leaves the team.
7. Owner: tap **Team → Edit → Delete team** and type the team name. It's deleted for everyone, and this device returns to the welcome page.

**Expected:** each device sees the others' changes. Codes and roles behave as above. Deleting a team needs the owner and the typed name.
**Test:** `tests/e2e/scenarios/wt-c-sync-team.js` (Google sign-in and the server are simulated)

### C4. Move data, restore a backup, start over; look and sound
**Who / goal:** a crew member moving to a new phone, or tidying up a test device.
1. Tap **Team**, then under Data on this device tap **Export all data (file)**. A `pitdog-<team>-<date>.json` file downloads.
2. Tap **Import data from a file** and choose that file. It replaces what's on the device, and a backup of the current data is kept.
3. Tap **Restore a backup (n)** and pick one (e.g. "before import").
4. Under Look, tap a skin (e.g. **Sunlight**, then **Night race**).
5. Tap **Menu (☰)**, then **Sound alerts**, to turn them off. Tap it again to turn them on.
6. Tap **Reset everything**. The device goes back to the welcome page, and a backup is kept.

**Expected:** export and import round-trip the whole team. Every replace, restore or reset keeps a backup first.
**Test:** `tests/e2e/scenarios/wt-c-device-data.js` (choosing the file in the browser's file picker is simulated)

### C5. Plan at a desk in a laptop browser
**Who / goal:** the team owner planning the season on a 1440×900 screen.
1. Open **Home**. The cards sit in rows across the screen.
2. Tap **Team**. The team name spans the top, with people, cars and races in rows below.
3. Tap **Expenses, balances and settle up**, then **‹ Team**.
4. Tap **Plan**. The six headline numbers sit in one row, and the timeline and stints span the page.
5. Tap **Home**.

**Expected:** cards side by side share the same top and height. Nothing covers a button.
**Test:** `tests/e2e/scenarios/wt-c-wide-browser.js`

### C6. One account, several teams
**Who / goal:** someone who races with two teams (or owns one and crews for another), on the same phone.
1. Tap **Team → Your teams** (or Menu → **Your teams**). The team in use is marked **IN USE**.
2. To join another team, type its **join code** and tap **Join**. It's added to your list; your current team stays on the device.
3. Tap a team in the list to switch to it. Its races, plans and money come back instantly, even with no signal.
4. **+ New team** opens the team setup (name and series, car, people) straight away. **Cancel** keeps the team you're on; **Create team** puts it aside (still under Your teams) and opens the new one's Team tab.
5. On a new phone, sign in on the Team tab: your teams online are offered; tap one to download it.
6. **Remove from this device** forgets a team here only (a backup is kept); online it stays as it was.

**Expected:** nothing is replaced or lost by joining or switching; entries logged without signal wait with their team and go up when you switch back with signal.
**Test:** `tests/e2e/scenarios/teams.js` (two accounts, three devices, against the in-memory server)

## D. Race day: the Race tab is for today's race

Plan is for races on any day. The Race tab is only for today's: before the green it says **No race today**, asks **Who's driving?**, or is ready for **GREEN FLAG**; then racing and finished as before. It never waves the green on a race that isn't today's or has no drivers.

### D1. The race is planned for another day
**Who / goal:** the owner opens the app on Tuesday; the race is Saturday.
1. Tap **Race**. It says **No race today**, with the next planned race (day, series, track, drivers) and **Open in Plan** / **Race it today**. The pill reads NO RACE TODAY; the big button is **RACE NOW** (start a race for right now); there are no flag buttons.
2. Tap **Open in Plan** to work on Saturday's plan.
3. If plans change, tap **Race it today**: the race moves to today and GREEN FLAG appears.

**Expected:** no GREEN FLAG for a race on another day; Saturday's race isn't touched by RACE NOW.
**Test:** `tests/e2e/scenarios/wt-b-race-not-today.js`, `cc-race-day.js` (the same card on the iPad command center)

### D2. A new team goes straight to the Race tab
**Who / goal:** someone who skipped the welcome and wants to race now.
1. Tap **Race**. It asks **Who's driving?**: team members as chips, or a name box. The big button says **ADD A DRIVER**.
2. Add a name: the race is ready. Tap **+ Driver** on the race card to add the rest (the sheet stays open for several).
3. Tap **GREEN FLAG**.
4. Mid-race, someone turns up: **Crew today → + Add**. The plan re-evens the seat time with them in it.

**Expected:** no placeholder drivers, no GREEN FLAG without drivers, drivers can be added from the Race tab before and during the race.
**Test:** `tests/e2e/scenarios/wt-b-race-first-drivers.js`

### D3. Opening the app on race day
**Who / goal:** a crew member opens PitDog at the track; the team planned today's race and another for later.
1. Open the app. Today's planned race is the one in hand, on the Race tab.
2. Planning tomorrow's race on race day is respected while the app is open; the Race tab's card then offers today's race (**Race it**).

**Test:** `tests/e2e/scenarios/race-day-open.js`

## Dead-end sweep
`dead-end-sweep.js` (phone) and `dead-end-sweep-ipad.js` (command center + wide tabs) visit every tab and the menu in nine situations (new device, empty team, no drivers, another day, race day before the green, on track, in the pits, finished, simulator) and fail on: placeholder drivers on screen, a problem message ("add at least one driver") with no way to fix it on that screen, GREEN FLAG when the race can't start, an empty card, or a button with nothing wired to it. Add a situation there when a new kind of state appears.

