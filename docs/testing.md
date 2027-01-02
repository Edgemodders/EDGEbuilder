---
title: Tests
---

# <span class="y">Tests</span>

Every test run on EDGEbuilder so far: how to run it again, what to expect, and what it showed. Each phase ends with the owner's in-game test on the dev PC. The phase pages ([B1](b1-test.md), [B2a](b2-test.md), [B2b](b2b-test.md)) keep the full steps and every log reading; this page gathers them in one place. New tests are added here when they are first run.

EDGEdeck was called REDdeck up to 0.26.6; this page uses the new name throughout.

Last updated 2026-10-30.

## At a glance

| Test | Kind | Phase | Last run | Result |
|---|---|---|---|---|
| [Type check and build](#type-check-and-build) | Automated | B1 on | 2026-11-03 (0.6.0) | Pass |
| [Smoke test](#smoke-test) | Automated, needs REDbridge and the game files | B1 on | 2026-11-03 (0.6.0) | Pass (the scenes and Library part; the bridge part unchanged since 0.4.0) |
| [Page check in REDnode's host](#page-check-in-rednodes-host) | By hand, no game | B1 on | 2026-11-03 (0.6.0) | Pass |
| [B1 Browse and drop](#b1-browse-and-drop) | In the game | B1 | 2026-10-13 (0.1.1) | Pass |
| [B2a Position](#b2a-position) | In the game | B2a | 2026-10-14 (0.2.0) | Pass |
| [B2b Camera](#b2b-camera) | In the game | B2b | 2026-10-14 (0.3.0) | Pass |
| [B2b retest](#b2b-retest-in-032) | In the game | B2b | 2026-10-16 (0.3.2) | Pass |
| [0.3.4 check on game 2.5](#034-check-on-game-25) | In the game | B2b | 2026-10-29 (0.3.4) | Pass |
| [Bake probe](#bake-probe) | In the game, no EDGEbuilder | Bake probe | 2026-10-30 (REDbridge 0.11.0) | Pass (both rounds) |
| [B2c Mod assets](#b2c-mod-assets) | In the game | B2c | 2026-10-30 (0.4.1) | Pass |
| [B3-1 Arrange](#b3-1-arrange) | In the game | B3 | 2026-11-02 (0.5.8) | Pass (0.5.0 to 0.5.7 found and fixed: modifier keys, Esc, far-away previews, a busy bar, the Scene tab after a drop, copy, cut and paste) |
| [B3-2 Save](#b3-2-save) | In the game | B3 | 2026-11-04 (0.6.2) | Pass, but for step 19, which waits for REDnode #41; Close, steps 24 to 27, passed on 0.6.4; steps 19 and 28 to 31 passed on 0.6.5; 32 to 34 passed on 0.6.7; released as 0.6.7 |
| [B4 Bake](#b4-bake) | In the game | B4 | | Round 3, the solid probe, passed on 2026-11-05: a Kinematic instanced destructible mesh is solid; `worldCollisionNode` boxes as written did nothing. **B4-1, the Bake tab, passed in game on 2026-11-05 on 0.7.1**, all 16 steps; released as 0.7.3. **B4-2, the Solid switch, passed in game on 2026-11-08** on 0.8.0 and 0.8.1, all 22 steps; Seen from reaches its distance with REDbridge 0.12.1 |
| [B3c NPCs](#b3c-npcs) | In the game | B3c | 2026-11-12 (0.10.9) | Pass; released as 0.10.9 |
| [B2d Import a model](#b2d-import-a-model) | In the game | B2d | 2026-11-18 (0.11.0, 0.11.1) | Pass: B2d-1 on 0.11.0, its retest on 0.11.1 |
| [D0 Doors probe](#d0-doors-probe) | In the game, no EDGEbuilder | Doors | 2026-11-19 (probe 0.1.1) | Pass |
| [D1a Remove from world](#d1a-remove-from-world-0120) | In the game | D1 | 2026-11-19 (0.12.1) | Pass |
| [D1b Bake removals](#d1b-bake-removals-0122) | In the game | D1 | 2026-11-19 (0.12.2) | Pass; D1 released as 0.12.5 |
| [Remove Doors 0.1.0](#remove-doors-010-a-small-rednode-app) | In the game | Remove Doors | 2026-11-19 (0.1.0) | Pass; released |
| [D2 Open, close, lock](#d2-open-close-lock-0130) | In the game | D2 | 2026-11-23 (0.13.0, 0.13.1) | Pass (step 12 as R1 to R5 on 0.13.1) |
| [S1 Sectors](#s1-sectors-0130) | In the game | S1 | 2026-11-23 (0.13.0 to 0.13.2) | Pass |
| [Project picker](#project-picker-0130) | In the game | Project picker | 2026-11-23 (0.13.1) | Pass; 0.13.2 released |
| [Previews, the Explorer, the Library drawer and Drop at click's outline](#previews-the-explorer-the-library-drawer-and-drop-at-clicks-outline-0140) | In the game | 0.14.0 | 2026-11-24, 2026-11-27 | Pass: steps 1 to 35 on 2026-11-24, 36 to 67 and six rechecks on 2026-11-27, on test 26 last (67 steps, P1 to P7); 0.14.0 released |
| [T0 Tools probe](#t0-tools-probe) | In the game | T0 | 2026-12-03 (test 32) | Pass (10 steps; checked in REDnode's host on 2026-11-24) |
| [Drops with no scene open](#drops-with-no-scene-open-0141) | In the game | 0.14.1 | 2026-12-03 (test 33) | Pass (4 steps) |
| [G1 The command line and the scene contract](#g1-the-command-line-and-the-scene-contract-0140) | By hand, steps 1 to 8 without the game; 9 to 11 in the game | G1 | 2026-11-27 | Pass: steps 1 to 8 by script (no game), 9 to 11 in game on test 22. A release gate for 0.14.0 |
| [Open in REDcode](#open-in-redcode-0140) | In the game, with REDcode in VS Code | #11 part 1 | 2026-12-03 (tests 32, 33) | Pass: steps 1 to 4 on test 32, 5 and R1 on test 33 |
| [Scene id](#scene-id-0141) | In the game (steps 1 to 4 need only a loaded save) | #6 ask 2 | 2026-12-03 (test 32) | Pass (6 steps) |
| [The Library panel's title](#the-library-panels-title-0141) | In the game | 0.14.1 | 2026-12-03 (test 33) | Pass (3 steps); Selected Model renamed Selected Asset after |
| [One row for a packed project file](#one-row-for-a-packed-project-file-0141) | In the game | 0.14.1 | 2026-12-03 (test 32) | Pass (3 steps) |
| [Delete a scene](#delete-a-scene-0141) | In the game | 0.14.1 | 2026-12-03 (test 32) | Pass (7 steps); Esc fixed after, R1 passed on test 33 |
| [Import's tooltip with no project](#imports-tooltip-with-no-project-0141) | In the game | #12 | 2026-12-03 (test 32) | Pass (2 steps); Refresh's wording changed after |
| [Close, and solo mode ending under Edit](#close-and-solo-mode-ending-under-edit-0141) | In the game | 0.14.1 | 2026-12-03 (test 32) | Pass (5 steps) |
| [Show in Game with the overlay passive](#show-in-game-with-the-overlay-passive-0141) | In the game, with REDcode in VS Code | #9 | 2026-12-03 (test 32) | Pass (4 steps) |
| [The app key and the drawers](#the-app-key-and-the-drawers-0141) | In the game | 0.14.1 | 2026-12-03 (test 33) | Pass (4 steps) |
| [The Preview drawer's empty picture](#the-preview-drawers-empty-picture-0141) | In REDnode's host, then in the game | Unreleased | 2026-12-08 (steps 1 to 3 by script) | Passed (1 to 3 by script, their Looks by the owner, 2026-12-09; step 4 by EDGEweb's run on test 43, 2026-12-29) |
| [The wiki from each tab and drawer](#the-wiki-from-each-tab-and-drawer-0141) | In REDnode's host (1 to 6), then in the game (7 to 10) | #14 | 2026-12-14 (1 to 6 by script) | Passed (1 to 6 by script, 2026-12-14; 7 to 10 in game on test 41, 2026-12-22; the Looks dropped as covered, 2026-12-26) |
| [Pick with REDnode's collision groups](#pick-with-rednodes-collision-groups-0141) | In the game | REDnode #60 | 2026-12-14 (test 35) | Passed |
| [Outlines after an unpick](#outlines-after-an-unpick-0141) | In the game | Found in EB10 | 2026-12-14 (built) | Passed (5 steps, test 40, 2026-12-22) |
| [A bake's sector record](#a-bakes-sector-record-0141) | In the game | Found in EB10 | 2026-12-14 (built) | Passed (test 40, 2026-12-22; step 1 at an earlier start; R1 passed by EDGEweb's run on test 42, 2026-12-29) |
| [Find again after a game update](#find-again-after-a-game-update-0141) | In the game | R1, EB13 | 2026-12-22 (test 39) | Passed (5 steps; step 1 again after an older scene-switch fault, fixed in 8dcc032) |
| [What Remove says](#what-remove-says-0141) | In the game | R1 | 2026-12-17 (built, test 38) | Passed (5 steps, test 40, 2026-12-22) |
| [Selected Node's Add Pin and Look At](#selected-nodes-add-pin-and-look-at-0141) | In the game | Asked for in EB17 | 2026-12-22 (test 41) | Passed (7 steps, test 41, 2026-12-22) |
| [Decals](#decals-0141) | In the game | Asked for in EB5's run | 2026-12-22 (test 42) | Passed by EDGEweb's run (8 steps: 1 to 6 on test 43, 7 and 8 on test 44, 2026-12-29); check R1 (a decal the line only crosses) passed by EDGEweb's run on test 46, 2026-12-30 |
| [R1 Destruction nodes in the picker](#r1-destruction-nodes-in-the-picker-0141) | In the game | R1 point 4 | 2026-12-24 (test 42) | Passed by EDGEweb's run (5 steps, test 42, game 2.51, 2026-12-28) |
| [The Library drawer's filter](#the-library-drawers-filter-0141) | In the game | Asked for in EB15 | 2026-12-22 (built, test 40) | Passed (6 steps, test 41, 2026-12-22; R1, the box at the top, by script, 2026-12-28; R2, nested scenes, by EDGEweb's run on test 46, 2026-12-30) |
| [B3e-1 Paths in the editor](#b3e-1-paths-in-the-editor-0141) | In the game | B3e | 2026-12-22 (built, test 39) | Passed (13 steps, test 41, 2026-12-22) |
| [B3e-2 Fly along and paths for other tools](#b3e-2-fly-along-and-paths-for-other-tools-0141) | In the game | B3e | 2026-12-22 (built, test 39) | Passed (5 steps, test 41, 2026-12-22) |
| [Remember camera position](#remember-camera-position-0141) | In the game | The owner's ask | 2026-12-17 (built, test 38) | Passed (1 to 5 in game on test 41, 2026-12-22; H1, H2 by script, 2026-12-24) |
| [The scene's name in Selected Scene](#the-scenes-name-in-selected-scene-0141) | In the game | 0.14.1 | 2026-12-04 (test 34) | Pass (4 steps); "Open" became "Opened" after |
| [R0 Remove anything: the probe in game](#r0-remove-anything-the-probe-in-game) | In the game | R0 | 2026-12-22 (steps 1 to 6 on test 39; the bake deployed with test 40) | Done (all 9 steps, 2026-12-22; answers on world-objects.md) |
| [B4c-0 Quest places probe](#b4c-0-quest-places-probe) | In the game, no EDGEbuilder | B4c | 2026-12-13 (round 1 checked outside the game) | Not run: waits on EDGEquest's test quest (#13) |
| [G0 Generated scenes: the look](#g0-generated-scenes-the-look) | In the game | G0, G1 | 2026-11-23, 2026-12-04 | Pass (2026-12-04): all 8 steps ran. A command-line bake loads and draws (G1's end); one sector of 4,965 nodes costs nothing visible and does not pop in; a re-baked sector swapped in is used once it streams out and in again (R1); opening 3,501 previews took over 5 minutes (G-4, a finding for G2). Not a release gate for 0.14.0 (the owner, 2026-11-27): it runs after the release |

## Automated

### Type check and build

```powershell
npm install
npm run build
```

`build` type-checks with `tsc --noEmit` and bundles with esbuild. Expected: no errors; `edgebuilder/mod.mjs`, `edgebuilder/app.js` and `dist/core.mjs` written.

### Smoke test

```powershell
npm run smoke
# or, with a REDbridge and game folder it does not find by itself:
$env:EDGEBUILDER_BRIDGE = "<REDbridge.exe>"; $env:EDGEBUILDER_GAME = "<game folder>"; npm run smoke
```

It builds, then runs `scripts/smoke.mjs` against the REDnode-free parts. The bridge and index checks are skipped when no REDbridge or game folder is found.

| Check | Expected |
|---|---|
| Scene store | Add, unique ids (`cargo_crate_a`, `cargo_crate_a_1`), save and load round trip in format 1, previews not saved, remove. An unreadable scene file is kept beside as `.unreadable-<time>` and never overwritten |
| Viewport math | Projection within 0.5 px of a simulated camera, for both kinds of `ProjectPoint` answer (-1..1 with y up, and pixels with y down); nothing behind the camera projects; the picking ray goes through its point; turned and scaled boxes are hit at the right distance; axis drags and turns read back exactly; the camera's heading and pitch round-trip |
| Kinds | `.mesh` and `.ent` known, other files not |
| REDbridge | Starts with the game loaded, over 100,000 files |
| Asset index | Builds in a few seconds: 31,571 meshes and entities on game 2.31, one entry per path though some files are in two archives |
| Search | `cargo crate` gives 19 cargo crate meshes; the first, `cargo_crate_a.mesh`, has bounds and 18 appearances; an entity search returns only entities; nonsense returns nothing |
| Index cache | The newest index loads without knowing the game; a reload keeps the looked-at details |

Run 2026-10-16 on 0.3.3: all passed (REDbridge 0.6.0, 583,798 files, index in 3.4 s).

## By hand, without the game

### Page check in REDnode's host

Runs EDGEbuilder's page in REDnode's overlay host on the dev laptop, with no game. Setup in [dev setup](dev-setup.md) and CLAUDE.md, "Picking this up on another machine":

```powershell
# from <REDnode>\packages\overlay
..\..\node_modules\electron\dist\electron.exe --remote-debugging-port=9223 . --render=cpu "--apps-dir=<REDnode>\packages\overlay\apps;<this repo>" --apps=edgebuilder "--data-dir=<scratch folder>"
```

Drive the page by evaluating scripts through the DevTools protocol on 127.0.0.1:9223, and type with `Input.dispatchKeyEvent` (synthetic `KeyboardEvent`s do not type into fields). Look with the kernel MCP server's `window_image` or `Page.captureScreenshot`. Never a full-screen capture. The host does not grant REDbridge, so the bridge pill says "Allow REDbridge" and the index comes from the saved one.

| Run | Checked | Found and fixed |
|---|---|---|
| 2026-10-13, 0.1.0 | Start, REDbridge in about 6 s, index in about 5 s and from its cache after; search `cargo crate`; pick `cargo_crate_a.mesh` (1.2 x 1.5 x 1.2 m, 18 appearances); drop refused without a game | 0.1.1: a "No game" state instead of "Needs Codeware"; the page no longer overflowed its window; assets in two archives listed once |
| 2026-10-13, 0.2.0 | The page is 1920 x 1080 with the panel at x 1448; the Edit tint; "No camera yet" without a game; Selected fields and Apply; REDbridge through `kernel.bridge()` and the "Allow REDbridge" prompt; `requires` found Codeware | An unreadable scene file was replaced on the next save; now kept beside |
| 2026-10-14, 0.3.0 | The page and the two new Settings switches | |
| 2026-10-16, 0.3.3 | Typing `crate` with real key events lands in the search box and searches (95 results); Drop at click switches Edit on, shows the crosshair and its message, Esc cancels; the help line sits at the bottom centre | |
| 2026-10-30, 0.4.0 | With REDcode's service package beside it (`--apps-dir` also `<REDcode>\extensions\redcode\rednode`, `--apps=edgebuilder,redcode`) and `LOCALAPPDATA` pointed at a scratch folder with a stand-in `REDcode\project.json`: the five mod archives on the dev PC read (17 meshes and entities); `chicken` finds EvilClown's `kratoes_rubber_chicken` mesh and entity first, tagged EvilClown, the archive in the tooltip; the Project tab lists the stand-in project's files, a file added to it shows up within 2 s, picking one explains that its size comes later and Drop stays on; the project closed: "No REDcode project open". Electron must start without `ELECTRON_RUN_AS_NODE` (VS Code's terminals set it) | |
| 2026-10-31, 0.5.0 | With a working scene of four objects and a group written beforehand (no game, so no previews): the Scene list as a tree, the group's row selects its two objects and shows its name in Group name; Ctrl+click adds the barrel ("3 objects", Turn by and Scale by); Group nests the old group in Group 1; rename; Undo twice and Redo once step through the changes and their counts; the group's arrow closes it; Apply with X 12 and Turn by 90 moves the group's middle and turns it around it (the barrel at 12, 2); Clear scene, then Ctrl+Z from the keyboard brings the four back. Drops, the gizmo, the box and Duplicate need the game | The five arrange buttons wrap onto two rows and the window scrolls: left as is |

## In the game

All on the owner's PC (game on `E:`, installed with EDGEdeck, Vortex purged). Logs to send after each: `red4ext/logs/rednode-mods.log` (the `[edgebuilder]` lines) and `red4ext/logs/rednode-overlay.log`; from 0.3.2 also `red4ext/logs/rednode-<date>.log` when the cursor misbehaves.

### Before any in-game test

| Need | Why |
|---|---|
| REDnode deployed: 0.15.1+ for B1, 0.17+ from B2a, 0.22+ for the cursor lock in 0.3.2 | The world API, `kernel.bridge()` and `requires`, pointer lock |
| Codeware 1.14 or later | REDnode's world support |
| REDbridge 0.6.0 or later, fetched by EDGEdeck or by REDnode's Mod Manager (**Get REDbridge**, REDnode 0.25.0 and later) | The asset index and details |
| **REDbridge allowed** for EDGEbuilder (from 0.2.0) | F10, Mod Manager, EDGEbuilder, Permissions, Allowed on. Until then the pill says "Allow REDbridge" |
| EDGEbuilder's zip, added in EDGEdeck and deployed with the game closed | EDGEdeck 0.21.1 and later put a new version in the old one's row. A version under test comes from the release workflow's artifact (Actions, Release, the run, `edgebuilder-build`) or `npm run package`; it gets a GitHub release on the [releases page](https://github.com/Edgemodders/EDGEbuilder/releases) once its test passed |
| Both Settings switches on, unless a step says otherwise | They persist: a test that turns them off leaves them off (this cost a retest on 2026-10-16) |
| A save outdoors, in an open spot | Room to drop and fly |
| From 0.4.0: **Solo allowed** for EDGEbuilder | F10, Mod Manager, EDGEbuilder, Permissions. Without it other windows stay while editing and the message line says so once |

The Test timer cannot be pressed while Edit is on: REDnode has a tool layer for that now ([REDnode #10](https://github.com/Edgemodders/REDnode/issues/10)), which EDGEbuilder does not use yet; from B2b the steps skip the marks and the log has the times. If V's view gets stuck after EDGEbuilder stopped with Edit on, load a save.

### B1 Browse and drop

Full steps: [B1 test](b1-test.md). **Passed 2026-10-13** with EDGEbuilder 0.1.1, EDGEdeck 0.20.1, REDnode 0.15.1, REDbridge 0.6.0.

| Step | Expected | Result |
|---|---|---|
| Open, the three pills | World ready, REDbridge, about 31,500 assets | As expected; REDbridge ready 4 s after start, index 2 s later |
| Search `cargo crate`, pick `cargo_crate_a.mesh` | Path, size, 18 appearances | As expected |
| Drop two crates with two appearances | In front of V within about half a second | 357 and 443 ms, "no real noticeable lag" |
| Drop an entity (vending machine) | As in the game | 416 and 418 ms |
| The game's outline on a selected preview | Shows or not | **Shows**: B2 uses the game's highlight |
| Delete | Gone from the world and the list | As expected |
| Load a save, Rebuild previews | Previews gone, then back where they were | All four back in the same second |
| Clear scene | Everything goes | As expected |
| Frame rate | Holds with previews | Game calls about 33 a second, under 1 ms a frame. The 30 to 65 fps flip in interactive mode is the game's, from before EDGEbuilder opened |

### B2a Position

Full steps: [B2a test](b2-test.md). **Passed 2026-10-14** with EDGEbuilder 0.2.0, REDnode 0.17.0, Codeware 1.20.3, REDbridge 0.6.0. "Everything seemed to work fine."

| Step | Expected | Result |
|---|---|---|
| Edit on | A slight tint, help line | As expected |
| The gizmo and box on a crate, walking around it | They stay on the crate | `Viewport check` **0.0 px**; FOV 51, the game's FOV is vertical |
| Drag arrows and the ring, Ctrl snaps | The crate follows; 0.25 m and 15° steps | 14 to 28 moves a second at about 38 fps; trailed "a little bit" (fixed in 0.2.2) |
| Keys G, R, S with axis locks, typed numbers, Esc | As typed; Esc undoes | As expected; S 2 rebuilt the crate at twice the size |
| Ctrl+E | Drops to the ground | Static and PlayerBlocker hit, Terrain missed; down 1.00 m |
| An entity: select in the world, S | Only meshes scale | As expected |
| Selected fields, Apply, Delete, Edit off | As expected | As expected |
| Frame rate while dragging | Holds | The same 38 to 39 fps with and without dragging |

| Found | Fixed in |
|---|---|
| The gizmo stayed after Edit off | 0.2.2 |
| The object trailed the cursor | 0.2.2: moves sent once a frame without waiting |
| A forgotten object from an earlier session | 0.2.1 says so; a failed drop leaves nothing |
| Two EDGEbuilder versions on | EDGEdeck 0.21.1 |
| Other windows unclickable under Edit | REDnode #7, #10 (since done in REDnode) |

### B2b Camera

Full steps: [B2b test](b2b-test.md). **Passed 2026-10-14** with EDGEbuilder 0.3.0, REDnode host 0.19.0.

| Step | Expected | Result |
|---|---|---|
| Edit on | No jump; the HUD hides; camera keys in the help | As expected |
| Right mouse look, W A S D Q E fly, Shift, wheel speed | The camera flies; V stays put | As expected |
| Drop where I look | Lands where the camera looks, facing it | As expected |
| Middle mouse orbit, Shift pan, wheel dolly, F frame, drag from several angles | All work; the gizmo stays on | As expected; the viewport stayed 0.0 to 0.2 px off through every camera switch |
| Fly 200 m away | The world stays loaded or not | **Stays loaded**: the camera roams freely |
| Edit off and on | V's view and HUD back, then the camera from V's view | As expected |
| Load a save with Edit on | Edit stays on, HUD hidden | **The HUD came back** (fixed in 0.3.1) |
| Settings switches off | Edit works from V's camera, HUD stays | As expected |

| Found | Fixed in |
|---|---|
| The HUD came back after a save loaded with Edit on | 0.3.1: the scene tier is checked every second |
| The cursor kept moving while looking, and the camera stopped over the EDGEbuilder window | 0.3.1 hears moves on the whole page; 0.3.2 locks the cursor (REDnode #11) |
| The help line was wider than the room | 0.3.1 wraps it |
| The cursor vanished now and then | Not found; send the plugin's own log next time |

### B2b retest in 0.3.2

**Passed 2026-10-16** with EDGEbuilder 0.3.2, REDnode 0.24.0.

| Step | Expected | Result |
|---|---|---|
| Load a save with Edit on | The HUD stays hidden; `The game set scene tier 1; hiding the HUD again` once | As expected |
| Right mouse and middle mouse in big sweeps | The cursor vanishes and stays put; the view keeps turning across the EDGEbuilder window; the cursor comes back on release | As expected |
| Esc while holding the right button | The lock ends, Edit stays on | As expected |

| Found | Fixed in |
|---|---|
| First try: the HUD stayed and right mouse did nothing. The log said `Builder mode on: V's camera`: both switches were still off from the B2b test | 0.3.3 says when a switch is off, and the log names the version |
| Switching Hide the game's HUD on with Edit on did nothing | 0.3.3: the switches apply at once |
| The help line under REDnode's launcher | 0.3.3: bottom centre |
| "Type to search" did not search when typing | 0.3.3: typing on the Assets tab searches |
| Empty REDbridge and game folder fields in Settings | 0.3.3 shows `Automatic: ...` |
| Asked for: drop where the next click lands | 0.3.3: Drop at click |

### 0.3.4 check on game 2.5

**Passed on 2026-10-29**, on game 2.5 with REDnode 0.45.0: every step as expected (the owner's report). The first EDGEbuilder run on 2.5. EDGEbuilder 0.3.4 (0.3.3's changes, and it finds the REDbridge EDGEdeck fetched), EDGEdeck 0.27.0 or later with Get REDbridge done (REDbridge 0.10.0 or later; 0.11.0 for 2.5's sectors), **REDnode 0.41.0 or later on game 2.5** (REDnode 0.38.1 and later load only on 2.5). Every earlier test ran on 2.31, so steps 8 to 11 repeat the basics on 2.5. EDGEbuilder 0.3.4 came from the release workflow's artifact, and is released after this pass.

| # | Check | Expected |
|---|---|---|
| 1 | Settings | The REDbridge and game folder fields read `Automatic: ...`; the REDbridge one is under `globalStorage\edgemodders.edgedeck` |
| 2 | With Edit on, Hide the game's HUD off and on; Use EDGEbuilder's own camera off and on; Edit on with a switch off | The HUD comes and goes at once; the view goes to V's eyes, then the camera starts where V looks; the message line says which switch is off |
| 3 | Click the Assets list, type `crate` | It lands in the search box and searches |
| 4 | Pick a crate, Drop at click, click the ground; again, then Esc | The crate lands on the spot, facing the camera; Esc drops nothing |
| 5 | The help lines | Bottom centre, clear of the launcher and the window |
| 6 | The B2b basics: look, fly, orbit, Edit off and on | As in B2b (the camera code was reorganised for the live switches) |
| 7 | The log's start line | `EDGEbuilder 0.3.4 starting` |
| 8 | 2.5: Drop in front of me, a crate (`cargo_crate_a.mesh`) and an entity (a vending machine) | Both appear within about half a second; the crate is EDGEbuilder's empty entity with a mesh, so this checks that entity on 2.5 |
| 9 | 2.5: select the crate, drag an arrow and the ring, S 2 | The gizmo stays on the crate; it follows; it is rebuilt at twice the size |
| 10 | 2.5: Ctrl+E on a crate lifted off the ground | It drops to the ground; the log's `Drop to floor` line says which collision groups hit |
| 11 | 2.5: fly 200 m away and back | The world stays loaded, the previews are still there |

### Bake probe

**Passed on 2026-10-30**, both rounds (results below). The first baked sector in the game: one crate, baked by REDbridge's `sector.build` from a script, packed by REDbridge's `project.pack`, deployed by EDGEdeck. EDGEbuilder is not involved, so it stays off for the whole test.

How it was made: `npm run build`, then `node scripts/bake-probe.mjs <out folder>` with REDbridge 0.11.0 (the one built in the REDbridge checkout; EDGEdeck had fetched 0.10.0, which writes 2.31 sectors). It writes `<out>/project`, the REDcode project the bake goes into, and `<out>/mod` with `archive\pc\mod\edgebuilder_bake_probe.archive` and `edgebuilder_bake_probe.archive.xl`. The crate is `cargo_crate_a.mesh` at (-1439.15, 1214.04, 23.07), not turned, scale 1: 2 m east of a crate dropped on a Watson street in B2b's test. The streaming box reaches 100 m around it.

One change by hand: REDbridge 0.11.0 writes the `.xl` as a resource patch of the world's streaming block. ArchiveXL 1.28 adds blocks to the world under `streaming: blocks:` (its WorldStreaming part), so the script writes that instead:

```yaml
streaming:
  blocks:
    - edgebuilder\edgebuilder_bake_probe\edgebuilder_bake_probe.streamingblock
```

| # | Check | Expected |
|---|---|---|
| 1 | Game closed; in EDGEdeck, `EDGEbuilder bake probe` on, deploy | Two files in `archive\pc\mod` |
| 2 | Turn EDGEbuilder off in REDnode's Mod Manager (or leave the game's REDnode overlay closed), start the game, load a save | Loads as usual |
| 3 | Go to (-1439, 1214, 23): beside the spot of the Watson street crate from B2b's test | One cargo crate stands there, on the ground, not turned |
| 4 | Walk 150 m away and come back | It goes and comes back with the street |
| 5 | Walk into it, shoot it | Whether it has collision (a mesh node may not: this is to learn, not a fail) |
| 6 | `red4ext/plugins/ArchiveXL/ArchiveXL-<date>.log` | `[WorldStreaming] Merging streaming block "edgebuilder\...\edgebuilder_bake_probe.streamingblock"...` and `All streaming blocks merged`, no errors |
| 7 | Afterwards: the mod off in EDGEdeck and deploy, or leave it for the next bakes | |

**Round 1 results (2026-10-30, the owner's report):** steps 1 to 7 as expected. ArchiveXL 1.28.6 loaded `edgebuilder_bake_probe.archive.xl` and logged `[ResourcePatch] Merging streaming block "edgebuilder\edgebuilder_bake_probe\edgebuilder_bake_probe.streamingblock"...` and `All streaming blocks merged`, no errors: **a baked sector loads in game 2.5.**

| Seen | Why |
|---|---|
| The crate goes when V walks away while people and cars stay, and comes back on the way in | The bake gives a node a streaming distance from its size: `max(40, 11 x size)`, so 40 m for a crate. The game's own crates in the sectors around it stream at 20 to 60 m (`delivery_crate_*` as instanced destructible meshes, `crate_small.ent` at 50 m); trash at 8 to 15 m. People and vehicles are spawned by other systems. Normal for a small prop; a scene can set a longer one per object (`streaming.primary`) |
| No collision: V walks through it | The bake writes a mesh as `worldMeshNode`, which only draws. The mesh has collision data (`meshMeshParamPhysics`), but the game's solid props come as other node types: instanced destructible meshes (4,550 in the 12 nearest finest-level sectors), entity nodes, or separate cooked collision nodes. Only 92 plain mesh nodes there |

**Round 2** (baked and passed the same day): the same mod, three objects in a row going west, 2 m apart, all on the ground at y 1214, z 23:

| Object | Where | Tests |
|---|---|---|
| `crate`: `cargo_crate_a.mesh`, as in round 1 | x -1439 | The reference |
| `crate_far`: the same mesh, `streaming: { primary: 120, secondary: 96 }` | x -1441 | That a scene's own streaming distance reaches the game |
| `crate_entity`: `base\gameplay\devices\disposal\appearances\crate_red.ent` (an `entMeshComponent` and an `entPhysicalMeshComponent`) | x -1443 | The bake's entity node, and collision through an entity |

| # | Check | Expected |
|---|---|---|
| 1 | Game closed; deploy in EDGEdeck (the library entry was replaced with round 2) | The two files replaced |
| 2 | Teleport as in round 1, look west | Three crates in a row: two alike, then a red one |
| 3 | Walk into each; shoot each | The two mesh crates: no collision. The red one: solid (it may be pushed or fall over: `entPhysicalMeshComponent` can be dynamic) |
| 4 | Walk east along the street, looking back, to about 150 m, then back | `crate` goes at about 40 m, `crate_far` stays to about 120 m, the red one goes when its entity streams out. Rough distances are enough |
| 5 | The ArchiveXL log | As in round 1 |

**Round 2 results (2026-10-30, the owner's report):** every step as written. The ArchiveXL log is as in round 1. So:

| Question | Answer |
|---|---|
| Does a scene's `streaming` reach the game? | Yes: `crate_far` stayed to about 120 m while `crate` went at about 40 m |
| Does `sector.build`'s entity node work? | Yes: `crate_red.ent` stands as a `worldEntityNode` |
| Collision | Through an entity with an `entPhysicalMeshComponent`: solid. A `worldMeshNode`: none. Solid meshes need another node type; see the design's Bake section |

**Round 3** (2026-11-05): moved to [B4 Bake](#b4-bake), where each crate answers a named question.

### B2c Mod assets

**Passed on 2026-10-30**: 0.4.0 passed steps 1 to 8, step 9 found a fix, and 0.4.1 passed the retest (results below the steps). EDGEbuilder 0.4.0, from `npm run package`, added in EDGEdeck (it goes into the old row). REDnode 0.41.0 or later; **REDbridge with #12** (0.12.0, or the build from REDbridge's main the REDnode session deployed on 2026-10-30) for sizes and appearances; REDcode 0.10.5 or later for the Project steps. The smoke test passed with both REDbridge 0.11.0 (sizes skipped, the "needs 0.12.0" answer) and the main build (EvilClown's meshes read from its archive). Browse lists installed mods' and the open REDcode project's meshes and entities; mesh previews are now REDnode's mesh props, so steps 1 and 2 repeat the basics.

| # | Check | Expected |
|---|---|---|
| 1 | The log's start line, then a few seconds later | `EDGEbuilder 0.4.0 starting`; `Mods: 17 meshes and entities in 5 archives` (the dev PC's mods: EvilClown, EDGEmatA, SkippySkippy, `zzz_rednode_box`, the bake probe) |
| 2 | The basics with the new mesh previews: drop `cargo_crate_a.mesh`, select it, drag an arrow, S 2, Ctrl+E | As in 0.3.4: it appears in about half a second with the outline, follows the gizmo, comes back twice the size, drops to the ground |
| 3 | Assets: the Mods tab; then Everywhere and type `chicken` | Mods lists the mods' files with their mod's name; `kratoes_rubber_chicken` (mesh and entity) first, tagged EvilClown. `cardboard_box_a_closed` says `zzz_rednode_box changes a game file` |
| 4 | Pick `kratoes_rubber_chicken.mesh` | Its size, about 0.1 x 0.1 x 0.6 m, and its appearance `default` |
| 5 | Drop it, and the `.ent` beside it | Both appear (a rubber chicken). The mesh's gizmo and outline box fit the chicken. The `.ent` has no size (its meshes are in its appearance file, as for many game entities): the message says the gizmo uses a 1 m box |
| 6 | The Scene tab | "This scene needs: EvilClown" |
| 7 | Edit on with another package's window open (the coords app, for example); Edit off | The other window goes while Edit is on and comes back; the Test timer and the launcher stay. Without Solo allowed: they stay and the message line says how to allow it |
| 8 | With REDcode open on a project that has a mesh or entity under `source\archive` (EDGEfab's first prop when it exists): the Project tab, pick a mesh | Its files, tagged `project <name>`; the picked mesh's size and appearances. Save a new mesh into it: it appears within a few seconds. Close the project in REDcode: "No REDcode project open" |
| 9 | Drop the project's file before packing; then REDcode's Pack and Play | Before: the message says the game shows it once packed and loaded. After Pack and Play: it shows; the log has `<id> spawned again after an archive swap` for a preview that uses a swapped file, and a selected one stays selected |

**Results with 0.4.0 (2026-10-30, the owner's report):**

| # | Result |
|---|---|
| 1 to 7 | As expected: the mods indexed, the rubber chicken found, sized and dropped, "This scene needs: EvilClown", solo mode with Edit |
| 8 | As expected, with REDcode on the project `EDGEwave_Katana` (a copy of the game's `w_katana__common__grip1_02.mesh` at its game path). At first "0 found" on the Project tab: the Entities tab was on and the project has only a mesh. **0.4.1:** the count names its filters (`0 found, entities only, in the project`) |
| 9 | The grip dropped before packing showed at once: the game has a file at that path. **0.4.1:** the message says so for a project file at a game file's path (asked of REDbridge, since the index does not cover weapons). After Pack and Play the grip came back and stayed selected, but at its drop spot and heading: it had been moved and turned since, and REDnode spawns again with the first spawn's options ([REDnode #27](https://github.com/Edgemodders/REDnode/issues/27)). **0.4.1:** EDGEbuilder moves a respawned preview to its scene transform |

**Retest in 0.4.1:** step 9 again (drop the grip, move and turn it, select it, Pack and Play: it stays where it was, selected, and the log has `spawned again after an archive swap`), and the two messages: the Project tab with Entities on, and the drop message for the grip.

**Retest with 0.4.1 (2026-10-30, the owner's report): passed.** The grip, moved and turned, stayed where it was and selected after Pack and Play; the Project tab with Entities on and the drop message read as written. The owner asked for a shorter count: `1 mesh found`, `4 entities found`, without the tab's own name; that wording comes after 0.4.1.

### B3-1 Arrange

**0.5.0 tested on 2026-11-01: step 2 failed**, Ctrl+click selected only the clicked object. In the game REDnode passes Ctrl, Shift and Alt as keys but not on mouse events, so a click never says Ctrl is held (Shift+drag and Alt+click the same). **0.5.1** keeps those keys from the key events the page hears; REDnode #33 asks for them on mouse events. REDnode also keeps Ctrl+Z and Ctrl+Y for text fields, so step 9 uses the **Undo and Redo buttons** on the Scene tab until #33 is done. **0.5.1 tested on 2026-11-01, to step 9.** Ctrl+click adds (step 2 passed). Found:

| Finding | Cause | Done |
|---|---|---|
| A click on one crate of a group selected that crate, not the group (step 5) | Most likely Alt held in the page's eyes: after Alt+Tab the page hears Alt go down but never come up, so every click was an Alt+click | 0.5.2 forgets held keys on Alt+Tab and when interactive mode ends |
| Ctrl+D, move, Esc: REDnode closed and gave the game back; a right-click cancelled as meant (step 8) | REDnode takes Esc to leave interactive mode; a page never hears it | 0.5.2: a right-click cancels a drag, a Drop at click, a box and a copy, and the help says so; [REDnode #34](https://github.com/Edgemodders/REDnode/issues/34) asks for Esc |
| Ctrl+Z after typing a scale undid the number in the field, not the crate's scale; Ctrl+Z after a move did nothing (step 9) | REDnode keeps Ctrl+Z for text fields ([REDnode #33](https://github.com/Edgemodders/REDnode/issues/33)), as noted for 0.5.1 | The Undo and Redo buttons until #33 |

**0.5.3** uses REDnode 0.52.0 (#33 and #34 built there on 2026-11-02, waiting for their own in-game test): mouse events carry Ctrl, Shift and Alt (EDGEbuilder trusts them once one shows, and keeps its own tracking only for an older REDnode), Ctrl+Z and Ctrl+Y reach the page, and the page asks for Esc (Keyboard Lock) only while a drag, a Drop at click, a box or a copy is in progress; otherwise Esc leaves interactive mode as usual. Enter in a Selected field now leaves the field, so Ctrl+Z after it undoes the change. **0.5.3 in REDnode's keys test (REDnode 0.52.1, 2026-11-02, [REDnode's testing page](https://edgemodders.github.io/REDnode/testing.html#keys-and-modifiers-33-34)): passed** Ctrl+click adds (step 2), Shift+drag box-selects (3), Alt+click picks one object out of a group (5), Esc during a duplicate's move takes the copies back and the overlay stays, and Esc with nothing in progress leaves interactive mode (8); the host logged `edgebuilder: takes Esc` and `gives Esc back`. Steps 4, 6 and 7 passed with 0.5.1 and are unchanged since. **Left for the owner, with 0.5.3: step 5's plain click on a grouped crate selecting the group (the 0.5.1 finding), 9 with the typed scale, 10 to 13.** **0.5.3 tested on 2026-11-02 (the left steps).** Steps 5, 9 and 10 passed. Step 11: after Clear scene, Ctrl+Z seemed to do nothing, then Drop at click placed nothing, and a minute or two later all the crates showed up. Step 13: after a save loaded, Rebuild previews seemed to do nothing. Cause, from the log: the working scene held 9 objects from earlier sessions about 4 km away; the game never streams those in, so each spawn waited its 10 s, one after another, and every change behind them in the queue (the drops, the further Ctrl+Z presses, a second Rebuild) waited too; the further Ctrl+Z presses then undid the whole session. **0.5.4** places previews only within 300 m of V or the editor camera, says how many are far away, and logs each Undo and Redo. A spawn that times out leaves an untracked entity in the game: [REDnode #35](https://github.com/Edgemodders/REDnode/issues/35). **Retest on 2026-11-02: steps 11, 12 and 13 passed as written, but on 0.5.3** (0.5.4 was in EDGEdeck, not deployed; the log says `EDGEbuilder 0.5.3 starting`). Deleting leftover objects lagged again: a second Rebuild previews spent 80 s on the far objects and the delete waited behind it. The owner asked for a sign that EDGEbuilder is busy, since clicks made meanwhile wait without a word. **0.5.5** adds a busy bar (in the window, and at the top of the view in Edit) once a change runs for half a second: what, how far, how long, how many wait; and Stop. **0.5.5** was deployed; the owner found the Selected panel stayed out of sight after Drop at click (the page stayed on the Assets tab). **0.5.6** shows the Scene tab after a drop, as a click does. The owner then asked for copy and paste: Ctrl+C copies the selection, Ctrl+V pastes it where the cursor points, as Drop at click places. **0.5.7** (0.5.6 was not deployed) has both. **Step 14 passed on 0.5.5 (2026-11-02):** the busy indicator showed while a change ran. **Steps 15 and 16 passed on 0.5.7 (2026-11-02).** The owner asked for Ctrl+X as well: **0.5.8** cuts (copies, then deletes). **Step 17 passed on 0.5.8 (2026-11-02). B3-1 passed in game: every step, 1 to 17; 0.5.8 released.** Built on 2026-10-31 as EDGEbuilder 0.5.0, from `npm run package`, added in EDGEdeck. REDnode 0.41.0 or later. B3's first half: several objects at once, groups, duplicates, undo and redo ([design](design.md), B3). Saved scenes, the Library and the service are B3-2. Start somewhere open with Edit on.

| # | Check | Expected |
|---|---|---|
| 1 | The log's start line | `EDGEbuilder 0.5.4 starting`, REDnode 0.52.0 or later |
| 2 | Drop `cargo_crate_a.mesh` three times, a few metres apart (Drop at click). Click one, then Ctrl+click the other two | Each click adds one: three outlined, three boxes, one gizmo at their middle. The Scene tab says "3 selected", the Selected panel "3 objects" and their middle. A plain click on one selects it alone; a click on empty ground selects nothing |
| 3 | Shift+drag a box around all three | A dashed yellow box while dragging; on release all three are selected. Shift+drag around nothing selects nothing |
| 4 | Drag an arrow, then the ring; then G, R, S with X, Y or Z and a typed number; Esc once in the middle of one, a right-click in another | They move together, turn together around their middle (the outer ones swing round), and S spreads them and makes them bigger. Esc and the right-click put them back |
| 5 | Ctrl+G | "Grouped 3 objects as Group 1". The Scene list shows Group 1 with the crates under it. Click one crate in the world: all three are selected. Alt+click one: only that one |
| 6 | Rename the group in Group name, Enter; close and open it with its arrow | The new name in the list; the arrow folds the crates away and back |
| 7 | With the group selected, Ctrl+D; move the mouse; click | Three copies appear on top of the originals and follow the mouse; the click places them. The Scene list has a second group with the same name and three new crates (`cargo_crate_a_4` and on) |
| 8 | Ctrl+D again, then Esc; Ctrl+D, then a right-click; then Esc with nothing in progress | The copies follow the mouse, then go away, both times; the scene is as before and REDnode stays interactive. The last Esc leaves interactive mode as usual |
| 9 | Ctrl+Z several times, then Ctrl+Y; then the Undo and Redo buttons. Also: type a scale in the Selected panel, Enter, Ctrl+Z | Each Ctrl+Z (or Undo) takes one step back: the copies' place, the copies, the name, the group, the moves, the drops. Each Ctrl+Y (or Redo) does it again. The typed scale: Ctrl+Z puts the crate's size back. The message says what came back or went; Undo and Redo on the Scene tab show how many steps are left |
| 10 | Select a group and a crate outside it, Delete; Ctrl+Z | All selected go; Undo brings them back, in their group and where they were |
| 11 | Clear scene; Ctrl+Z | All gone; all back |
| 12 | Ctrl+Shift+G on a group | The group opens: its crates stay where they are and are on their own in the list |
| 13 | Make a group, then load a save (or restart the game) and Rebuild previews | The objects and the group come back; a click on one selects the group |
| 14 | 0.5.5: with objects far away in the scene (over 300 m), Rebuild previews; then near ones only, Rebuild previews with a dozen near objects removed from the world (load a save first), and click Delete or Drop while it runs; Stop | The far ones are skipped at once ("N far away"). For a change over half a second the bar shows "Busy: Rebuild previews: 3 of 12 · 2 s", at the top of the view in Edit too, and "1 more waiting" after the click; the click's change runs when it ends. Stop ends the placing: the message counts the rest as not placed |
| 15 | 0.5.7: on the Assets tab, Drop at click, then Drop where I look | After each drop the Scene tab shows, with the new object in the Selected panel |
| 16 | 0.5.7: select a group, Ctrl+C; point at the ground somewhere else, Ctrl+V; point elsewhere, Ctrl+V again; delete the originals, Ctrl+V once more; Ctrl+Z | "Copied N objects". Each Ctrl+V puts a copy of the group standing on the ground under the cursor, selected, the Scene tab showing it as a new group with the same name; the last works with the originals gone. Ctrl+Z takes the last paste back. With the cursor over the EDGEbuilder window, Ctrl+V pastes where the camera looks |
| 17 | 0.5.8: select a group, Ctrl+X; Ctrl+V somewhere else; Ctrl+Z twice | "Cut N objects": the group goes. Ctrl+V pastes it under the cursor. The first Ctrl+Z takes the paste back, the second brings the cut group back where it was |

### B3-2 Save

**Tested on 0.6.0 on 2026-11-04, findings so far.** Steps 14 and 15 passed (a scene made in the project showed in the Library tab and in the project; `scenes()` and `refs()` ran from Claude Code without asking). Found:

| Finding | Cause | State |
|---|---|---|
| Double-clicking a scene did not open it | The first click's `select` rebuilds the rows, so the browser never fires `dblclick` (2 clicks, 0 `dblclick` events, with real mouse events in REDnode's host; the first host check posted messages and missed it) | 0.6.1: two clicks on one row within 500 ms open it. Checked in the host |
| A save loaded and the open scene's crates did not come back | As built: a message asked for Rebuild previews, while shown scenes came back by themselves | 0.6.1: previews within 300 m come back by themselves 2 s after the save is in, far ones still wait for a Rebuild near them. Any earlier preview still standing is removed first, since OnGameAttached came twice at a game start, 14 s apart. Not checked outside the game |
| Step 10: Yard was not shown after the restart (`0 other scenes on`) | Yard's crate left within a second of each Show (18:17:21, 18:19:21) and the session then listed nothing. The only route without an Open is a second press on the button, which logged nothing. One click held in the host, where no world is loaded | Open. 0.6.1 takes a double-click on the button as one press and logs `No longer showing <file>`: retest |
| Step 11 made an empty scene | The log says New scene, not Save as: **New scene here** was pressed, with the name Ctrl+Shift+S fills in. No objects lost | 0.6.2: after Save as only **Save open scene here** is offered. Checked in the host |

The owner reports the other steps done on 0.6.0. Step 13 passed on 0.6.0: with the camera far off, Show in world on Market Corner answered at once (a brief busy bar; the log's `Showing market_corner.scene.json: 25 objects` at 18:54:19), and the crates appeared as the camera got near. That press stayed shown (`session.json` still lists the scene), so one press does hold in game, which points to a second press in step 10's two quick hides. Asked for at the same test: an **Objects** drawer, built as 0.6.2 (steps 17 to 22). Checked in REDnode's host with real mouse events on 2026-11-04: the drawer, the confirm row, a delete from the open scene and from one not open, two clicks opening a scene, Save as. Not checkable there, since no world is loaded: the flight, the outline, previews.

**On 0.6.2 (2026-11-04).** **Step 10, the gate, passed:** the restart logged `scene Yard (...)`, `1 other scene on`; with a save loaded near both, Yard's crate and Market Corner's near crates were in the world with no press. **Step 23 passed** the same way (`Yard: 1 of 1 object back in the world`, no crate twice, though the game sent OnGameAttached three times). **Step 19 found a limit:** the camera flew to a crate about 320 m from V as asked, but its preview and those near it did not appear, and there was no gizmo. The log: `the entity was created but not in the world after 10000 ms`. The game's dynamic entity system brings an entity in only near V, wherever the camera is. Codeware's `DynamicEntitySpec` has `alwaysSpawned`, which REDnode's `world.spawn` does not set: [REDnode #41](https://github.com/Edgemodders/REDnode/issues/41) asks for it (untried). The gizmo needs a preview, so the message in 0.6.2, "You can still move it", was wrong: 0.6.3 says the Selected panel's numbers still work.

**Retest on 0.6.2 passed (2026-11-04, the owner's report):** steps 9, 11, 17, 18, 20, 21 and 22, every one as written. **B3-2 passed in game on 0.6.2, but for step 19**, which waits for REDnode #41. 0.6.3 only changes the message for a preview the game did not place. The owner then asked for a **Close** button, which returns a scene to the unopened state: built as 0.6.4 (steps 24 to 27). **Steps 24, 25 and 27 passed in game on 2026-11-04** (the log has the Closes, the refusals and a new scene with nothing open). **Step 26 passed** after a full restart: the log says `no scene open` at 19:47:12, and no scene was open.

**REDnode #41 shipped in REDnode 0.58.0** and passed its own test on 2026-11-04: `alwaysSpawned` brought objects in at 300 m, 1 km and 4 km within 0.1 s, and 200 boxes spawned at about 46 ms each with the frame rate steady. **0.6.5** spawns every preview, shown scene and the editor camera with it, and drops the 300 m limit, so an open scene's objects are all in the world wherever V is. It needs REDnode 0.58.0. Retest: 19 and 28 to 31. The steps above that mention "far away" describe the builds before it.

**Retest on 0.6.5 (2026-11-04), the owner's report: passed.** The log agrees: `Opened Market Corner copy 2: 25 of 25 objects in the world`, no preview refused, Show and Hide far off, and after a save `25 of 25 objects back`. **Step 29 left one question:** Drop at click and Drop to floor found nothing, but the crates were at z 356 to 358, about 240 m above Market Corner's crates, past Drop to floor's 100 m reach. A check at ground level answered it: **the ground is solid near the camera, not only near V.** The same crate, about 320 m from where V stood, from the same height z 116.30: with the camera far off, all three surfaces missed (20:41:51); with the camera beside it, Static hit 115.81 and it dropped 0.45 m (20:42:12). V was not moved between them, as far as the test went. **0.6.6** says so in Drop to floor's message and looks 1000 m for a surface, where Drop to floor looked 100 m and Drop at click 200 m. Retest: 32 and 33.

**0.6.6 at a game start (2026-11-05, read from the log; the game was started twice with a scene open).** Both times the log says `0 of 25 objects back in the world; 25 the game did not place`, 25 lines of `V is not in the world yet`, and about 20 s later `25 of 25 objects back`. The first OnGameAttached of a game start comes during the load: REDnode's `world.available()` is already true, so the spawn works, but `FindEntityByID` afterwards refuses, and the game takes those entities away 7 s later. No crate was doubled: 50 attaches and 25 detaches. A false warning, from 0.6.5, which removed the check that stopped this; those builds' restarts had no scene open, so the test did not see it. **0.6.7** waits for `game.state().world`. Retest on 0.6.7: 32, 33, 34.

**Retest on 0.6.7 (2026-11-05, game 2.5, REDnode 0.58.0), the owner's report: passed, and B3-2 Save with it.** The log agrees.

| Step | Result | The log |
|---|---|---|
| 32 | Pass for what it tried. Flown far off, but with the floating crates still in sight, Drop to floor put all three on the ground, seen from close by. It found the ground, so the "fly closer" message did not show, and that message has not been seen in game | `Static: 79.12` at 02:47:17 and 02:48:24; `Dropped 3 objects to the floor` |
| 33 | Drop at click from high in the sky placed the crate on the ground, so Drop to floor had nothing left to do | `Dropped cargo_crate_a.mesh in 172 ms` at 02:49:55, with no `nothing there` line |
| 34 | Pass. After a full restart the open scene came back intact | `26 of 26 objects back in the world` at 02:52:43, after two OnGameAttached, with no `0 of` and no `Back ...` lines |

The same drop from the sky missed on 0.6.5 with a reach of 200 m, so that miss was the reach, and 1000 m cures it. The miss beside the crate at 20:41:51 on 0.6.5 was another matter: the ground 0.5 m below was not solid from where the camera was. How far from the camera the ground is solid is still not measured (the log does not say where the camera was).

Built on 2026-11-03 as EDGEbuilder 0.6.0 (`npm run package`, added in EDGEdeck). Needs REDnode 0.56.1 or later (scenes that are shown use `world.load` with `wait: false`). Named scenes saved after every change, in the Library, the open REDcode project or This PC; the Library tab; the last scene reopened at start; other scenes shown beside the open one; EDGEbuilder's service; the page on any screen width ([design](design.md#scenes-and-the-library-b3-2)). Checked before the game in REDnode's host on 2026-11-03: the tab, the folders, New, Save as, Rename, Open, the refusals (a name taken, a folder outside the Library), `scenes()` and `refs()` through the MCP server, and the page at 2580 x 1080. Start somewhere open with Edit on.

| # | Check | Expected |
|---|---|---|
| 1 | The log's start line | `EDGEbuilder 0.6.0 starting; ... scene Working scene (...), N objects; 0 other scenes on; Library not set`, then `Service ready: refs, scenes`. REDnode 0.56.1 or later |
| 2 | The Scene tab; Ctrl+S | The top shows **Scene: Working scene** and "In This PC. Saved after every change." Ctrl+S: "Saved Working scene in This PC" |
| 3 | The Library tab; **Make the Library** | Before: "No Library folder yet. Make one at ...\Documents\EDGE Library". After: "The Library is ...\EDGE Library"; the button goes; the tree shows LIBRARY (0 scenes) and THIS PC with Working scene marked OPEN. `%APPDATA%\EDGE\library.json` says `{ "root": ... }` and the folder is there in Explorer |
| 4 | Pick LIBRARY, type `Alleys` in Name, **New folder**; pick Alleys, type `Kabuki`, **New folder** | Both folders in the tree and in Explorer. "In Library > Alleys > Kabuki" under Name once Kabuki is picked |
| 5 | With Kabuki picked, type `Market`, **Save open scene here** | "Saved as Market in Library > Alleys > Kabuki; that is the open scene now". The Scene tab says Scene: Market. Working scene is still under THIS PC, no longer OPEN |
| 6 | Drop three crates. On the Scene tab, change the name to `Market Corner`, Enter | "Renamed the scene Market Corner (market_corner.scene.json)"; Explorer shows `market_corner.scene.json` and no `market.scene.json` |
| 7 | Library tab: pick Alleys, type `Yard`, **New scene here** | Market Corner's crates leave the world; "New scene Yard in Library > Alleys". The Scene list is empty, Undo is greyed out |
| 8 | Pick Market Corner, **Show in world** | Its three crates appear where they were; the row is marked SHOWN; with Edit on, a click on them selects nothing. **Hide from world** takes them away; show them again |
| 9 | Drop a crate in Yard. Then double-click Market Corner | Yard's crate leaves the world, Market Corner's crates come back as previews you can select and move ("Opened Market Corner ..."); its SHOWN mark goes. Undo starts empty |
| 10 | Pick Yard, **Show in world**. Quit the game, start it, load a save | The log: `scene Market Corner (...)`, `1 other scene on`. Once the save is in, Yard's crate shows and Market Corner's near crates come back by themselves (0.6.1), with "Market Corner: 3 of 25 objects back in the world; 22 far away" as the message. **The gate: a scene saved in a Library sub-folder reopens after a restart, with another shown beside it** |
| 11 | Ctrl+Shift+S | The Library tab, with "Market Corner copy" in Name and only **Save open scene here** offered (0.6.2): it saves a copy with all the objects, which becomes the open scene. Leaving the tab brings the other buttons back |
| 12 | A name taken: in Alleys, New scene here with the name `Yard` | A warning, "Library > Alleys already has a scene called yard.scene.json", and nothing changes |
| 13 | Far away: show a scene whose objects are more than 300 m away (or fly the camera 500 m off, then show Market Corner) | It answers at once, no busy bar that hangs; the crates appear when the camera or V gets near |
| 14 | With a REDcode project open (REDcode 0.10.5 or later) | A PROJECT: name section in the tree; New scene here in it writes `source\scenes\<name>.scene.json` in the project |
| 15 | The service: in Claude Code with REDnode's MCP server, ask for EDGEbuilder's scenes, then for Market Corner's refs | `edgebuilder__scenes` runs without asking and lists the scenes with place, folder, object count, open and on. `edgebuilder__refs` gives the three crates with refs `edgebuilder/market_corner/cargo_crate_a` and on, positions and rotations |
| 16 | Your usual screen: Edit on, select a crate | The gizmo sits on the crate as before; the window at the right edge. On a 21:9 or wider screen (or the game windowed at such a size), the same, and the view's tint covers the whole width |
| 17 | 0.6.2. The Library tab, with one scene open: pick another scene, **Objects** | A drawer slides out to the left of the window: that scene's objects, group names, a small trash icon at the right of each row. Pick another scene: the list follows. **Objects** again, or its X, closes it |
| 18 | Open Market Corner. Edit off. Two quick clicks on a crate near you in the drawer | Edit goes on, the camera lands in front of the crate, looking slightly down; the crate has the outline and the gizmo, and it moves as usual |
| 19 | Two quick clicks on a crate far from V (the `grp_1` crates, from where the `grp_4` ones are; 0.6.5) | The camera goes there, and the crate has its outline and gizmo; it moves as usual. The crates near it are there too, standing on the ground |
| 20 | Pick a scene that is not open, **Objects**, two quick clicks on an object | That scene opens, then the camera flies to the object |
| 21 | The open scene: the trash on an object that is not selected and out of view; **No**; the trash again, **Yes**; Ctrl+Z | "Delete?" in the row; No changes nothing; Yes takes it from the list and the world, with the camera staying put; Ctrl+Z brings it back |
| 22 | A scene that is not open: the trash, **Yes** | "Delete for good?"; "Removed ... Undo cannot bring it back"; the open scene unchanged; the scene's count in the tree one less. If that scene is shown in the world, its object goes too |
| 23 | Load a save with a scene open (0.6.1) | Its crates within 300 m come back by themselves about 2 s after the save is in; the message counts those far away. No crate twice |
| 24 | 0.6.4. With a scene open and its crates in the world: **Close** on the Scene tab | Its crates leave the world; "Closed ... the Library tab opens it again"; the Scene tab says no scene is open, with Save, Save as and the name greyed out; no scene marked OPEN in the Library tab; its file keeps its objects. A scene shown beside it stays |
| 25 | With no scene open: **Drop where I look**; Ctrl+V | "No scene is open: open one or make one on the Library tab"; nothing placed |
| 26 | Quit the game, start it, load a save | The log says `no scene open`; no crates come back, but for scenes still shown |
| 27 | Pick a scene, **Open** (or two quick clicks); then pick it and press **Close** in the Picked panel; **New scene here** | Opening brings its crates back; Close in the panel works only on the open scene; a new scene opens with no mention of a scene before it |
| 28 | 0.6.5. Fly far from V, then open a scene with objects near and far from V, and Rebuild previews | Every object comes in, wherever it is, with no message about far objects and no busy bar that hangs. Back near V, they are all still there |
| 29 | Far from V: select a crate, **Drop to floor**; Ctrl+Z; **Drop at click** on the ground there | The crate lands on the ground if the game has it loaded there; if not, a message says so. Note what happens: the ground's collision far from V is untried |
| 30 | Show a scene whose objects are far from V; fly there; Hide | Its objects are there from the first press, and Hide takes them out |
| 31 | Far from V, with Edit on, load a save | Edit stays on and the editor camera starts again at V's view; the open scene's objects all come back, none twice |
| 32 | 0.6.6. Far from a crate: select it, **Drop to floor**. Fly next to it and press it again | From afar: "Nothing solid below within 1000 m. The ground is solid only near the camera: fly closer and try again." Beside it: it lands |
| 33 | Fly high above the ground, about 200 m up: **Drop at click** on the ground, then **Drop to floor** on a crate lifted that high | Note how high it still works: how far the solid ground reaches from the camera is unknown. Where it misses, Drop at click places the crate 8 m along the line, and Drop to floor gives the message above |
| 34 | 0.6.7. Quit the game with a scene open, start it, load a save | The log has one line for the scene, `25 of 25 objects back in the world` or its own numbers, with no `0 of` line and no `Back ...: V is not in the world yet` lines before it. No crate twice |


### B4 Bake

Every question B4 has to settle, so nothing critical rests on an assumption. Each says what depends on it and which test proves it. A question moves to **Proven** only on what was seen in game or read in a log. Round 3's answers are under its results; the rest wait for their tests.

**What the game does, read with REDbridge's `sector.nodes` in the 40 sectors around the probe's street (2026-11-05).** Its solid static props are drawn by `worldCookedStaticMeshNode` (16,682 items), with collision apart in `worldCookedCollisionNode` (715 nodes), which holds shapes such as boxes at world positions, with presets such as `World Static` and materials such as `metal.physmat`. WolvenKit reads that node. `worldInstancedDestructibleMeshNode` (8,034 items) and `worldDynamicMeshNode` take physics from the mesh itself; their node data has the same flags and priority as a mesh node's. The game's `simulationType` there is Dynamic or Kinematic, never Static in these sectors. The older `worldCollisionNode` holds the same kind of shapes and WolvenKit writes it, but none of these sectors uses it. New shapes with exact mesh form would need cooked PhysX data, and whether anything in reach can make that is unknown.

#### Questions for the Solid switch: round 3, below

| # | Question | What depends on it | Answered by |
|---|---|---|---|
| S1 | Which nodes stop V, and can V stand on them? | Which route the Solid switch can use at all | Step 3 |
| S2 | Which stay put when shot, hit or driven into, and do any break? | A scene must not fall apart when a fight starts | Step 4 |
| S3 | Does a mesh's collision grow with its scale? | Scaling is in the editor: a scaled mesh must fit | Step 5 |
| S4 | Does collision follow a turned, leaning object? And does a bake place it turned as the scene says? **No baked object has ever been turned** | Almost every real object is turned | Step 6 |
| S5 | What does a mesh with no collision data do with mesh physics? Does it show? | Many meshes, some mod meshes among them: the switch must say what it will do | Step 7 |
| S6 | Does a box stand where the object is, at its size? It assumes the shape's size is a half size, and that the middle of the bounds is right for a mesh whose origin is off-centre (the sofa) | Whether a box from the bounds can be trusted | Steps 3, 7 |
| S7 | Do the new nodes look as a plain one does: same place and size, the chosen appearance, shadows, how far they are seen? **No baked object has ever had an appearance other than default** | Solid must not change the look | Step 2 |
| S8 | Do drawing and collision come and go together? Does a knocked object come back where it stood? | Walking through a thing not yet solid, or a scene slowly scattering | Step 8 |
| S9 | Is a save safe: a knocked object, saving, loading, and then the mod removed? | Players keep their saves. The worst outcome of the whole phase | Step 9 |
| S10 | Do bullets stop, do cars stop, do people walk around or through? People use a navigation mesh made ahead of time, so they probably walk through: to note, not a fail | What the public preview must say about solid objects | Step 10 |
| S11 | Does it all load cleanly: no crash, no errors in the logs? | A bad node could take the whole sector with it | Steps 1, 11 |

**What the answers decide:**

| What is seen | The Solid switch |
|---|---|
| A mesh-physics crate (`b` or `c`) stays put, and S3 and S4 hold | Uses mesh physics: the mesh's real shape |
| ...and the sofa (`j`) is not solid, but its box (`k`) is | Mesh physics where the mesh has data, a box where it has none; the panel says which |
| Boxes (`g`, `i`, `k`) do nothing on 2.5 | Mesh physics only; a mesh with no data is named as not solid, and the way to make it solid is an entity with a collider, as `crate_red.ent` in round 2 |
| Only `d` or `e` are solid | They move when hit, so Solid has to say so, and boxes become the first choice if they work |
| None of them is solid | Entities with colliders only, and B4-2 is planned again with the owner |

#### Round 3: the crates

`scripts/solid-probe.mjs` bakes these in one sector with REDbridge's main (0.12.0, unreleased), rewriting each node through CR2W JSON, so no REDbridge change is needed to learn the answer. WolvenKit's reader read everything back as written. The first build stood on the Watson street of rounds 1 and 2, where the row ran into a building, so the owner asked for it in the open: it now runs through the Badlands from (1840.9, -753.3, 51.8), 6 m ahead of where V stood, to (1871.3, -763.3, 53.0), east-south-east, streaming to 120 m. Each object stands at the height of the ground under it, asked of the game with a raycast. There are no people here, so S10's people wait for B4-1's test in the city.

| Crate | Metres along | What it is | For |
|---|---|---|---|
| `a_plain` | 0 | Plain `worldMeshNode`, the reference | V walks through it, as before |
| `b_kinematic` | 2.5 | Instanced destructible, Kinematic | S1, S2: the one hoped for |
| `c_static` | 5 | Instanced destructible, Static, which the game's own never use | Does it show? S1, S2 |
| `d_impulse` | 7.5 | Instanced destructible, Kinematic, turns dynamic on impulse, as many of the game's are | Solid until knocked? S2, S8 |
| `e_dynamic` | 10 | `worldDynamicMeshNode`, asleep at the start | Can be pushed? S2, S8 |
| `f_big` | 13.5 | As `b`, scale 2 | S3 |
| `g_box` | 17 | Plain mesh with a `worldCollisionNode` box | S1, S6: do boxes work on 2.5? |
| `h_turned` | 20 | As `b`, turned 40 degrees and leaning 20, lifted 0.5 m | S4 |
| `i_box_turned` | 23 | As `g`, turned and leaning the same | S4, for a box. It should lean exactly as `h` does |
| `j_sofa` | 26 | As `b`, on a sofa with no collision data | S5 |
| `k_sofa_box` | 29 | The same sofa, plain, with a box | S5, S6 |
| `l_red` | 32 | As `b`, appearance `red` | S7 |

**Should the game crash on loading:** nothing is harmed. Switch the mod off in EDGEdeck and deploy, and it is gone. Tell Claude; `--skip` builds the row again without the likely cause (`c`, then the boxes), and the rest still answers.

| # | Do | Note, for each crate | Answers |
|---|---|---|---|
| 1 | Game closed; `EDGEbuilder bake probe` on in EDGEdeck, deploy only it. Start the game, load a save | Does it load? | S11 |
| 2 | Go to the row's start and look along it. Compare each with `a_plain`, at night or day as it comes | All twelve there? Same look and shadows? Is `l_red` red, `f_big` double? Walk back along the row to about 100 m: does any go sooner than the others? | S7 |
| 3 | Walk into each, then jump on top | Does V stop? At the object's side, or short of it, or inside it? Stand on it? Does it move? | S1, S6 |
| 4 | Shoot each, then a melee hit. Then drive a car slowly into `b`, `c`, `g` and `d` | Does it move, break or stay? Does the car stop? | S2 |
| 5 | `f_big`: walk around it, jump on top | Does V stop at its doubled size, or walk into it? | S3 |
| 6 | `h_turned`, `i_box_turned`: walk around them, stand on them | Do they lean the same way? Does V follow the leaning shape, or an upright one? | S4 |
| 7 | `j_sofa`, `k_sofa_box`: look, walk into, sit or stand on them | Does `j` show? Is it solid? Does `k`'s box fit the sofa, on all sides? | S5, S6 |
| 8 | Knock what can be knocked. Walk 150 m away and come back, then run back fast or in a car | Is each back, and where: where it stood, or where it fell? Is any drawn but not yet solid when you reach it? | S8 |
| 9 | With something knocked: save. Load that save. Quit, start, load it again. Then quit, switch the mod off, deploy, and load the same save | Anything odd at each load? With the mod off: the crates gone and the save fine? | S9 |
| 10 | Mod on again. Note what shots do at each solid crate, if any people or cars pass | Do bullets stop? People, if any: around or through? | S10 |
| 11 | Quit. Claude reads the ArchiveXL, RED4ext and REDnode logs | `All streaming blocks merged`, no errors | S11 |

**Results (2026-11-05, game 2.5, REDnode 0.58.0, ArchiveXL 1.28.6, the owner's report and the logs): mesh physics works; these boxes do not.**

| Crate | Shows | V | Bullets | Melee | Car |
|---|---|---|---|---|---|
| `a_plain` | Yes | Walks through | Pass | Pass | |
| `b_kinematic` | Yes | Stops, stands on it | Hit | Hit | Stops |
| `c_static` | Yes | Stops; harder to get on top of, but stood on it | Hit | Hit | Stops |
| `d_impulse` | Yes | Walks through | Pass | Hit | Goes through |
| `e_dynamic` | Yes | Walks through | Pass * | Pass * | |
| `f_big` | Double | Stops at its doubled size, stands on it and can drop inside | Hit | Hit | |
| `g_box` | Yes | Walks through | Pass | Pass | Goes through |
| `h_turned` | Yes | Stops, stood on it | Hit | Hit | |
| `i_box_turned` | Yes | Walks through | Pass | Pass | |
| `j_sofa` | Yes | Walks through | Pass | Pass | |
| `k_sofa_box` | Yes | Walks through | Pass | Pass | |
| `l_red` | Red | Stops, stands on it | Hit | Hit | |

\* The note for step 4 says "Crate A" twice; the owner confirms the second, between D and F, is E.

The logs: all five game starts of the test loaded; ArchiveXL merged the block in the four with the mod on, with no warnings or errors in any of the five, and none in the latest RED4ext log; no crash report. The start with the mod off (08:22) loaded the save, and EDGEbuilder's scene came back.

| # | Answer | State |
|---|---|---|
| S1 | **Solid: instanced destructible, Kinematic or Static, no impulse.** Not solid: Kinematic with impulse, `worldDynamicMeshNode`, the plain mesh | Proven |
| S2 | `b` and `c` stay put and stop a car; nothing moved or broke under shots and melee | Proven for these; `f`, `h` and `l` not driven into |
| S3 | Collision grows with scale | Proven |
| S4 | A turned crate stands turned, and `h` and `i` lean alike, so a bake's rotation is right. `h` is solid, but V stays upright on anything, so whether the collision leans with the crate is **still open** | Half proven |
| S5 | A mesh with no collision data shows, and is not solid. Neither route makes it solid | Proven. Of 73 crate-sized meshes sampled among containers and furniture, 32 have no data, so this is common |
| S6 | Moot, as boxes did nothing | Open with them |
| S7 | Same look and shadows; `l_red` is red | Proven, but for how far each is seen, which the notes do not say |
| S8 | All stood where they were after 150 m away and back. Nothing could be knocked, so a knocked object's return does not arise for `b` or `c`. Drawn before solid: not noted | Mostly proven |
| S9 | Crates gone with the mod off, and the save loads | Proven for removal; nothing was knocked |
| S10 | Bullets and melee stop at solid crates, and cars too. People: for the city test, B4-1. **People walk through** (2026-11-25, the owner, a bake made with 0.14.0: a passing NPC walked through one side of a solid crate V could stand on). Whether it was a crowd walker on a lane or an AI person on the navigation mesh is not known | Proven: not for people |
| S11 | No crash, no errors | Proven |

**What it decides.** The second row of "what the answers decide" did not quite come: boxes did nothing, so it is the third. **Solid means an instanced destructible mesh node, Kinematic, `isDestructible` 0, no impulse**: the mesh's real shape, as `f_big` shows with its open top; Kinematic rather than Static because the game's own nodes use it and V got onto it more easily. A mesh with no collision data cannot be made solid this way, so the panel must know which those are and say so. The way to make one solid is an entity with a collider, as `crate_red.ent` in round 2.

**Boxes are not ruled out for good:** only this form of them. `worldCollisionNode`'s `sectorHash`, `resourceVersion` and proxy type were best guesses from the cooked form, and no sector sampled uses the plain node.

#### The test of B4-2, the Solid switch, on 0.8.0

Round 3 proved the node by rewriting sectors by hand; here `sector.build` writes it (REDbridge 0.12.0, checked byte for byte against round 3's, and in the smoke test, never yet in the game). It answers what round 3 left open: S2's untouched crates, S4's lean, S7's distance, S8's drawn-before-solid, S10's people. Checked before the game in REDnode's host with real clicks: the switch for one object, several and a mesh with no data; Undo and Redo; the file; the Bake tab's lines; "changed since"; a bake with both node types in it. Ctrl+A was not tried there.

| # | Do | Expected | Answers |
|---|---|---|---|
| 1 | Open a new scene. Drop a cargo crate; select it | **Solid when baked** on. Hovering it says previews stay walk-through | |
| 2 | Drop the sofa `bar_sofa_02_k.mesh`, select it | The switch greyed out, "No collision data, so this mesh can't be solid." | S5 |
| 3 | Select a `crate_red.ent` entity | No switch | |
| 4 | Copy a crate and turn off **Solid** on the copy; Ctrl+Z, Ctrl+Y; leave it off | Undo and Redo flip it. Name it, or note where it stands | |
| 5 | Add a crate at scale 2, one turned and leaning, one with another appearance | They stand as placed, and the switch is on for each | S3, S4, S7 |
| 6 | Ctrl+A, with the sofa selected too; off and on again; then turn step 4's copy off again | Everything selected, the note says how many can't be solid. Off and on again leaves the sofa as it was | |
| 7 | **Bake** tab | It names the sofa as having no collision data, counts the one set not solid and the ones that will stop V; **Bake**. Then flip a switch: "The scene changed since"; flip it back | |
| 8 | Quit. REDcode **Pack and Install**; start; load near them | Everything stands, with no previews | |
| 9 | Walk into each | The solid crates stop V, and V can stand on one; the sofa and the crate set not solid let V through; `crate_red.ent` stops V | S1, S5 |
| 10 | Shoot, melee and drive into the solid crates, the scaled and leaning ones too | They stop all of it, stay put and nothing breaks | S2, S10 |
| 11 | Stand against the leaning crate's low side and walk around it, or jump at it. Claude can also send rays at it | The collision leans with what you see | S4 |
| 12 | Walk or drive far away and come back fast, watching a crate as it comes in | Note how far off it appears, and whether V can run through a crate that has drawn but is not yet solid | S7, S8 |
| 13 | Lead or wait for a person near a crate on a walkway | Note whether people walk through or around: people follow paths made ahead of time | S10 |
| 14 | **200 Crates** is 200 entities (`crate_blue.ent`), with collision of their own, so it has no switch. Claude wrote **200 Cargo Crates** beside it in the Library: 200 solid `cargo_crate_b` meshes on the same spots. Take 200 Crates' bake out on the Bake tab, open 200 Cargo Crates, Bake; Pack and Install; start. Load the save where V stood (-2013.3, -2877.6, 98.0). Claude reads the frame rate | Against 67 fps (200 entity crates) and 65 fps (none) in the same view | W14 |
| 15 | Save among solid crates, quit, turn the bake off, load the save | The save is fine, and V is not stuck | S9 |
| 16 | Turn `redcode.pack.redmod` off in VS Code. Pack and Install; start. Turn it back on after | The bake goes in `archive\\pc\\mod` and stands; EDGEbuilder says it is baked | W15 |
| 17 | Hover **New** on the Scene tab | The tooltip says `press "New Scene Here"` (0.7.3's wording; looked at in B2d-1's session on 2026-11-18: passed) | |

Found on 0.8.0 (2026-11-08): the Scale field took typing for an entity (the kit's `rn-input` does not read `disabled`; now hidden), step 14's 200 Crates are entities, which have no switch (Claude wrote 200 Cargo Crates, solid meshes on the same spots), and step 6 turned step 4's copy back on. Among 200 solid cargo crates: 75.2 and 75.9 fps, in a sandstorm in the morning, so not comparable with the 67 fps at night; step 15's load without the bake gives the same weather. Every baked crate came in at about 40 m, which the owner saw as pop-in: **0.8.1** adds **Seen from** (the scene's `streaming`, which round 2 proved reaches the game) and keeps the tab bar in place while a tab scrolls (the owner, 2026-11-08). Checked in REDnode's host with real clicks and keys; the smoke test bakes one at 300 m through REDbridge 0.12.0.

| # | On 0.8.1 | Expected |
|---|---|---|
| 18 | Select one crate in the Scene tab | **Seen from, m** is empty, its hint "40 by size"; the tooltip says what it does. An entity has no Scale field |
| 19 | Type 150 in Seen from and press Enter; Ctrl+Z, Ctrl+Y | The message says seen from 150 m; Undo empties it, Redo brings it back. The Bake tab says the scene changed since |
| 20 | Open **200 Cargo Crates**, Ctrl+A, Seen from 120; Bake; Pack and Install; start; load among them | Crates come in at about 120 m. Claude reads the frame rate against step 14's |
| 21 | Scroll down a long tab (the Scene tab with something selected) | The tab bar stays where it is |
| 22 | With REDbridge 0.12.1 (#16): Get REDbridge in EDGEdeck; rebake **200 Cargo Crates** (Seen from 120), Pack and Install; start, load among them, walk off and back | The Bake tab gives no Seen from warning; the crates show out to about 120 m, with no hand edit |

Step 22, first try (2026-11-08, REDbridge 0.12.1, the bake 120/96 from 0.8.1's Seen from): from EDGEbuilder's camera straight above the crates, all 200 were gone with the nearest 97.5 m from its middle, and came back 2.7 m lower, with the nearest inside 96 m. The game hides a node beyond its streaming distance **or** its secondary distance, so 120/96 reached 96 m. (Walking in on the ground they first showed at 94 m, over the crest V walked down; the hand-edited "about 120 m" was a reading made hard by terrain and haze.) Seen from now writes both the same.

**Step 22 passed on 2026-11-08** (the bake 120/120, REDbridge 0.12.1, the fixed 0.8.1): flying up from straight above the crates, the last ones vanished with the nearest 120.2 m from the camera, measured from its middle. Seen from reaches its distance with no hand edit. The Bake tab gave no Seen from warning.

**Results (2026-11-08, steps 1 to 15 and 17 on 0.8.0, then 0.8.1 for 16 and 18 to 21): every step passed as written.** Steps 8 to 13: solid crates stop V, bullets, melee and cars, the scaled and leaning ones too; the sofa and the crate set not solid let V through; nothing breaks, nothing moves, and the owner saw nothing strange coming in or with people. Step 15: the save loads without its solid crates and V moves freely. Step 16: with `redcode.pack.redmod` off the bakes went to `archive\pc\mod`, ArchiveXL merged them, and EDGEbuilder said 200 Cargo Crates was baked and in the game.

Found along the way: a scene's previews come back when its bake leaves the game (so the scene stays editable; Close takes them away), and the Bake tab bakes into whichever project REDcode has open (the owner had started from EDGEhack_Test1's window; nothing went there).

**W14, frame rate** (3840 x 2160, in a sandstorm, facing the palms where the crates stand):

| In view | fps |
|---|---|
| No crates | 75.9, 76.3 |
| 200 baked solid `cargo_crate_b` meshes, seen from 120 m | 77.2, 75.7 |
| 200 previews (EDGEbuilder's spawns, the open scene) | 70.0 |

Solid meshes cost nothing measurable, even at three times the distance; only the editing previews cost anything.

**S7, how far a baked mesh is seen.** Measured from V to each crate's middle:

| Bake | Crates appear or vanish at |
|---|---|
| By size (40 m for a crate) | about 40 m: streaming (the owner saw it as pop-in) |
| Seen from 120 | about 60 m: 0.94 m forward took the crates within 60.5 m from 3 to 8. The game hides a mesh of that size by itself |
| Seen from 120, `forceAutoHideDistance` 120 set by hand on the 200 nodes | the farthest crates vanished at about 120 m (from where 3 of 200 were beyond 120 m) |

So Seen from needs the node's `forceAutoHideDistance` too: [REDbridge #16](https://github.com/Edgemodders/REDbridge/issues/16), filed 2026-11-08. Until it ships, a small object is seen only as far as the game's own limit for its size.

#### Questions for the Bake panel: the test of B4-1

| # | Question | What depends on it |
|---|---|---|
| W1 | A baked scene loads with EDGEbuilder uninstalled, not just off | The release gate |
| W2 | A real scene comes out as placed: 26 objects of Market Corner against their previews, position, turn and scale, seen by showing both at once | The promise of the tool. Rounds 1 and 2 had three objects |
| W3 | Entities bake with their chosen appearance, and only meshes take a scale | Previews and bakes must agree; the panel warns of what differs |
| W4 | A mod's mesh bakes, and the panel names the mods the bake needs | Mods as assets, from B2c |
| W5 | With that mod missing, the game does not crash: the object is just absent | A modder's bake on a player's PC |
| W6 | Baking again replaces the bake, with no leftovers and no doubles. Does a change need a game restart, or can an archive swap show it? | The everyday loop, and how long it takes |
| W7 | Removing a bake leaves the world and the save fine | As S9, for a real scene |
| W8 | Objects far apart in one sector all stream right: one streaming box over a long scene | Scenes across a district, or one sector per area? |
| W9 | A bake inside a building, and in Dogtown: an `Exterior` sector in an interior, and Phantom Liberty's own streaming block | Half the places a modder wants |
| W10 | Previews and baked objects together show everything twice: what the panel does about it | The first thing anyone sees after a bake |
| W11 | What a scene with objects the bake cannot make does: lights, an unknown kind | A clear message, not a broken sector |
| W12 | No project open, and no Library: Bake says what to do. Project-only works without the Library | Never forced |
| W13 | The installed REDbridge, as a player gets it from EDGEdeck, does the bake | Tested so far only with a checkout's build; needs REDbridge 0.12.0 released |
| W14 | A large scene, some hundreds of objects: the game's frame rate near it, and how long the bake takes | Limits the preview must state |
| W15 | The project's name differs from the scene's: `<scene>.archive.xl` beside `<project>.archive` still loads, and packing carries the `.xl` | Every bake but one made for the purpose |
| W16 | Two scenes baked into one project both stand | One project, a whole district's scenes |

**The test of B4-1, on 0.7.1** (0.7.0 did not see a bake packed as a REDmod)**.** A project to bake into: `EDGEbuilder_Testing`, open in REDcode. REDbridge 0.12.0, released on 2026-11-05, as EDGEdeck installs it. With 0.11.0, which reads only the game's files and writes a form of `.xl` EDGEbuilder corrects, steps 10 and 11 cannot run.

| # | Do | Expected | Answers |
|---|---|---|---|
| 1 | Close the project in REDcode. Open **Bake** | "No REDcode project is open", and Bake greyed out | W12 |
| 2 | Open `EDGEbuilder_Testing` in REDcode, and open Market Corner copy 2. Press **Refresh** | The scene and its object count, "Into the REDcode project EDGEbuilder_Testing", the note about collision; Bake lit | W12 |
| 3 | First add to the scene: a `crate_red.ent` from the Assets tab, a crate with another appearance, and one turned and scaled, near the others | They stand as you placed them | |
| 4 | Press **Bake** | "Baked Market Corner copy 2: N objects", the three files, and it in the project's list. The busy bar if it takes a while: note how long | W14 |
| 5 | Move a crate, open Bake, then Ctrl+Z and open Bake again | "The scene changed since", then not | W6 |
| 6 | Quit. Pack and install the project: in REDcode, Pack; in EDGEdeck, Add from REDcode project, Deploy. Claude can deploy | The project's archive and `market_corner_copy_2.archive.xl` in `archive\pc\mod`, or in `mods\<project>\archives` with REDcode's `redcode.pack.redmod` on, which needs the game started with `-modded` | W15 |
| 7 | Start the game and load a save near Market Corner | The objects stand. The message says the scene is baked and its previews stay off; Bake says the same. Nothing twice | W10 |
| 8 | Press **Rebuild previews** | Each preview lands on its baked object, so they flicker in one place, with no offset, for the moved, turned and scaled ones too. `crate_red.ent` keeps its look, and is solid. The meshes are not, yet | W2, W3 |
| 9 | Walk or drive to the far objects, the `grp_1` ones about 320 m off, and back | They stand there, and come back | W8 |
| 10 | A new scene, with EvilClown's chicken and one crate: Bake | Bake names EvilClown as needed | W4 |
| 11 | Pack and install; then turn EvilClown off, deploy, and load | **No crash**: the chicken is absent, the crate stands | W5 |
| 12 | Move a crate in Market Corner, bake again, pack and install; start | It stands in its new place, with no copy at the old | W6 |
| 13 | Bake a scene inside a building, and one in Dogtown, into the same project; pack and install; start | Both stand, and neither stops the other | W9, W16 |
| 14 | Duplicate a scene to some 200 objects: Bake; pack and install; start | The time it takes, and the frame rate near them | W14 |
| 15 | Bake tab's trash on a bake: **No**, then **Yes**; pack and install; start with the same save | The bake is out of the project, the scene stays, the objects leave the world, and the save is fine | W7 |
| 16 | Turn EDGEbuilder off in EDGEdeck, deploy, start, load near a bake | It stands with EDGEbuilder uninstalled | W1 |

W11 is in the smoke test (a kind a bake cannot make is left out, and said so). Every step answers W13, since the bake runs on the copy EDGEdeck installed.

**Results, 2026-11-05, on 0.7.1 with REDbridge 0.12.0 as EDGEdeck installs it (game 2.5).** The owner ran all 16 steps: everything worked as written. The logs agree where they can speak.

| Question | Answer |
|---|---|
| W1 | A bake stands with EDGEbuilder off and deployed out: the 16:45 start merged the blocks, and EDGEbuilder wrote nothing |
| W2, W3 | Previews land on their baked objects, moved, turned and scaled ones too; `crate_red.ent` keeps its look and is solid; the meshes are not, as expected. Dragging a preview away shows its baked twin behind it |
| W4, W5 | Bake names EvilClown. With EvilClown off the game does not crash: the chicken is absent and the crate stands |
| W6 | Baking again replaces the bake, with no copy at the old place. A change came in with a game restart; an archive swap was not tried |
| W7 | Taking out a bake and packing again removes its objects, and the save is fine. An open scene whose bake is gone stands as previews again, as it should: the crate left when the scene was closed |
| W8 | The far objects, about 320 m off, stand and come back |
| W9 | A bake inside a building (VoodDoo Inside, one object) stands, and so does one in Dogtown (Market Corner copy 2, already there), from one project |
| W10 | The scene's previews stay off, the message and the tab say so, nothing stands twice until Rebuild previews |
| W12 | No project open says so, with Bake greyed out; with the project open, Bake is lit |
| W13 | The bake runs on the installed copy: the log says `REDbridge 0.12.0 ready (EDGEdeck (Code))` |
| W14 | 200 objects bake into a 12,634-byte sector, and the owner saw no real frame rate drop near them. REDnode's `perf`, at 3840 x 2160, V among them at (-2013.3, -2877.6, 98.0), yaw -132.3, Edit off: about 67 fps with crates in view (67.8, 67.5, 67.4, 67.1), about 93 looking at the sky (93.4, 93.1, 93.5). The same spot and view with the bakes out of the game, after a restart: about 65 fps (64.5, 63.6, 65.3, 65.8). **So 200 baked meshes cost nothing this can measure**: the rate was if anything higher with them, within what a restart, the time of day and crates hiding what is behind them can move. These are draw-only meshes: measure again with solid ones in B4-2 |
| W15 | Three bakes beside `EDGEbuilder_Testing.archive` load, each through its own `.xl`: `<scene>.archive.xl` needs no archive of its name |
| W16 | ArchiveXL merged four blocks from one project in one start |

**Found on the way.**

| Finding | What it was | Answer |
|---|---|---|
| A bake packed as a REDmod | With `redcode.pack.redmod` on, the `.xl` is in `mods\<project>\archives`, where 0.7.0 did not look, so previews would have stood on the bake. ArchiveXL reads it there, and the game needs `-modded` | 0.7.1 reads both places; this whole test ran as a REDmod. **The plain archive form was tested only by the probes** |
| The Scene tab's name field and New | The field reads as the name for New, and Enter there renames the open scene with no question. New only opens the Library tab | 0.7.2: labelled Open scene's name, Enter asks first, New's tooltip says what comes next. Passed in game on 2026-11-05: the label, the question, Keep the name, Rename and the tooltip. 0.7.3 puts "New Scene Here" in the tooltip in quotes, at the owner's request, so it does not read as pressing New. Released without its own test, by the owner's choice (only the wording changed): looked at in B2d-1's session on 2026-11-18: passed |

#### Questions for Library bakes: the test of B4-3

| # | Question | What depends on it |
|---|---|---|
| L1 | Two scenes in one `.bake`, included in a project, stand in the world | The Library's promise |
| L2 | Two bakes deployed together both load: ArchiveXL takes several streaming blocks | Several mods from EDGEbuilder in one game, also from different modders |
| L3 | Two bakes with the same object show the collide flag; a scene changed after its bake shows stale | The flags in [the Library page](library.md) |
| L4 | Include in project writes the came-from note; a project with no Library still builds | The shared rules |

#### The test of B4-3, Library bakes, on 0.9.0

Built on 2026-11-08 (agreed the same day: bake files only, the scenes stay in the Library; made and changed on the Library tab). A Library bake is a folder `<name>.bake` in a Library folder, laid out like a small project: each scene in it is baked exactly as into a project, a sector of its own, with `bake.json` on top (`id`, `version`, the scenes with their hashes). Include in project copies its files and writes the came-from note `source/library.json`. Checked in REDnode's host with real clicks: Bake into Library, Add open scene, Include in project, the stale flag, Bake again and Update, a scene taken out (its copy leaves the project), a second bake of the same scene (both collide), Delete with its question. The smoke test bakes into a `.bake` folder through REDbridge 0.12.1.

Before: deploy 0.9.0 with the game closed; `redcode.pack.redmod` is off. The REDcode project is EDGEbuilder_Testing; 200 Cargo Crates is baked straight into it already.

| # | Do | Expected | Answers |
|---|---|---|---|
| 1 | Start, load a save. Library tab: pick **200 Cargo Crates**, type **Kabuki Bakes** in Name, press **Bake into Library** | The message says it is baked into the Library as Kabuki Bakes. The tree shows **Kabuki Bakes** with a BAKE tag, `1 scene · v1`, beside the scene | |
| 2 | Pick Kabuki Bakes | Picked says where it is, version 1, and that it is not in the open project. Include in project, Add open scene, Bake again and Delete; the scene list shows 200 Cargo Crates with a trash icon. Open, Close and Show in world are gone | |
| 3 | Open another scene with a few objects near the crates (or make one: New scene here, drop two crates), then pick Kabuki Bakes and press **Add open scene** | Version 2, 2 scenes | |
| 4 | Press **Include in project** | It stops: the project already has a bake of 200_cargo_crates that is not from Kabuki Bakes | |
| 5 | Bake tab: take out the 200 Cargo Crates bake (trash, Yes). Library tab: Kabuki Bakes, **Include in project** | Included, version 2, 2 scenes. The Bake tab lists both scenes with `from Kabuki Bakes v2`. The tree tags Kabuki Bakes IN PROJECT | L4 |
| 6 | Quit; **Pack and Install** in REDcode; start, load among the crates | The crates stand and are solid, seen from 120 m; the second scene's objects stand too. The other bakes of the project (Market Corner, Vooddoo Inside) still stand where they are. Kabuki Bakes is tagged IN GAME | L1, L2 |
| 7 | Open the second scene and move one object | Kabuki Bakes is tagged STALE; Picked names the scene that changed | L3 |
| 8 | Pick the second scene, Name **Corner Copy**, **Bake into Library** | Both bakes are tagged COLLIDES; Picked says which one it shares a scene with | L3 |
| 9 | Pick Corner Copy, **Delete**, Yes | It leaves the tree; Kabuki Bakes is no longer COLLIDES | |
| 10 | Pick Kabuki Bakes, **Bake again** | Version 3. The Bake tab shows **Update to v3** beside both scenes; press it: `from Kabuki Bakes v3` | |
| 11 | Pick Kabuki Bakes, the trash icon by the second scene, Yes; then **Update in project to v4** (Include in project, named so when the project has an older version) | Version 4, 1 scene; the project's copy of the second scene goes (the Bake tab lists only 200 Cargo Crates) | |
| 12 | Claude reads `source\library.json` in the project | One EDGEbuilder item: `kind` bake, its `id`, `path` `Alleys/Kabuki/kabuki_bakes.bake`, `version` 4, the four files of 200 Cargo Crates | L4 |
| 13 | Library tab: pick 200 Cargo Crates, **Open** (if it is not open already). Bake tab: press **Bake** (straight into the project) | It bakes, and the Bake tab no longer says it came from the Library: a project needs no Library | L4 |

**B4-3 passed in game on 2026-11-08 on 0.9.0** (game 2.5, REDnode 0.58.0, REDbridge 0.12.1, `redcode.pack.redmod` off, the project EDGEbuilder_Testing): all 13 steps as expected. Steps 11 and 13 were worded wrongly and are corrected above: the button reads **Update in project to v4** when the project has an older version, and a scene opens on the Library tab, not the Bake tab.

| Question | Answer |
|---|---|
| L1 | Kabuki Bakes v2, two scenes (200 Cargo Crates and Yard) in one `.bake`, included in the project and packed: both stand in the world, the crates solid and seen from 120 m |
| L2 | The included bake's two blocks loaded beside the project's own bakes (Market Corner copy 2, VoodDoo Inside), so ArchiveXL merged blocks from a Library bake and the project in one start. Two bakes from different mods in one game were not tried: each mod's blocks go through its own `.xl`, as W15 showed |
| L3 | Moving an object in Yard tagged Kabuki Bakes STALE; a second bake of Yard (Corner Copy) tagged both COLLIDES, and deleting it cleared the flag |
| L4 | After step 5 the note listed Kabuki Bakes v2 and its eight files, the project's copies identical to the bake's. After step 11: one item, `kind` bake, `id` 89b9385f65241231, `path` `Alleys/Kabuki/kabuki_bakes.bake`, `version` 4, the four files of 200 Cargo Crates; Yard's files gone from the project, the project's own bakes untouched. After step 13 the record has no `library` mark and the note has no items: the bake is the project's own again |

#### The check of 0.9.1, the preview candidate

Built on 2026-11-08: no change in the window or the mod since 0.9.0. The zip is now `EDGEbuilder-<version>.zip`, laid out like the game folder (`red4ext/plugins/REDnode/apps/edgebuilder/`, with README.txt and LICENSE.txt), for Vortex and Nexus. EDGEdeck took it as a new version of EDGEbuilder 0.9.0 and deployed its seven files.

| # | Do | Expected |
|---|---|---|
| 1 | Start, load a save, open EDGEbuilder | The pills go green; the log says EDGEbuilder 0.9.1 |
| 2 | On the wide monitor: Edit on, select a crate (B3-2 step 16) | The gizmo sits on the crate; the panel at the right edge; the view's tint covers the whole width |
| 3 | Click crates near the far left and the far right; box-select near each edge; drop at a click near each edge | Each click selects what it is on, the box takes what it covers, each drop lands where clicked |
| 4 | Look at the help line | At the bottom centre of the wide screen |

**Passed in game on 2026-11-08 on 0.9.1**, on the owner's wide monitor: every step as expected. EDGEdeck installed the new zip as a new version of EDGEbuilder. This also answers B3-2's step 16 (ultrawide), open since 0.6.7.

### 0.9.2 Menus

Found by the owner on 2026-11-08 with 0.9.1: the gizmo stayed on screen over the pause menu and Settings. 0.9.2 hides the whole window while a game menu is open (`"hideWith": ["menu"]` in the manifest: REDnode's plugin reads the game's own "in a menu" flag), and the page drops a move, look, box or Drop at click under way when a menu opens. Not hidden with REDnode's `scene` state: that is scene tier 4 or more, which Edit sets itself to hide the HUD.

| # | Do | Expected |
|---|---|---|
| 1 | Load a save, open EDGEbuilder, Edit on, select a crate | The log says EDGEbuilder 0.9.2; the gizmo on the crate |
| 2 | Open the pause menu, then Settings | No gizmo, no EDGEbuilder window over either |
| 3 | Close the menus | The window and the gizmo come back; Edit still on, the editor camera where it was |
| 4 | Start dragging the crate's arrow, open the pause menu mid-drag, close it | The crate is back where the drag started; no drag follows the mouse |
| 5 | Edit off, open the inventory and the map | EDGEbuilder hidden in both, back after |
| 6 | Edit on again, fly a little, move a crate | All as before: the HUD stays hidden, the window never blinks out in Edit without a menu |

**Passed in game on 2026-11-08 on 0.9.2**: every step as expected.

### B3c NPCs

Built on 2026-11-11 as 0.10.0, from the plan agreed with the owner the same day ([design, NPCs](design.md#npcs-b3c)). People from the game's `Character` records, dropped and arranged like entities, saved as the `npc` kind (scene format 2), loaded by REDnode's `world.load` without EDGEbuilder, and left out of bakes. Checked before the game: `npm run smoke` against REDbridge 0.12.1 and the game's own TweakDB read 6,591 people in 8.5 s (Judy Álvarez's template has 14 appearances); the rows, search, format 2, the bake's message and the upright turn are in the smoke test. **Not checked:** anything the game does with a person EDGEbuilder places.

**Questions the test answers:**

| # | Question | If no | Answered by |
|---|---|---|---|
| N1 | Does a holding NPC follow a gizmo drag and stay at the new spot? | Respawn the person at the end of a drag, as a mesh's scale does | Step 5 |
| N2 | Does an NPC far from V (the editor camera 300 m out) spawn and stand there? | Say so in the help line: people show only near V | Step 8 |
| N3 | Does a story character (`Character.Judy`) spawn and stand like a crowd NPC? | Note it in the wiki: some characters act on their own | Step 6 |
| N4 | Do people come back after a save loads, and after a restart, with the same appearance? | Fix before release | Step 10 |
| N5 | Does the scene load with EDGEbuilder off, through REDnode's `world_load`? | A REDnode request issue | Step 12 |
| N6 | Does the bake leave the people out with the warning, and the crate stand in the game? | Fix before release | Step 11 |

**Before:** REDnode 0.58.0 or later, REDbridge 0.12.1 (EDGEdeck: Get REDbridge), Codeware, a REDcode project open for step 11. Install 0.10.0 with EDGEdeck and deploy with the game closed. A quiet spot outdoors for the save.

| # | Do | Expected |
|---|---|---|
| 1 | Start the game, load the save, open EDGEbuilder | The log says EDGEbuilder 0.10.0. The first time, the line under the pills reads the Character records for a few seconds; then the Assets count says "... assets and 6,591 NPCs" |
| 2 | Assets tab: the **NPCs** kind tab, type `judy`. Pick **Judy Álvarez** | The row shows Judy Álvarez with `Character.Judy NPC` at its end. The panel shows the name and the record, 0.6 x 0.6 x 1.8 m, and an appearance list starting with "Any: the game picks" |
| 3 | On the Library tab, **New** scene "People test". Drop a cargo crate as before. Then NPCs: type `citizenrich`, pick **CitizenRichFemale**, leave "Any: the game picks", **Drop** | A woman stands in front of you. The message says "Dropped CitizenRichFemale (her appearance) in ... ms". The Selected panel shows the record and that appearance; no Scale, Solid or Seen from |
| 4 | Walk V into her, and watch her for 30 s | She stays where she is, is not hostile, and may chat when bumped |
| 5 | Edit on. Drag her arrow about 3 m, release, watch 30 s. Turn her with the ring about 90°. Then Ctrl+Z twice | She stays at the new spot, then faces the new way, upright. Undo puts her back each time |
| 6 | Drop Judy with an appearance from the list that is not the first | Judy in that appearance. Does she stand and stay put like the crowd woman? |
| 7 | Ctrl+D on the woman, place the copy; Ctrl+C, Ctrl+V; set one copy's Z 1 m higher in the Selected panel, then **Drop to floor** | Copies are people too, standing; the raised one comes down to the ground |
| 8 | Fly the editor camera about 300 m away, **Drop at click** a person there, look at her, fly back | She stands there and stays put |
| 9 | Ctrl+S, then open the scene file (`People test.scene.json`) in a text editor | `"format": 2`; each person has `"kind": "npc"`, `"record"`, `"appearance"` (the dropped woman's is the one she got) and `"props": { "behaviour": "idle" }` |
| 10 | Load the last save. Then quit the game, start it again and load the save | Each time the people come back where they were, in the same appearances, with the crate |
| 11 | Bake tab: read the checks, then **Bake**. In REDcode, Pack and Play (or pack and deploy). Then **Close** the scene in EDGEbuilder | The checks say the NPCs are not baked and show only while EDGEbuilder or another package loads the scene, by name. The bake has only the crate; after Close, the crate stands from the bake and the people are gone |
| 12 | Turn EDGEbuilder off in REDnode's Mod Manager. Ask Claude to load "People test" with REDnode's `world_load` (it asks first), then to unload it | The people stand again, friendly, without EDGEbuilder; unload removes them |
| 13 | If step 12's people still stand, ask Claude to unload People test (or load the save) first. Turn EDGEbuilder on. On the Library tab, pick another scene and **Open** it; then pick **People test** and press **Show in world** (it stays not open) | People test's people and crate show beside the open scene, marked shown in the world, and cannot be selected. Optional: Show in world once without unloading step 12's first: does a second copy of each person appear? |
| 14 | Ask Claude for People test's objects (EDGEbuilder's `refs` tool) | The people are listed with kind `npc` and their record |
| 15 | (0.10.4) Assets tab: search `crate`, pick one, scroll the list up and down. Click the pin at the Picked panel's top right, scroll again, then click it again. Close and reopen EDGEbuilder | Pinned (the pin filled, as it starts), Picked stays at the bottom of the tab with its Drop buttons while the list scrolls under it. Unpinned, it scrolls with the list. The choice is kept after reopening |
| 16 | (0.10.6) Scene tab: select an object, scroll the tab. Click the pin at the Selected panel's top right, scroll again, then click it again. Close and reopen EDGEbuilder | The same for Selected: pinned it stays at the bottom with its numbers and buttons, unpinned it scrolls with the tab. Each panel keeps its own choice |
| 17 | (0.10.7) Library tab: pick a scene, scroll the list. Click the pin at the Picked panel's top right, scroll again, then click it again | The same for the Library's Picked: pinned it stays at the bottom with Open, Close and Show in world, unpinned it scrolls with the tab |

**Results, 2026-11-12 (on the laptop):** step 5 on 0.10.0: dragging a person moved only the gizmo (N1: no). REDnode's `world.move` sets the entity's transform, which the game does not apply to an NPC. 0.10.1 moves people through the game's teleportation facility (`src/move.ts`, `movePreview`, used by drags, undo, Esc and the move back after an archive swap), as REDnode teleports V, and still calls `world.move` so REDnode keeps the new place. Retest from step 5. 0.10.1 retest: still not moved by the facility teleport, and the gizmo jumped back to the start and forward again on release. 0.10.2: no live move for a person during a drag (the gizmo alone moves); on release the person's AI gets `AITeleportCommand` (position, yaw, no nav test; the call learned from what game API Appearance Menu Mod uses, no code taken), then the hold again, and if they are not within 0.3 m after 400 ms they are spawned again there (`movePerson`), the new one before the old goes; the log says which. The page keeps the dropped transforms until the mod answers, so the gizmo no longer jumps back.

Found on the laptop with 0.10.1, at a game start: People test was open on the Library tab, but its crate did not come back until the scene was closed and opened again. Two ways it could stay away, both fixed in 0.10.3: the change of `game.state().world` can be missed while previews wait for it, so they look again every 2 s as well; and a preview spawned while the save is still loading can be taken away as the load goes on (0.6.6), so a preview that leaves the world within 30 s of a load is put back. The log says which ("wait for V to be in the world", "left the world while the save was loading").

0.10.4 on the laptop: objects dropped in 0.10.4 come back at a game start. A crate dropped in an earlier 0.10 build still did not; deleted and dropped again, it comes back. Its entry was gone with the delete, so the cause is not known: if an object of an older scene stays away again, the log around "Back" and "left the world" says more.

Step 5 on 0.10.4 passed: the person goes to the new spot on release, and the log said "moved by the AI's teleport command" (**N1: yes, on release**, through `AITeleportCommand`; the respawn stays as the fallback). A game restart then: the two people did not come back until Go to (a double click in the Objects drawer) spawned them, the crate did. 0.10.5 tries what the game did not place again every 5 s for 90 s after a load, and a preview that leaves the world in those 90 s comes back too (was 30 s). The log says "not placed yet; trying again". **0.10.5 on the laptop: after a game restart every object of People test comes back, the people too.**

Step 11 on 0.10.7 (laptop): no REDcode project was open, so one was made and opened in REDcode with the game running; the Bake tab kept saying "No REDcode project is open", Refresh too. Refresh only looked at the bake folders, and a failed connection to REDcode's service (REDcode's `apps\redcode` package, which reads `%LOCALAPPDATA%\REDcode\project.json`) was tried again only once a minute. 0.10.8: Refresh on the Bake and Library tabs asks REDcode again at once, and the Bake tab says when REDcode's package is not in the game (REDcode installs it when `redcode.gamePath` is this game and `redcode.rednode.installPackage` is on).

Step 11 on 0.10.8: Refresh found the new project and the bake completed. The checks kept "4 NPCs are not baked: ..." in warning yellow after the bake, which read as if the bake still had to deal with them. 0.10.9 makes it a grey note, "4 NPCs are never baked: ...", true before and after a bake.

**B3c passed in game on 2026-11-12 on 0.10.9** (the owner's laptop), every step 1 to 17. The answers:

| # | Answer |
|---|---|
| N1 | Yes, on release: neither `world.move` nor the teleportation facility moves a person, the AI's `AITeleportCommand` does (0.10.2, `movePerson`); the gizmo moves alone during the drag. A respawn stays as the fallback |
| N2 | Yes: a person 300 m from V spawns and stands |
| N3 | Yes: Judy stands and stays put like a crowd NPC |
| N4 | Yes, from 0.10.5: everything comes back after a save loads and a restart, in the same appearances |
| N5 | Yes: REDnode's `world_load` stands the people with EDGEbuilder off, `world_unload` takes them away |
| N6 | Yes: the bake has only the crate, and the NPC line is a note (0.10.9) |

Also found and fixed on the way: the open scene's objects come back after a slow game start (0.10.3, 0.10.5), Refresh asks REDcode for its project (0.10.8), and pins on the Picked and Selected panels (0.10.4, 0.10.6, 0.10.7, asked during the test). Scene format 2 is pinned.

### B2d Import a model

Agreed on 2026-11-12 ([design, Import a model](design.md#import-a-model-b2d)). The questions: I1 how long an Import takes and which step is slowest; I2 whether the swap of a new archive is safe in a loaded save every time; I3 whether a replaced prop's placed copies all refresh; I4 the size `mod.mjs` grows by; I5 whether textures and their normal maps' green look right in the game; I6 whether Watch keeps up with a modder saving often.

**B2d-0, the probe, outside the game, 2026-11-13** (`scripts/import-probe.mjs`; edgefab-core 0.1.0 built from EDGEfab's main, not yet on npm, EDGEfab #5; REDbridge 0.12.1; the owner's desktop). The model: the vending machine on EDGEfab's Desk, Tripo's `original.glb`, 24.4 MB, 70 pieces grouped into 6 parts, no real size (set to 2 m), 4096 px textures on its three big parts.

| Step | Time |
|---|---|
| Start REDbridge (in the game, REDnode's is already running) | 3.1 s |
| Prepare (`makeModel`) | 12.6 s |
| Set the size | 0.1 s |
| Add to project: the mesh over the template | 2.2 s |
| Add to project: the materials, 24 textures to `.xbm` | 106 s (about 10 s for each 4096 px colour or normal map, 5 s for the others; 1 to 2 s for each small part) |
| Add to project again, nothing changed | 108 s: nothing is reused |
| Pack (`project.pack`, a 36.8 MB archive of 32 files) | 0.04 s |

**I1, outside the game:** about two minutes for a Tripo model with 4096 px textures, 85 % of it making textures. **I4:** edgefab-core with EDGEmat's core adds 1.5 MB to `mod.mjs` (136 KB today), bundled the way build.mjs bundles the mod. **For Watch (I6):** an unchanged model takes as long again, so Watch needs textures whose source has not changed to be kept, which is EDGEfab's (or EDGEmat's) to offer. **The in-game half, the same day** (the owner's desktop, game 2.5, REDnode 0.63.1, a loaded save; REDnode's `archives_reload` and `world_spawn` called over its MCP server, as REDcode's Pack and Play calls them): the 36.8 MB archive swapped in through REDswap in 69 ms (0.9 s for the call, the player's prompt included), and `world_spawn` of `b2dprobe\props\b2d_probe\b2d_probe.ent` stood the vending machine 3 m in front of V in 0.36 s, textured, its screen glowing, facing V. **I2: the swap of a new archive into a loaded save worked** (once; B2d-1's test repeats it). The swapped archive stays in `archive\pc\mod` (REDnode adds an archive the game had not mounted there), so the probe's `b2d_probe.archive` is removed by hand with the game closed. **B2d-0 passed**: Import is possible as planned, and slow only where textures are made. Filed for Watch: [EDGEfab #6](https://github.com/Edgemodders/EDGEfab/issues/6), keep unchanged textures on a second Add to Project.

**B2d-1 Import, built on 2026-11-13 as 0.11.0** (edgefab-core from EDGEfab's checkout, built into `fab.cjs`; not for release until the package is on npm). Checked before the game: `npm run smoke` (the model listing, a typed path, a prop item never taken for a scene folder), `fab.cjs` loads alone with its 82 exports, `mod.mjs` grew 8 KB. **Not checked:** the page and the whole Import in the game.

**Before:** the game closed; delete `archive\pc\mod\b2d_probe.archive` from the game folder (left by B2d-0); deploy 0.11.0 with EDGEdeck. A REDcode project open in VS Code.

| # | Do | Expected |
|---|---|---|
| 1 | Start the game, load a save. In REDnode's Mod Manager, EDGEbuilder, Permissions: allow **Archives** | The log says EDGEbuilder 0.11.0 |
| 2 | Library tab | Below the places, **EDGEfab's Desk** lists `vending_e2e` (prop, prepared), and **<project>: source\raw** the GLBs in the project. GLBs in Library folders show in their folders, tagged glb |
| 3 | Pick `vending_e2e` | The Picked panel says it is a prepared prop and that Import puts it into the project; the Import box shows Name (placeholder `vending_e2e`), Height, and Solid / Solid, a box / Not solid. No Open, Close or Show in world |
| 4 | Name `vending_test`, **Import** | The busy bar: adding the mesh, then making textures with a count, then packing, then swapping. About two minutes. Then the Assets tab opens with `vending_test` picked, and the message says it is in the game now (I1: note the seconds) |
| 5 | **Drop where I look**, walk V into it | The vending machine stands and stops V |
| 6 | Library tab: type the path of a GLB (for example the Desk's `vending_e2e.prop.asset\source\raw\vending_e2e\original.glb`) into the path field, **Pick**; Height `1.5`, Name `vending_small`, **Import** | The panel shows it typed in; Import prepares it first (the busy bar says preparing), then as step 4; it is 1.5 m tall when dropped |
| 7 | Pick `vending_e2e` again, Name `vending_test`, **Not solid**, **Import** | The message says it replaced the earlier one; the copy dropped in step 5 changes in place and V walks through it (I3) |
| 8 | Start an Import and press **Stop** on the busy bar while textures are made | It stops after the step it was in, and says so |
| 9 | Close the REDcode project, then pick a model | Import is greyed out, and the panel says to open a project |
| 10 | Quit the game, start it again, load the save | The dropped props come back with the scene (their archive stays installed) |

**B2d-1 passed in game on 2026-11-18 on 0.11.0** (the owner's desktop, game 2.5, REDnode 0.67.3; the REDcode project `EDGEmat_PropParts`; the Desk's prop was `neon_vending_box`, since `vending_e2e` had gone from the Desk, so steps 2, 3, 6 and 7 used it). All ten steps passed, and the spot check of 0.7.3's New tooltip (B4-1 step 17) with them. What the test found, all for 0.11.1:

| Step | Found | 0.11.1 |
|---|---|---|
| 4, 5 | The first Import ran before Archives was allowed: it was added and packed in 224 s, the swap refused ("Allow \"EDGEbuilder\" to swap archives in the REDnode launcher first"), yet the Assets tab picked the prop, and Drop failed with REDnode's catch-all `no entity was created (needs Codeware 1.14 ...)`. With Archives allowed, Import again: 226 s, "replacing the earlier one", "It is in the game now", and step 5 passed | Drop of an imported prop that is not in the game tries the swap again from the packed archive, and says why when it still can't; the refusal is said once |
| 8 | Stop while textures are made waited for all 29: they are made inside one call to EDGEfab's core, which takes no cancel | After Stop, the REDbridge call EDGEbuilder hands to the core refuses the next request, so the Import ends within one texture and says the prop is half added |
| 5 | The game's green outline on a dropped (selected) object stays after Edit goes off. Since B1 the outline follows the selection, which stays when Edit goes off; it is drawn through walls | Edit off takes the outline off; the selection stays, and Edit, or selecting again, brings the outline back |
| 9 | After the project closed, the prop picked on the Assets tab stayed picked and could be dropped | Kept as it is (the owner's view): its archive is in the game and stays in `archive\pc\mod`, so it is a mod asset like any other |

**0.11.1, built on 2026-11-18 for these** (`swapIn` and `unswapped` in the mod: an imported prop whose swap was refused is swapped in by Drop; the REDbridge call handed to EDGEfab's core refuses requests after Stop; `outlinesOff` from Edit off until Edit or a selection). `npm run smoke` passed. Its check in the game, about ten minutes with one Import:

| # | Do | Expected |
|---|---|---|
| R1 | Mod Manager, EDGEbuilder, Permissions: switch **Archives** off. Import `neon_vending_box` as `vending_retest` | The message says it is not in the game yet and to allow Archives, once |
| R2 | Press **Drop where I look** | It says again that `vending_retest` is not in the game yet, and nothing is added |
| R3 | Allow **Archives**, press **Drop where I look** | The prop appears at once, with no Import (the log: "Swapped ... in") |
| R4 | Import it again and press **Stop** while textures are made | It stops within a few seconds and says the project holds part of the model |
| R5 | Import it once more, to the end | It finishes, "replacing the earlier one" |
| R6 | Select it with Edit on, then turn Edit off | The green outline goes; the Scene tab still has it selected |
| R7 | Turn Edit on | The outline is back |

**The 0.11.1 retest passed in game on 2026-11-18** (the owner's desktop, deployed with EDGEdeck): R1 to R7 all as expected. 0.11.1 is the B2d-1 release candidate. edgefab-core 0.1.0 reached npm on 2026-11-19 ([EDGEfab #5](https://github.com/Edgemodders/EDGEfab/issues/5)), its build byte-identical to the checkout tested here, and **0.11.1 is released on 2026-11-19** with it. The npm core brings EDGEmat's core 0.3.3, where the tested build had 0.3.2, so before the release the B2d-0 probe ran once more outside the game with exactly what the zip bundles (`--core node_modules/@edgemodders/edgefab-core`, the Desk's vending machine, 2 m): prepared, added with its 24 textures in about 150 s, packed; exit 0.

**I1:** 224 s and 226 s for `neon_vending_box` (29 textures, 4096 px), of which textures about 215 s; pack and swap under a second. **I2:** the swap of a new archive into a loaded save worked every time it was allowed (steps 4, 6, 7). **I3:** the copy dropped in step 5 changed in place when step 7 replaced it. **I5** was not judged on its own: detail up close stays EDGEfab's research, as after B2d-0.

### D0 Doors probe

The probe for the Doors slice ([World objects, "Doors first"](world-objects.md#doors-first-d0-to-d2), agreed with the owner on 2026-11-18). No EDGEbuilder code: a REDnode package, `probes/door-probe` (EDGEbuilder door probe 0.1.0, in the EDGEdeck library as `edgebuilder-door-probe`), each button one call, logged with what came back. It answers questions D1 to D6 on that page. Needs REDnode 0.67.3 or later (the world node registry, experimental) and REDbridge (the **Bridge** permission, for sector names and the sector file's record).

Before: the game closed, the probe deployed with EDGEdeck. Use a save you don't mind changing: opening or locking a door is kept in the save, and the removal mod (step 11) changes the world. A street with shop doors, or Megabuilding H10's corridors (interactive and painted-on doors side by side), suits it.

| # | Do | Expected |
|---|---|---|
| 1 | Mod Manager: switch on **EDGEbuilder door probe**, allow **Bridge**. Open the overlay, press **Start** before loading a save | "hooks ..." with four names |
| 2 | Load the save. **State** | Thousands of nodes, 0 bad sectors |
| 3 | Stand within 10 m of a door that opens. **Doors** | A line of every class near V, then the doors, each with its file, open, locked, sealed and starting state (D6) |
| 4 | **Choose 1** (or the number of the door in front of you) | The door is outlined. Candidate lines, a "Q1:" line, and the sector file's entry with its `ref` or NONE (D1) |
| 5 | **Hide its node (REDnode)**. Say whether the door goes, and whether V can walk through. **Show hidden nodes** | Either works or says why (D2) |
| 6 | **Hide its components**. Say whether the door goes, and walk into the doorway | The door gone; say whether V is blocked (D2) |
| 7 | With it hidden, go about 200 m away (drive), then come back | The log says it left and came back and was hidden again; say whether it is hidden when you get there (D2). Then **Show its components** |
| 8 | **Read state**, then **Open**, **Close**, **Lock / unlock** (and **Lock / unlock** again to unlock) | The door moves each time; each line says the state before and after (D4) |
| 9 | **Open**, save to a new slot, load that slot | Say whether the door is still open (D4) |
| 10 | **Add the chosen door**; choose a second door and add it too if there is one. Aim at a painted-on door (or a bench), **Pick at the crosshair**, **Add the pick** | The removal list names each, with its node and sector |
| 11 | **Write the removal mod**, quit the game | The log shows the `.xl`; Claude adds `door-probe-removal` from the probe's data folder with EDGEdeck and deploys it (the game closed) |
| 12 | Start the game, load the save from step 9 (or the first) | The listed doors and the mesh are gone; V walks through; say whether people walk through the gap (D3) |
| 13 | Quit the game. Claude reads the probe's log, REDnode's log and ArchiveXL's log, and the door's node in the sector file through REDbridge (D5) | |

**Results (2026-11-19, the desktop, game 2.5, REDnode 0.68.1, ArchiveXL 1.28.8, probe 0.1.0 then 0.1.1): passed; every question answered.** At V's flat in Megabuilding H10 and the elevator beside it.

| # | Result |
|---|---|
| 1, 2 | Four hooks; 1268 sectors, 0 bad. **Start must come before the save loads**: started after one, the registry is empty and Choose and Pick find nothing (a second run) |
| 3 | 7 doors within 25 m by V's flat, 10 by the elevator: `Door` (apartment, elevator and V's secret room doors, shutter windows) and `FakeDoor` (painted-on, no device state) among 150 to 195 entities, in about 0.5 to 1.5 s (D6) |
| 4 | V's door: the entity id is the node's id in the registry and in the sector file (`worldEntityNode` 271, entry 288, ref `…/{q001_door_v_flat}_prefab…/#q001_door_v_flat`); the elevator door the same (entry 175) (D1) |
| 5 | **Hide its node (REDnode)**: the door and its collision go, V walks through; Show brings it back. Hidden, then a fast travel to another district and back: still hidden (D2) |
| 6 | **Hide its components** (57 components): the door and its collision go; Show brings it back. 0.1.0 lost its list on a second press (fixed in 0.1.1) |
| 7 | On foot (first run): no stream-out logged and the door was back; the fast travel in step 5 answered it instead |
| 8 | Open, Close, Lock each move the door within 1.5 s; Open works on a locked door (D4) |
| 9 | Open and locked, saved, loaded: still open and locked, then the door's own auto-close shut it (`automaticallyClosesItself` in its setup) (D4) |
| 10 | Listed V's door, the elevator door and a painted-on door's mesh (`worldCookedStaticMeshNode` node 73, entry 344) |
| 11 | 0.1.0 wrote node indexes and node counts; **ArchiveXL refused it**: "The target sector has 853 node(s), but the mod expects 438". ArchiveXL counts a sector's node data entries and a deletion names an entry. Rewritten with entries (853 and 775; 288, 175, 344); probe 0.1.1 writes entries itself |
| 12 | With entries: the elevator door and the painted-on door gone, **V's door still there**, solid, not a `Door`, not pickable. It was the door's **proxy mesh**: a `worldEntityProxyMeshNode` in another sector (`exterior_-11_9_0_1`, entry 254, `ownerGlobalId` V's door, `entityAttachDistance` 64, the door's mesh under `sectors\_external\proxy\`), which the game shows when the entity is not there. The elevator's proxy too (`interior_-11_10_0_2`, entry 35). With both proxies deleted: **all three gone, V walks through V's doorway and the elevator's**; ArchiveXL applied all four sectors. No people passed to watch (D3) |
| 13 | V's door's node holds its setup in `instanceData` → `persistentState` (`DoorControllerPS`) → `doorProperties`: `initialDoorState` CLOSED, `automaticallyClosesItself` true, lock and seal switches, and a fact `q001_vroom_door_opened` in its operations. ArchiveXL's node mutations change position, orientation, scale, resource, appearance, record and proxy counts, not instance data (its `WorldStreaming/Config.hpp`). So a bake cannot set a door's starting state in place; only a new door node of the bake's own can, which loses the original's id (quest links, saved state). And a save keeps a door's state over its start (step 9) (D5) |

**What D1 and D2 take from it:** Remove from world hides through REDnode (D1 waits on nothing in REDnode's N2). A removal names a sector entry and the sector's entry count, and **removing an entity also removes its proxy**, found by `ownerGlobalId` (for REDbridge #18). Open, close and lock (D2) live in the game through REDnode, as agreed for this case on 2026-11-18; a new door with its own starting state is a node the bake writes, for later (new interiors). After the test: switch off `door-probe-removal` in EDGEdeck and deploy, or V's flat keeps no door.

### D1a Remove from world (0.12.0)

The first half of D1 ([World objects, "D1 plan"](world-objects.md#doors-first-d0-to-d2), agreed with the owner on 2026-11-19): pick the game's doors, list them on the World tab, remove them live as world edits kept in the scene (scene format 3, [draft](scene.md#format-3-draft-world-edits)). Not baked yet: that is D1b. Checked in REDnode's host without the game on 2026-11-19 (the World tab, the kind switches, the Scene tab's world edits with Restore and Undo, a format 3 file, the window widened to 624 px so seven tabs fit).

Before: the game closed; Claude deploys EDGEbuilder 0.12.0 with EDGEdeck, with 0.11.1, the door probe and `door-probe-removal` off. REDnode 0.67.3 or later (the world node registry). A save at V's flat in Megabuilding H10, and a scene open (the working scene is fine).

| # | Do | Expected | Answers |
|---|---|---|---|
| 1 | Start the game and load the save. Open EDGEbuilder, the **World** tab | No note about the registry; "N near V, within 30 m" and a list: V's door, the elevator doors, shutters, painted-on doors, each with its state and distance | R1 |
| 2 | Hover a row, then move off the list | The door gets an outline while hovered, in another colour than the scene's objects | R2 |
| 3 | Click V's door's row | Edit goes on and the camera flies to it. **Picked in the world**: `single_door.ent`, its appearance, "closed; starts closed; closes by itself", `worldEntityNode, entry 288 (node 271) in exterior_-22_19_1_0.streamingsector`, its reference with `q001_door_v_flat`, and a warning that a quest addresses it | R1 |
| 4 | With Edit on, click the elevator door in the world; then click a bare wall | The elevator door is picked and the World tab shows it; the wall picks nothing | R3 |
| 5 | Pick V's door again and press **Remove from world** | The door goes. "Removed ... from the world". The Scene tab lists it under World edits with **Restore**. Edit off: V walks through the doorway | R4 |
| 6 | Ctrl+Z, then Ctrl+Y | Undo: the door is back. Redo: gone again | |
| 7 | **Restore** on the Scene tab | The door is back; the list is empty | |
| 8 | Remove V's door again. Fast travel to another district and back | Still gone | R5 |
| 9 | Save, then load that save | Within a few seconds of the load the door is gone again (the log: "World edits: 1 of 1 removal in the game") | R5 |
| 10 | Scene tab **Close**; then open the scene again from the Library tab | Closed: the door is back. Opened: gone again | |
| 11 | World tab: switch **Meshes** on. With Edit on, click a painted-on door that is a mesh (the one from D0's step 10) | Picked as a mesh, with "This node holds several meshes as one" if it is cooked. **Remove from world**: it goes. Then **Restore** | R3 |
| 12 | The **Bake** tab | A line: the scene removes 1 of the game's own objects, not baked yet (D1b) | |
| 13 | Mod Manager: switch EDGEbuilder off, then on again | Off: the door comes back (REDnode shows what a package hid). On: gone again once the World tab or a save load runs | R5 |

| # | Question |
|---|---|
| R1 | Does the World tab find the doors near V, with the right states and their nodes? |
| R2 | Are the outlines clear: hover, picked, and the scene's own? |
| R3 | Does a click pick the door aimed at, and nothing on a bare wall? |
| R4 | Is a removed door gone with its collision, as in D0? |
| R5 | Do removals hold after a fast travel, a save load and a restart of EDGEbuilder? |

**First run (2026-11-19, the desktop, 0.12.0), stopped at step 10.** Steps 1 to 6 and 8: no problem reported (the log has the removal, Undo, Redo, Restore and the second removal). Found:

| # | Found | In 0.12.1 |
|---|---|---|
| 7 | No Restore seen on the Scene tab; the World tab's Restore was used. The list was there, under the open scene's 8 objects and the pinned Selected panel | The World edits list sits above the objects, under the scene's counts |
| 9 | After the load, **the door's proxy mesh stood in V's doorway**, solid. The removal was hidden again ("1 of 1 removal in the game"), but a hidden entity does not come in after a load, so the game shows its proxy, which the removal had not recorded: the lookup matched the registry's proxy id, which it does not give | A door's proxy is found at its place (as D0 saw it, 0.00 m) or by id, kept in the edit, hidden and shown with the door; a removal saved without one looks for it at the door's place (every 10 s, 30 times) and keeps it |
| 10 | Close said no scene was open: that is what Close does (the log: "Closed EDGEfab F1 test"); the step did not say so | The step says so |
| | After the load the World tab kept the old list, and hovering it tried to outline doors that were gone (log noise) | The list empties at a load and is read again once the removals are back |

**Retest on 0.12.1:** steps 7, 9 and 10 as below, then 11 to 13. The scene from the first run (EDGEfab F1 test, now format 3 with V's door removed, no proxy recorded) is the one to open: it checks the lookup for removals saved without a proxy.

| # | Do | Expected |
|---|---|---|
| 7 | Restore on the **Scene tab**: the World edits list under the scene's counts, above the objects | The door is back; the list is gone |
| 9 | Remove V's door again; save; load that save | Within a few seconds of the load the doorway is open: no door, no stand-in. The log: "World edits: 1 of 1 removal in the game", and for the first run's removal "its proxy mesh found" |
| 10 | Scene tab **Close** | "Closed ...", and the Scene tab says no scene is open; **V's door is back**. Then open the scene again from the Library tab: the door is gone again |

**Retest (2026-11-19, the desktop, 0.12.1): passed.** All ten retest steps as written, in the EDGEfab F1 test scene (V's door removed by 0.12.0, no proxy recorded): the doorway open after the scene opened and after a save and load (no stand-in: the proxy was found by place and hidden), Restore and Undo, Close bringing the door back and Open removing it again, a painted-on door and a mesh removed and restored, the Bake tab's line, and EDGEbuilder off and on. **D1a passed in game on 0.12.1.**

One finding, for D1b: after a save loads with the door removed, the door never comes in; showing its node again (EDGEbuilder switched off, so REDnode shows what it hid) brings back its **proxy mesh, not the working door**, until its area loads again. Before a load (step 2) Restore brings the working door, which is still in the game. The next build says so when EDGEbuilder brings a door back that is not in the game; for a package switched off, REDnode could ask the game to stream the entity in again when it shows its node.

### D1b Bake removals (0.12.2)

The second half of D1: the bake writes a scene's removals as ArchiveXL node deletions through REDbridge's `sector.build` (`removals`, [REDbridge #18](https://github.com/Edgemodders/REDbridge/issues/18), on REDbridge's main, not released yet), and REDbridge finds each entity's stand-in (proxy) mesh itself. Checked outside the game on 2026-11-19: V's door baked alone gives the `.xl` that D0 saw work in game (`exterior_-22_19_1_0` entry 288 of 853, and its proxy `exterior_-11_9_0_1` entry 254 of 2,021), in 3.1 s. Also in 0.12.2: F10 with Edit on pauses builder mode, and a door brought back as its stand-in says so.

Before: the game closed; Claude deploys 0.12.2 and sets EDGEbuilder's **REDbridge path** (Settings) to REDbridge built from its main (`<REDbridge>\src\REDbridge\bin\Release\net10.0\REDbridge.exe`), since 0.15.0 knows no `removals`. A REDcode project open in VS Code (the Bake tab names it). ArchiveXL in the game (1.28.8).

| # | Do | Expected |
|---|---|---|
| 1 | Start the game, load the save at V's flat, open EDGEbuilder. The pill says REDbridge 0.15.0 (the built one says so too). **Library** tab: make a new scene **D1b doors** in This PC | The new scene is open, empty |
| 2 | World tab: pick **V's door** and **Remove from world**; then the **elevator door** next to it (`megabuilding_elevator_double_door.ent`) and **Remove from world** | Both gone; the Scene tab lists two world edits |
| 3 | **Bake** tab | No error. A line: 2 of the game's own objects removed, written as ArchiveXL node deletions with their stand-ins; needs ArchiveXL |
| 4 | **Bake** | "Baked D1b doors: 2 removals of the game's own objects (and 2 stand-ins) into <project>". The last bake lists only a `.xl` (no sector, no block) |
| 5 | Pack and install the project (REDcode's Pack and Play, or EDGEdeck's install of the project); quit the game. Claude reads the `.xl` | Four deletions: the two doors and their two stand-ins |
| 6 | Mod Manager: switch **EDGEbuilder off**. Start the game, load the save | Both doorways open, no stand-ins, with EDGEbuilder off. ArchiveXL's log: the four sectors patched |
| 7 | Switch EDGEbuilder back on, open **D1b doors** | The doorways stay open; the log says the bake is in the game, so nothing is hidden live |
| 8 | **F10 pause.** With Edit on (EDGEbuilder's camera), press F10 | The view goes back to V and the HUD comes back; WASD walks V with the view following |
| 9 | Press F10 again | EDGEbuilder's camera, where it was before step 8, Edit still on, the selection kept |
| 10 | **Stand-in message.** In D1b doors, remove a third door that is not baked (a shutter or another door from the World tab). Save, load that save, then press **Restore** on that edit | The message ends with "It shows as its stand-in until the area loads again", and the stand-in shows; fast travel away and back brings the working door |

| # | Question |
|---|---|
| B1 | Does a bake of removals alone stay removed in game with EDGEbuilder off, stand-ins included? |
| B2 | Does REDbridge find every stand-in itself (the elevator's too)? |
| B3 | Does F10 pause and resume builder mode cleanly? |

**Results (2026-11-19, the desktop, 0.12.2, REDbridge built from its main): passed, all ten steps.** The bake of D1b doors (V's door and the elevator door, removals only) wrote one `.xl` with four deletions, the two doors and the two stand-ins REDbridge found itself (`exterior_-22_19_1_0` 288 of 853, `interior_-22_20_1_1` 175 of 775, `exterior_-11_9_0_1` 254 of 2,021, `interior_-11_10_0_2` 35 of 92): the set D0 saw work, made by EDGEbuilder and REDbridge alone. Packed and installed into the game, ArchiveXL applied all four sectors, and with EDGEbuilder off both doorways stayed open with no stand-ins (B1, B2). F10 paused and resumed builder mode each time (the log: "paused ... V's camera and HUD are back", "resumed") (B3). Found in the log:

| # | Found | In 0.12.3 |
|---|---|---|
| 7 | EDGEbuilder did not see that D1b doors' bake was in the game, so it hid the two removals live as well ("2 of 2 removals in the game"); harmless, the doors were gone either way. A bake of removals alone adds no streaming block, which is what the check looked for, and the project's list of bakes looked only for sectors | Both also find a bake by its `.xl` (REDbridge names the scene in its first line) and its record |
| 10 | The third door came back working, not as its stand-in, so the message was not needed: the hide after the load came once the door was already in | The message stays for when it is needed |

**D1b passed in game on 2026-11-19.** 0.12 is released once REDbridge releases #18 (its main has it; 0.15.0 does not).

### 0.12.3 check (before the 0.12 release)

REDbridge 0.16.0 is out (2026-11-20) with `sector.build`'s removals (#18, closed). 0.12.3 finds a bake of removals alone by its `.xl` and record, and the Bake tab stops a bake of removals with a REDbridge before 0.16.0. EDGEbuilder's REDbridge path is empty again: it uses the REDbridge REDnode shares.

Before: REDbridge 0.16.0 fetched (EDGEdeck: **Get REDbridge** in VS Code, or **Update REDbridge** in REDnode's Mod Manager); the REDcode project EDGEbuilder_Doors_Test open in a trusted VS Code window.

| # | Do | Expected |
|---|---|---|
| 1 | Start the game, load the save at V's flat, open EDGEbuilder | The REDbridge pill says **0.16.0** |
| 2 | Library tab: open **D1b doors** | The doorways stay open. The log: "D1b doors's bake is in the game ..., which removes them; nothing to hide" |
| 3 | **Bake** tab | Under Bakes in this project: **d1b_doors**, with the scene's bake in the game; no error |
| 4 | **Bake** | "Baked D1b doors: 2 removals of the game's own objects (and 2 stand-ins) into EDGEbuilder_Doors_Test" |

**0.12.3 check (2026-11-20, the desktop, REDbridge 0.16.0): passed**, all four steps as written. Found: a scene or bake of removals alone read "0 objects" on the Bake tab and in the Library, as if it did nothing. **0.12.4** says what each adds and removes, in the owner's wording: "0 added, 2 removed" (the Scene tab, the Bake tab, the Picked panel), "+0 −2" in the Library's rows and the project's bakes, and a bake "(and their 2 stand-ins)". Look at those three tabs with D1b doors open before the release.

**0.12.4 look (2026-11-20): passed** ("0 added, 2 removed", "+0 −2" and the bake's line as expected). Found: a tooltip with a long path (the Bake tab's bakes, the Library's rows) ran out of its box: REDnode's kit draws title tooltips in a 280 px box (`#rn-tip`) that never breaks a word, and a path has no spaces. **0.12.5** lets them break anywhere (`#rn-tip { overflow-wrap: anywhere }` in the page); checked in REDnode's host: a scene path wraps inside the box. Hover a bake and a Library row before the release.

### Remove Doors 0.1.0 (a small REDnode app)

Agreed with the owner on 2026-11-19: a small REDnode app of its own, `packs/remove-doors/`, shipped beside EDGEbuilder with its own version, changelog, zip (`tools/release/pack-zip.mjs`, `RemoveDoors-<version>.zip`) and Nexus page ([39060](https://www.nexusmods.com/cyberpunk2077/mods/39060)), released with the workflow's **Release Remove Doors** box. It lists the doors near V, outlines them, and removes the picked one with its stand-in through REDnode's world node registry (no REDbridge, no project, no files in the game); removed doors are kept in its data folder (`removed.json`) and hidden again after every load, each checked to be still that door (its kind and place) so a game patch never hides something else. Its window is built from Node with REDnode's `ui`. Checked in REDnode's host without the game: the window and its sections (the picture in the scratchpad). `pack.json` says `"unreleased"` until this test passes.

Before: the game closed; Claude deploys the draft zip with EDGEdeck. EDGEbuilder's D1b doors bake is still in the game, so V's door and the elevator door beside it are gone: use other doors (V's secret room door, the far elevator doors, shutters, painted-on doors).

| # | Do | Expected |
|---|---|---|
| 1 | Start the game. Before loading a save: F10, Mod Manager, switch **Remove Doors** on and pin it | Its window: two switches, Look again, Show all, and the three sections |
| 2 | Load the save at V's flat. Look at a door and press **Scan Doors** | **Doors near V** lists the doors, numbered, with their distance and state; the one V looks at has an **eye** after its Pick button and is picked: a red outline and a red pin "PICKED" over it |
| 3 | **Show all** on, then off | On: every listed door outlined (white, colour 5) and pinned with its number; off: only the picked one stays marked |
| 4 | **Pick** another door (V's secret room door, or a far elevator door) | A **red** outline on it (colour 3) and the red pin moves to it; **Picked** names it |
| 5 | **Remove** | The door goes; with Edit nothing, walk V through the doorway. It is listed under **Removed doors** |
| 6 | Press **Jump** on a painted-on door (or another door out of reach), then **Pick** and **Remove** it | Jump puts V in front of it, facing it, on the floor (or says there is no floor on either side and V stays); Remove: it goes |
| 7 | Save, load that save | Within a few seconds both are gone again, with no stand-in in the doorway |
| 8 | **Bring back** the first | The message says it shows as its stand-in until the area loads again; fast travel away and back: the working door |
| 9 | Close the window with its X, then open it again from the launcher | The removed painted-on door is still listed and still gone |
| 10 | Mod Manager: switch Remove Doors **off**, then **on** | Off: the painted-on door is back. On: gone again within a few seconds |
| 11 | **Bring all back** | Every door back; the list is empty |

| # | Question |
|---|---|
| RD1 | Is outline colour 3 red and 5 white, as REDnode's VATS spike found? |
| RD2 | Do removals hold after a load, a window close and the app off and on? |
| RD3 | Is the window clear enough for a player without the wiki? |

**First run (2026-11-19, 0.1.0 draft): stopped at step 4.** No red outline on a picked door (the app drew it without see-through, where the D0 probe, whose outline the owner saw in normal play, drew it see-through), and the owner asked for an indicator on the door V looks at and for **Look again** to read **Scan Doors**. The next draft: the outline see-through as the probe's; pins from REDnode's overlay as well (each listed door's number with Show all, the picked one red "PICKED"), so a door is marked even where the game draws no outline; **Scan Doors** finds the door V's camera looks at, marks it **◀ LOOKING AT** and picks it when none is picked. Steps 2 to 4 above say so.

**Second run (2026-11-19):** the first run's missing outline was a stand-in the owner looked at (no outline reaches a stand-in); with see-through the outline came out **white**, not red. The owner asked for an eye icon after Pick in place of the LOOKING AT text, and a **Jump** button before Pick (V to the door, when there is a floor), since a painted-on door was out of reach. The next draft: the outline not see-through again (red, colour 3, as REDnode's VATS spike saw it), the eye, Jump (1.4 m in front, V's side first, the floor found by a raycast down from 1.5 m above to 3 m below, facing the door), the window 560 px wide.

**Third run (2026-11-19, the 0.1.0 draft with Jump and the eye): passed, all eleven steps** (the owner: "Everything worked"). Scan Doors marks the door V looks at with an eye and picks it; Remove, Jump to a painted-on door out of reach, a save and load, Bring back, closing and reopening the window, the app off and on, and Bring all back all as written (RD2, RD3). **RD1: a door's outline is white whatever colour is sent** (3 and 5 both drew white, see-through or not); only REDnode's pin shows the colour, red on the picked door. So the picked door is told apart by its red "PICKED" pin, and with Show all on every door's outline is white.

### D2 Open, close, lock (0.13.0)

The last part of Doors first ([World objects, "D2 plan"](world-objects.md#doors-first-d0-to-d2)): a picked door's actions in the panel, kept in the scene as `door` world edits ([scene format 3](scene.md#format-3-draft-world-edits)) and set by EDGEbuilder in the running game, since a bake cannot set them (D5). Built on 2026-11-20; checked with the smoke test, not yet in REDnode's host or the game.

Before: the game closed; Claude deploys EDGEbuilder 0.13.0 with EDGEdeck (0.12.5 off). A save at V's flat in Megabuilding H10, and a scene open (a new one, so other tests' removals are not in the way). V's door must not be removed by the scene.

| # | Do | Expected | Answers |
|---|---|---|---|
| 1 | Load the save. **World** tab: pick V's door | **Picked in the world** has **Open**, **Close**, **Lock** beside Remove from world. A painted-on door, picked, has none of them | T1 |
| 2 | **Open** | Within a second or two the door opens. "kept open while this scene is open". The row says **kept**; the Scene tab lists the door under World edits as "open", with Restore; the scene's count ends "1 door set" | T1 |
| 3 | Stand by the door for 30 s | It stays open: it no longer closes by itself | T2 |
| 4 | **Lock** | The button says **Unlock**; the Scene tab says "open, locked" | T1 |
| 5 | **Close**. Edit off, and try to open the door as V | It closes; V cannot open it (locked) | T1 |
| 6 | Ctrl+Z, then Ctrl+Y | Undo: the door opens again ("1 door set back"). Redo: closed again | T4 |
| 7 | **Restore** on the Scene tab | The door is back as it was before step 2: closed, unlocked, and it closes by itself again. The list is empty | T4 |
| 8 | **Open** again. Save, then load that save | After the load the door is open, and stays open | T3 |
| 9 | Fast travel to another district and back | Still open | T3 |
| 10 | Scene tab **Close**. Then open the scene again from the Library tab | Closed: the door goes back as it was (closed). Opened: it opens again | T4 |
| 11 | The **Bake** tab | A line: a door's state is kept while the scene is open, and the bake leaves it out. With no objects and no removals: "nothing to bake yet" | |
| 12 | Pick the elevator door and **Lock** it. Edit off: call the elevator | It does not open. Then **Restore** on the Scene tab: it works again | T1 |

| # | Question |
|---|---|
| T1 | Do Open, Close, Lock and Unlock in the panel move the door, as D0's probe did? |
| T2 | Does a door kept open stop closing by itself (its setup switched off), or does EDGEbuilder have to open it again? |
| T3 | Is the kept state there after a save loads and after a fast travel? |
| T4 | Do Restore, Undo and closing the scene put the door back as it was, closing by itself too? |

**Results, 2026-11-23, 0.13.0 (the owner, in game): steps 1 to 11 passed; step 12 failed.** The elevator door opened when V called the elevator, although Lock was on.

| Finding | Detail | Fix |
|---|---|---|
| An elevator opens its doors whatever their lock | The game's scripts: an elevator's door is locked whenever the elevator is elsewhere, and the elevator's floor terminal sends each of its doors `ForceUnlockAndOpenElevator` as it arrives, which clears the lock. That action is refused only for a door that is sealed, unpowered or disabled | **0.13.1**: for an elevator's door (`IsLiftDoor`), locked means sealed. Lock closes it and seals it (`ActionToggleSeal`, and `SetIsSealed` if the game has not taken that after half a second); Unlock takes the seal off. The panel says "an elevator's door" |

**Retest on 0.13.1** (step 12 alone):

| # | Do | Expected |
|---|---|---|
| R1 | Pick the elevator door: the panel's state line | It ends "an elevator's door"; the button says **Lock** |
| R2 | **Lock**. Edit off: call the elevator, wait for it | The door stays shut. The note says it is sealed |
| R3 | **Unlock**, call the elevator again | It opens as before |
| R4 | **Lock** again, then **Restore** on the Scene tab; call the elevator | It opens: the door is back as it was |
| R5 | Lock V's door (not an elevator's) and try it as V | Locked as in step 5: nothing changed for other doors |

**R1 to R5 passed in game on 2026-11-23 on 0.13.1 (the owner). D2 passed: steps 1 to 11 on 0.13.0, step 12 as R1 to R5 on 0.13.1.** T1 to T4 are answered yes; T1 with the rule that an elevator's door is sealed, not locked.

### S1 Sectors (0.13.0)

Sector Tools' first stage ([World objects, "Sector Tools"](world-objects.md#sector-tools-s1-to-s3-edgebuilder-9), EDGEbuilder #9). Built on 2026-11-20; checked against REDbridge 0.15.0 outside the game and in REDnode's host (the sub-tabs, a grid-cell search, the drawer with V's sector's 853 entries and its filter). Run after the D2 steps, with the same deploy. Needs REDbridge 0.12.0 or later.

| # | Do | Expected | Answers |
|---|---|---|---|
| 1 | At V's flat: **World** tab, **Sectors**, **Near V** | A list of up to 200 sectors, level 0 first: interior sectors of V's building first, `exterior_-22_19_1_0` among the first ten. Loaded ones say **in** | Q1, Q2 |
| 2 | Type `-22 19` | Six sectors: three exterior, three interior | Q1 |
| 3 | Click `exterior_-22_19_1_0` | A drawer opens to the left: "exterior, level 0. 853 entries, streamed in now"; rows with ● (streamed in) and ○ | Q2 |
| 4 | Filter `door`; click **#288** | Picked in the world: V's door, with Open, Close and Lock and the quest warning; outlined in the game | Q3 |
| 5 | Two clicks on **#289** | Edit goes on and the camera flies to the elevator door | Q3 |
| 6 | Clear the filter, find a mesh row with ● you can see (filter `mesh`), and press its eye | It disappears from the game; the eye shows it crossed out. Press it again: back | Q3 |
| 7 | Click that mesh row, then **Remove from world**; then **Restore** on the Scene tab | Removed and back, as with a door | Q3 |
| 8 | Fly the camera a few hundred metres away (Edit on), then **Near the camera** | Another list: the sectors there | Q1 |
| 9 | Switch **Interior** off; pick **Level 0** | The list narrows each time | |
| 10 | **Objects** on the Library tab | The Sector drawer closes and the Objects drawer opens in its place; a sector click swaps them back | |
| 11 | From REDcode's sector view (or an assistant through REDnode's MCP server): `edgebuilder__select` with V's sector and entry 288; then `edgebuilder__focus`; then `edgebuilder__scenesEditing` with V's sector | Select: the drawer opens with #288 picked, `{ selected: true, streamed: true }`. Focus: the camera flies there. ScenesEditing: the scenes that remove from that sector (a D1 test scene) | Q4 |

| # | Question |
|---|---|
| Q1 | Do Near V, Near the camera and a typed name or cell find the sectors that are there? |
| Q2 | Are the streamed-in marks right (sectors and entries)? |
| Q3 | Do pick, outline, fly to, hide and Remove from world work on a sector's entries, doors and meshes alike? |
| Q4 | Does REDcode reach EDGEbuilder through the service? |

**Step 11, 2026-11-23, 0.13.0: passed**, run by Claude through REDnode's MCP server against the owner's game (REDcode's sector view has no Show in Game yet). `select` answered `{ selected: true, streamed: true }`: the drawer open on `exterior_-22_19_1_0`, V's door in Picked in the world and outlined. `focus` answered `{ focused: true, streamed: true }`: Edit on, the camera at the door. `scenesEditing` named one scene with one removal there. Found: the drawer's list stayed at its top, the picked row #288 out of view. **0.13.1** scrolls to the picked row, and shows it even when it is past the first 300. 

**Steps 1 to 10, 2026-11-23, 0.13.0 (the owner, in game):** Q1 and Q2 "I believe so": the sectors found and the streamed-in marks looked right. Q3: pick, fly to, hide and Remove from world worked; **the outline was sometimes late**: picking wine glasses (`glass_d_wine.mesh`, a `worldInstancedDestructibleMeshNode`, so one entry that places several copies) showed no outline at first, and after a couple more picks it did. Not yet reproduced or understood: to look at with the 0.13.1 retest (does it happen only on instanced entries, and does the first pick outline a copy out of view?). Q4 was not tried from REDcode, which has no way to do it yet: step 11 above stands in for it. It did not come back in the owner's later runs.

**Retest on 0.13.1, 2026-11-23** (Claude, through the service, with pictures of the window): `select` with entry 288: **passed**, row #288 is picked and in the middle of the drawer. `select` with entry 700 (past the 300 rows shown): **failed**: the entry is in Picked in the world, but the drawer keeps its old rows, with none picked. Cause: the rows were not made again for a pick. **0.13.2** makes them again when the picked entry is not among them; built, not deployed, not tested in game.

**S1 passed in game on 2026-11-23 (the owner: steps 1 to 11 all pass, on 0.13.0 and 0.13.1).** **0.13.2's check passed on 2026-11-23** (Claude, through the service, with a picture of the window): `select` with entry 700 shows row #700 picked and in view, after #299, and the drawer says "the first 301 shown". The late outline on the wine glasses was seen once and not again.

### Project picker (0.13.0)

REDcode #32 (REDcode 0.10.15: `projects()` and `projects-changed`), asked for by the owner on 2026-11-19. Built on 2026-11-20; checked in REDnode's host with REDcode's package and two projects (the picker shows, a pick sticks, closing the picked project falls back). Needs REDcode 0.10.15 or later.

| # | Do | Expected |
|---|---|---|
| 1 | Open one REDcode project in VS Code (trusted) | The Bake tab says "Into the REDcode project ..."; no picker |
| 2 | Open a second project in another VS Code window | Within a few seconds a **Project:** row on the Bake tab and in the Import box (Library tab, a model picked): **Follow REDcode** and both projects; the one in the window used last is EDGEbuilder's |
| 3 | Click the other VS Code window, then come back to the game | Following REDcode: the Bake tab follows the window used last |
| 4 | Pick one project by name; then click the other VS Code window | It stays the picked one; Browse's Project source and Import use it too |
| 5 | Close the picked project's window | Back to following REDcode; with one project left the row goes |

**All five steps passed in game on 2026-11-23 on 0.13.1 (the owner).** One change asked for: the Bake tab's panel "Bakes in this project" should name the project. **0.13.2** titles it "Bakes for <project>": **seen in game by the owner on 2026-11-23**.

### Previews, the Explorer, the Library drawer and Drop at click's outline (0.14.0)

Asked for by the owner on 2026-11-23. Built the same day; checked in REDnode's host without the game, against REDbridge 0.18.0: "crate" gave 95 tiles, meshes and entities drawn (two entities with no mesh parts say "no picture"), a picture turns under the mouse, a click closes the drawer, picks the result and starts Drop at click; the Library goes out to its drawer and back, one drawer at a time, the choice kept after a reload. The Explorer (asked for the same day, with the object's own outline for Drop at click): Game 31,601, base 28,781, containers 667 with their folders; a delivery crate picked showed in 3D with its size, collision and file size, turned by a drag and brought nearer by the wheel; a filter for `barrel` in containers found 37; Drop closed both drawers and started Drop at click, and the page made the crate's outline (482 edges). The Preview switch (asked for the same day): a result clicked with it on showed in the Preview drawer beside the window; off closed it; the search box's ✕ emptied the box and the list. Pick under the cursor (asked for the same day, needed for the owner's work with a user): its switch shows and is kept; the pick itself needs the game. Asked for on 2026-11-24 after step 1 passed in game: the Library drawer's width buttons (420, 540, 680, 840 and back, dimmed at the ends), the Import file picker (Downloads listed with 25 folders and 5 GLB files, a double-click with real mouse events filled the path and showed the Import box) and the About tab's guide, all checked in REDnode's host. Asked for the same day: Settings' **A picture's details before Drop** (on by default): a picture's details beside the Previews drawer, the picked tile outlined, ✕ closing the details only, a result row with the Preview switch shown there too, and with the switch off a click starting Drop at click; checked in the host. Found in game the same day: during Drop at click the right button cancelled at once, so it could not look around (step 9). Agreed with the owner: a quick tap of the right button (under 250 ms, under 6 px of travel) cancels, a hold looks and flies; Esc still cancels; with V's own camera (the editor camera off) a right-click still cancels at once. Needs the game; steps 9 and 11. Asked for the same day: the Objects drawer's eye and Drop a copy, the Explorer's width arrows, and a search result revealed in the Explorer; checked in the host (the preview 8 px beside the Objects drawer, Drop a copy armed with the original's settings, the Explorer stepping 480 to 840 px with its Preview beside it and on screen, two results revealed with their folders opened and rows in view). Asked for the same day: **Show tooltip** beside Pick under the cursor; its switch checked in the host, the tooltip needs the game. Open: whether REDnode's node box is in the world or the mesh's own space (the page reads it as the world's when the node's place is inside it, else turns and moves it), steps 48 and 49 show it. Found in game the same day (step 33): after **Drop a copy** the outline showed where the door had been clicked, not under the cursor by the button: the viewport keeps the last place the mouse had in the world while the mouse is over a drawer. Fixed: Drop at click started from a button draws and asks nothing until the mouse moves (or is pressed) over the world (`placeSeen` in viewport.ts). Also the same day: a turning disc at the top centre while a world pick is looked up (step 51; needs the game). The owner, the same day: Show tooltip should follow the mouse, not the pick, since the pick has its drawer: the mod now tells the page what is under the cursor (`hover`, only when it changes) and the tooltip shows that; steps 48 to 50 rewritten. Found in game (step 45): the eye's preview showed the mesh's own size, not the scaled object's; it now shows the object as it is in the scene (its size at its scale, Scale, Look, Solid, Seen from, At; the mesh's collision as Collision), and Drop a copy takes those as they are when it is pressed. Found in game: the disc sat left of the screen's centre (it was centred on the world left of EDGEbuilder's window); now on the screen's centre. Found in game (step 33 again): REDnode's yellow cursor is always drawn, so the white crosshair showed beside it; the crosshair is gone (a page cannot hide REDnode's cursor; only pointer lock does). Open: a door's Drop a copy outline shows well above the cursor; whether the copy lands there too is asked of the owner. The crosshair and the outline need the game's camera, so they are untested.

Before: the game closed; Claude deploys 0.14.0 with EDGEdeck. A save loaded, a scene open.

| # | Do | Expected | Answers |
|---|---|---|---|
| 1 | Assets tab: search `crate`, press the eye at the right of the result count | A **Previews** drawer to the left of the window; tiles fill in with grey pictures within a few seconds (the first time) | P1 |
| 2 | Scroll down the drawer | Tiles further down are drawn as they come into view | P1 |
| 3 | Rest the mouse on a picture | It turns slowly; it stops when the mouse leaves | P1 |
| 4 | Close the drawer and open it again; search something else and back to `crate` | The pictures show at once (kept) | P1 |
| 5 | Note the game's frame rate with the drawer open and pictures drawing, then with it closed | No large drop while it draws (say what you see) | P2 |
| 6 | Click a crate's tile | Its details open beside the pictures (Settings' **A picture's details before Drop** is on by default): the crate in 3D, its size and looks, the tile outlined in yellow. Press **Drop**: both drawers close, the crate is picked, Edit goes on; the message says Drop at click is on; the help line at the bottom says "Drop at click: click where ... should go" | P3 |
| 7 | Move the mouse over the world | A white crosshair instead of the cursor; the crate's outline in white lines (its own edges, a box for a moment while they are worked out) sits on the surface under it and follows the mouse | P3 |
| 8 | Point at the sky | The outline turns amber, 8 m along the line | P3 |
| 9 | Hold the right button and look around, fly with WASD; also hold it still and fly straight with W | Drop at click stays on; the crosshair stays put and the outline keeps up with what is under it as the camera turns and flies; letting go does not cancel | P3 |
| 10 | Click on the floor | The crate lands where the outline was, the same way round | P3 |
| 11 | Start Drop at click again (Picked's **Drop at click**), press Esc; start it again and give the right button a quick tap | Each cancels: no outline, "Drop at click cancelled."; the help line said "Esc or tap the right button: cancel" | P3 |
| 12 | Library tab: press the icon at the top right of the Library tree | The tree moves to a drawer on the left; a **Library** button and the icon stay in its place | P4 |
| 13 | On the Assets tab, click a scene in the Library drawer | The Library tab comes forward with that scene in Picked | P4 |
| 14 | Library tab's **Objects**; then the **Library** button | Objects replaces the Library drawer; the Library button brings it back | P4 |
| 15 | Turn EDGEbuilder off and on in REDnode (or restart the game) | The Library is still out of the window; the icon in the drawer's head (or in the tab) brings it back in | P4 |
| 16 | Assets tab: press the folder icon at the right of the search box | The **Explorer**, a wider drawer on the left: Game (open), the mods, the project if one is open, People, each with a count | P5 |
| 17 | Open base > environment > decoration > containers > crates > delivery_crate | Each click opens a folder (a second click closes it); the folder clicked last is yellow; its files are listed under its folders | P5 |
| 18 | Pick `delivery_crate_a.mesh` | A **Preview** drawer opens to the Explorer's left: the crate in grey 3D, turning slowly; below, its name, path, kind, where it is from, size, whether it can be solid and its file size | P5 |
| 19 | Drag in the picture; turn the wheel over it | The drag turns it; the wheel brings it nearer; it starts turning again two seconds after the drag | P5 |
| 20 | Pick an entity with several appearances (for example in base > gameplay > devices) | The preview shows its meshes; Appearance lists its looks | P5 |
| 21 | Type `barrel` with the containers folder clicked last | The list shows only barrels under containers, with how many match | P5 |
| 22 | Pick one and press **Drop** | Both drawers close, Edit goes on, Drop at click starts with that object's outline under the crosshair; a click drops it with the appearance picked | P3, P5 |
| 23 | Open People, then a folder such as `afterlife` | The people grouped by the first word of their record; a pick shows its properties and says people have no 3D preview yet; Drop drops the person | P5 |
| 24 | Open Objects (Library tab) while the Explorer is open | The Explorer and its Preview close together | P5 |
| 25 | Assets tab: switch **Preview** on (beside the result count), search `crate`, click a result | The Preview drawer opens beside the window with that result in 3D and its properties; another click shows the next one; **Drop** starts Drop at click | P5 |
| 26 | With the Explorer open, click a search result | It shows in the Preview beside the Explorer | P5 |
| 27 | Switch Preview off | The Preview drawer closes; a click on a result only picks it | P5 |
| 28 | Look at the search box, then type and press the ✕ inside it on the right | The ✕ shows dimmed while the box is empty; the folder button is a square as high as the box, flush against its right edge; the ✕ empties the box and the result list, and the count says to type a name | P5 |
| 29 | World tab: switch **Pick under the cursor** on (in Picked in the world); Edit on; move the mouse over walls, crates, a door | What a click would pick is outlined as the mouse moves (meshes too, with the Meshes switch off); nothing is outlined over the scene's own objects | P6 |
| 30 | Click a crate or a wall | The drawer comes in from the left edge of the screen: the object in 3D, Name, Kind (its node class), Solid, Collision, Path, Size, At, Node and Sector; the World tab shows it in Picked in the world | P6 |
| 31 | Click something you can walk through (a hanging sign, a plant, a decal-like mesh) | Solid says no: the click's line went through it | P6 |
| 32 | Click a door | Kind says a door; its state; Solid says what the click found | P6 |
| 33 | Press **Drop a copy** | The drawer closes; Drop at click starts; nothing is drawn while the cursor is still where the button was; once the mouse moves into the world, the crosshair and the outline are under the cursor; a click puts a copy in the open scene | P6 |
| 34 | Pick a door in the Nearby list (no click in the world); then the drawer's ✕ | The list pick does not open the drawer; ✕ closes it | P6 |
| 35 | Switch Pick under the cursor off | No outline as the mouse moves; a click picks by the kind switches as before | P6 |
| 36 | Library drawer open: press the left arrow in its head three times, then the right arrow three times | It grows to the left in steps (540, 680, 840 px) and back to 420; the arrow at the end of its range is dimmed. Close and open EDGEbuilder: the width is kept | P7 |
| 37 | Library tab: look at the Import path box; press the folder button flush against its right | The box fills the row up to the button and Pick; a wide drawer opens to the left: places on the left (Library, the project's source\raw, EDGEfab's Desk, Desktop, Documents, Downloads, the drives), the folder on the right | P7 |
| 38 | Open folders, press Up, type a path in the path box and Enter, type in the filter | Each folder lists its folders, GLB files (size, date) and Desk props; Up goes to the folder above; the typed path opens; the filter narrows the list | P7 |
| 39 | Click a GLB, then **Use this file**; open the picker again and double-click another | The drawer closes, the path is in the box and the Import box shows it; the picker opens again at the same folder | P7 |
| 40 | About tab | A one-page guide, version 0.14.0 at the top, headings in yellow, key tables; nothing out of date | P7 |
| 41 | Previews open: click a picture, then another, then the details' ✕ | Each shows its details beside the pictures; ✕ closes the details only, the pictures stay | P7 |
| 42 | With the Preview switch on and the pictures open, click a row in the result list | Its details show beside the pictures, which stay open | P7 |
| 43 | Settings: switch **A picture's details before Drop** off; click a picture | The drawer closes and Drop at click starts at once; the Previews line says a click starts Drop at click. Switch it on again | P7 |
| 44 | Library tab, **Objects**: press the eye on a row; then on another; then the first again | Its preview opens beside the Objects drawer, the eye lit, with **Drop a copy**; another eye shows that object; the same eye again closes the preview | P7 |
| 45 | Scale an object to 2 and pick another look for it; its eye, then **Drop a copy**, and click in the world | The preview's Size is twice the mesh's, with a Scale line (2.00, 2.00, 2.00), the Look, Solid, Seen from and At of the object; the drawers close, Drop at click starts with an outline at twice the size; the copy lands with scale 2, the same look, Solid and Seen from | P7 |
| 46 | Explorer: pick an object, then press its left arrow three times and the right arrow three times | It grows to the left (600, 720, 840 px) and back; its Preview stays beside it and on screen; the width is kept | P7 |
| 47 | Explorer open, search `crate`, click results in the list (Preview switch on or off) | Each shows in the Preview, and in the Explorer its folders open down to it, its row picked and in view; typing then filters in its folder | P7 |
| 48 | World tab: switch **Show tooltip** on (beside Pick under the cursor, which is on); with Edit on, move the mouse over a crate, a wall and a door, without clicking | A tooltip whose bottom right corner hangs just off the cursor's tip and follows it (since 2026-11-27, the owner's choice; before, it sat beside the object's box with a line to it): its name, kind, about its size, solid or not there, a door's state, metres from the camera; never under the arrow nor under an open drawer. A click still opens the drawer at the left; the tooltip stays with the mouse, not the pick | P6 |
| 49 | Rest the mouse on an object and fly around it (hold the right button: the tooltip goes while looking), close and far, and near the screen's edges | Back on it, the tooltip is up and to the left of the cursor; near the left edge (or an open drawer) it goes to the cursor's right, past the arrow, and near the top below it; over the sky or the scene's own objects there is none | P6 |
| 50 | Switch Pick under the cursor off with Show tooltip on; then Show tooltip off; then Edit off | Pick under the cursor off: the tooltip still follows the mouse (for the kinds switched on), with no hover outline. Show tooltip off: none. Edit off: none; the switches are kept | P6 |
| 51 | Pick under the cursor on: click objects in the world, near and far, some where the pick takes a moment | A yellow disc turns at the top centre of the screen with "Picking..." until the object is picked (or nothing is found); a quick pick shows nothing, so there is no flicker | P6 |
| 52 | Pick under the cursor and Show tooltip on: hover over and click a plain mesh you can walk through (a bench), a solid one (a wall, a crate), a mesh from a bake with Solid on, and a door | Selected Node (World tab) and the tooltip each have **Solid: Yes** or **No** (a door: Yes while closed, No when open) and, for a mesh, **Collision data: Yes** or **No** ("reading..." for a moment in the panel the first time a mesh is read); the left drawer says the same in its Solid and Collision data rows. The bench from the G0 look: Solid No, Collision data No. A baked solid object (the club map's beer keg) is picked itself, not the floor behind it: InstancedDestructibleMesh, Solid Yes. Drop at click over the baked club map: the outline stands on its solid floor, not on the desert below | P6 |
| 53 | Scene tab, with a scene of several objects open: look above the object list | A white **OBJECTS** title and, at its right, the out-of-window icon | P7 |
| 54 | One click on an object's row; then one on a group's row | The object is selected and its preview opens to the left of the window: 3D, its settings and **Drop a copy**. A group's row selects the group and opens nothing | P7 |
| 55 | Two quick clicks on an object's row in the Scene tab's list (Edit off first); then the same in the Objects drawer | From either list: Edit goes on, the camera flies to the object and it is selected | P7 |
| 56 | The out-of-window icon above the list; then the Assets tab and back to Scene; then the drawer's own icon (beside its ✕) | The list leaves the tab for the Objects drawer, titled with the open scene, and an **Objects** button takes its place. Back on the Scene tab the drawer opens again. The drawer's icon brings the list back and closes the drawer. The choice outlasts closing and opening EDGEbuilder | P7 |
| 57 | Selected Object's minimize (the line left of its pin); then the square. Then the same with Selected Asset (Assets, after a search), Selected Scene (Library, the Library in the window) and Selected Node (World, on Nearby and on Sectors) | Each shrinks to its title row at the bottom of its tab and the list above it (the objects, the results, the Library, the doors or sectors) grows to fill the room. The square shows it all again and the list is its old height. Each remembered on its own | P7 |
| 59 | Look at each tab's panel for what is selected | Assets: **Selected Asset**. Scene: **Selected Object**. Library: **Selected Scene**. World: **Selected Node**. The About tab's guide uses the same names | P7 |
| 58 | With the editor camera, fly somewhere with a floor below (a street, a roof, a baked floor); **Bring V** (right end of the Save and Close row); then Edit off | V stands on the floor under where the camera was, facing the way it looked; with Edit off, V's own view is there. With V's own camera, or nothing below within 300 m, it says why and V stays | P7 |
| 60 | Edit on, an object selected (its green outline on), a world object picked; F10, look at them while V plays; F10 again | With the overlay hidden, neither outline shows; back in Edit, both come back (found during this test on 2026-11-27: a dropped object kept its outline through F10) | P7 |
| 61 | Settings, Previews, **A picked object's card** on; Edit on, click one of the scene's objects in the view; then one in a group; then turn it off and click again | Its card slides in at the screen's left edge, where Selected Node's card stands, not over the object in the middle (for a group, the object clicked on); the eye on a Scene tab row still opens it beside the window. Off, a click selects without a card (asked for during this test on 2026-11-27; the left edge asked for the same day, after the first try on test 21 put it beside the window) | P7 |
| 62 | Scene tab: one click on an object's row; two clicks on another; then the eye at the far right of a row, and the eye again | One click selects, with no card; two clicks fly to it, with no card over it. The eye shows the object's card to the left of the window and lights up; again, the card goes. A group's row has no eye (asked for during this test on 2026-11-27) | P7 |
| 63 | Scene tab: the bin at the far right of a row; No; the bin again; Yes; then Ctrl+Z | The row says "Delete?" with Yes and No, and the row is not selected by it; No puts the buttons back; Yes deletes the object (its preview goes from the world); Ctrl+Z brings it back (asked for during this test on 2026-11-27) | P7 |
| 64 | Library tab, with folders open: the button left of the out-of-the-window icon; again; then open one folder by its arrow and press it; then the same with the Library out of the window | Collapse all: only the places (Library, This PC, the project's models, the Desk) are left, each closed, and the button turns into Expand all; Expand all opens every folder. With one open, it is Collapse all again. Out of the window, it works on the tree in the drawer (asked for during this test on 2026-11-27) | P7 |
| 65 | Bake tab with a scene open; then with a scene with a long name; then with no scene | The top line reads **Scene:** and the name, larger, in the panels' title font, with "N added, N removed" at the right of the same line; a long name is cut short with "..." and the counts stay in view, the file on hover; with no scene, "No scene open" and no counts (asked for on 2026-11-27, after the test above passed) | P7 |
| 66 | Edit on, the editor camera: pick a world object (Pick under the cursor, or a door on World > Nearby) so its drawer opens; a quick tap of the right button. Pick it again; hold the right button and look around, then let go. Then Drop at click and a tap. Then Settings, editor camera off: pick one, right-click | The tap unpicks it: its outline goes and its drawer closes. The hold looks around and keeps it picked. During Drop at click the tap cancels the drop, as before, and leaves any pick alone. With V's camera, a right-click unpicks at once (asked for on 2026-11-27, during the release check) | P6 |
| 67 | Pick under the cursor on: in Dogtown, pick the hangar floor at about -1941.8, -2744.4, 79.3 (`worldCookedStaticMeshNode`, entry 522 of `ep1\exterior_-31_-43_1_0`); then a few other large floors and walls; then World > Nearby, a door | Its drawer draws it in 3D (`hangar_a_floor_l600_w500_c.mesh`), with a Path, a Size and Collision data, and Drop a copy works; before, "Its file is not known, so there is no 3D preview". The door shows its entity in 3D, as before (found on 2026-11-27, during step 66) | P6 |

| # | Question |
|---|---|
| P1 | Do the pictures come, quickly enough, and look like the objects? |
| P2 | Does drawing them in the overlay cost the game's frame rate? |
| P3 | Do the crosshair and the box show where the drop lands, and do click, Esc and right-click work as before? |
| P4 | Does the Library work from its drawer as it did in the window? |
| P5 | Can objects be found and placed from the game's own folders, and does the preview show them well enough to choose? |
| P6 | Does Pick under the cursor find what is under the mouse, and does Solid match what V bumps into? |
| P7 | Are the drawer widths, the Import file picker, the About tab's guide, a picture's details before Drop, the Objects drawer's eye, the Explorer's reveal and the Scene tab's list, minimize, Bring V and the panels' new names right in the game? |

**Results, 2026-11-24 (the owner, in game): steps 1 to 35 passed** on the build deployed that morning (dbb20bf: the Library drawer's widths, the Import file picker and the About guide, before everything after it). P1 to P6 are answered yes on that build: the pictures come and look like the objects, the overlay drawing them costs no noticeable frame rate, the crosshair and outline show where a drop lands, the Library works from its drawer, objects are found and placed from the game's folders, and Pick under the cursor finds what is under the mouse with Solid as V meets it. Two findings on the way were fixed after that build: the right button cancelled Drop at click at once (now a tap cancels and a hold looks, steps 9 and 11) and Drop a copy's outline showed where the door had been clicked (step 33).

**Results, 2026-11-27 (the owner, in game): steps 36 to 59 passed**, on the build deployed that day (test 20, 98d8d1c, with G1's command line). P7 is answered yes for what those steps cover. What the run asked for, built the same day and deployed as test 21 (792e406): F10 takes the outlines off (step 60), Settings' **A picked object's card** (61), the world tooltip following the cursor (48 and 49 changed after they passed: run them again), the Scene tab rows' eye and Delete, a row click no longer opening the card (62, 63), and the Library's Collapse all (64). Steps 6, 9, 11 and 33, run again the same day on test 21, **passed** (the right button's tap and hold in Drop at click, Drop a copy's outline). Step 60 (F10 takes the outlines off) **passed** the same day on test 21. **Steps 61 to 64, and 48 and 49 again, passed** the same day on test 22 (bdebc9d: the picked object's card at the screen's left edge, the Scene tab rows' eye and Delete, the Library's Collapse all, the tooltip following the cursor). **All 64 steps have passed; P1 to P7 are answered yes.** Step 65 (the Bake tab's headline, b31567c) was added afterwards, at the owner's ask, and **passed** the same day on test 23. Steps 66 (a right-button tap unpicks the world object, b8492d5) and 67 (a picked node with no file in REDnode's registry gets it from its sector, d1635df) were added during the release check and **passed** the same day on test 26. **The test passed: all 67 steps.**

### 0.14.0 release check: untested parts switched off

Open in REDcode and the T0 Tools probe were built for 0.14.0 but have not passed their tests, so the owner chose on 2026-11-27 to switch both off for the release (`Features` in `src/protocol.ts`; the manifest's `"calls"` taken out). This check makes sure they are off and nothing else moved. Before: test 24 deployed, `edgebuilder-tool-probe` still on in EDGEdeck, REDcode's REDnode package in the game if it is there.

| # | Do | Expect |
|---|---|---|
| 1 | World > Sectors, open a sector; pick an entry. Then World > Nearby, pick a door | No arrow beside the Sector drawer's close cross; no **Open in REDcode** in Selected Node; the rest of the drawer and the panel as before |
| 2 | Settings | No Tools box, though the tool probe is installed; the other settings as before |
| 3 | REDnode's Mod Manager, EDGEbuilder | No Calls entry for `redcode.openSector`; EDGEbuilder starts and opens as before |

**Passed in game on 2026-11-27** (the owner, test 24): all three. The Sector drawer and Selected Node have no Open in REDcode, Settings has no Tools (T0 probe) panel with the tool probe installed, and the Mod Manager shows no Calls section for EDGEbuilder, its Permissions as before.

### Open in REDcode (0.14.0)

[EDGEbuilder #11](https://github.com/Edgemodders/EDGEbuilder/issues/11), part 1, built on 2026-11-25: REDcode's `openSector` (its `redcode` REDnode package 0.4.0, REDcode 0.10.18) from the Sector drawer and Selected Node. EDGEbuilder's manifest lists `redcode.openSector` in `"calls"`, so REDnode asks the player once. Checked in REDnode's host on 2026-11-25 with REDcode's package from its checkout and a scratch `LOCALAPPDATA`: shown with the package, hidden without; refused with the Mod Manager hint until allowed; allowed, the request carries the sector's depot path and entry 288; "No REDcode window answered" after 4 s with no window, "Opened in REDcode" when a window claims it. Needs REDcode 0.10.18 installed in VS Code with a project open, so it waits on REDcode's release.

| Step | Do | Expect |
|---|---|---|
| 1 | With REDcode 0.10.18 in VS Code and a project open, start the game and load a save. World > Sectors, **Near V**, open V's exterior sector | The drawer's title row has an arrow beside the close cross |
| 2 | Pick an entry (V's door, `#288` in `exterior_-22_19_1_0`), press the arrow | The first time: "Open in REDcode needs your OK once: in REDnode's Mod Manager, EDGEbuilder, Calls, allow redcode.openSector." |
| 3 | Allow it in the Mod Manager, press the arrow again | "Opened in REDcode: exterior_-22_19_1_0, entry #288"; VS Code (not brought to the front) shows the sector's 3D view with that entry picked |
| 4 | Selected Node, **Open in REDcode** | The same, from the panel |
| 5 | Close VS Code, press it again | After about 4 s: "REDcode did not open ...: No REDcode window answered" |
| R1 | (next build) Before allowing it, press the arrow twice | The second press says "Still waiting for your OK (pressed 2 times): ..." |

**Steps 1 to 4 passed in game on 2026-12-03 on test 32** (the owner, with REDcode 0.10.18; entry #2 of `exterior_-31_-44_1_0`, not V's door). Step 2: the owner pressed the arrow several times before allowing the call, and each press gave the same words, so it looked as if nothing happened; after the OK in the Mod Manager it all worked. Fixed after: a second press says it is still waiting and counts the presses (R1). **Step 5 and R1 passed on test 33 the same day** (the owner: with the call's Allowed switch off, both messages showed): all steps passed.

### T0 Tools probe

The probe for [Tools](tools.md) (T0, built 2026-11-24): a tool from another package opens in a drawer of EDGEbuilder's. No change for players without a tool: the **Tools (T0 probe)** box in Settings shows only when one is installed. The probe is `probes/tool-probe` (EDGEbuilder tool probe 0.1.0, in the EDGEdeck library as `edgebuilder-tool-probe`), with EDGEbuilder's newest build. Already checked in REDnode's host ([T0 results](tools.md#t0-results)); this is the same in the overlay over the game.

Before: the game closed, EDGEbuilder's newest build and the probe deployed with EDGEdeck.

| # | Do | Expected |
|---|---|---|
| 1 | Mod Manager: switch on **EDGEbuilder tool probe**. Load a save, open EDGEbuilder, **Settings** | A **Tools (T0 probe)** box with **Tool probe 0.1.0** and **Open** |
| 2 | **Open** | A drawer to the left of the window, 420 px, titled TOOL PROBE: "Tool probe 0.1.0, mounted in ... ms" under the title; four panels in EDGEbuilder's look; "Build first"; a yellow line about the id "results" |
| 3 | **Ask my service** | An answer from its Node half (greeting, calls, pid) and the milliseconds; **Events heard** counts up every 2 s |
| 4 | Click **Your name** and type a few letters, then switch **Shout** on | The letters in the field and below it, in capitals with Shout; EDGEbuilder's Assets search is untouched, and no tab changes |
| 5 | Hover over **Ask my service** and **Throw** | Their tooltips show, as EDGEbuilder's own do |
| 6 | Drop two objects (Assets), select both (Scene), back to the drawer | "Scene ...: N objects, 2 selected" and the two in the list; **Count by kind** writes the count under the title |
| 7 | **Throw**, then **Reject** | Each says in red under the title what failed; EDGEbuilder works on (search, Edit), and **Ask my service** still answers |
| 8 | With the drawer open, Mod Manager: switch the probe off, then **Ask my service** | Red: "... is off: switch it on in the Mod Manager". Switch it on again |
| 9 | Open another drawer (the Objects drawer, or the Library out of the window), then **Open** the tool again | The tool's drawer closes when another opens; it opens again with "Events heard" from 0 |
| 10 | **Close** (in the tool) | The drawer closes; Settings says **Open** again |

Not in the game check: hot reload (a change to `tool.js` remounts the tool) and the failing mounts, which were checked in REDnode's host and need a file edited while the game runs.

**Passed in game on 2026-12-03 on test 32, all ten steps** (the owner). Found on the way, not the probe's: with no scene open, **Drop at click** on a picked crate showed its outline, but a click dropped nothing and the owner saw no reason. A drop goes into the open scene; the mod refused it with a message the owner did not notice. Fixed after: see "Drops with no scene open".

### Drops with no scene open (0.14.1)

Asked by the owner on 2026-12-03, from the T0 test: with no scene open, every Drop button is greyed out and its tooltip says to open a scene first; Drop at click does not start.

| # | Do | Expect |
|---|---|---|
| 1 | Close the open scene (Library tab, **Close**). Assets: pick a crate | **Drop where I look** and **Drop at click** are greyed out; resting the cursor on either says "Open a scene first: drops go into the open scene. On the Library tab, open one, or make one with New scene here." |
| 2 | Open the Explorer, pick a mesh | Its preview's **Drop** is greyed out with the same tooltip |
| 3 | Previews (the eye beside the result count), with Settings' **A picture's details before Drop** off, click a picture | Drop at click does not start; the message says to open a scene first |
| 4 | Open a scene, then repeat step 1 | Both buttons can be pressed; Drop at click drops the crate where you click |

**Passed in game on 2026-12-03 on test 33, all four steps** (the owner).

### G1 The command line and the scene contract (0.14.0)

For [Generated scenes](generated-scenes.md#the-command-line-g1), G1's first slice, merged into `main` on 2026-11-27. **A release gate for 0.14.0** (the owner, 2026-11-27): 0.14.0 is released only once this test has passed, as for everything that ships. The smoke test already covers the schemas, `check` and `bake` against REDbridge; this is the same by hand from a built package, and the editor half in the game. Steps 1 to 8 need no running game (REDbridge and the game's files on disk), so they can run by script.

Before: `npm run build` on `main` (or 0.14.0's zip, `edgebuilder/cli.mjs` inside it). A scratch folder holding:

- `small.scene.json`: format 1, three objects on the game's own meshes (for example `base\environment\decoration\containers\cargo\cargo_crate_a.mesh` twice and a barrel), one with `appearance` set to a name the mesh has, a top-level `generator` (`{ "name": "test", "version": "1", "build": "a" }`) and `meta` (`{ "room": 4 }`) on one object.
- `bad.scene.json`: a copy with one object's `position` a string.
- `twice.scene.json`: a copy with one object duplicated at the same place under a new id, and another object's `appearance` a name the mesh does not have.
- A scratch REDcode or WolvenKit project (an empty one from REDcode's New Project).

| # | Do | Expected |
|---|---|---|
| 1 | `node edgebuilder/cli.mjs check small.scene.json --offline --json` | Exit 0; `ok: true`, counts by kind, one `not-checked` warning |
| 2 | `check bad.scene.json --offline --json` | Exit 1; a `schema` or `bad-number` error naming the object and the field |
| 3 | `check twice.scene.json --json` (REDbridge and the game found, or `--bridge`, `--game`) | Exit 0; warnings `same-place` (or `overlap`) naming the two ids, and `appearance` naming the object and the look |
| 4 | `bake small.scene.json --out out1 --dry-run --json` | Exit 0; `written` lists the sector, the block, the `.xl` and the bake record; `out1` is not created |
| 5 | `bake small.scene.json --out out1 --pack --json` | Exit 0; the files of step 4 under `out1/source/...`, and `out1/packed/archive/pc/mod/small.archive` with its `.xl` beside it; `streamingBox` around the three objects |
| 6 | `bake small.scene.json --project <scratch project> --json` | Exit 0; the same files in the project's `source`, as the Bake tab writes them |
| 7 | `bake small.scene.json --offline`, then `bake` with no scene | Exit 2 both times, with a line saying what is wrong |
| 8 | `check` and `bake` without `--json` | Plain lines a person can read, the same findings |
| 9 | In the game (0.14.0 deployed): install `out1/packed` as a mod with EDGEdeck, start the game, go to the objects | The three objects stand where the scene puts them, the set appearance on its object |
| 10 | In EDGEbuilder, open `small.scene.json` (Library tab), move the object with `meta`, Duplicate it, close the scene. Open the file in a text editor | `generator` is still there; both the object and its duplicate carry `meta` `{ "room": 4 }`; the rest saved as before |
| 11 | Bake tab: bake `small` into the scratch project | It bakes as before, four objects now; the baked sector (opened in REDcode) has four nodes and no `room` or `generator` in it |

| # | Question |
|---|---|
| C1 | Does the command line check and bake a scene with the game closed, with the right exit codes and reports? |
| C2 | Does a command-line bake load in the game? (G0's look, step 2, answered yes on the `cosmic` build on 2026-11-23; step 9 is the same on 0.14.0) |
| C3 | Does the editor keep `generator` and `meta` and leave them out of the bake? |

**Results, 2026-11-27: steps 1 to 8 passed**, run by script by EDGEweb's session on `main` 67a5565, the `edgebuilder/cli.mjs` built from the merge (37c5645), with REDbridge 0.20.0 (the release) and the game's files from the Steam folder. The scenes used three `cargo_crate_a.mesh` objects (no barrel), one with appearance `default`, one with `meta`. The project in step 6 was made by hand (a `.cpmodproj` with empty `source\archive` and `source\resources`), not by REDcode's New Project. What each step gave:

| # | Result |
|---|---|
| 1 | Exit 0, `ok: true`, counts `{ mesh: 3 }`, one `not-checked` warning |
| 2 | Exit 1, `schema`: "transform.position is a string, not array", ids `[crate2]` |
| 3 | Exit 0; `appearance` on `third` ("It has no appearance no_such_look. It has: default, black, lime, ... and 10 more."), `same-place` on `crate2 = crate2b` |
| 4 | Exit 0, `dryRun: true`; `written` lists the sector, the block, `small.archive.xl` and `small.bake.json`; `out1` not created |
| 5 | Exit 0; the four files under `out1\source`, and `out1\packed\archive\pc\mod\small.archive` (8,192 bytes) with `small.archive.xl`; streaming box 207 × 201 × 201 m around objects 6 m apart (about 100 m around them) |
| 6 | Exit 0; the same four files in the project's `source` |
| 7 | Exit 2 both times, the usage printed after the line. Found: `bake small.scene.json --offline` (no `--out`) named the missing `--out` first, not `--offline`. Fixed the same day: an option that cannot go with `bake` is named first ("--offline is for check: a bake needs REDbridge.") |
| 8 | Plain lines with the same findings ("Nothing stops a bake.", "[schema] crate2: ...", "Stopped: see the errors above.", "A bake would write:", "Baked 3 objects in 0.2 s.", "Streaming box: 207 x 201 x 201 m.") |

C1 is answered yes.

**Step 9 passed in game on 2026-11-27** (the owner, test 22): `out1\packed`, installed with EDGEdeck as a mod of its own, puts the three crates where the scene says. C2 is answered yes on 0.14.0. **Step 10 passed the same day**: the owner opened `small` from the Library, moved `crate2`, duplicated it and closed the scene; the file Claude read afterwards keeps `generator` (`test`, `1`, `a`) unchanged, `crate2` at its new place with `meta` `{ "room": 4 }`, the duplicate `crate2_2` with the same `meta`, and `crate1` (appearance `default`) and `third` as they were, still format 1. **Step 11 passed the same day**: the owner baked `small` from the Bake tab into a test project; the sector Claude read afterwards (`small.streamingsector`, as WolvenKit JSON through REDcode) holds four `worldMeshNode`s and no `room`, `generator` or `meta`, and `small.bake.json` says 4 objects, REDbridge 0.20.0, no needs. C3 is answered yes.

**G1's test passed on 2026-11-27, all 11 steps** (1 to 8 by script, 9 to 11 in game on test 22).

### Scene id (0.14.1)

[EDGEbuilder #6](https://github.com/Edgemodders/EDGEbuilder/issues/6), ask 2, agreed with the owner on 2026-11-28: a scene file has its own `id` ([scene format](scene.md)), made at its first save, kept through saves, a rename and a move, new for Save as. The service's `scenes()` and `scene-changed` give it, `refs()` takes it, and a Library bake's `bake.json` records it, so **Bake again** finds a scene moved or renamed inside the Library. The smoke test covers the file, the schemas, `check` and the Library list; these steps check the rest with the newest build. No game needed beyond a loaded save for steps 1 to 4.

| # | Do | Expect |
|---|---|---|
| 1 | Library tab: make a new scene **Id test** in a Library folder, drop one crate. Open `Id test.scene.json` in a text editor | An `"id"` of 16 hex digits after `"name"` |
| 2 | Rename it to **Id test 2**: on the Scene tab, type the name in **Open scene's name**, press Enter, then **Rename**. Look at the new file | The same `id` |
| 3 | **Save as** **Id test 3** | Its file has a different `id`; Id test 2's file keeps its own |
| 4 | Ask the session to call `edgebuilder__scenes` and `edgebuilder__refs` with Id test 2's id | `scenes()` lists each scene with its `id` (older scenes not saved since have none); `refs(id)` gives Id test 2's crate |
| 5 | Library tab: pick **Id test 2** and press **Bake into Library** (REDbridge ready; not the Bake tab, which bakes into the project). **Close** the scene, so nothing saves it while it moves. Then, in Windows' Explorer, move `Id test 2.scene.json` into another folder of the Library, and on the Library tab press **Bake again** on the bake | The bake's row does not say the scene is missing; Bake again bakes it from its new place; `bake.json` has the new `path` and the same `id` |
| 6 | Rename Id test 2 to **Id test 4** (open it first), then pick the bake and press **Bake again** | The bake's list of scenes (under its buttons) says **Id test 4**; the bake keeps its own name; its folder has `edgebuilder\id_test_4\` and no longer `edgebuilder\id_test_2\` |

**Passed in game on 2026-12-03 on test 32, all six steps** (the owner, with Claude reading the files). The scenes were named Id test, Id test2, Id test3 and Id test4. Step 3: Id test3's id `3a60f738fae6a71c`, Id test2's `6d3f23e5804266a2`. Step 4: `scenes()` gave the four scenes saved since the id came with their ids and the 17 older ones without; `refs("6d3f23e5804266a2")` gave Id test2's `cargo_crate_a`. Step 5: the bake was made at 2:49 with the scene in `Alleys`, the file moved to the Library's top level, and Bake again (version 2) baked it from there; `bake.json` had `"path": "id_test2.scene.json"` and the same id. The first try baked on the Bake tab instead, into the project, so step 5 now names **Bake into Library** and says to close the scene first. Step 6: after Bake again (version 3) `bake.json` listed the scene as Id test4 (`id_test4.scene.json`, same id), the bake still named Id test2, and its folder held `id_test4` files and no `id_test2` ones. Found on the way: the Library tab's panel said **Selected Scene** for a picked bake, and the bake's list of scenes had no heading, so it was not clear what the list was. Changed after this test, below.

### The Library panel's title (0.14.1)

Asked by the owner on 2026-12-03, from the Scene id test: the Library tab's panel is titled by what is picked, and a bake's list of scenes has a heading.

| # | Do | Expect |
|---|---|---|
| 1 | Library tab: pick a scene, then a folder, then a `.prop.asset` or `.glb` model if one is listed | The panel's title is **Selected Scene**, **Selected Folder**, **Selected Asset** in turn, each with that thing's own lines |
| 2 | Pick a Library bake (a row tagged BAKE) | The title is **Selected Bake**; above the list of its scenes a heading **Scenes in this bake**, with a note that the trash can takes one out |
| 3 | Pick nothing (start of the session, or after the picked scene is deleted) | The title is **Selected Scene**, with "Pick a scene to open or show it, …" |

**Passed in game on 2026-12-03 on test 33, all three steps** (the owner). At the owner's ask the same day, a picked model is titled **Selected Asset**, not Selected Model: a model is one kind of asset, and the Library holds others. Step 1 says so now; seen in the next build.

### The Preview drawer's empty picture (0.14.1)

Found by the owner on 2026-12-08: with a person (Judy) picked, the Preview drawer's 3D picture stayed empty, and it was not clear whether a model was still loading or there was none. People have no 3D preview yet, and the small line under the picture that said so was easy to miss. Now the reason is written in the middle of the empty picture, and while a model loads a spinner turns there with what is being done: loading the 3D viewer, reading the model from its file, drawing.

| # | Do | Expect |
|---|---|---|
| 1 | Assets tab, NPCs: search `judy`, switch on the Preview switch, click a result | Look: in the middle of the empty picture, does it say "People have no 3D preview yet. Drop places one in the world, where you can see them." with no spinner? |
| 2a | Search `crate` and click a result you have not previewed this session | Look: before the crate shows, does a spinner turn in the middle of the picture with a line such as "Reading the model from its file..."? (Under half a second on a fast PC: by eye, a flash) |
| 2b | Wait a second | Look: does the crate turn with nothing written over it? |
| 3 | Click the person again, then the crate again | The words come back for the person and go for the crate; no spinner is left turning over the crate |
| 4 | World tab: **Decals** and **Pick under the cursor** on; click a graffiti decal on a wall | The reason ("No 3D preview for this kind of file.") is in the middle of the picture |

**Steps 1 to 3 ran by script on 2026-12-08 (EDGEweb's session, main 77a20e3), all as expected**, in REDnode's host with REDbridge 0.23.0 and the game's files, the game not running. Step 1: the words centred over the empty picture, no spinner, unchanged 2.5 s later. Step 2: "Loading the 3D viewer..." with the spinner for 0.10 s (the first model of a session), "Reading the model from its file..." for 0.34 s, "Drawing..." for 0.02 s, then the crate turning with nothing over it. Step 3: the words came back for the person, the crate drew again with nothing left over it. Pictures were taken for the Look steps, which the owner answers on EDGEweb's results page; **the owner answered all three Looks (1, 2a, 2b) "Looks good" on 2026-12-09**, from the pictures of that run. After the run, step 2 was split into 2a and 2b, so each Look asks one question, and step 1 says NPCs, the tab's name. **Step 4, in game, waits for the owner (EB5).** Changed on 2026-12-22: as first written ("something whose file is not a mesh or an entity"), it could not be done, since Pick under the cursor took only meshes and doors, all with a mesh or entity file (the owner tried a graffiti wall and picked the wall). It now uses the Decals switch, built the same day (below): a decal's file is a material. **Step 4 passed by EDGEweb's run on 2026-12-29** (0.14.1 test 43, REDnode 0.106.1, game 2.51): **the test has passed** (steps 1 to 4).

### The wiki from each tab and drawer (0.14.1)

Asked for in [#14](https://github.com/Edgemodders/EDGEbuilder/issues/14) (REDcode's round of wiki buttons, at the owner's ask). The owner chose the form on 2026-12-12: the page shows in a drawer in the game, with Open in browser. A book button beside **Edit** opens the page on the open tab; each drawer has a book of its own. The map is `src/wikiPages.ts`; `npm run check:wiki` fetches every page and heading it names from the live wiki (all passed on 2026-12-13). `Features.wiki` is on for this test: a release before it passes switches it off.

Steps 1 to 6 need only REDnode's host (no game); 7 to 10 need the game.

| # | Do | Expect |
|---|---|---|
| 1 | Assets tab: press the book left of **Edit** in the window's title bar | Look: does a drawer open at the screen's left edge showing the wiki page "Browsing and dropping", with the book lit yellow? |
| 2 | Scene tab, then the book | The drawer's top line reads `scenes.html#the-scene-tab`. Look: is "The Scene tab" heading at the top of the page? |
| 3 | World tab, Sectors, then the book | The top line reads `sectors.html#finding-sectors`; on Nearby it reads `doors.html#finding-a-door` |
| 4 | Open the Explorer (the folder beside the search), then the book in its head | The top line reads `browsing.html#the-explorer`. Look: is the Explorer still open, with the wiki drawer over its left side? |
| 5 | Press the same book again | The wiki drawer closes; the Explorer stays |
| 6 | The book in each other drawer: Objects (Scene tab, the out-of-window icon), Sector (World, Sectors, a sector), Library (out of the window), Previews (the eye), Preview (the Preview switch, a result), Find a model to import (Library tab, the folder by the Import path) | Each opens its page: `scenes.html#the-objects-drawer`, `sectors.html#the-sector-drawer`, `scenes.html#the-library-tab`, `browsing.html#seeing-it-in-3d`, `browsing.html#pick-an-asset`, `importing.html#find-your-model` |
| 7 | In the game, F10 so the overlay takes the mouse: in the wiki drawer, scroll with the wheel, then click a link in the page's "On this page" table | The page scrolls, and the link goes to its heading inside the drawer. No window opens; the game stays in front |
| 8 | Click **GitHub** in the page's top bar, then the house icon (Home) at the drawer's top | GitHub shows blank or refused inside the drawer, with no window opening; Home brings back the page the book opened |
| 9 | Press **Open in browser** (the arrow icon at the drawer's top) | Your browser opens that page; the game leaves the front. EDGEbuilder's message line says "Opened in your browser: ..." |
| 10 | Back in the game, with the wiki open, press REDnode's key for EDGEbuilder twice | The wiki drawer hides with the window, and comes back with it |

**Checked in REDnode's host on 2026-12-13** (this session, the game not running): steps 1, 2, 4 and 5 by script through the DevTools port. The page paints inside the host's off-screen window, the Scene tab's book lands on its heading, the Explorer stays open beside the wiki, and the same book closes it. Not yet run as the test.

**Steps 1 to 6 ran by script on the night of 2026-12-13 to 14** (EDGEweb's session, main ca1a333, REDnode's host, REDbridge 0.23.0, the game not running): all six as expected; the Looks in 1, 2 and 4 go to the owner. Seen in step 4's picture: the Explorer's text showed faintly through the wiki drawer's top right, behind its buttons, since REDnode's theme background is 86 to 90 % opaque and the wiki drawer is the one drawer that lies over another. Fixed after the run: the wiki drawer has a solid backing under the theme colour. Steps 7 to 10 wait for the owner in game (EB7). **Steps 7 to 10 passed in game on 2026-12-22 on test 41** (the owner: "EB7 all passed"). **The test has passed (2026-12-26).** The owner asked on EDGEweb's results page whether the Looks of steps 1, 2 and 4 were still needed; they are not: the script saw each as expected (the drawer with "Browsing and dropping", the Scene tab's heading at the top, the Explorer open under the wiki), and the owner's in-game run used the same drawer on the same build (a page opened by the book, a link landing on its heading inside the drawer, Home), with step 4's see-through corner fixed before test 41.

### Pick with REDnode's collision groups (0.14.1)

[REDnode #60](https://github.com/Edgemodders/REDnode/issues/60): `world.pick` now casts its physics line over the floor groups EDGEbuilder passes (Static, Terrain, PlayerBlocker, Dynamic), so EDGEbuilder no longer casts four lines of its own when REDnode's passed through a baked object (a bake's solid objects are in Dynamic, which a Static line misses). The check closes #60. Needs a save with an EDGEbuilder bake in the game that has a solid object (any earlier bake with a crate or keg, or G0's club map).

| # | Do | Expect |
|---|---|---|
| 1 | Stand near a solid object from an EDGEbuilder bake. Edit on, World tab, Pick under the cursor on; aim at the baked object and click | Look: is the baked object picked (its outline and its mesh named in Selected Node), not the floor behind it? |
| 2 | In Selected Node, read Solid | Solid: Yes |
| 3 | Aim at a game prop that is not from a bake (a bench, a wall) and click | It is picked as before, Solid: Yes |
| 4 | Aim at open sky and click | Nothing is picked |
| 5 | EDGEbuilder's log (REDnode's Mod Manager) | No `Mesh pick:` lines |

**Passed in game on 2026-12-14 on test 35, all five steps** (the owner, game 2.51, REDnode 0.97.0), on a crate of `box_scene` (baked that morning into the `EDGEbuilder_Testing` project, packed and deployed for it; the log shows its `cargo_crate_a.mesh` picked as an `InstancedDestructibleMesh`): so a bake with Solid on is still solid on 2.51. The arena's three maps deployed then were the plain bake, with no solid node, so they could not serve. Found on the way:

- **An outline left behind.** Rocks picked by mistake (a `worldCookedStaticMeshNode`) kept their outline after a right-click and a click on the sky, while Selected Node said nothing was picked. REDnode's `world_highlight` with `on: false` took it off, so EDGEbuilder had lost track of it: the outline under the cursor and the pick and unpick each read what was outlined, waited on the game and then wrote, and two that overlapped left an outline on record nowhere. Fixed after the run: one record of what is outlined, brought to what is wanted one change at a time (`syncOutlines` in mod.ts). Test: "Outlines after an unpick", below.
- **The baked crate's sector record was not read** ("'edgebuilder\box_scene\box_scene.streamingsector' is not in the loaded archives" in the log): REDbridge's `sector.nodes` reads the game's archives, and the bake is in a mod's. Selected Node still showed the crate; only its reference from the sector record was missing. Fixed after the run: the mod archive index keeps each archive's sectors, and `sector.nodes` gets the archive that holds a sector, else the project's `source\archive` for a bake not packed yet (`sectorSource` in sources.ts, in the smoke test; checked with REDbridge 0.23.0 on the deployed `EDGEbuilder_Testing.archive`: 3 entries, where the game's archives alone say "not in the loaded archives"). Test: "A bake's sector record", below.

### Outlines after an unpick (0.14.1)

Found in the run above. With Edit on, World tab, Pick under the cursor on.

| # | Do | Expect |
|---|---|---|
| 1 | Click a rock or a wall, then right-click briefly | Look: is the outline gone, with Selected Node saying nothing is picked? |
| 2 | Click it again, then click the sky | The outline goes |
| 3 | Move the cursor quickly back and forth across two or three objects for a few seconds, clicking now and then, then move it onto the sky and right-click | Look: is there no outline left anywhere? |
| 4 | Pick a rock, press F10, then F10 again | The outline goes with the first F10 and comes back with the second |
| 5 | Pick a rock, turn Edit off, then on | The outline goes with Edit off and comes back with Edit on, the rock still in Selected Node |

**Results (2026-12-22, on test 40): passed, all 5 steps** (the owner: "all works"). Found the same afternoon, apart from this test: a world pick's 3D preview stayed on "Reading the model from its file..." (a `canyon_rocks_large_a` rock) until something else changed, since the drawer was drawn again only with the next snapshot (confirmed: switching Show tooltip, which sends a snapshot, made it appear); fixed in 6263d79 (`modelCame` draws it when the model comes), to deploy.

### A bake's sector record (0.14.1)

Found in the same run: a baked crate's sector was looked for in the game's archives only. Needs a bake packed and in the game (the `box_scene` crates at x −1942, y −2768, z 80 do).

| # | Do | Expect |
|---|---|---|
| 1 | The first start after the update: wait for EDGEbuilder's log to say "Mods: ..." | It reads the mod archives again once (they are cached from now on) |
| 2 | Edit on, World tab, Pick under the cursor on: click a baked crate | Selected Node shows it with its sector `edgebuilder\box_scene\box_scene.streamingsector`. EDGEbuilder's log has no "its sector record was not read" line |
| 3 | The session, through REDnode's MCP tools: `edgebuilder__select` with sector `edgebuilder\box_scene\box_scene.streamingsector`, entry 0 (as REDcode would) | The Sector drawer opens on the bake and lists its 3 entries, entry 0 picked |

Step 2 needs `box_scene` not open: while it is, a click on a crate picks the scene's own object (Selected Object), even with its previews off because its bake is in the game.

**Results (2026-12-22, on test 40): passed.** Step 1 is the one-time read at the first start after test 36, which happened at an earlier start, unwatched. Step 2 by the owner, after closing Box Scene (its first try picked the scene's crate, hence the note above); no "its sector record was not read" line in the log. Step 3 by the session: the drawer shows `box_scene`, "3 entries, streamed in now", entry 0 picked. Found in step 3: Selected Node, reached through `select`, names the sector by its hash (`0x29e2610ad52186cf`) and says the entry "may place several copies", though the drawer's row says ×1; the cursor pick of step 2 had the name. To look into: `select` does not read the bake's record the way the cursor pick now does. **Fixed the same day** (to deploy): a bake's sector is in no hash list, so `findNode` now takes its path from the Sector drawer row it was picked from (or the open drawer's sector) when the hashes match (`sectorHash` of `edgebuilder\box_scene\box_scene.streamingsector` is `0x29e2610ad52186cf`, as seen). Check at the next deploy:

| # | Do | Expect |
|---|---|---|
| R1 | At the `box_scene` crates, with Box Scene closed: the session runs `select` with the bake's sector, entry 0 | Selected Node names the sector `box_scene.streamingsector` (not its hash) and says nothing about several copies |

**R1 passed by EDGEweb's run on 2026-12-29** (0.14.1 test 42, game 2.51): REDcode's sector view made the pick (Show in Game, then a plain pick: `focus` and `select`) through REDnode's editor channel, which a test session lets tools use without an Allow (`mod_call` asks every time, so that way waited on the owner). Selected Node: "worldInstancedDestructibleMeshNode, entry 0 (node 0) in box_scene.streamingsector", nothing about copies; the drawer listed the 3 entries, entry 0 picked, the crate outlined. Seen beside the step: "Collision data: reading..." never finished on a pick from the drawer, since the collision was read only when the record gave the file; fixed the same day (to deploy): read for any mesh, "not known" when it cannot be. Check on test 43:

| # | Do | Expect |
|---|---|---|
| R2 | Pick a mesh entry from the Sector drawer (or through REDcode's select), such as the box_scene crate | Within a few seconds Selected Node's "Collision data" says Yes, No or "not known", never "reading..." for long |

**R2 passed by EDGEweb's run on 2026-12-29** (0.14.1 test 43, REDnode 0.106.1, game 2.51).

### Find again after a game update (0.14.1)

R1's first part, built on 2026-12-15 at the owner's word (EB13; [World objects, "A game patch renumbers entries"](world-objects.md#remove-anything-r0-r1)). Game 2.51 renumbered sector entries, and EDGEbuilder hid a removal by its number alone. Now each removal is checked against the node at its number (REDnode's registry live, REDbridge's `sector.nodes` for a bake): by its global id where it has one, else by class, file and place within 10 cm. When it is something else, the removal is found again in its sector and keeps its new number; when nothing looks like it, it is neither hidden nor baked, and the Scene tab marks it **not found** (`looksLike`, `placeAgain` in worldedits.ts, in the smoke test; `placeEdit`, `placeEditsForBake` in the mod).

Checked outside the game on 2026-12-15 with REDbridge 0.24.0 on game 2.51, on the Library's `removed_doors` scene, made on 2.5: V's door (entry 288, with its global id) is found at entry 238, where 288 is now a piece of trash packaging (`trash_packaging_b.mesh`), which EDGEbuilder before this fix would have hidden; the painted-on door `door_sliding_g.mesh` (no global id) is still at 184; the door's stand-in in `exterior_-11_9_0_1` is still at 254.

Deployed as 0.14.1 test 37 on 2026-12-15, with the game closed. Step 4's copy is in the Library as **Removed Doors moved** (`removed_doors_moved.scene.json`, the sliding door's place 5 m east).

**Run on test 39, 2026-12-22. Step 1 failed:** V's front door was not removed. Not find-again: EDGEbuilder's log said "Removed Doors's bake is in the game (box_scene.archive.xl), which removes them; nothing to hide". Box Scene was open before, and opening another scene kept "this scene's bake is in the game" from the scene before until after its removals were applied, so a scene opened after a baked one hid nothing (an older fault, from D1b). The scene file still says 288, so find-again has not run yet and the step can be run again. Fixed after the run: `switchTo` reads whether the new scene's bake is in the game before applying its removals. Until the fix is deployed, the way round it is to open a scene that has no bake first (Removed Doors moved), then Removed Doors.

**Passed in game on 2026-12-22 on test 39, all five steps** (the owner; step 1 run again the way round, opening Removed Doors moved first). EDGEbuilder's log: "remove_single_door: found again at entry 238 … (it was 288)" and "2 of 2 removals in the game"; in the moved copy the sliding door was "not found after a game update" and nothing was hidden in its place. The scene file says 238 for V's door, 184 for the sliding door, 254 for the door's stand-in. Asked for in the run: a filter box at the bottom of the Library drawer, to filter the tree by name (built after the run: "The Library drawer's filter"). A door seen from an odd angle after Scan Doors was the camera's heading at the time (fly-to keeps it); the owner found it fine afterwards, so it is left as it is.

Before: a save near V's apartment; the Library's **Removed Doors** scene not open, and its bake not in the game.

| # | Do | Expect |
|---|---|---|
| 1 | Load the save. Library tab: open **Removed Doors** | Look: are V's front door and the sliding door painted on the wall gone, with nothing else near V's door missing (the trash on the floor is still there)? The log says "remove_single_door: found again at entry 238 ... (it was 288)" |
| 2 | Scene tab, World edits | Both removals listed, neither marked **not found**. The session reads the scene file: V's door now says entry 238 |
| 3 | **Restore** V's door, then **Undo** | It comes back, then goes again |
| 4 | Library tab: open **Removed Doors moved** (the session's copy, the sliding door's place moved 5 m) | V's door is removed again; the sliding door is not removed; the Scene tab marks it **not found** (its tooltip says why), a message says so, and nothing else near it is missing |
| 5 | Open **Removed Doors** again. Bake tab: bake it into the project (no need to pack). Then open **Removed Doors moved** and bake it too | The first bake goes through with no warning, and the session reads its `.xl`: entry 238 for V's door. The second warns that the sliding door was left out |

### What Remove says (0.14.1)

R1's second part, built on 2026-12-17 at the owner's word: the panel says what a removal takes beyond what was clicked, and what it cannot take ([World objects, "Remove anything"](world-objects.md#remove-anything-r0-r1), recommendation 5). From R0's half outside the game: an instanced entry places several copies, all removed with it; a cooked static mesh entry places one; far views are merged meshes of many objects. `removeNotes` and `FarText` in worldedits.ts, the copies from the node's sector record (`findNode`), kept in the removal as `copies` (scene format 3, optional) for the Bake tab (`checkBake`); in the smoke test. The old line "This node holds several meshes as one" is gone: it was wrong for cooked static meshes.

Deployed as 0.14.1 test 38 on 2026-12-19, with the game closed; so is "Remember camera position" below.

Before: the Watson street of R0 (x −1450, y 1208, z 19); a scene open, Edit on, World tab, **Meshes** on. Do not remove anything for good: Restore at the end.

Changed on 2026-12-22, after R0's run: a click cannot pick an instanced mesh on game 2.51 (REDnode's registry has no world box for its copies), and R0's bake, deployed with test 40, removes the first crate and one of the three trash cans. So step 1 uses the pair of trash cans across from them (entry 3229, two copies of `industrial_trash_can_a`), picked by the session through the Sector drawer, and step 2 the second cargo crate (entry 2835).

| # | Do | Expect |
|---|---|---|
| 1 | Tell the session: it picks the pair of trash cans (entry 3229) in the Sector drawer | Selected Node says "Its entry places 2 copies of this mesh as one: Remove takes all 2." and the line about far views |
| 2 | Click the second cargo crate (entry 2835, the one still standing) | Only the line about far views; nothing about several meshes |
| 3 | Click a door | Neither line |
| 4 | The session picks the pair of trash cans again; **Remove from world**, then open the Bake tab | Look: does the Bake tab say that 1 removal takes several copies (2 in all), and that removed meshes may still show from far off? (The cans themselves stay in view: an instanced mesh cannot be hidden live on 2.51) |
| 5 | Scene tab: **Restore** the trash cans | Their removal is gone from the scene |

**Results (2026-12-22, on test 40): passed, all 5 steps** (step 3 with a door picked from World > Nearby; step 4 with three instanced removals in the scene, the cans and two from R0's run: "3 removals take several copies of a mesh at once (40 in all)" and the far-views line; step 5 by the scene's World edits and the message line). The cans of entry 3229 are the long grated bin by the planter: the game's `industrial_trash_can_a`, nothing changes on them live (REDnode #74), found with a pin at their place from the sector record. Found on the way:

- **Open: a click on a door far from V picks what is behind it.** Before Scan Doors, a click on a door in front of the camera picked the street. The picker asks REDnode's `world.near` for doors, which looks only around V (30 m, `NearRadius`), and a door's collision is not in the groups the click's line tests, so the line goes on to the street. The owner, 2026-12-22: a door in front of the camera must be picked when clicked, wherever V is; held for now, kept here to solve. Ways agreed as possible: search as far as the point under the cursor (capped near 200 m), or ask REDnode for `world.near` around a given point (not filed).
- **Go to on the trash cans changed nothing**: the session's pick through the service had already flown the camera there, and an instanced mesh cannot be outlined on 2.51 (REDnode #74), so nothing showed the cans were picked. Asked for the same day, and built: Selected Node's **Add Pin** and **Look At** (below).

### Selected Node's Add Pin and Look At (0.14.1)

Asked for by the owner on 2026-12-22 in the run above, built the same day. **Add Pin** (`#worldPin`) puts one of REDnode's pins (`world.pin`, #43) at the picked thing, its foot at the bottom middle of its box; the button becomes **Remove Pin**. One pin per thing (by its key, `pinIds` in mod.ts, `worldObjects.pinned`); never saved: REDnode takes them when EDGEbuilder stops or the game session ends (`checkPins` after a load). **Look At** (`#worldLook`) turns the editor camera where it stands to face the middle of the thing's box (`lookToward` in viewport.ts; turns Edit on first, as Go to does). The box is the tooltip's (`tipFor`): the registry's box for a mesh, a door-sized one otherwise.

Deployed as 0.14.1 test 41 on 2026-12-22, with the game closed, with the preview fix (6263d79) and the quieter wait for removals (b34360b); R0's bake taken out of the game at the same deploy.

Before: a scene open, Edit on, World tab, **Meshes** on.

| # | Do | Expect |
|---|---|---|
| 1 | Pick a mesh (a click), then **Add Pin** | Look: does a pin stand at the mesh, labelled with its file name and its entry and sector? The button says **Remove Pin** |
| 2 | Fly 50 m off, pick something else, then pick the first mesh again | The pin is still there; the button says **Remove Pin** again for that mesh, **Add Pin** for the other |
| 3 | **Remove Pin** | The pin goes; the button says **Add Pin** |
| 4 | The session picks the pair of trash cans (entry 3229) in the Sector drawer; **Add Pin** | Look: does the pin stand at the cans, though they have no outline? |
| 5 | Turn the camera away from the cans; **Look At** | Look: does the camera, where it is, now face the cans? |
| 6 | Edit off, then **Look At** with something picked | Edit goes on and the camera faces it |
| 7 | Load a save | The pins are gone, and Selected Node's button says **Add Pin** |

**Results (2026-12-22, on test 41): passed, all 7 steps** (step 4 at the trash cans of entry 3229, picked by the session).

### Decals (0.14.1)

Asked for by the owner on 2026-12-22 ("a modder will want to remove them"), built the same day. A **Decals** switch on the World tab (`kindDecal`, the `decal` kind), off by default. With it on, a click asks REDnode's registry for decals (`worldStaticDecalNode`, `DecalNodeKinds`) along the line before meshes, and takes the nearest that starts no further than 0.3 m behind the first solid surface the line hit (`decalUnderRay`, `DecalReach` in worldedits.ts; in the smoke test). A decal is a registry node like a mesh (`isNodeKind`): picked by its node, outlined and hidden live by REDnode (decals have a render proxy), no stand-in of its own, removed whole in a bake. A removal of one says `"what": "decal"` in the scene (format 3 draft). Its file is a material, so its Preview drawer says "No 3D preview for this kind of file." (EB5 step 4).

**Passed by EDGEweb's run: all 8 steps** (steps 1 to 6 on test 43, 7 and 8 on test 44, 2026-12-29). Step 8 at 18:23: Decals on, the bare blue side wall of the stairs picked `pedestrian_bridge_b_stairs_full_floor_a.mesh` (`worldCookedStaticMeshNode`, entry 1502 in `exterior_-6_4_0_2`); the ceiling slab as control (entry 1529); no road in any click (the red wall is covered by large decals, so another wall served). Two notes from that run:

- **Known limit:** a pick goes by a decal's box, not by what it draws, so a bare spot close to a decal still takes it (25 px above a dirt decal's drawn edge took `dirt_f_dark.mi`, entry 1108 in `exterior_-23_18_0_0`, box 5.0 × 3.7 × 2.5 m). A second click going one deeper stays an idea.
- **Fixed after (to deploy):** with V at (−1440, 1208, 19), yaw 290, a click on the bare beam under a lamp took `asphalt_patch_01_e_old.mi` (entry 950 in `exterior_-23_18_0_0`), a road patch on the deck above (z 22.62) whose box the line crossed on its way to the beam: unseen, and not outlined. Now a decal's box must also hold the hit point (REDnode's `holdsHit`; `decalUnderRay`, in the smoke test). Check on the next deploy:

| # | Do | Expect |
|---|---|---|
| R1 | V at (−1440, 1208, 19), yaw 290; **Decals** and **Pick under the cursor** on; click the bare beam just under the lamp | The beam's mesh, or nothing with the message line, never `asphalt_patch_01_e_old.mi`; graffiti on the beam is still picked |

Deployed as 0.14.1 test 45 on 2026-12-30 at 03:42 (by EDGEweb, on the owner's yes to it; main a9e907c), with the reworded "Nothing to pick there" message. R1 goes to EDGEweb's next test session with Run code ticked.

**R1 failed in EDGEweb's run on 2026-12-30** (13:54 to 13:56, test 45, REDnode 0.106.3): the bare beam under the left lamp still took `asphalt_patch_01_e_old.mi` (twice); 19 px lower and on the letters it took `small_text_e.mi`, outlined by its letters (the graffiti half is right); under the next lamp `dirt_a.mi`, really drawn there. Measured with `world.pick` from the same camera: the hit at (−1436.662, 1210.771, 22.213), 5.686 m; the patch's box is z 22.254 to 22.987, so the hit is 4 cm below it, yet REDnode answered `holdsHit: true` (a tolerance). Fixed the same day (to deploy): with the pick's hit point, EDGEbuilder checks the decal's world box itself to 2 cm (`DecalHold`, `boxOffCentre`), and of the boxes that hold the hit, the one it sits most centrally in wins (in the smoke test with these numbers). R1 runs again on the next build.

**R1 run 2 passed by EDGEweb's run on 2026-12-30** (17:35 to 17:40, test 46, main c06722e): V at (−1440, 1208), yaw 290; five clicks on the bare beam under the left lamp and under the next: `small_text_e.mi` (entry 768) each time, outlined; never `asphalt_patch_01_e_old.mi`; the letters "IS" pick the graffiti. As on test 44, bare beam near the letters gives the graffiti, whose box is larger than the letters (the known limit above).

**Deployed as 0.14.1 test 44 on 2026-12-29 16:51** (by EDGEweb through EDGEdeck, on the owner's yes to it; main 7b7f99c): step 7's fix. Run 3 (step 7, or the whole test) goes to EDGEweb's next test session; that session needs its **Run code** box ticked, since EDGEbuilder holds REDnode's bridge permission and REDnode lets a script use its window only then (not run on 2026-12-29 for want of it; the app opened cleanly on test 44).

**Run 3, step 7 passed by EDGEweb's run on 2026-12-29** (18:08 to 18:11, test 44, Run code ticked): five clicks on graffiti with Decals off, two on the "MERCY IS FOR THE WEAK" beam and three on the red wall at (−1440, 1205.5, 19) where run 2 picked the road: nothing picked each time, and the message line said there is nothing to pick there; no road. Control: a click on the edge of that wall and the ceiling picked the ceiling slab (`worldCookedStaticMeshNode`, entry 1529 in `exterior_-6_4_0_2`). No wall there has a node of its own, so "the wall is picked" was not seen. **Step 8 runs again on test 44**: the mend changed the mesh pick it uses, and run 2's click had picked a pipe behind the railing (`pipe_large_01_l600_a.mesh`), not a wall, so it never showed what the step asks (EDGEweb, 2026-12-29: step 8 is "not run" in run 3's record until then). Seen beside the step: a click on a snack machine (a device, not a mesh node) gave the same message, whose words named only walls and roads; reworded the same day to name devices too (to deploy; the step's expectation is unchanged).

**Run 2 by EDGEweb in the game on 2026-12-29** (0.14.1 test 43, REDnode 0.106.1, game 2.51): **steps 1 to 6 and 8 passed by EDGEweb's run** ("MERCY IS FOR THE WEAK" on a beam, `small_text_e.mi`, entry 768 in `exterior_-6_4_0_2`; outlined by its letters, removed, restored). **Step 7 failed**: Decals off, on the beam nothing was picked (no message), and on the red graffiti wall it picked a road, `worldCookedBendedMeshNode` entry 26 in `exterior_-12_9_0_1` (`br_2f5011d4_rt_1x1_no_sidewalk_12m_curb_v3.mesh`, 17 m off): its 31 × 27 × 10 m box held the hit, and REDnode's pick had no mesh node for the wall at all, only the road, the decals and the sector's collision node. Fixed the same day (to deploy): a bent mesh is picked only when the click hit its own collision (`fromHit`; `meshUnderRay` in worldedits.ts, in the smoke test), and a click that hits something with no node of its own says so on the message line; step 7 above says what to expect. Also from the run, open: a dirt decal lies over most graffiti and is always picked first (a second click going one deeper was suggested); and the Bake tab spoke of stand-in meshes for a decal, which has none (fixed: only removals of entities mention stand-ins).

**Deployed again as 0.14.1 test 43 on 2026-12-29** (by EDGEweb through EDGEdeck, the owner having closed the game for deploys; main bd81202): the cooked decal class, cooked bent meshes, and the collision line's fix (A bake's sector record, R2). Run 2 of this test, EB5 step 4 and R2 go to EDGEweb's next test session.

Deployed as 0.14.1 test 42 on 2026-12-26 with the game closed, with destruction nodes in the picker, the Library filter at the top, a bake's entry named through the service, the World tab's "Looking..." fix and the quieter wait for removals.

Before: a scene open, Edit on, World tab, **Pick under the cursor** on; a wall with graffiti or a poster in view.

| # | Do | Expect |
|---|---|---|
| 1 | World tab, Nearby | A **Decals** switch after Meshes, off; its tooltip says what it picks |
| 2 | **Decals** on; move the cursor over the graffiti | Look: is the graffiti outlined, not the wall under it? |
| 3 | Click it | Selected Node: "CookedStaticDecal ...", `worldCookedStaticDecalNode`, its entry and sector, and within a second or two its `.mi` file (read from the sector). The Preview drawer says "No 3D preview for this kind of file." |
| 4 | **Remove from world** | Look: is the graffiti gone, with the wall still there? The Scene tab lists the removal |
| 5 | Bake tab | 1 removal listed; no line about several copies |
| 6 | Scene tab: **Restore** it | The graffiti is back |
| 7 | **Decals** off; click the same spot | The wall is picked (Selected Node names a mesh); where the wall has no node of its own, nothing is picked and the message line says so. Never a road or another big piece around it |
| 8 | **Decals** on; click a part of the wall with no decal | The wall is picked |

**Run by EDGEweb in the game on 2026-12-28** (0.14.1 test 42, REDnode 0.105.3, game 2.51, an empty scene of its own): step 1 as expected; **steps 2 and 3 failed**: with Decals on, graffiti was neither outlined nor picked. Cause: game 2.51 cooks its decals, `worldCookedStaticDecalNode` (REDnode's registry has 44,925 and no `worldStaticDecalNode`), and the picker asked only for the latter. REDnode's registry gives a cooked decal no file; the sector's record names it (`graffiti_common_j_censored.mi` for entry 1101, read with REDbridge 0.25.0). Fixed the same day (to deploy): `DecalNodeKinds` takes both classes; step 3 above names the cooked class. Steps 4 to 8, and EB5 step 4, wait on the fix in the game. Found in the same run: the walls by R0's bench are `worldCookedBendedMeshNode`, which the mesh pick did not take (2.51 has none of `worldBendedMeshNode`): added to `MeshNodeKinds` with it.

### A new path's message (Unreleased)

Found by EDGEweb on 2026-12-31 on 0.14.2 (17:22 to 17:24): after **New path**, the message "Path 1 is new and selected. With Edit on, fly the camera to each place and press P..." stayed through two points added with Shift+P, Edit switched off, a point picked, the path picked from the Objects list and another scene picked in the Library. Fixed on 2027-01-02: each point added says "Path 1: point 2 added, 2 points. P adds another; click a point to move it.", and a selection away from the new path takes the instruction off the line (`newPathHint` in the mod). Smoke test only. **Deployed on 2027-01-02 at 06:06** as 0.14.4 test 57 (library id `edgebuilder-0-14-4`) by EDGEweb, with the B4-4 round 3 mod still in; waits for EDGEweb's next test session.

| # | Do | Expect |
|---|---|---|
| 1 | Scene tab: **New path** | The message says the path is new and selected, with the instruction |
| 2 | Edit on, Shift+P on the floor twice | After each, the message says which point was added and how many the path has |
| 3 | New path again; without adding a point, click another object in the Objects list | The instruction leaves the message line |

### A fitted collision box's Solid line (0.14.3)

Found by EDGEweb on 2026-12-31 in EDGEfab's FSd part C, step 6, on 0.14.2: a building EDGEfab placed (plaza_block) has an unseen part, plaza_block_solid, whose scene marks it `props.collision: "box"`; REDbridge 0.25.0 bakes one collision box of the mesh's size for it (`BridgeApi.SectorCollision.cs`), but the Scene tab said "No collision data, so this mesh can't be solid", with Solid off. Fixed the same day (`boxCollision` in arrange.ts): the Solid switch shows on and greyed, with "Solid: one box of the mesh's size, made at the bake."; the Bake tab says the mesh gets one collision box of its size, and warns when REDbridge is older than 0.25.0. Smoke test only.

Before: a scene with a building EDGEfab placed (its parts have `props.collision: "box"`), the Scene tab.

| # | Do | Expect |
|---|---|---|
| 1 | Select the building's unseen solid part (plaza_block_solid) in the Scene tab | Look: does the Solid row show Solid on (greyed) and "Solid: one box of the mesh's size, made at the bake."? |
| 2 | Select the whole building group | The Solid line says how many of its meshes are solid and that the boxed part gets one box of its size at the bake |
| 3 | Bake tab | A line: "A mesh gets one collision box of its size at the bake (props.collision "box")..."; it is not listed as having no collision data |
| 4 | Bake tab, with the building's other parts (no collision data, not set solid) | "50 meshes have no collision data, so they only draw: V walks through them. A part asking for a collision box, or an entity with a collider, can stand in."; no line sends you to the Solid switch for them |

**Steps 1 to 3 passed by EDGEweb's run on 2026-12-31** (23:15 to 23:18, 0.14.3 test 55, REDbridge 0.25.0, REDnode 0.107.4, EDGEfab's plaza_block scene): 1, "Solid when baked" on and greyed with "Solid: one box of the mesh's size, made at the bake." (looked at); 2, the group of 51: "50 of these have no collision data, so they can't be solid. 1 more gets one box of its size at the bake."; 3, as written. The game half of EDGEfab's FSd part C, step 6: the moved building stands where the editor put it, its collision node hit by a ray from the plaza. Found in the run: the Bake tab told the other 50 parts' player "The Solid switch on the Scene tab changes that", a switch the Scene tab greys for them. Fixed after (test 56): meshes with no collision data that are not set solid get their own line; step 4 added. **Step 4 passed by EDGEweb's run on 2027-01-01** (11:24, test 56, REDnode 0.107.4, the same scene): both lines as written, none naming the Solid switch. **The test has passed.**

### R1 Destruction nodes in the picker (0.14.1)

R1 point 4, agreed with the owner on 2026-12-22 (world-objects.md, "R0 results in the game"), built on 2026-12-24 in EDGEweb's nightly run with the game closed: a mesh pick also takes `worldBakedDestructionNode` and `worldPhysicalDestructionNode` (`MeshNodeKinds` in worldedits.ts). R0 found the trash cans' concrete frame (a baked destruction node) hides live but could not be picked, and the ad stand's physical destruction node (PlayerBlocker collision, entry 2356) still stopped V after its collision actor was baked away. Smoke test only; it needs the game.

Before: on R0's Watson street (x −1440, y 1208, z 19; the session can teleport V), a scene open, Edit on, World tab, **Pick under the cursor** on.

| # | Do | Expect |
|---|---|---|
| 1 | Click the concrete frame around the trio of trash cans | Selected Node: "BakedDestruction ...", `worldBakedDestructionNode`, its entry and sector. Look: is the frame outlined? |
| 2 | **Remove from world** | Look: is the frame gone, the cans still there? |
| 3 | Scene tab: **Restore** it | The frame is back |
| 4 | Click the ad stand | Selected Node names a mesh, or `worldPhysicalDestructionNode` (entry 2356) where the click meets that node first |
| 5 | Click an ordinary wall nearby | The wall is picked, not a destruction node around it |

**Passed by EDGEweb's run on 2026-12-28** (0.14.1 test 42, REDnode 0.105.3, game 2.51; every picture looked at): 1, "BakedDestruction megabuilding_deco_bench_ab.mesh", `worldBakedDestructionNode`, entry 1282 in `exterior_-23_18_0_0`, outlined; 2, the concrete gone, the cans stay, the Scene tab lists it (the frame's inner steel bars stay: they are not part of that node); 3, back after Restore; 4, `worldPhysicalDestructionNode`, entry 2356 (`ad_digital_stand_frame_a_screen_d_dst.mesh`); 5, the concrete pillar behind it, `worldCookedStaticMeshNode`, entry 3136.

### R1 What a removal takes along, and one copy (0.14.2)

R1 points 1 to 3, agreed with the owner on 2026-12-22 (world-objects.md, "R0 results in the game"), built on 2026-12-30. After a pick, the sector's record is read once (REDbridge's `sector.nodes` with boxes) and Selected Node lists, ticked, what belongs at the picked place: entries at the same x and y whose boxes touch it (**on it**: a lid; **in it**: a bin's sand and rubbish; **same place**: a player blocker), and the collision pieces (actors) lying in its box (**its collision**). An instanced entry gets **Copies: All N, 1, 2, ...**: one copy chosen is removed in a bake only, and another copy chosen later joins the same removal. Collision pieces are baked only. Before a bake the parts are found again as the removal is. A bake with one copy or collision pieces needs REDbridge 0.25.0 or later and is refused on an older one. Checked outside the game on R0's sector with REDbridge 0.25.0 (`gatherParts` on the real record: the crate takes its lid and actor 24 of entry 3579; the ad stand's destruction node takes the stand and actor 4 of 3581; trash-can entry 3229's copy 2 takes the sand and the rubbish in it, copy 1 nothing) and in the smoke test.

**Deployed on 2026-12-31 at 07:03** as 0.14.2 test 48 (with #15's `removals` command), REDnode 0.107.1, by EDGEweb on the owner's yes.

Before: on R0's Watson street (x −1440, y 1208, z 19; the session can teleport V), a scene open, Edit on, World tab, **Pick under the cursor** on. REDbridge 0.25.0 or later.

| # | Do | Expect |
|---|---|---|
| 1 | Click the cargo crate (x −1457.4, y 1204.8) | Selected Node: under its lines, **Takes along:** "CookedStaticMesh cargo_crate_b_lid_a.mesh (on it)" and "collision, 1 piece (its collision; only in a bake, V may still bump into it until then)", both ticked |
| 2 | **Remove from world** | The message says it was removed with 1 part at its place and that its collision goes only in the bake. Look: are the crate and its lid both gone? |
| 3 | Walk V into where the crate stood | V still stops there (the collision piece, live) |
| 4 | Ctrl+Z | Look: are the crate and its lid both back? |
| 5 | World > Sectors: `exterior_-23_18_0_0`, entry 3229 (`industrial_trash_can_a.mesh`, two copies); pick it | Selected Node: **Copies: All 2, 1, 2**, All pressed; Takes along: trash packaging and hesco sand, both "(in it)" |
| 6 | Press **1**, then **2** | 1: no Takes along. 2: the packaging and the sand again |
| 7 | With 2 pressed, untick the sand; **Remove from world** | The message: copy 2 is in the scene's removals with 1 part, and stays in view until you bake. Look: is the rubbish in the second bin gone, both bins still there? |
| 8 | Pick entry 3229 again from the drawer | The Copies row shows 2 struck through, no All button; Restore is shown. Press **1**: Remove is shown |
| 9 | **Remove from world** | "Copy 1 of ... joins ...: the bake removes copies 1, 2" |
| 10 | Click the ad stand's screen (x −1456.6, y 1211.5) | Selected Node lists the stand mesh `ad_digital_stand_frame_a.mesh` "(same place)" and "collision, 1 piece", or, when the click meets the stand itself, the destruction node `ad_digital_stand_frame_a_screen_d_dst.mesh` "(in it)" with the collision; **Remove from world** |
| 11 | Bake tab | Lines: "1 removal takes only some copies of an entry (2 of 2)", and "Taken along: 2 parts at the same place (a lid, a player blocker) and 2 collision pieces, which go only in the bake" (the numbers as picked). No error |
| 12 | Bake to project, pack and deploy as in B4-1, game restarted, the save loaded | Look: are the crate, its lid, both trash cans and the rubbish in the second one gone, and the ad stand gone? |
| 13 | Walk V through where the crate and the ad stand stood | V walks through both |
| R | Optional: Settings, REDbridge path set to a 0.24.0 copy; Bake tab | An error names REDbridge 0.25.0, and Bake is refused |

**Steps 1 to 11 passed by EDGEweb's run on 2026-12-31** (0.14.2 test 48, REDnode 0.107.1, REDbridge 0.25.0, game 2.51, 09:18 to 09:23; every Look looked at): 1, entry 2614, Takes along the lid (on it) and collision, 1 piece, both ticked, some seconds after the pick; 2, the message as written, crate and lid gone; 3, V held W for 5 s and stopped at the crate's edge (−1456.32, 1206.28); 4, "Undo: 1 back in the world.", both back; 5 and 6 as written; 7, the packaging went, the sand, a bag and both bins stayed; 8 and 9 as written; 10, the click met the frame (entry 2578), which takes the screen `ad_digital_stand_frame_a_screen_d_dst.mesh` "(in it)" and collision, 1 piece, both gone; 11, "1 removal takes only some copies of an entry (2 of 2)" and "Taken along: 3 parts ... and 2 collision pieces" (three: the crate was removed again after step 4). The page's words differ from the steps in two places, both the steps' to correct: a kind reads "CookedStaticMesh", not "StaticMesh", and a part inside the picked box reads "(in it)". **Steps 12 and 13 are left**: EDGEweb's scene `r1_removal_test` was baked by the command line into a folder of this session's own and packed (its `.xl` alone, since only removals: eight entries, `instanceDeletions: [0, 1]` on 3229, `actorDeletions` `[24]` on 3579 and `[4]` on 3581), to deploy at the owner's yes.

Found in the run, fixed after it (not in test 48):
1. After Undo, Selected Node and the drawer still said "Removed by this scene" with Restore in place of Remove until the next pick: Undo and Redo now work out each listed and picked thing's removal again (`refreshRemovedBy`).
2. With only copy 2 removed, pressing 1 still said "Removed by this scene": the line now says "Copy 2 of 2 removed by this scene (...), in the bake."
3. With one copy pressed, Remove's tooltip said "Hidden now": it now says one copy stays in view until the bake.
4. REDbridge warned on the bake that every copy of 3229 was removed one by one: the last copy joining a removal now makes it the whole entry (the game hides it live where it can), in the panel and in `removals add`.

Checks for the next deploy:

| # | Do | Expect |
|---|---|---|
| C1 | Remove the crate; Ctrl+Z | Selected Node no longer says "Removed by this scene"; Remove is shown, not Restore |
| C2 | Entry 3229 from the drawer: press 2, Remove; pick it again, press 1 | The line says "Copy 2 of 2 removed by this scene (...), in the bake."; Remove's tooltip says the copy stays in view until the bake |
| C3 | **Remove from world** | "Copy 1 of ... joins ...: that is all 2 copies, so it removes the whole entry now"; the Bake tab says "1 removal takes several copies of a mesh at once (2 in all)" |
| C4 | In a scene with a path, open the Objects drawer and hover the path's row | The tooltip says "A path" above its position, not "undefined" (seen by EDGEweb in the same run, fixed after) |

**C1 to C4 passed by EDGEweb's run on 2026-12-31** (0.14.2 test 50, REDnode 0.107.2, REDbridge 0.25.0, 14:01 to 14:05): C1, after Ctrl+Z the line gone, Takes along back, Remove shown, crate and lid back; C2, the copies line and the tooltip as written; C3, the message as written, the Bake tab's "several copies ... (2 in all)" and "Taken along: 2 parts at the same place"; C4, "A path".

Found in that run, fixed after (not in test 50):
5. After C3, "it removes the whole entry now", but both bins were still drawn (REDnode marks an instanced mesh hidden, the game keeps drawing it): a removal of an instanced mesh now says it stays in view until the bake (`hidesLive` in worldedits.ts).
6. Picking entry 3229 put five "no render proxy" ERROR lines in REDnode's log: a node REDnode cannot outline is asked once a session (`cannotOutline`).
7. A path's Selected Object line named the path's own place (where the camera was), not its first point: it now says "starts at" its first point in the world and how many points it has.

| # | Do | Expect |
|---|---|---|
| C5 | Entry 3229 from the drawer, All pressed, **Remove from world** | The message says it is in the scene's removals and stays in view until you bake; REDnode's log has at most one line about outlining it |
| C6 | Scene tab: New path, Shift+P on the floor away from the camera; look at Selected Object | "starts at" gives that point's place (near the floor), and "1 point" |

**Step 12 passed and step 13 half passed by EDGEweb's run on 2026-12-31** (14:57 to 15:01, test 51 with the command line's bake of EDGEweb's scene; ArchiveXL applied every patch to `exterior_-23_18_0_0`): 12, the crate, the lid, both bins, the packaging, the ad stand and its screen gone; 13, V walks through the ad stand's place, but **stops at the crate's place as before**: rays meet a collision box in `exterior_-6_4_0_2` (level 2), entry 3422, about 1.2 m square and 2 m tall. A milk crate and bottles on the lid hung in the air. **C5 and C6 ran as expected the same day** (15:07 to 15:11, test 51): C5, the message says the bins stay in view until the bake, but each pick still wrote one or two "no render proxy" lines; C6, "starts at -1436.36, 1206.57, 19.05, 1 point". Two points left from C6: the X, Y and Z fields under it show the path's own origin (where the camera was), and before its first point a path's gizmo stands at the camera, its ring a line across the screen.

Found, fixed after (bb7857e, test 52):
8. An object's collision can be kept at several levels of the grid: the crate's at levels 0, 1 and 2 (`exterior_-23_18_0_0` entry 3579 actor 24, `exterior_-12_9_0_1` 1728 actor 2, `exterior_-6_4_0_2` 3422 actor 28). A level L cell is 64 × 2^L m and the sector is named for its cell, so EDGEbuilder reads the exterior sectors of levels 0 to 6 whose cells the object's box touches (`collisionSectors`), after the pick without holding up the panel, and in `removals add`. Interior sectors use another grid and are not looked in yet.
9. Things standing on what is removed, at another x and y, are taken along as "stands on it", two layers up, by copy for an instanced entry (the milk crate's copy 0 on the lid, its copy 1 on the ground stays; bottles 1901 copies 0 to 17, 1600 copies 2 to 4), only under props up to 3 × 3 m (`StandArea`), so a pavement does not take everything on it. A part can now name copies (`instances`), baked only.
10. `world.highlight` answers false and logs a warning rather than throwing, so the outline is no longer asked for a kind the game cannot hide live (`hidesLive`): one line of EDGEbuilder's own per node, none of REDnode's.

The second bake, `r1_removal_test_2`, made with `removals add` (crate, ad stand, trash cans) and baked by the command line: three sectors in one `.xl`, 17 removals. Checks for the deploy with it and test 52:

| # | Do | Expect |
|---|---|---|
| 13 again | Walk V through where the crate stood, and where the trash cans stood | V walks through both; nothing hangs in the air above the crate's place |
| C7 | Pick the crate (a scene open, Edit on); wait a few seconds | Takes along lists the lid, the milk crate and bottles ("stands on it", with their copies), "collision, 1 piece", and "collision, 1 piece, level 1" and "level 2" |
| C8 | Pick a trash can 3229 copy, then another mesh | REDnode's log has no "no render proxy" line; EDGEbuilder's has at most one per node |
| C9 | Scene tab: New path (before any point) | No gizmo, no line across the screen |
| C10 | Shift+P on the floor two or three times; select the path | The gizmo stands at the middle of the points; X, Y and Z show the first point. Type a Z 1 m higher and Apply: the whole path rises 1 m. Turn it with the ring: it turns round the gizmo |

**Test 53 and the second bake deployed on 2026-12-31 at 15:28 and 15:29** (the first bake taken out), by EDGEweb on the owner's yes: step 13 again and C7 to C10 wait for EDGEweb's next test session.

**Step 13 again, C7, C9 and C10 passed and C8 half passed by EDGEweb's run on 2026-12-31** (15:56 to 16:02, test 53, the second bake, REDnode 0.107.2): 13, V crouched under the stairs and went straight through the crate's place, rays from inside it meet nothing, nothing hangs in the air; the trash cans' place is empty to the floor (V cannot walk in only because the concrete frame round it is there); C7, everything listed, but the level 1 and 2 rows came 38 to 50 s after the first pick, with nothing saying so; C8, picking 3229 writes EDGEbuilder's one line and none of REDnode's, but picking another mesh after it wrote one REDnode line (taking the outline off asked again); C9 and C10 as written. Asked in the run: the trash can's "collision, 3 pieces, level 1" is not the concrete frame's: of its five level-1 pieces two sit exactly at the bins' places (`exterior_-12_9_0_1` 1711/14, 1686/20), one at the sand's (1711/13), two inside the bins at the rubbish's height (1711/26, 1742/42); the frame's would sit at its middle. **With this run every one of the test's 13 steps has passed: the test has passed.**

Found, fixed after (test 54):
11. Coarser sectors' collision came long after the pick, unannounced: Selected Node now says "Reading its collision in coarser sectors (2 of 7)... Remove waits for it.", and Remove waits for it.
12. Taking the outline off a node REDnode cannot outline asked REDnode once more: a node known not to outline is never asked again.
13. The drawer's tooltip for a path showed its own place: it shows its first point.
14. After Shift+P the last point stayed picked, and a click on the path's row did not pick the whole path: a row click in the drawer or the Scene tab lets go of the point.

| # | Do | Expect |
|---|---|---|
| C11 | Somewhere not visited this session, pick a prop | Under Takes along, "Reading its collision in coarser sectors (n of m)..." until the coarser rows come; press Remove meanwhile: the message says it is reading first, and the removal takes those rows |
| C12 | Pick a trash can 3229 copy, then another mesh, then the trash can again | No "no render proxy" line in REDnode's log at all |
| C13 | New path, Shift+P twice; click the path's row in the Objects drawer; hover it | The whole path is selected (no point picked); the tooltip shows its first point |

**C11, C12 and C13 passed by EDGEweb's run on 2026-12-31** (17:20 to 17:24, test 54, REDnode 0.107.2, REDbridge 0.25.0, game 2.51): C11, the first pick of 3229 since the game started said "Reading its collision in coarser sectors (1 of 6)...", then 2, then 4; Remove pressed at 4 of 6 said it was reading first, with the busy bar and Stop, and the removal held five parts, the three level-1 collision parts among them; C12, no "no render proxy" line in REDnode's log, EDGEbuilder's one line once; C13, a click on the row picked the whole path from a picked point, the gizmo back in the middle, the tooltip "A path / -1443.7, 1214.1, 19.1", the first point. Seen, for after 0.14.2: after another scene is opened in the Library, the message line still said "Path 1 is new and selected..." with Edit off.

C6's two points, fixed after (test 53): a path's X, Y and Z fields show its first point, and a typed value moves the whole path by the difference (`fieldPlace`); its gizmo stands at the middle of its points and a turn goes round it; a path with no point has no gizmo.

### Remember camera position (0.14.1)

Asked by the owner on 2026-12-17. Settings, While Edit is on: **Remember camera position**, off by default (`#rememberCamera`, localStorage). The viewport keeps the editor camera's place and heading whenever its camera goes (Edit off, a save loading), in localStorage, and with the switch on, the next Edit session starts the camera there instead of at V's view (`keepCameraPose`, `setRememberCamera` in viewport.ts). Go to from the Objects drawer still wins when it turns Edit on.

**In REDnode's host first (no game, by script):**

| # | Do | Expect |
|---|---|---|
| H1 | EDGEbuilder in REDnode's host with a fresh data folder; Settings tab | Under **While Edit is on**, a third switch, **Remember camera position**, off; its tooltip says what it does |
| H2 | Switch it on; close the host and start it again with the same data folder; Settings tab | The switch is still on (`edgebuilder.rememberCamera` is `1` in the page's localStorage) |

Then in the game. Before: a save loaded, EDGEbuilder's own camera on (Settings).

| # | Do | Expect |
|---|---|---|
| 1 | Settings: **Remember camera position** on. Edit on, fly about 50 m away and turn the camera to face something you will know again | |
| 2 | Edit off | The view is V's again, as always |
| 3 | Edit on | Look: is the camera back where you left it, facing the same way? EDGEbuilder's log says "Camera back where the last Edit session left it" |
| 4 | Edit off; Settings: the switch off; Edit on | The camera starts at V's view |
| 5 | The switch on again, then restart the game, load the save, Edit on | The camera goes to where the last Edit session left it |

**Results (2026-12-22, on test 41): steps 1 to 5 passed in game** (the owner). **H1 and H2 passed by script on 2026-12-24** (EDGEweb's nightly run, main at 0.14.1, REDnode's host with APPDATA, LOCALAPPDATA and the data folder on scratch): the third switch, off, with its tooltip; on, `edgebuilder.rememberCamera` is `1` and still is after the host is stopped 8 s later and started again. **The test has passed.** Found: stopped about 2 s after the click, the host came back with the switch off and nothing stored (Chromium had likely not written localStorage yet), so a setting changed just before a crash or a hard stop of the game can be lost. Kept as a known limit for now; moving the page's switches into the mod's `settings.json` would close it.

### The Library drawer's filter (0.14.1)

Asked for by the owner in EB15's run on 2026-12-22, built the same day: a filter box at the bottom of the Library drawer (`#libraryFilter`). The tree keeps the scenes, bakes and models whose name has the letters typed, with the folders they are in shown and open; places with nothing that matches go (`libraryRows` in main.ts). The filter is the drawer's: putting the Library back in the window clears it.

Deployed as 0.14.1 test 40 on 2026-12-22, with the scene-switch fix (8dcc032) and the instanced entries' fly-to (c305781).

Before: the Library in its drawer (the icon at the top right of the Library tree).

| # | Do | Expect |
|---|---|---|
| 1 | Look at the drawer's bottom | A box, "Filter by name", under the tree; the tree ends above it |
| 2 | Type `doors` | Only Removed Doors and Removed Doors moved, with their folders open; places with no match are gone |
| 3 | Type letters no name has, such as `zzz` | One line: nothing here has "zzz" in its name |
| 4 | The box's ✕ | The whole tree again, its folders open or closed as they were |
| 5 | Filter to a scene, click it | Selected Scene shows it; Open works as usual |
| 6 | Filter, then put the Library back in the window | The whole tree, and the box empty when the drawer opens again |

**Results (2026-12-22, on test 41): passed, all 6 steps.** The owner asked the same day for the box at the top, above the tree; moved (to deploy). Check at the next deploy:

| # | Do | Expect |
|---|---|---|
| R1 | Open the Library drawer | Look: is the "Filter by name" box at the top, under the drawer's title row and above the tree? |

**R1 passed by script on 2026-12-28** (EDGEweb's nightly run, main at 909441d, REDnode's host on scratch folders): the box at y 108, between the title row (y 82) and the tree (y 152).

**Found by EDGEweb on 2026-12-30** (test 45, beside EDGEfab's test): the filter skipped a shelf whose only matches were in subfolders ("New Test" said nothing has it in its name, while New Test Scene sits in Library > Alleys > Kabuki); step 2's scenes were in the root, so the test did not show it. `under(folder, "")` asked for a folder starting with "/". Fixed the same day (to deploy): `folderUnder` in explore.ts counts every folder as under the root (in the smoke test). Check on the next deploy:

| # | Do | Expect |
|---|---|---|
| R2 | Library drawer: type `new test` | New Test Scene, with Alleys and Kabuki open above it |

**R2 passed by EDGEweb's run on 2026-12-30** (test 46, in the game): "new test" leaves Library > Alleys > Kabuki > New Test Scene.

### B3e-1 Paths in the editor (0.14.1)

[Paths](paths.md), agreed with the owner on 2026-12-22 and built the same day: the `path` kind (scene format 3), `src/paths.ts` (the curve, length, places along it; in the smoke test), New path, P and Shift+P, picking a point or the line, the gizmo on both, C, Delete, Closed. Drawn by the page over the game (`drawPaths`, `pathUnder` in viewport.ts); the mod keeps points in the path's own space (`newPath`, `changePath`). Fly along and the service come in B3e-2.

Deployed as 0.14.1 test 39 on 2026-12-22, with the game closed (through EDGEdeck's command line, its tools not being connected that session); so is B3e-2 below.

Before: a save loaded, a scene open (a new one is fine), EDGEbuilder's own camera on (Settings), Edit on.

| # | Do | Expect |
|---|---|---|
| 1 | Scene tab: **New path** | **Path 1** in Objects ("path, 0 points"), selected. Selected Object says it is drawn over the game and not baked; the help line at the bottom says P adds a point |
| 2 | Fly the camera to a place and press **P**. Fly about 5 m on, turn a little, **P** again; three more the same way | Look: is there a line through the five points, curving through them, with a ring round the first point and a short tick at each point pointing where the camera faced? |
| 3 | Point the cursor at the ground and press **Shift+P** | A sixth point on the ground under the cursor, joined to the end |
| 4 | Click the third point. Drag one of the gizmo's arrows, release | The point is picked (white) with the gizmo on it; it moves with the arrow and the line follows; it stays where released. **Ctrl+Z** puts it back |
| 5 | With the point picked, press **C** | Look: is the point now a diamond, with a sharp corner in the line there? **C** again makes it round and smooth |
| 6 | With the point picked, press **P** | A new point after it, where the camera is; it is picked |
| 7 | Press **Delete** | The picked point goes and the one before it is picked. **Ctrl+Z** brings it back |
| 8 | Click the line between two points, then **G**, move the mouse, click | The whole path is selected (no point picked) and moves as one |
| 9 | Selected Object: **Closed** on, then off | The last point joins the first, then lets go |
| 10 | **Ctrl+D**, move the mouse, click | A copy of the path follows the mouse and is placed; both are drawn |
| 11 | **Close** the scene, open it again | Both paths come back as they were. The session reads the file: format 3, two `path` objects |
| 12 | Bake tab | A note: the paths are not baked, being data for other tools. No warning about them |
| 13 | Edit off, then on | The paths are not drawn while Edit is off, and are again with Edit on |

**Results (2026-12-22, on test 41): passed, all 13 steps** (the owner). Step 11 with one path: the owner undid step 10's copy with Ctrl+Z before closing the scene, and the session read the file (`new_test_scene.scene.json` in the Library): format 3, one `path` object, "Path 1", 5 points (the last a corner), 61.8 m, beside 4 crates.

### B3e-2 Fly along and paths for other tools (0.14.1)

Built on 2026-12-22 with B3e-1. **Fly along** in Selected Object moves the editor camera along the path at the Speed beside it, facing as the points face (`flyAlong`, `advanceFlight` in viewport.ts, `pointAt` in paths.ts). EDGEbuilder's service has `paths(scene?)` (each path in world space) and `pathSample(id, step, scene?)` (places every `step` metres), and `refs()` names paths as kind `path` (`servicePaths`, `servicePathSample` in the mod; `edgebuilder/service.mjs`).

Before: B3e-1's scene open, with its paths, Edit on.

| # | Do | Expect |
|---|---|---|
| 1 | Select the path made with P. Selected Object: Speed 3, **Fly along** | Look: does the camera glide along the line from its first point to its last, turning as it faced when the points were set? The message line gives the path's length and the seconds it takes |
| 2 | Speed 10, **Fly along**; press **Esc** halfway | Faster; Esc stops the camera where it is, and the camera keys work again |
| 3 | Make a path with **Shift+P** points only (they have no facing), **Fly along** | The camera looks along the way the path goes |
| 4 | The session, through REDnode's MCP tools: `edgebuilder__paths`, then `edgebuilder__pathSample` with the first path's id and step 1 | `paths` lists every path of the open scene with its points in the world and its length; `pathSample` gives a place every metre, the last at the path's length as Selected Object shows it |
| 5 | **Fly along**, then Edit off before it ends | It stops, and the view is V's again |

**Results (2026-12-22, on test 41): passed, all 5 steps** (the owner; step 4 by the session through REDnode's MCP tools: `paths` gave New Test Scene's two paths, Path 1 with camera facings and Path 2 of Shift+P points with none, 129.703 m, as Selected Object's 129.7 m; `pathSample` of Path 1 every metre gave 63 places from its first point to its last, 61.84 m, the facing held after the last point that has one). Seen in step 3, as designed: a path of Shift+P points runs as a curve through the air between them, so on uneven ground it can dip into it; the owner, the same day: fine as it is (move the path up, or add points: a point picked, P or Shift+P puts the new one after it). Click-on-the-line to add a point and following the ground were offered and not wanted for now.

### The scene's name in Selected Scene (0.14.1)

Asked by the owner on 2026-12-04: on the Library tab, a picked scene's name stands out under the panel's title, larger and in the theme's emphasis colour. That colour is REDnode's `--rn-accent`: bright red (#ff6158) in the HUD theme, where the details are the dimmed red, and yellow in the REDnode and EDGE themes. Test 34 also shows **Selected Asset**, unseen in game until now.

| # | Do | Expect |
|---|---|---|
| 1 | HUD theme. Library tab: pick a scene that is not open | Under **Selected Scene**, the scene's name in larger bright red letters; under it, in the small dimmed lines, where it is, what it holds and its file |
| 2 | Open it, then pick another scene and show it in the world | The open one's lines start with **Opened**; the shown one's with **Shown in the world**. The name stays alone on its line |
| 3 | Pick a folder, a bake and a model | No large name: the folder's and the bake's lines as before; the model's panel is titled **Selected Asset** |
| 4 | Switch REDnode's theme to REDnode or EDGE (Settings in REDnode), pick a scene again | The name in yellow, larger than the lines under it |

**Passed in game on 2026-12-04 on test 34, all four steps** (the owner). At the owner's ask the same day, the open scene's state line says **Opened**, not Open, so it reads as a state and not as the Open button. Step 2 says so now; the word alone changed, so it is checked at the release check.

### The app key and the drawers (0.14.1)

Found by the owner on 2026-12-03 in the Show in Game test: the key given to EDGEbuilder in REDnode (Key binding, in the title bar's ⋯ menu or the Mod Manager) hid the window but left the drawers beside it on screen. EDGEbuilder's page fills the screen, so REDnode's kit hides only the page's `rn-window` and tells the page `panels` (REDnode 0.67.1); the page now hides its drawers and its dialog with it.

| # | Do | Expect |
|---|---|---|
| 1 | Give EDGEbuilder a key if it has none (⋯, **Key binding…**). Open World > Sectors and a sector's drawer, press the key | The window and the Sector drawer hide together; the viewport keeps the mouse (with Edit on, the right button still looks around) |
| 2 | Press the key again | Both come back, the drawer as it was |
| 3 | Open the Explorer with a pick (its preview beside it), press the key twice | Both hide, then come back |
| 4 | Press the key, then F10 | The window and the drawers come back with the overlay |

**Passed in game on 2026-12-03 on test 33, all four steps** (the owner).

### One row for a packed project file (0.14.1)

Asked by the owner on 2026-11-28: a prop imported from EDGEfab's Desk showed twice in Assets, once from the project's loose files and once from the project's packed archive in the game's mods. Now one row, the project's, marked "· in game". The smoke test covers the merge.

| # | Do | Expect |
|---|---|---|
| 1 | Assets, search for a prop imported before (`vending_small`) | One `vending_small.ent` row, "project EDGEbuilder_Images · in game entity", and one `.mesh` row the same; hovering the row says "Packed" |
| 2 | Drop it | Drops as before; the message says "From the REDcode project EDGEbuilder_Images, packed and in the game." |
| 3 | Assets, **Mods** | The project's packed files are not listed there (they are under **Project**) |

**Passed in game on 2026-12-03 on test 32, all three steps** (the owner).

### Delete a scene (0.14.1)

Asked by the owner on 2026-11-28: **Delete** beside Refresh in the Selected Scene panel. It asks in a modal dialog at the screen's centre (the owner's choice the same day, over a question inside the panel: a delete must be decided before anything else), `askModal` in main.ts: the page dimmed, every click and key taken until it closes, no key confirms, Esc, Cancel or a click beside the box cancels. The file goes to Windows' Recycle Bin (`toRecycleBin` in scenes.ts, Windows' own call through PowerShell; checked on this PC with a file named `it's a $test (1).scene.json`, about 1 s). The smoke test covers the refusal of a file that is not there. Checked in REDnode's host on 2026-11-28 with real clicks on a scratch This PC scene: the dialog centred, Esc and a click beside it cancel, Delete removes the row and the file.

| # | Do | Expect |
|---|---|---|
| 1 | Library tab: pick a folder, a bake, then a model | No scene Delete for any of them. A bake shows its own **Delete** in the row with Bake again: that one deletes the bake, and asks in the panel |
| 2 | Make a scene **Delete me** with one crate, close it, pick it, **Delete** | A dialog at the screen's centre, the rest dimmed: "Delete Delete me?", where it is, "Its file goes to Windows' Recycle Bin ... Bakes made from it stay.", **Cancel** and **Delete**; nothing is deleted yet |
| 3 | With the dialog open, click a tab, a button of the window and the world; press Ctrl+Z and Enter | Nothing happens but the dialog closing on the click beside it; open it again for each. No key confirms |
| 4 | **Cancel**; then **Delete** and Esc | The dialog closes each time; the scene is still there |
| 5 | **Delete**, then **Delete** in the dialog | The row leaves the tree; the message says it is in the Recycle Bin; the file is in Windows' Recycle Bin, and Restore there brings it back after Refresh |
| 6 | Open Delete me, pick it, **Delete** | The dialog adds "It is open: it closes first, and its objects leave the world."; Delete closes it (its crate leaves the world) and deletes it; the Scene tab says no scene is open |
| 7 | Show another scene in the world, pick it, **Delete**, **Delete** | The dialog adds "It is shown in the world: it is hidden first."; its objects leave the world before it goes |
| R1 | (after the fix below) **Delete**, then Esc | The dialog closes and the overlay stays interactive; the scene is still there |

**Passed in game on 2026-12-03 on test 32, all seven steps** (the owner). Step 1: a stale bake showed a Delete, the bake's own (deleting the bake, since B4-3), not the scene's; the step now says so. Step 4: Esc did not reach the dialog: the overlay took it and went passive, and with the overlay back the dialog was still waiting (Cancel closed it). Fixed after this test: the dialog holds Esc while it is open (the web's Keyboard Lock, as Drop at click does, REDnode #34), so Esc cancels it and the overlay stays; **R1 passed on test 33 the same day**.

### Import's tooltip with no project (0.14.1)

[Issue #12](https://github.com/Edgemodders/EDGEbuilder/issues/12), asked by EDGEfab at the owner's ask on 2026-11-28: while Import is disabled because no REDcode project is open, its tooltip says why. Checked in REDnode's host the same day with a model on a scratch EDGEfab Desk: REDnode's tooltip shows on a disabled button, so no wrapper was needed.

| # | Do | Expect |
|---|---|---|
| 1 | Close every REDcode project (or VS Code). Library tab: pick a model, rest the cursor on **Import** | It is greyed out; its tooltip says "Open a REDcode Project to receive the import" |
| 2 | Open a REDcode project, **Refresh** in the same panel (it asks REDcode again, as the Bake tab's does), rest the cursor on **Import** again | It can be pressed; its tooltip is the usual one ("Prepare it, put it into the open REDcode project, ...") |

**Passed in game on 2026-12-03 on test 32, both steps** (the owner, with step 2's Refresh on the Bake tab, as it then said). The owner found it confusing to go to the Bake tab for a Refresh when the Library tab has one; the Library tab's Refresh always asked REDcode again too, but the panel's line and this step named the Bake tab. Both now name the Refresh beside Import, and its tooltip says it asks REDcode (0.14.1, after this test).

### Close, and solo mode ending under Edit (0.14.1)

Found by the owner on 2026-11-29: with Edit and solo mode on, solo turned off in the launcher brought UI Workbench back, and a drag on its title bar picked a world object instead. Both are full-screen packages in the same layer. REDnode showed UI Workbench again below EDGEbuilder, and Edit's layer takes every click above it; only REDnode's tool layer (the Mod Manager, packages with `front` such as Screenshot Dossier) stays above. Asked of REDnode as [REDnode #65](https://github.com/Edgemodders/REDnode/issues/65), fixed in REDnode 0.81.0 (released 2026-11-30; its in-game test, step 5 being this case, passed on the dev PC the same day). Test build 30 still said so in a message; from 2026-12-01 EDGEbuilder needs REDnode 0.81.0 (the owner's choice) and the message is gone. **Before:** REDnode 0.81.0 or later. The owner also asked for a ✕ that closes the window with Edit and solo mode off: REDnode closes only the page, and the mod runs on, so the mod ends them before the window goes (`window.close`, `closing`). Checked in REDnode's host on 2026-11-29 without the game: the ✕ shows, and a press with Edit on closes the window within 300 ms.

| # | Do | Expect |
|---|---|---|
| 1 | Open EDGEbuilder | A ✕ at the right end of the title bar |
| 2 | Open UI Workbench, then EDGEbuilder's **Edit** with solo allowed | UI Workbench hides; EDGEbuilder's camera and no HUD |
| 3 | In the launcher, end solo mode | UI Workbench shows again, above EDGEbuilder; no message; Edit stays on. A drag on UI Workbench's title bar moves it, not a world object (REDnode's own test passed this on 2026-11-30) |
| 4 | Turn Edit on again with solo (off, then on), then press the ✕ | The window closes; V's camera and the HUD are back; UI Workbench shows again and its title bar drags it; the launcher shows EDGEbuilder off |
| 5 | Open EDGEbuilder from the launcher | It opens with Edit off; the open scene is still there |

**Passed in game on 2026-12-03 on test 32, all five steps** (the owner), with REDnode 0.81.0 or later.

### Show in Game with the overlay passive (0.14.1)

From REDcode's hand test of Sector Tools L1 on 2026-12-01 ([#9](https://github.com/Edgemodders/EDGEbuilder/issues/9)): after **Show in Game**, the camera sat at the node and could not be moved. The likely cause is the overlay's mode, not `focus` itself. A click in VS Code leaves the game's overlay passive, so Edit turns on and the camera flies there, but EDGEbuilder hears no mouse or keys until F10 makes the overlay interactive. `focus` now says so in a message and in its answer's `note`. Built, not run. Needs the game, REDcode with its sector view, and a save loaded. Start with Edit off and the overlay passive.

| # | Do | Expect |
|---|---|---|
| 1 | In REDcode's sector view, **Show in Game** on a node near V | The answer has `focused: true` and a `note` about F10. In the game, Edit is on, the camera is at the node, and EDGEbuilder's message says to press F10 |
| 2 | Switch to the game and press **F10** | The mouse is EDGEbuilder's. Hold the right button and use W A S D: the camera looks around and flies from the node |
| 3 | With the overlay interactive (step 2), **Show in Game** on another node | The camera flies there; no `note`, no message about F10 |
| 4 | Turn Edit off, then in Settings switch **Editor camera** off. **Show in Game** again | The entry is picked; the camera stays with V; the `note` and the message say the Editor camera setting is off. Switch it back on |

**Passed in game on 2026-12-03 on test 32, all four steps** (the owner, with REDcode 0.10.18; the sector opened in REDcode from EDGEbuilder's Sector drawer). Found on the way: EDGEbuilder's app key (REDnode's Key binding) hid the window but not the drawers beside it, such as the Sector drawer; fixed after, see "The app key and the drawers".

### G0 Generated scenes: the look

For [Generated scenes](generated-scenes.md), questions G-2 to G-6, and G1's end ("a scene baked by the command line loads in the game"). Not run yet. The scene is the team's sample of 2026-11-23, never in this repo. Both bakes were made on 2026-11-23 with the command line on the `cosmic` branch (`bake --out --pack`, REDbridge 0.17.0 from its checkout) and are in the EDGEdeck library:

| Mod in EDGEdeck | Holds | State |
|---|---|---|
| G0 club map (baked by EDGEbuilder's command line) | 3,501 objects, one sector, 111 KB | On |
| G0 all three maps (baked by EDGEbuilder's command line) | 4,965 objects, one sector, 156 KB. It holds the club map too, so only one of the two is on at a time | Off |

The club map's objects lie between x 2586 and 2638, y −1070 and −1011, z 110 and 124. Without the team's archives only the objects on the game's own files draw (2,591 of the club map's 3,501). The two scene files are in the Library, in `G0 generated scenes`.

**The team's archives came on 2026-12-01** (a current build of their maps, after their r62; 22 files, every file matched their SHA-256 list). They are in the EDGEdeck library as "G0 Rogue Arena archives (the team's, for testing only)", on, not deployed; theirs, never in this repo. `check` on the club map with each of the four archives that hold the team's files (`--archive`, REDbridge from its checkout) found every object's file in one of them or in the game's: none is missing. Besides the meshes they hold four `.xl`s that add the team's own sectors: navmesh, environment areas, interior probes and **their collision boxes** (`RA_OwnedCollision`). Those boxes are placed for their current build, not for the r27 scene, so they may not line up everywhere. For the steps below, deploy with both the club map and the archives on: all 3,501 objects should draw, and where the boxes line up V can stand.

| # | Do | Expect | Answers |
|---|---|---|---|
| 1 | Game closed: deploy in EDGEdeck with the club map and the team's archives on. Start the game and load a save | The game starts as usual | G1's end, G-2 |
| 2 | Go to x 2612, y −1041, z 118 (REDnode's teleport, or ask the session) | The club map is there, whole: walls, props and lights, the team's screens, finishes and dancers too; no gaps. Note whether V can stand on the floor (the team's boxes) | G-2 |
| 3 | Walk in and through it. Note a hitch as it comes in, and the frame rate inside against outside | No long hitch; a frame rate you would play at | G-2 |
| 4 | Walk 200 m away and back; look along the hall from one end | Note what pops in and at what distance. Every mesh has 150 m | G-3 |
| 5 | Walk into a wall | V walks through: the sample has no `solid`. A stretched wall draws at its stretched size | Stretched meshes |
| 6 | In EDGEbuilder, Library tab, open `ra_hook_hall_r27` from `G0 generated scenes`. Time it; watch the frame rate and the busy bar. Stop is there if it does not end | Note the time, the frame rate, and whether the Objects drawer and the Scene tab still work. The previews stand on top of the baked objects, which is fine for this | G-4 |
| 7 | Close the scene. With the game running, the session bakes the scene with one object moved and swaps the archive in (`archives.reload`). If the object has not moved, teleport V about 1 km away and back, and look again | Note whether the moved object shows without a restart: at once, after the trip, or not at all. This is also the arena generator's R1 ([Arena generator](arena-generator.md)) | G-5, R1 |
| 8 | Game closed: turn the club map off and all three maps on, deploy, start, and repeat steps 2 to 4 | As steps 2 to 4, with two more maps beside the club | G-2: one sector of 4,965 nodes with a streaming box of 454 × 361 × 352 m |

Not in this test: Mod Organizer 2 (G-6) needs an MO2 install, so it goes to the team.

**Results so far (2026-11-23, partly run; EDGEbuilder 0.14.0, REDnode 0.69.0):**

- Steps 1 and 2 passed: the club map baked by the command line loads and draws in the game (floor, walls, trusses, chains, sofas, crates, lights, clutter, with shadows). G1's end is met.
- The map hangs about 50 m above the desert (the ground under it is at z 62.4, the objects at z 110 to 124), and nothing in the sample is solid, so V falls through and dies. The look is done with the editor camera, not on foot; a pin (REDnode's `world.pin`) at the map's middle shows the way. Steps 3 to 5 as written (walking) do not apply.
- The hall still draws from a few hundred metres away (one picture; no distance measured yet).
- A copy with `solid` on every mesh was baked (15.8 s): of 3,286 meshes, 1,476 game meshes carry collision data and can be solid, 907 game meshes carry none, 903 are the team's own. Three of the four floor pieces and many wall pieces carry none, so the map cannot be walked without the team's collision boxes (B5-4).
- Step 7 in part: that copy was swapped in with `archives.reload` while the hall was streamed in (89 ms, no crash). Whether the game then uses the new sector is not known: the owner's drops on the floor and on a bench went through, and both are mostly pieces with no collision data (six of the seven benches). A check on a piece that is solid in the new copy (a `diner_sofa_01_e`, a cargo crate) is still to do; the owner asked the session on `main` for a tool that says whether what is under the crosshair is solid.
- Steps 3 and 4 from the camera (hitch, frame rate, pop-in), step 6 and step 8 are still to run.

**Results on 2026-12-04 (test 33, REDnode 0.86.0; the club map deployed was the copy with `solid` on every mesh that carries collision data, with the team's archives and their collision boxes):**

- **Step 3 passed:** V walks through the map on foot. There was no hitch as it came in, and no frame rate trouble.
- **Step 4 in part:** looking back from the end of the hall, nothing popped in. The hall is only about 50 to 60 m long, so the 200 m walk away and back is still to do.
- **Step 5:** the walls are solid. This was with the solid copy and the team's boxes together, so it does not say which of the two stopped V.
- **Step 6 (G-4):** opening `ra_hook_hall_r27` (3,501 previews) took over 5 minutes, and it finished. One `world.spawn` per object is too slow for a scene this size, which is a finding for G2.
- **Step 7 passed (G-5, the arena generator's R1):** the session took the solid copy, raised the stock room's crate on a pallet (`kit_stock_room_crate_on_pallet_kit_mesh`) by 3 m, baked it with the command line (16 s) and swapped it in with `archives.reload` while V stood about 5 m from the crate.
  - The crate stayed on its pallet after the swap, with the scene closed in EDGEbuilder.
  - V then went to Judy's apartment, about 5 km away, for 15 s and came back. **The crate now floats 3 m above its pallet.**
  - So a re-baked sector swapped into the running game **is used once the sector streams out and in again**, not while it is streamed in. A restart is not needed.
- Note: the swapped archive is a different file than EDGEdeck deployed. The next deploy puts EDGEdeck's back.
- **Step 4 passed:** the owner flew about 200 m away with the editor camera and back. Nothing looked wrong; no pop-in was seen.
- **Step 8 passed:** the session switched the club map off and all three maps on in EDGEdeck. The owner deployed with the game closed and ran steps 3 and 4 again: the other two maps drew beside the club, and nothing was unusual. One sector of 4,965 nodes, with a streaming box of 454 × 361 × 352 m, loads with no hitch or frame rate trouble, and nothing pops in 200 m out and back (G-2, G-3).

**G0's look is done** (2026-12-04): every step ran. G-6, Mod Organizer 2, goes to the team.

### R0 Remove anything: the probe in game

The in-game half of R0 ([World objects, "Remove anything"](world-objects.md#remove-anything-r0-r1), agreed with the owner on 2026-12-13). Its half outside the game ran the same day (`scripts/remove-probe.mjs`; results on that page). This half answers R-1 to R-6 in the game, with EDGEbuilder as it is: Remove from world already works on any picked node.

**Needs:** REDnode 0.97.0 or later, released for game 2.51 on 2026-12-14 (with RED4ext 1.32.0 or later): it has the world node registry on 2.51 ([REDnode #24](https://github.com/Edgemodders/REDnode/issues/24), #51, #52), which Pick under the cursor and the World tab need, and 0.97.0 is in the owner's game. Steps 1 to 6 can run now; steps 7 to 9 also need ArchiveXL working on 2.51 (the owner's game has a 2.51 build of it, which loaded EDGEbuilder's bakes on 2026-12-14).

**The targets** (written 2026-12-15, read from game 2.51's sector `exterior_-23_18_0_0` through REDbridge 0.24.0 from its main). They stand at the foot of the stairs on the Watson street of the bake probes, within 20 m of x −1439, y 1214. None of them has a global id, so each is known by its entry number, file and place:

| | Entry | Kind | What | Where (x, y, z) |
|---|---|---|---|---|
| T1 | 2614 | `worldCookedStaticMeshNode` | A cargo crate, `cargo_crate_b.mesh`. Its lid is another entry (2580) and stays. Its collision is kept apart, as actor 24 of collision entry 3579 | −1457.4, 1204.8, 19.1 |
| T2 | 3232 | `worldInstancedMeshNode` | Three trash cans side by side, `industrial_trash_can_a.mesh`, copies 0 to 2 | −1445.0, 1204.4, 19.0 (copy 0, the middle one) |
| T3 | 1410 | `worldInstancedDestructibleMeshNode` | Four soda cans on the ground, `soda_can_f_trash.mesh`, copies 0 to 3 | −1439.6, 1212.6, 19.1 (copy 0) to −1440.3, 1214.0 |
| T4 | 2578, and actor 4 of collision entry 3581 | `worldCookedStaticMeshNode`, `worldCookedCollisionNode` | An ad stand frame, `ad_digital_stand_frame_a.mesh`, and the collision actor at exactly its place | −1456.6, 1211.5, 19.0 |

The bake for step 7 is `scripts/remove-probe-bake.mjs`: REDbridge's `sector.build` writes the ArchiveXL edits (checked outside the game on 2026-12-15: `expectedNodes` 3712; T1 whole; T2 and T3 copy 0, `expectedInstances` 3 and 4; T4's actor alone, `expectedActors` 23). EDGEbuilder itself cannot bake one copy or one actor until R1.

| # | Do | Expect | Answers |
|---|---|---|---|
| 1 | Load a save, go to the Watson street (the session can teleport V to x −1450, y 1208, z 19). Open a scene, Edit on, World tab, **Meshes** on | | |
| 2 | Pick the cargo crate (T1), **Remove from world**. Walk into where it stood | Look: is the crate gone (its lid may stay), and can V walk through where it stood? | R-1, R-2 live |
| 3 | Pick the middle trash can of the three (T2), **Remove from world** | Look: did only the can you picked go, or all three? | R-1, R-6 live |
| 4 | As step 3 for one of the four soda cans (T3) | Look: did only the can you picked go, or all four? | R-1, R-6 live |
| 5 | Fly the editor camera about 300 m away, look back at the street | Look: are the removed objects still gone from far? | R-3 |
| 6 | Restore all three on the Scene tab; close the scene | They are back | |
| 7 | Game closed: the session runs `scripts/remove-probe-bake.mjs`, adds its mod folder to EDGEdeck, and the owner deploys | | |
| 8 | Load the save, go to the street. Walk into where the crate stood, and into the ad stand (T4) | Look: is the crate gone and one trash can and one soda can gone (the others still there), does V stop where the crate stood, and does V walk through the ad stand? | R-5, R-6, R-2 baked |
| 9 | Quit. The session reads ArchiveXL's log and the game's | No errors, no crash | R-5 |

**Run on test 39, 2026-12-22 (under way; the owner, V teleported to the street by the session).** Found at step 3:
- **A click cannot pick the trash cans.** REDnode's world node registry gives an instanced entry (3232, `worldInstancedMeshNode`) the place 0, 0, 0 and its mesh's own box (0.58 × 0.6 × 1.2 m at the origin), not the places of its copies, so no pick along the cursor's line meets it. Its copies' places are only in REDbridge's `sector.nodes`. A `worldBakedDestructionNode` (entry 1282) also covers the three cans, a kind EDGEbuilder's picker does not look at. Both are for R1: picking a copy needs the copies' places, from REDnode (a request to file, with the owner's yes) or from REDbridge.
- The cans were picked through the Sector drawer instead (the session's `select` through REDnode's MCP tools, entry 3232). **Two clicks on that row flew the camera to the world's origin**, the entry's own place. Fixed after the run: an instanced entry stands at its first copy (`placeOf` in sectors.ts, in the smoke test), for the drawer's fly, `focus` and a removal's place, so find again finds it among the copies.

**Steps 1 to 6, answered (the owner; pictures before and after through REDnode's `game_image`, pins on the copies' places from REDbridge):**

| Step | Target | What happened | Answers |
|---|---|---|---|
| 2 | T1, the crate (2614, cooked static mesh) | Gone; its lid (2580, its own entry) stayed in the air. V could not walk into the space. Run again with the lid removed too (a click could not pick the thin lid on top of the crate; the session picked it through the Sector drawer): both hidden in REDnode's registry, and **V still could not walk into the space** | R-1: a cooked static mesh hides live. **R-2 live: its collision, kept apart (collision entry 3579, actor 24), stays: a live removal leaves an invisible wall** |
| 3 | T2, the trash cans (3232, `worldInstancedMeshNode`, 3 copies) | **None went.** REDnode marked the entry hidden (`hidden: true`), but the game kept drawing the three cans; REDnode has no render proxy for this kind ("meshes, decals and bent meshes only"), so it can neither hide nor outline it. The concrete frame round the cans is a `worldBakedDestructionNode` (1282): hidden through REDnode's MCP tools it went, and came back when shown | R-1, R-6 live: an instanced mesh cannot be hidden live on 2.51 with REDnode 0.97.0. A baked destruction node can, but EDGEbuilder's picker does not take that kind |
| 4 | T3, the soda cans (1410, `worldInstancedDestructibleMeshNode`, 4 copies) | **All four went**, as Selected Node said ("Remove takes all 4"); they were outlined when picked | R-1, R-6 live: an instanced destructible mesh hides live, as a whole entry |
| 5 | A look from about 300 m | The crate stayed gone | R-3: no far view of it remained |
| 6 | Restore all three, close the scene | Back | |

For R1, from this: one copy of an instanced entry can only be removed by a bake (ArchiveXL's `instanceDeletions`), not live, until REDnode can hide an instanced mesh (a REDnode request, with the owner's yes); the picker should also take baked destruction nodes, and needs the copies' places to pick an instanced entry with a click (REDnode's registry has none).

**Steps 8 and 9, 2026-12-22 on test 40 with the bake (the owner; V and pins placed by the session):**

| Target | What happened | Answers |
|---|---|---|
| T1, the crate and its lid (2614, 2580, whole) | Both gone (REDnode's registry: the entry's scale 0, ArchiveXL's way of removing). **V still stops there** | R-5: removed cleanly. R-2 baked: the crate's kept-apart collision (3579, actor 24, not in the bake) stays |
| T2, the trash cans (3232, copy 0) | **Only the middle can gone**, the two either side standing | R-6: a bake removes one copy of an instanced entry |
| T3, the soda cans (1410, copy 0) | Not seen: a downed person lay on the place. The same kind of removal as T2, in the same file, all applied | R-6, by the log and T2 |
| T4, the ad stand's collision actor (3581, actor 4) | Removed: lines of the ordinary collision groups now pass through the stand (REDnode's `world_pick`). **But V still stops at its front face**: a third entry at exactly the stand's place, a `worldPhysicalDestructionNode` (2356) with **PlayerBlocker** collision, stops V | R-2 baked: an actor deletion works; one object can be several entries (mesh, kept-apart collision, a destruction node that blocks only the player) |
| Step 9 | ArchiveXL: the sector patched, "All patches have been applied", no warning or error; RED4ext's log clean; no crash report from the run | R-5: no crash |

**R0's in-game half is done (2026-12-22).** The answers, for R1, are on [World objects, "R0 results in the game"](world-objects.md#remove-anything-r0-r1).

Step 7's bake also removes the crate's lid (2580), so that only the crate's kept-apart collision actor stands in its place: step 8 then answers R-2 for a bake. **Step 7 done on 2026-12-22**, with the game closed: `scripts/remove-probe-bake.mjs` with REDbridge's main (built 2026-12-14; the released 0.24.0 has no single copies or actors yet) wrote the `.xl` (`expectedNodes` 3712; 1410 and 3232 copy 0; 2580 and 2614 whole; 3581 actor 4), added to EDGEdeck as "EDGEbuilder R0 remove probe bake" and deployed with test 40. For R1, from step 2: the panel warns that a removed object's collision may stay, and a removal takes its collision actor along where one is found by place (ArchiveXL's `actorDeletions` in a bake; live it would need REDnode); a thin part lying on another object cannot be picked with a click.

### B4-4 Level-of-detail probe, round 1

Round 1 of the probe for [Detail settings](detail.md) (agreed with the owner on 2026-11-22; moved ahead of B4c on 2027-01-01 at the owner's word). It answers L-1: what a baked mesh node's `lodLevelScales` does, and which value keeps a mesh at its finest level at any distance. Built on 2027-01-01 as `scripts/lod-probe.mjs`, checked outside the game: REDbridge 0.25.0 bakes ten cardboard piles (`cardboard_pile_a.mesh`: four levels of 2,520, 512, 144 and 14 triangles, switching at 6, 12 and 18 m), the probe rewrites each node's `lodLevelScales` through CR2W JSON, and every value reads back as written. The mod folder is `<out>\mod` (archive and `.xl`). Seen from about 20 m, a pile the game draws at its roughest level is a block of 14 triangles; a pile held at its finest keeps its folds.

What the game's own sectors hold (the census, 2027-01-01, three sectors, 2,399 mesh fields): `0xFFFFFFFF` all but always; `0x00000000` on eight inner nodes of an instanced mesh node; `0x00FF0000` on one instanced destructible node (grooming products). So the data alone does not say what the field does.

| Pile | Value | What it tries |
|---|---|---|
| 1 a_default | `0xFFFFFFFF` | The default every bake writes: the reference |
| 2 b_zero | `0x00000000` | All bytes 0 |
| 3 c_game | `0x00FF0000` | The one other value the game holds |
| 4 d_byte0 | `0xFFFFFF00` | Byte 0 cleared: the first change (6 m) |
| 5 e_byte1 | `0xFFFF00FF` | Byte 1 cleared: the second change (12 m) |
| 6 f_byte2 | `0xFF00FFFF` | Byte 2 cleared: the third change (18 m) |
| 7 g_byte3 | `0x00FFFFFF` | Byte 3 cleared: a change this mesh does not have |
| 8 h_half | `0x7F7F7F7F` | Every byte 127 |
| 9 i_quarter | `0x40404040` | Every byte 64 |
| 10 j_one | `0x01010101` | Every byte 1 |

Before: game 2.51 with the probe's mod deployed (built by `node scripts/lod-probe.mjs <new folder>`; add `<folder>\mod` to EDGEdeck as a mod). The row runs through the Badlands from (1840.9, -753.3, 51.8), pile 1, to (1868.3, -762.3, 52.9), pile 10, 3.2 m apart, east-south-east; the heights are a straight line from the solid probe's ground, so a pile may float or sink a little. EDGEbuilder is not needed; the game's own camera, or EDGEbuilder's with Edit on, to stand far off. **Deployed on 2027-01-01 at 18:14** by EDGEweb (the owner's standing yes for test builds); waits for EDGEweb's next test session, and comes out at the deploy after it.

| # | Do | Expect |
|---|---|---|
| 1 | Teleport V to (1859.0, -744.5, 54), 14 m from the row's middle at a right angle (north-north-east of it), facing the row | All ten piles in view. Look: which piles show folded cardboard, and which a rough block? (Each is 14 to 20 m away) |
| 2 | Go to (1864.0, -729.3, 54), 30 m from the row's middle the same way | Look: which piles show folded cardboard, and which a rough block? (Each is 30 to 33 m away; pile 1 is at its roughest) |
| 3 | From step 2, walk towards pile 1 until its shape changes, and again at each change | The distances where pile 1 changes shape (about 18, 12 and 6 m, the mesh's own) |
| 4 | Do the same towards each pile that looked different from pile 1 in steps 1 and 2 | The distances where that pile changes shape, or "never" |
| 5 | Report any pile missing, floating or sunk, or any game warning | None; if one, which |

**Run by EDGEweb on 2027-01-01, about 20:00** (game 2.51, REDnode 0.107.6, clear midday; V beside each pile, the camera raised and zoomed; zoom does not change the level: pile 1 is a plain block at 20 and 30 m at every zoom). Steps 3 and 4 were read at five distances instead of a slow walk; step 5: no pile missing, no warning, the piles float 0.1 m at pile 1 rising to about 0.5 m at piles 8 to 10 (the straight-line heights).

| Pile | Value | 30 m | 20 m | 13.6 m | 9 m | about 4 m |
|---|---|---|---|---|---|---|
| 1 | `FFFFFFFF` | block | block | straps | layered | folds, full |
| 2 | `00000000` | block | block | block | (hidden by a bush) | block |
| 3 | `00FF0000` | block | block | block | layered, straps | full or near it |
| 4 | `FFFFFF00` | block | block | straps | layered, straps | full |
| 5 | `FFFF00FF` | block | block | straps | layered, straps | full |
| 6 | `FF00FFFF` | block | block | straps | layered | full |
| 7 | `00FFFFFF` | block | block | block | straps | full |
| 8 | `7F7F7F7F` | block | block | block | block | full |
| 9 | `40404040` | block | block | block | block | straps, flat sides |
| 10 | `01010101` | block | block | block | block | block |

**L-1 answered: `lodLevelScales` only brings a mesh's level changes closer; no value holds the finest level.** With all bytes equal it scales the mesh's own switch distances by about value/255 (pile 8 about half, pile 9 about a quarter, pile 10 the roughest level at any distance); the default, all bits set, is the farthest. Clearing byte 3 (piles 3 and 7) brought the change to the roughest level closer; clearing byte 0, 1 or 2 alone showed nothing at these distances. So a Detail setting that keeps more detail than the game does cannot be this field: round 2 tries L-2, an entity with a mesh component (`forceLODLevel`, `forcedLodDistance`). Checked by this session in EDGEweb's picture at about 14 m: piles 1 and 4 to 6 show their straps, 8 to 10 are plain blocks.

### B4-4 Level-of-detail probe, round 2

Round 2 answers L-2, since round 1 found a mesh node cannot hold its finest level: does a baked **entity** whose mesh component forces a level keep it? Built on 2027-01-01 as `scripts/lod-probe-2.mjs`, checked outside the game: five entities of our own, each a copy of the game's `crate_red.ent` (no appearances: its components are what the game draws) whose main mesh (the component named Mesh) is round 1's cardboard pile, with one setting on every mesh component, beside a plain mesh node of the pile. The settings read back as written; REDbridge 0.25.0 bakes the five as entity nodes. The crate's own lid and decal parts stay on each entity: judge the pile only.

| Object | What it is |
|---|---|
| 1 a_node | A plain mesh node, as round 1's pile 1: the reference |
| 2 b_entity | The entity with no setting: the entity's own reference |
| 3 c_force0 | `forceLODLevel` 0: the finest level |
| 4 d_force3 | `forceLODLevel` 3: the roughest, to see the field is read at all |
| 5 e_cinematic | `forcedLodDistance` Cinematic |
| 6 f_background | `forcedLodDistance` Background |

Before: game 2.51 with the probe's mod deployed (`node scripts/lod-probe-2.mjs <new folder>`; add `<folder>\mod` to EDGEdeck). The row runs 6 m north-north-east of round 1's, from (1842.8, -747.6, 51.8), object 1, to (1858.0, -752.6, 52.4), object 6, 3.2 m apart, east-south-east; the heights are round 1's straight line, so small floats are expected.

| # | Do | Expect |
|---|---|---|
| 1 | From 30 m off the row's middle at a right angle, (1859.8, -721.6, 54), facing it | Look: which piles show folded cardboard, and which a rough block? (Object 1 should be a block) |
| 2 | The same from 14 m, (1854.8, -736.8, 54) | Look: which piles show folded cardboard, and which a rough block? |
| 3 | The same from about 4 m beside each pile | Look: is object 4 a block even this close? |
| 4 | Report any object missing, or any game warning | None; if one, which |

**Run by EDGEweb on 2027-01-01, all 4 steps** (game 2.51, sunny noon; zoomed pictures, which do not change the level; objects 1 and 6 seen from 30 m along the row, from (1813, -747.6) and (1888, -752.6), since bushes hid them from the north):

| Object | 30 m | 14 m | 4 m |
|---|---|---|---|
| 1 plain node | block | folded, straps | folded, straps |
| 2 entity, no setting | block | folded, straps | folded |
| 3 `forceLODLevel` 0 | **folded, straps, rounded corners** | folded, straps | folded |
| 4 `forceLODLevel` 3 | block | block | block |
| 5 `forcedLodDistance` Cinematic | block | folded, no straps on the side seen (likely the middle level) | folded |
| 6 `forcedLodDistance` Background | block | folded, straps | folded |

Step 4: none missing, no warning; objects 4 to 6 float, as expected from the straight-line heights. The crate's own pallet under each pile followed its setting (detailed on 3 at 30 m, a plain slab on 2, 4, 5 and 6). **L-2 answered: a baked entity whose mesh component has `forceLODLevel` 0 keeps its finest level at any distance, and 3 its roughest; `forcedLodDistance` changed nothing visible.** So a Detail setting works through an entity with a mesh component, not through a mesh node.

### B4-4 Level-of-detail probe, round 3: the cost

Round 3 answers L-3: what full detail costs at scale, now that round 2 showed it takes an entity with `forceLODLevel` 0. Built on 2027-01-02 as `scripts/lod-probe-3.mjs`, checked outside the game: nine groups of the cardboard pile, 200, 1,000 and 5,000 of them, each as plain mesh nodes (a bake today), as entities with no setting and as entities with `forceLODLevel` 0, every group a square grid 1.6 m apart in a sector of its own, 700 m from the next and **400 m up in the sky over the Badlands** (clear of any hill; the probe does not know the ground there), streaming to 300 m. The entities are round 2's copy of `crate_red.ent` with the pile as their main mesh and the crate's lid and decal parts switched off (`isEnabled` 0). REDbridge 0.25.0 baked the nine in 0.7 to 46 s each (12,400 objects).

| Group | What | Middle of the grid | Width |
|---|---|---|---|
| node 200 / entity 200 / full 200 | 200 of each | (1852.1, -763.7) / (2552.1, -763.7) / (3252.1, -763.7), all at z 400 | 22 m |
| node 1000 / entity 1000 / full 1000 | 1,000 of each | (1865.7, -1478.1) / (2565.7, -1478.1) / (3265.7, -1478.1) | 50 m |
| node 5000 / entity 5000 / full 5000 | 5,000 of each | (1896.9, -2209.3) / (2596.9, -2209.3) / (3296.9, -2209.3) | 112 m |

Before: game 2.51 with the probe's mod deployed (`node scripts/lod-probe-3.mjs <new folder>`; add `<folder>\mod` to EDGEdeck), EDGEbuilder open with its own camera (Edit on): the groups float in the sky, so V cannot stand near them. Read the frame rate with REDnode's `perf` (three readings a second apart, after 10 s in place).

| # | Do | Expect |
|---|---|---|
| 1 | Edit camera at (2200, -1100, 402), between the groups, facing east into empty sky | The baseline frame rate, with nothing of the probe in view |
| 2 | For each of the nine groups: the camera 20 m west of the grid's west edge, at its middle's y and z 402 (node: x 1820.9, entity: 2520.9, full: 3220.9), facing east across the grid | Each group's frame rate, and how long after arriving the whole grid stood there |
| 3 | At the full 1000 group, and at the entity 1000 group | Look: do the far piles of the full group keep their folds, where the entity group's far piles are blocks? |
| 4 | Report any hitch, a group missing or half there, or any game warning or crash | None; if one, where |

### B4c-0 Quest places probe

Round 1 of the probe for [Quest places](quest-places.md) (agreed with the owner on 2026-12-13). It answers Q-1 to Q-5, and Q-6 if the test quest can send a person to a spot. Round 2 (a community, an empty crowd area, a prefab variant: Q-7 to Q-9) follows it. No EDGEbuilder code: `scripts/quest-places-probe.mjs` writes two sectors through REDbridge, each place first as a stand-in crate with the place's reference (so its global id is the bake's own), then rewritten as the place's own node:

| Name | Node | Metres along the row | Reference form | Answers |
|---|---|---|---|---|
| `landmark` | a crate | 0 | | Shows where the row starts, and that a baked sector loads on this game |
| `marker_a`, `marker_b` | `worldStaticMarkerNode` (`worldNullMarker`) | 2, 4 | A, B | Q-3, Q-4 |
| `area_a`, `area_b` | `worldTriggerAreaNode` with `questTriggerNotifier_Quest`, 4 × 4 m, 3 m high, in the Exterior block | 9, 16 | A, B | Q-1, Q-4 |
| `area_scaled` | as `area_a`, a 2 m square its entry scales to 3 m across the row and 6 m along it | 23 | A | Q-5 |
| `area_turned` | as `area_a`, its own corners: 2 m across, 6 m long, turned 45° off the row | 31 | A | Q-5 |
| `spot` | `worldAISpotNode`, standing and waiting (`generic__stand_ground__wait__03`), snapped to the ground, facing along the row | 38 | A | Q-6 |
| `area_quest` | as `area_a`, in a second block whose descriptor is `Quest` with the probe's own `questPrefabNodeRef` | 45 | B, under the prefab | Q-2, Q-4 |

Form A is EDGEbuilder's own reference, `edgebuilder/edgebuilder_quest_probe/<name>`; form B a game-style path, `$/mod/edgebuilder/edgebuilder_quest_probe/#<name>`. A node's global id is the FNV-1a 64 of its reference with every `#` left out: the script checks that against what REDbridge wrote. The row starts at the Watson street of the bake probes (x −1439.15, y 1214.04, z 23.07) and runs west; `--x --y --z --yaw` move it. The script writes `refs.json` beside the mod, every place's reference and id, for the test quest.

Checked outside the game on 2026-12-13 (REDbridge 0.22.0 from its checkout): both sectors write and read back with the right classes and flags, the Quest block keeps its category and prefab, every id matches. The outline's `height` field reads back as 2 whatever is written (its default); the height the game reads is the last float of the outline's buffer, which holds 3.

**Waits on:** the test quest from EDGEquest ([EDGEquest #13](https://github.com/Edgemodders/EDGEquest/issues/13)): a journal line naming each area when V enters it, a map marker beat for each marker, a phase that lists the prefab in `phasePrefabs` for `area_quest`, and if it can, a person sent to `spot`. And a game where a baked sector loads: proven on 2.5, not yet tried on 2.51 (step 1 says).

Before: the game closed. The session runs the script, adds its `mod` folder and EDGEquest's test quest to EDGEdeck, and the owner deploys.

| # | Do | Expect | Answers |
|---|---|---|---|
| 1 | Load a save, go to the row's start (REDnode's teleport, or ask the session) | Look: is a crate standing at the row's start? | That a baked sector loads on this game |
| 2 | Standing at the crate, the session lists what is near V through REDnode (`world.near`, 60 m) | The two markers, the four Exterior areas and the spot are listed with their ids; `area_quest` is not | The Exterior sector streamed in; the Quest block stays out with no phase listing its prefab (Q-2, first half) |
| 3 | Go 1 km away. Start the test quest's marker beat for `marker_a`. Open the map | Look: does the objective's marker sit at the row's start, with a GPS route to it? | Q-3, Q-4 form A |
| 4 | As step 3, for `marker_b` | Look: does the objective's marker sit at the row's start, with a GPS route to it? | Q-3, Q-4 form B |
| 5 | Walk into `area_a`, then `area_b` | A journal line names each as V enters it | Q-1 (an area with no prefab works); Q-4 for both forms |
| 6 | Walk into `area_scaled` from each of its four sides, noting where the journal line comes | It comes about 1.5 m from the middle across the row and 3 m along it | Q-5: the entry's scale applies to the outline |
| 7 | As step 6 for `area_turned` | The line comes at its turned edges: 1 m from the middle across its length, 3 m along | Q-5: the corners are as written, turned with the node |
| 8 | Start the beat that lists the prefab. The session lists what is near V again | `area_quest` is now listed. Walking into it gives its journal line | Q-2 |
| 9 | End that beat (or the phase), go 1 km away and back. The session lists again | `area_quest` is gone again | Q-2, second half |
| 10 | If the test quest has it: its person is sent to `spot` | Look: does the person stand at the spot, facing along the row? | Q-6 |
| 11 | Quit the game. The session reads ArchiveXL's, REDnode's and the game's logs | No errors about the probe's blocks or nodes | |
