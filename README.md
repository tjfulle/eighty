# Eighty

Baseball training for one athlete. Working name. Setup, the week, today's plan, logging workouts, metrics, events and GitHub backup work.

| File | What it does |
|---|---|
| `src/drills.js` | the shipped drill library |
| `src/routines.js` | the shipped routines, and what a routine asks of the arm and legs |
| `src/records.js` | every kind of record that is stored, and what makes one valid |
| `src/store.js` | keeps records on the device and syncs them to the athlete's private GitHub repo |
| `src/planner.js` | holds the typical week he starts from, and picks each day's workouts from the week he accepted |
| `src/history.js` | bests, next weights and trends, worked out from sessions |
| `src/days.js` | dates |
| `src/main.js` | starts the app and shows the right screen |
| `src/setup.js` | the setup questions, and the profile page that changes them later |
| `src/pick.js` | what's in each workout, turned on or off |
| `src/week.js` | the week he trains by, as a grid he can change |
| `src/metrics.js` | the progress page: test numbers, lifts, and the log |
| `src/events.js` | showcases, tryouts and games |
| `src/settings.js` | connecting the device to the GitHub repo, as a new athlete or an existing one, and logging out |
| `src/today.js` | the front page, and swapping today's workout |
| `src/art.js` | the pictures on the front page |
| `src/builder.js` | the drill library, and building a routine |
| `src/share.js` | a routine as a link, and checking one that comes in |
| `src/workout.js` | a workout in progress, and finishing it |
| `src/ui.js`, `src/sound.js` | helpers every screen uses |

`npm test` runs everything. No build step and no dependencies.

## Rules to keep

- 80/20: build what most athletes will use, and leave the rest out.
- A session is a copy of what was done. Changing a routine never changes the past.
- Drill and routine ids are never changed or reused. `test/ids.txt` holds them all.
- Drills and routines are hidden, not deleted.
- Only store what can't be worked out from something else.
- The arm rules run last in `planDay`, so nothing can bring back a hard throw.
- A workout only starts through `start` in `main.js`, which checks the arm rules.
- A shared link is written by someone else. Only what `share.js` lets through is used.
- When the shape of the records changes, raise `VERSION`. An older app then refuses to write to the file.
