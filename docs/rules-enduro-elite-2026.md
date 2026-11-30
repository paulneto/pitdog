# Enduro Elite: rules PitDog enforces (2026)
Source: Enduro Elite Official 2026 Rule Book, version 1.2 (https://enduroelite.ca/2026-rules, PDF "2026 Rule Book - EnduroElite - FINAL V"). Enduro Elite was Lucky Dog Racing Canada; it's a separate Canadian entity loosely affiliated with the Lucky Dog Racing League (§24), with its own rules. 2026 events: Shannonville (Apr 25–26, Aug 1–2), Calabogie (Jun 13–14), CTMP (Jul 4–5, Aug 29–30) (§18). **Always check the event information emails.** The 2027 rule book was "coming soon" as of 30 Nov 2026.

| Rule | Rulebook | In PitDog |
|---|---|---|
| Drivers' meeting 8:00, race on track 9:00; green after a parade lap. **Checkered at the designated scheduled end (usually 5 pm) regardless** of when the green fell, breaks, postponements or red flags | §10, §10.1.2, §10.1.4 | `sched`: race clock zero = scheduled start; checkered = scheduled end. Default 09:00–17:00 is set per race in Plan |
| **Driver stints max 2 h (120 min)**, watched via MyLaps | §11.2 | `maxStint 120` |
| **60-min break** between a driver's stints | §11.3 | `rest 60` |
| Pit stops, driver changes and fuelling allowed **any time except Red Flag / Black-Flag-All** | §11.4, §15 | `pitsUnderYellow 1`; RED banner |
| **Fuel stop: "pit stop + in lap" or "pit stop + out lap" ≥ class breakout + 3 min**, time-managed by the team (e.g. breakout 1:30 → 4:30 or slower). Too early = drive-through + the time difference | §8.1, §11.5 | `minStop 3`*: a 3:00 stationary stop always satisfies it (no in-/out-lap can be faster than the breakout). Teams that time the in-lap can stop shorter; PitDog doesn't model the in-lap |
| Stops without fuel have **no time requirement** | §11.6 | `minApplies fuel` |
| **No mandatory stop count / interval** | (none in the book) | `mandEvery 0`, `mandatory 0` |
| Full-course yellow: pack behind the pace car; **pit-in open at all times**, pit-out closed until the pack passes | §10.1.3, §15 | `pitsUnderYellow 1`; cheap-stop tip window 20 min (PitDog's own heuristic) |
| Red: no work, no fuelling. Black flags all-around: driver changes OK, **no work and no fuelling** | §15 | (crew judgement; RED banner) |
| Fuel only on pit lane; non-leaking racing jugs, dry-break OK; **no funnels or pumps**; one jug over the wall at a time; only the suited fueller touches the jug; kill switch off; no work during fuelling; max 5 over the wall; 10-lb ABC extinguisher person; drip pan ≥ 1 gal | §8.2–8.9 | Pit-screen reminders |
| **Total fuel system capacity 24 US gal / 91 L** (cells, auxiliary and surge tanks; surge ≤ 0.5 gal) | §5.12.1, §5.12.4 | `fuelMax 24` plan warning |
| Working on a car on pit lane limited to 30 min | §11.16 | (not modelled) |
| Pit lane 40 km/h | §11.8, §12.2 | (info only) |
| Classes GT1 / GT2 / GT3; a lap under the class breakout deletes 1 lap (e.g. Shannonville GT2 2:03, CTMP GT2 1:39) | §10, §19 | (not modelled: needs lap times) |
| Solo class gets its own checkered flag 60 min after the green | §3.1.1 | (not modelled: PitDog plans team races) |
| Winner = most laps in class at the checkered flag (MyLaps) | §16 | (debrief counts estimated laps) |

\* PitDog assumption, marked in the app: the 3:00 fuel-stop minimum is a safe plan, not the rule itself.
