---
title: Changelog
---

# Changelog

What changed in each EDGEbuilder release, newest first. The release workflow takes a release's notes from its section here (`tools/release/notes.mjs`). From the public preview on, the Nexus page's changelog gets the same section as plain lines.

With each change a player or modder would notice, add a line under **Unreleased** in the same commit, grouped **New**, **Changed**, **Fixed**, **Other**. Before a release, rename **Unreleased** to `## <version> (<date>)` (the version in `edgebuilder/rednode-app.json`) and start a new empty one. Under the heading, a `<!-- nexus ... -->` comment holds the Nexus page's changelog: one short plain line per change, each starting with New:, Changed:, Fixed:, Removed:, Other: or Needs:, at most 120 characters and 12 lines (`tools/release/notes.mjs` checks them). Sections without one give Nexus their bullets as plain lines.

## Unreleased

**Fixed**

- A new path's message ("fly the camera to each place and press P") no longer stays once points are added: each point added says how many the path has, and picking something else takes the message away.

## 0.14.3 (2027-01-01)

<!-- nexus
Fixed: A part that asks for a collision box (EDGEfab's buildings) shows as solid once baked, not "can't be solid"
Fixed: The Bake tab no longer sends meshes without collision data to a Solid switch they cannot use
Needs: REDnode 0.81.0 or later (on game 2.51, REDnode 0.97.0 or later); REDbridge 0.25.0 for collision boxes
-->

**Fixed**

- A mesh whose scene asks for a collision box of its size (`props.collision: "box"`, as EDGEfab's buildings do) no longer reads "No collision data, so this mesh can't be solid" on the Scene tab: it says it gets one box of its size at the bake, and the Bake tab says so too (and warns when REDbridge is older than 0.25.0, which makes no such box). Meshes with no collision data are no longer sent to a Solid switch the Scene tab greys for them.

## 0.14.2 (2026-12-31)

<!-- nexus
New: Remove takes along what belongs to an object: a lid, a bin's contents, things standing on it, its collision
New: Remove finds an object's collision in the game's coarser sectors too, so V can walk where it stood after a bake
New: One copy of a mesh the game places as several can be removed; it goes in the bake
New: The command line can list, add and drop a scene's removals, for REDcode's sector view
Fixed: A path's fields and gizmo show its points, not where the camera was when it was made
Fixed: Fewer log lines for objects the game cannot outline; a path's tooltip in the Objects drawer
Needs: REDnode 0.81.0 or later (on game 2.51, REDnode 0.97.0 or later); REDbridge 0.25.0 to bake single copies
-->

**New**

- Remove from world takes along what belongs to the picked object: Selected Node lists, ticked, the entries at its place (a lid on a crate, the sand and rubbish in a bin, a player blocker under an ad stand), the things standing on it (bottles on a lid), and the collision pieces kept apart for it, also those the game keeps in its coarser sectors. Untick any to leave it.
- The command line has `removals list`, `add` and `drop`: a scene's removals of the game's own objects, edited from outside the game by the same rules as Selected Node (for REDcode's sector view, https://github.com/Edgemodders/EDGEbuilder/issues/15). `bake` stops when its REDbridge is too old for one copy or collision pieces, and warns when the project replaces a sector the scene removes from.
- One copy of an instanced mesh can be removed: Selected Node's **Copies** row picks it, and another copy picked later joins the same removal. One copy and collision pieces go only in a bake (REDbridge 0.25.0 or later; an older one is refused, since it would remove the whole entry).

**Fixed**

- A path's X, Y and Z fields show its first point, and its gizmo stands at the middle of its points (it stood where the camera was when the path was made); a path with no point yet has no gizmo.
- A path's row in the Objects drawer no longer shows "undefined" in its tooltip.

## 0.14.1 (2026-12-30)

<!-- nexus
New: Paths: rows of camera points for EDGEdirector and other tools, with Fly along to try a camera move
New: A Decals switch: pick graffiti, posters and stains, and remove them live and in a bake
New: Selected Node: Add Pin for objects the game cannot outline, and Look At to face what is picked
New: The EDGE wiki inside the game: a book beside Edit and in each drawer
New: Open in REDcode: a sector from the Sector drawer or Selected Node opens in REDcode's 3D view
New: Delete a scene on the Library tab; a ✕ in the title bar closes EDGEbuilder; scene files have an id
New: Settings, Remember camera position; a filter box in the Library drawer
Changed: Selected Node says what a removal takes (several copies, far views) before you remove it
Fixed: On game 2.51, removals find their objects again after the game renumbered them
Fixed: On game 2.51, decals, bent walls and destruction nodes can be picked; roads no longer take wall clicks
Needs: REDnode 0.81.0 or later (on game 2.51, REDnode 0.97.0 or later)
-->

**New**

- A book button beside **Edit** opens the EDGE wiki's page on the tab you are on, and each drawer has a book for its own page. The page shows in a drawer at the left of the screen, so you stay in the game; **Open in browser** at its top shows it in your browser (https://github.com/Edgemodders/EDGEbuilder/issues/14).
- **Paths**: **New path** on the Scene tab makes a path, a row of points for a camera or another tool to follow (EDGEdirector first). With Edit on, fly the camera to each place and press **P** for a point there, facing as the camera faces; **Shift+P** puts one on the surface under the cursor. Each point is smooth (the path curves through it) or a corner (**C**), and a path can be closed. Paths are drawn over the game, with their points; click a point to move it or turn its facing with the gizmo, or the line to move the whole path. Paths are saved in the scene and never baked: they are data for other tools. See https://edgemodders.github.io/EDGEbuilder/paths.html
- **Fly along** in Selected Object moves EDGEbuilder's camera along a path at the speed you set, facing as its points face, so you can try a camera move before another tool uses it. Esc stops.
- EDGEbuilder's REDnode service has `paths` and `pathSample`: a scene's paths in the world, and places along one every few metres, for EDGEdirector and other packages (and assistants, as `edgebuilder__paths` and `edgebuilder__pathSample`).
- The Library drawer has a filter box at its top, above the tree: type part of a name and the tree shows only the scenes, bakes and models whose name has it, with the folders they are in opened.
- Settings, **Remember camera position** (off by default): when you turn Edit off, the view goes back to V as before; when you turn Edit on again, EDGEbuilder's camera goes back to where you left it.
- Selected Node has **Add Pin**: a pin at the picked object, seen from far off and through walls, for objects the game cannot outline (such as a row of trash cans placed as one). It becomes **Remove Pin**; one pin per object, and pins are not saved.
- The World tab has a **Decals** switch: with it on, a click picks graffiti, a poster, a stain or a road marking instead of the wall or ground it is painted on, and **Remove from world** takes it away, live and in a bake.
- **Pick under the cursor** takes destruction nodes too (the game's breakable pieces and some barriers that block the player), so they can be removed like any mesh, and the bent walls and railings game 2.51 places as cooked bent meshes.
- Selected Node has **Look At**: the camera stays where it is and turns to face the picked object.
- **Open in REDcode** (https://github.com/Edgemodders/EDGEbuilder/issues/11): the arrow at the top of the Sector drawer and the button in Selected Node open the sector in REDcode's 3D sector view in VS Code, with the picked entry picked. Shown when REDcode's REDnode package is in the game; needs REDcode 0.10.18 or later, and your OK once in REDnode's Mod Manager (EDGEbuilder, Calls, redcode.openSector). Pressed again before the OK, it says it is still waiting.
- Tools, a first probe (T0, https://edgemodders.github.io/EDGEbuilder/tools.html): a REDnode package can add a tool that opens in a drawer of EDGEbuilder's. Settings lists installed tools, and only when there is one; the Tools tab follows.
- A scene file has its own id (`id`, https://edgemodders.github.io/EDGEbuilder/scene.html), made the first time EDGEbuilder saves it and kept through a rename or a move; Save as makes a new one. Other tools (EDGEdirector's sets) find a scene by it, EDGEbuilder's service gives it (`scenes()`, `scene-changed`, and `refs()` takes it), and a Library bake finds a scene moved or renamed inside the Library. Older scene files stay valid and get their id at their next save.
- **Delete** for a scene, beside Refresh in the Library tab's Selected Scene panel. It asks first, in a dialog at the screen's centre that must be answered before anything else (Esc or a click beside it cancels), then sends the scene's file to Windows' Recycle Bin (where it can be put back). An open scene is closed first, one shown in the world hidden first; bakes made from it stay.
- A ✕ at the right of EDGEbuilder's title bar closes the window, and first turns Edit off: V's camera and HUD come back, and so do other packages' windows if solo mode hid them. Open it again from REDnode's launcher. The open scene stays in the world, as before when the launcher closed the window.

**Changed**

- Before you remove one of the game's own objects, **Selected Node** says what the removal takes and what it can't: how many copies of the mesh go with it when the game places several as one (three trash cans, for example), and that the game may still draw it from far off, since its far views are merged meshes of many objects. The Bake tab says both again before a bake. A cooked mesh no longer says it holds several meshes: it holds one.

- The Preview drawer says in the middle of an empty 3D picture why it is empty (people have no 3D preview yet), and while a model loads, a spinner turns there with what is being done.
- Picking a mesh in the world asks REDnode for one line over every floor group (https://github.com/Edgemodders/REDnode/issues/60), where it used to cast four more of its own when REDnode's line passed through a baked object: a pick costs fewer ray casts and picks the same thing.
- With no scene open, the Drop buttons (Drop where I look, Drop at click, the preview's Drop and Drop a copy) are greyed out, and their tooltip says to open a scene first: a drop goes into the open scene. Before, Drop at click showed the outline but a click dropped nothing.
- The key you give EDGEbuilder in REDnode (Key binding, in its title bar's menu or the Mod Manager) hides and shows the drawers beside the window too (Objects, Sector, Library, Explorer, Previews, the file picker, a tool's drawer and the preview), not only the window.
- Needs REDnode 0.81.0 or later (was 0.58.0); on game 2.51, REDnode 0.97.0 or later. With it, when solo mode ends while Edit is on, the windows solo mode hid come back above EDGEbuilder and take your clicks; before, a click on one went to the world (https://github.com/Edgemodders/REDnode/issues/65).
- A file from your REDcode project that its packed archive has put in the game (an Import, or REDcode's Pack and Play) is one row in Assets, "project <name> · in game", not two (the project's and the packed mod's). Its tooltip says whether it is packed yet.
- A model picked on the Library tab no longer repeats its name, place, kind, file and what Import does above the Import box: the tree row already shows them (its tooltip the file). Only "Open a REDcode project" shows, when none is open.
- With no REDcode project open, the Library tab's Import button says why it cannot be pressed in its tooltip: "Open a REDcode Project to receive the import" (https://github.com/Edgemodders/EDGEbuilder/issues/12). The line above it says to press the Refresh beside it once a project is open (it asks REDcode again, as the Bake tab's Refresh does), not the Bake tab's.
- The message above the tabs has a small ✕ at its top right that closes it until the next message.
- The window no longer keeps an empty line above the tabs before the first message, so the tabs sit right under the status pills at start.
- The Library tab's panel for what is picked is titled by what it is: **Selected Scene**, **Selected Bake**, **Selected Folder** or **Selected Asset** (a model or prop to import; it said Selected Scene for all). A bake's list of scenes has a heading, **Scenes in this bake**.
- In Selected Scene, the scene's name stands out above its details: larger, in the theme's emphasis colour (bright red in the HUD theme, yellow in the others). The line under it says **Opened** or **Shown in the world** when it is.
- REDcode's Show in Game, when the game's overlay is not taking the mouse: the camera still goes there, and EDGEbuilder now says to press F10 to look around and fly. REDcode shows the same note, from the answer's new `note` field. With the Editor camera setting off, the note says the camera stays with V (https://github.com/Edgemodders/EDGEbuilder/issues/9).

**Fixed**

- With **Decals** on, a click no longer picks a decal out of sight whose box the click only passed through (a road patch on the deck above a beam).
- With **Pick under the cursor**, a click on a wall no longer picks a road or another long bent piece whose box reaches over it; where the wall has no node of its own, the message line says there is nothing to pick there.
- The Bake tab no longer speaks of stand-in meshes for removed meshes and decals, which have none.
- A mesh picked from the Sector drawer (or from REDcode) no longer stays on "Collision data: reading..." in Selected Node; when its file cannot be read, it says so.
- An entry of a bake picked from the Sector drawer (or from REDcode) shows its sector by name in Selected Node, with what its record says, not the sector's hash and "may place several copies".
- The World tab could keep saying "Looking for the doors near V..." after the look had ended, with **Pick under the cursor** or **Show tooltip** on.
- A removal whose part of the world is not loaded no longer fills EDGEbuilder's log with an error line every 10 seconds while it waits; the log says once how many removals wait.
- The 3D preview of an object picked in the world (or of a scene object) could stay on "Reading the model from its file..." after the model was read, until something else changed in EDGEbuilder.
- With **Pick under the cursor** on, an object of the game's own picked and then unpicked (a right-click, or a click on the sky) could keep its outline while **Selected Node** said nothing was picked.
- A picked object from a bake (yours or another mod's) has its sector read from the mod that holds it, or from your REDcode project before it is packed. Its record was looked for in the game's own files only, so it came without its details, and the Sector drawer could not open its sector.
- Two clicks on an instanced mesh in the Sector drawer (several copies of one mesh placed as one entry, such as three trash cans) flew the camera to the world's middle, where the entry itself sits; it now flies to the entry's first copy.
- A scene opened right after a scene whose bake is in the game now removes its own objects from the world. It took the scene before's bake as its own and removed nothing until it was opened again.
- A scene that removes the game's own objects, made before a game update, removes the right ones after it. Game 2.51 renumbered the objects in each part of the world (V's door went from number 288 to 238), and EDGEbuilder hid an object by its number alone, so on 2.51 it hid whatever had that number now (for V's door, a piece of trash). Each removal is now checked first and found again by its id, or by its file and place, both live and when you bake. One that is not found any more is neither hidden nor baked, and the Scene tab marks it **not found**.

## 0.14.0 (2026-11-27)

<!-- nexus
New: Previews: search results as small 3D pictures that turn under the mouse, with details and Drop
New: The Explorer: the game's folders, each mod, the project and the game's people, with a 3D preview
New: Pick under the cursor: outline and pick any mesh the game placed, details, Drop a copy; a right tap unpicks
New: Show tooltip: name, size, Solid and distance of what is under the mouse, following the cursor
New: Solid and Collision data, Yes or No, for a picked object and in the tooltip
New: The Library and the Scene tab's objects can leave the window for a drawer; Collapse all in the Library
New: Import's file picker; Bring V; minimize on every Selected panel; an eye and Delete on Scene tab rows
New: A command line checks and bakes a scene with the game closed; JSON Schemas for the scene formats
Changed: Drop at click shows the object's own outline where a click would put it; a right-button tap cancels
Changed: The panels are named Selected Asset, Selected Object, Selected Scene and Selected Node
Changed: The About tab is a one-page quickstart; the Bake tab's top line is a headline
Fixed: F10 takes the green outline off selected objects while you play
-->

**New**

- Previews: the eye beside the Assets tab's result count opens the results as small 3D pictures in a drawer to the left: meshes, and entities drawn from their meshes (NPCs by name for now). The mouse on a picture turns it. A click opens its details beside the pictures: the model in 3D, its size, looks and a Drop button that starts Drop at click. Settings, **A picture's details before Drop** (on by default): off, a click on a picture starts Drop at click at once. Pictures are kept, so a result's picture shows at once the next time.
- The Explorer: the folder icon beside the search box opens the game's folders, each mod, the open REDcode project and the game's people in a wide drawer to the left, folder by folder with how many objects each holds; typing filters within the folder clicked last. A pick opens a Preview drawer beside it: the object in 3D (drag to turn it, the wheel to come nearer), its size, whether it can be solid, its appearances and more, and a Drop button that starts Drop at click.
- The Preview switch beside the result count: on, a click on a search result also shows it in the Preview drawer to the left (the Explorer's: 3D on top, what is known below, Drop). EDGEbuilder remembers the switch.
- Pick under the cursor, a switch in the World tab's Selected Node panel: with Edit on, what a click would pick is outlined as the mouse moves, and a click picks any mesh the game placed (or a door). Its details open in a drawer at the left edge of the screen, so the middle stays clear: the model in 3D, its kind, path, look, size, place, node and sector, and whether it is solid where you clicked (the game's physics stopped the click on it, or went through). **Drop a copy** puts a copy of it in the open scene with Drop at click. **Show tooltip**, beside it: as the mouse moves over the world with Edit on, what is under it gets a tooltip that follows the cursor, hanging just off its tip (up and to the left, or to the right or below near an edge or an open drawer): its name, kind, rough size, whether it is solid there and how far it is from the camera. It works with Pick under the cursor on or off (the kind switches decide what it describes when off). While a click in the world is being looked up, a disc turns at the top centre of the screen, as the game's save spinner does, with "Picking...".
- Selected Node and the tooltip say **Solid: Yes** or **No** in plain words, and for a mesh **Collision data: Yes** or **No**: whether its file carries collision data, so you can tell an object that is not solid but whose copy can be made solid from one that needs a collision box.
- Pick under the cursor also picks meshes placed as instanced destructibles: a bake's solid objects and many of the game's own props. Before, a click on a baked solid object picked what was behind it.
- Drop at click, Drop to floor and the outline under the cursor land on a bake's solid objects. They fell through them, to whatever was below: a bake's solid objects are in the game's Dynamic collision group, which EDGEbuilder did not ask. A pick under the cursor also sees them as solid.
- With Edit on, a quick tap of the right button unpicks the world object picked (the World tab, Pick under the cursor or a sector's entry) and closes its drawer. Holding the right button still looks around.
- A click on nothing in the world closes the picked object's drawer where it stands, at the screen's left; it no longer jumps beside the window as it fades.
- The Library can leave the window: the icon at the top right of the Library tree puts it in a drawer to the left, with more room. A Library button opens the drawer again, the same icon brings the Library back, and a pick in the drawer shows the Library tab's Selected Scene panel. EDGEbuilder remembers the choice. The drawer's two arrows make it wider (in steps, up to 840 px) or narrower again, also remembered.
- The Objects drawer: an eye on each object's row shows it in the Preview drawer beside it, with the object as it is now: its size at its scale, its look, Solid, Seen from and place. **Drop a copy** there starts Drop at click with a copy that keeps the original's look, scale, Solid and Seen from (a person's settings too).
- The Explorer's two arrows make it wider (in steps, up to 840 px) or narrower again, remembered; its Preview drawer moves with it.
- With the Explorer open, a search result shown in the Preview drawer is also found in the Explorer: its folders open down to it, its row is picked and scrolled to, and the Explorer's filter then looks in its folder.
- Import: the folder button beside the path box on the Library tab opens a wide drawer to find a GLB on your disk: the Library, the project's `source\raw`, EDGEfab's Desk, Desktop, Documents, Downloads and every drive on the left; the folder's folders, GLB files (with size and date) and Desk props on the right, with Up, a typed path and a filter. **Use this file** or a double-click puts it in the box and picks it for Import. The last folder is remembered.
- The Scene tab's object list has an **Objects** title and, at its right, the out-of-window icon: the list moves into the Objects drawer to the left (on the open scene), with an Objects button in its place. The drawer's own icon, or the tab's, brings it back. EDGEbuilder remembers the choice.
- The Scene tab's list: two quick clicks on an object's row fly the camera to it and select it, as in the Objects drawer.
- Every Selected panel (Selected Asset, Selected Object, Selected Scene and Selected Node) has a minimize button beside its pin: minimized, only its title row shows, at the bottom of the tab, and the list above it grows into the room. Remembered for each tab.
- **Bring V** on the Scene tab, at the right end of the Save and Close row: with the editor camera, V stands on the floor under the camera, facing the way it looks, so you can try what you placed as V. Edit stays on; switch it off to play V there.
- The About tab is a one-page quickstart: the pills, a first scene in five steps, finding, dropping, the camera, positioning and arranging keys, scenes and the Library, Import, the game's own objects, baking and settings.
- A command line that checks and bakes a scene file with the game closed: `node edgebuilder/cli.mjs check <scene>` and `bake <scene> --out <folder>` or `--project <path>`, with `--pack`, `--dry-run` and a `--json` report of what was left out, what is wrong and what was written. For scenes a program writes: https://edgemodders.github.io/EDGEbuilder/generated-scenes.html
- A JSON Schema for each scene format, a rule for how the format may change, and a format changelog: https://edgemodders.github.io/EDGEbuilder/scene.html
- A scene file can say which program wrote it (`generator`) and carry the writer's own data on each object (`meta`). EDGEbuilder keeps both when it saves, copies `meta` to a duplicate, and never bakes them.
- Settings, Previews, **A picked object's card** (off by default): on, a click on one of the scene's objects in the view, with Edit on, opens its card at the screen's left edge, as Selected Node's card from Pick under the cursor, so the object in the middle stays clear: the model in 3D, its size, looks and Drop a copy, as the eye on its row in the Scene tab shows.
- The Scene tab's objects list has an eye and a Delete button at the far right of each row, as the Objects drawer has. The eye shows the object's card to the left of the window, and hides it again; Delete asks once. A click on a row only selects the object, and two clicks fly to it, with no card in the way.
- The Library tab: a **Collapse all** button beside the Library's out-of-the-window icon closes every folder of the tree, leaving the places at the top; once all are closed it turns into **Expand all**.

**Changed**

- The panels for what is selected have names that say what: **Selected Asset** (Assets, was Picked), **Selected Object** (Scene, was Selected), **Selected Scene** (Library, was Picked) and **Selected Node** (World, was Picked in the world).
- Drop at click: the object's own outline, drawn in white lines, shows where a click would put it (amber when nothing is under the cursor and it would land 8 m away; its box while the outline is worked out, for an object with too many edges, and for a person). The help line at the bottom names what is being dropped. Hold the right button to look around and fly while it waits, as anywhere else; Esc or a quick tap of the right button cancels. Started from a button in a drawer, the crosshair and outline show once the mouse moves into the world, under the cursor (they showed where the mouse had last been in the world).
- The search box has a ✕ inside it on the right (dimmed while it is empty) that empties it and the result list, and the Explorer's button sits flush against it, as high as the box. The Explorer's filter has a ✕ too. With no text, the list is empty (Mods and Project still list all they hold), rather than the first 120 assets.
- One drawer at a time to the left of the window: Objects, the Library, Previews, the Explorer (with its Preview), Import's file picker or a sector.
- The Import path box on the Library tab is wider.
- The Bake tab's top line is a headline: **Scene:** and the scene's name in the panels' title font, a size larger, with what it adds and removes at the right.
- The Preview drawer: **Properties** and **Appearances** have header rows of their own, Appearances sits right under Properties and fills the drawer down to Drop, which stays at the bottom.

**Fixed**

- A picked object of the game's whose node REDnode names no file for (such as the merged nodes, `worldCookedStaticMeshNode`) gets its file from its sector, so the drawer shows it in 3D, with its collision data, and Drop a copy works. It said "Its file is not known".
- A door looked at before REDbridge was ready no longer stays without its file for the rest of the session.
- With Edit on, hiding the overlay (F10) takes the green outline off selected objects, and off a picked world object, as Edit off does; F10 again puts it back. It stayed on, showing through walls while you played.

**Other**

- Previews, the Explorer's preview and the outline are drawn with three.js (MIT), loaded only when first needed.

## 0.13.2 (2026-11-23)

<!-- nexus
New: Open, Close, Lock and Unlock a picked door; the scene keeps it that way after a load or a fast travel
New: A door kept open no longer closes by itself; Lock on an elevator's door seals it against the elevator
New: World > Sectors finds the game's streaming sectors near V, the camera, or by name or grid cell
New: A Sector drawer lists a sector's entries: pick one, fly to it, hide it, or remove it from the world
New: With several REDcode projects open, pick which one the Bake tab and Import use
Changed: The World tab has two sub-tabs, Nearby and Sectors; Look again is now Scan Doors
Changed: The Bake tab's list of bakes is titled with the project's name
Other: A bake leaves door states out, since the game's files cannot set them
-->

**New**

- Open, Close, Lock and Unlock a picked door on the World tab. The scene keeps the door that way while it is open in EDGEbuilder: after a save loads, after a fast travel, and each time the door comes back into the world. Restore and Undo put the door back as it was.
- A door kept open no longer closes by itself while the scene keeps it.
- Lock on an elevator's door seals it, so the elevator cannot open it; Unlock takes the seal off.
- The Scene tab lists the doors a scene keeps, with their state, beside what it removes; scenes and bakes count them ("0 added, 0 removed, 1 door set").
- World > Sectors: find the game's streaming sectors near V, near the camera, or by name or grid cell (such as `-22 19`), by kind and level. A click opens a sector in a drawer to the left with all its entries, marked when streamed in; a click picks one (Remove from world works on it), two clicks fly there, and the eye hides one until EDGEbuilder stops.
- For REDcode's sector view: EDGEbuilder's service has `select`, `focus` and `scenesEditing` (https://github.com/Edgemodders/EDGEbuilder/issues/9).
- The Bake tab warns when the open project replaces a sector the scene removes from, since ArchiveXL then refuses those removals.
- With projects open in more than one REDcode window, the Bake tab and the Import box offer a choice: Follow REDcode (the window used last) or one project, which stays EDGEbuilder's while it is open. Needs REDcode 0.10.15 or later.

**Changed**

- The World tab has two sub-tabs, Nearby (the doors near V) and Sectors. Look again is now Scan Doors.
- The Bake tab's list of bakes is titled with the project's name: "Bakes for <project>".

**Other**

- A bake leaves door states out, since the game's files cannot set them, and the Bake tab says so.

## 0.12.5 (2026-11-19)

<!-- nexus
New: Remove the game's own doors from the world: pick one with Edit on, or on the new World tab, and press Remove
New: Bake writes the removals into your mod with each door's stand-in, so the doors stay gone with EDGEbuilder off
New: Restore and Undo bring a removed door back; the Scene tab lists what a scene removes
New: A warning before removing a door a quest uses, such as V's own
Changed: F10 with Edit on gives V the view back to play; F10 again returns to EDGEbuilder's camera
Changed: Scenes and bakes say what they add and remove, as "0 added, 2 removed"
Fixed: Long file paths in tooltips wrap inside the tooltip
Needs: REDbridge 0.16.0 or later to bake removals, and ArchiveXL in the game
-->

**New**

- A World tab lists the game's own doors near V, with their state (open, closed, locked). Hover outlines one, a click picks it and flies the camera there.
- With Edit on, a click on a door in the world picks it. Switch Meshes on to pick any mesh the game placed, such as a painted-on door.
- Remove from world (or Delete) takes a picked door out of the game's world while the scene is open, collision too. The Scene tab lists what the scene removes, each with Restore, and Undo works on it. Removals come back after a save loads and go when the scene closes.
- A warning before removing a door a quest uses, such as V's own.
- Bake writes what the scene removes into the mod, with each door's stand-in mesh, so the doors stay gone with EDGEbuilder off. A scene that only removes things bakes too. The baked mod needs ArchiveXL, and the bake needs REDbridge 0.16.0 or later.

**Changed**

- Scenes that remove something from the game's world are saved as scene format 3 (https://edgemodders.github.io/EDGEbuilder/scene.html). Other scenes keep format 1 or 2.
- The EDGEbuilder window is a little wider, so all seven tabs fit.
- F10 while Edit is on gives V the view and the HUD back, so you can play; F10 again returns to EDGEbuilder's camera where you left it, with Edit still on.
- A door brought back after a save load shows as its stand-in until its area loads again, and EDGEbuilder now says so.
- A scene or bake says what it adds and what it removes, as "2 added, 1 removed" ("+2 −1" in lists), so a scene that only removes things no longer reads "0 objects".

**Fixed**

- A long file path in a tooltip (on the Bake and Library tabs) wraps inside the tooltip instead of running out of it.

## 0.11.1 (2026-11-19)

<!-- nexus
New: Import a model: a textured GLB from Blender, a store or an AI model maker becomes a prop in the game, ready to drop
New: Import from the Library tab (your Library, the project's source\raw, EDGEfab's Desk) or from any path
New: Import again under the same name and every placed copy changes with it
New: Import needs a REDcode project open and the new Archives permission in REDnode's Mod Manager
Changed: The green outline on selected objects goes away when Edit goes off, so it no longer shows through walls
Other: EDGEfab's core 0.1.0 comes inside EDGEbuilder: nothing more to install
-->

**New**

- Import a model: a textured GLB (from Blender, a store or an AI model maker) becomes a prop in the running game from inside EDGEbuilder. Pick it on the Library tab (GLBs in your Library and in the open REDcode project's source\raw, props on EDGEfab's Desk) or type its path, choose a name, its height when the file has no real size, and how solid it is, then press **Import**. EDGEbuilder prepares it with EDGEfab's core (size, facing, levels of detail, textures), puts it into the open REDcode project, packs the project and swaps it into the game, then picks it on the Assets tab, ready to Drop. Large textures take a while: about two minutes for a model with 4096 px textures. Importing again under the same name replaces the prop, and the copies already placed change with it. Needs a REDcode project open, and the new Archives permission for EDGEbuilder in REDnode's Mod Manager. If the game could not take the new prop (Archives not allowed yet, or no save loaded), Drop tries again, with no second Import. **Stop** ends an Import within one texture; the project then holds part of the model until you Import it again.

**Changed**

- The game's green outline on selected objects goes away when Edit goes off, so it no longer shows through walls while you play. The selection stays, and its outline comes back with Edit or when you select something.

**Other**

- EDGEfab's core 0.1.0 (https://github.com/Edgemodders/EDGEfab), which prepares imported models, comes inside EDGEbuilder: nothing more to install. Its licenses are in `fab-notices.txt`.

## 0.10.9 (2026-11-12)

**New**

- NPCs: the game's people are on the Assets tab, under the new NPCs tab. Search by their in-game name ("Judy") or their record (`Character.Judy`), pick an appearance or let the game pick one, and drop them like an entity. They stand where you put them and stay friendly to V.
- People move and turn with the gizmo and the keys, and copy, paste, group and undo like any object. They stay upright when turned. While you drag, the gizmo moves on its own; the person goes to the new place when you let go.
- Scenes keep their people, with the appearance each one got, and bring them back after a save loads or the game restarts. A scene with people is saved as scene format 2; scenes without stay format 1.
- Other packages, and assistants through REDnode's `world_load`, can load a scene's people too, without EDGEbuilder running.

**Changed**

- The Picked panels on the Assets and Library tabs and the Scene tab's Selected panel have a pin in their top right corner. Pinned, the panel stays at the bottom of its tab while you scroll, so its buttons (Drop; Open, Close, Show in world; the selection's numbers) are always in view. They start pinned; click a pin to let that panel scroll with the tab again, and EDGEbuilder remembers your choice for each.
- The Bake tab notes which NPCs a bake leaves out (people are never baked): they show only while EDGEbuilder or another package loads the scene.

**Fixed**

- After a game start, the open scene's objects sometimes did not come back, on slower PCs most of all, until the scene was closed and opened again. They now come back once the save has finished loading.
- The gizmo no longer jumps back to where a drag started for a moment after you let go.
- Refresh on the Bake and Library tabs asks REDcode again for the open project, so a project opened or made after the game started shows at once. When REDcode's REDnode package is not in the game, the Bake tab says so and how REDcode puts it in, instead of "No REDcode project is open".

## 0.9.2 (2026-11-08)

Tested on game 2.5 with REDnode 0.58.0 and REDbridge 0.12.1.

**Fixed**

- The gizmo and the EDGEbuilder window no longer show over the game's menus (pause, Settings, inventory, map): the window hides while a menu is open and comes back when it closes. A move or a look under way when the menu opened stops there.

## 0.9.1 (2026-11-08)

The first public preview, on Nexus Mods (https://www.nexusmods.com/cyberpunk2077/mods/36627). The same EDGEbuilder as 0.9.0, tested on game 2.5 with REDnode 0.58.0 and REDbridge 0.12.1, and now checked on a wide screen too.

**Other**

- The editor covers a screen wider than 16:9 as it should: checked on an ultrawide monitor, with the gizmo, clicks, box select and drops lining up to both edges.
- The download is now EDGEbuilder-<version>.zip, laid out like the game folder (red4ext/plugins/REDnode/apps/edgebuilder), with a README.txt and the license, so Vortex, EDGEdeck and an extract by hand all install it.

## 0.9.0 (2026-11-08)

B4-3, Library bakes, the last phase before the public preview. Tested on game 2.5 with REDnode 0.58.0 and REDbridge 0.12.1.

**New**

- Bakes in the Library: pick a scene on the Library tab and press Bake into Library. The bake is a folder of its own beside your scenes, named by the Name field, and needs no REDcode project.
- A Library bake can hold several scenes: pick it and press Add open scene. Each scene stays a sector of its own, so it loads only near its own place. The trash icon by a scene takes it out of the bake; the scene stays.
- Include in project copies a Library bake into the REDcode project open in VS Code; pack and install it there. The project notes where it came from in `source\library.json`, the file every EDGE tool shares (https://edgemodders.ai/wiki/library.html).
- Bake again, on a Library bake, bakes its scenes as they are now and raises its version. The Bake tab then shows Update next to that bake in each project that includes it, and the Library tab's Include in project becomes Update in project to the new version.
- Flags on Library bakes, in the tree and the Picked panel: stale (a scene changed since the bake), scene missing, collides (two bakes hold the same scene, so it would stand twice), in game, and in project.
- The Bake tab says when a project's bake came from the Library.

**Fixed**

- The last bake's note says Pack and Install, not Pack and Play: a bake comes in only as the game starts.
- The New button's tooltip names the button as it is labelled, New scene here.

## 0.8.1 (2026-11-08)

B4-2, the Solid switch. Tested on game 2.5 with REDnode 0.58.0 and REDbridge 0.12.1. 0.8.0 was a test build only. Solid meshes need REDbridge 0.12.0 or later, and Seen from on small meshes 0.12.1 or later.

**New**

- The Solid switch: on the Scene tab, for one mesh, several or a group. A solid mesh stops V, bullets and cars once baked. New meshes start solid; meshes already in your scenes stay as they were until you switch them.
- EDGEbuilder says which meshes can't be solid, because they have no collision data, on the Scene tab and the Bake tab.
- Ctrl+A selects the whole scene.
- Seen from: how far off an object is seen once baked, in metres, on the Scene tab for one object, several or a group. Empty, it goes by the object's size: 40 m for small things, up to 400 m for big ones. Small meshes are seen that far only with REDbridge 0.12.1 or later (EDGEdeck: Get REDbridge); the Bake tab says so with an older one.

**Changed**

- The tab bar stays in place: a long tab scrolls under it.

**Fixed**

- The Scale field is hidden when an entity is selected. It took typing before, though an entity keeps its template's size.

## 0.7.3 (2026-11-05)

**New**

- The Bake tab: bake the open scene into the REDcode project open in VS Code, as a streaming sector of its own. It checks the scene first, names the mods it needs, says when the scene changed since the last bake, and lists the project's bakes, which you can take out again. Pack and install the project, and the objects stand in the world from the next game start, with EDGEbuilder off.
- A scene whose bake is in the game places no previews by itself, so nothing stands twice, whether the project was packed as a plain archive or a REDmod. Rebuild previews brings them back to edit it.

**Changed**

- The window is a little wider, for the sixth tab.
- The Scene tab's name field is labelled Open scene's name, and pressing Enter after changing it asks before renaming the scene and its file. The New button's tooltip says what comes next.

## 0.6.7 (2026-11-05)

B3-2 Save. Tested on game 2.5 with REDnode 0.58.0. 0.6.0 to 0.6.6 were test builds only. Needs REDnode 0.58.0 or later.

**New**

- Drop at click and Drop to floor look up to 1000 m for a surface. The game's ground is solid only near the camera, and Drop to floor's message now says to fly closer when it finds nothing.
- A scene's objects are all in the world wherever V is, so you can fly to any of them and work there; the old 300 m limit is gone. Needs REDnode 0.58.0.
- Close on the Scene tab and the Library tab's Picked panel: the scene's objects leave the world and no scene is open, also at the next start. The scene stays saved.
- An Objects drawer beside the window, from the Library tab: every object of the picked scene or the open one. Two quick clicks fly the camera to an object and select it, opening its scene first if needed; a trash icon on each row deletes it after asking, wherever it and the camera are.
- After Save as (Ctrl+Shift+S), only Save open scene here is offered, so a copy cannot come out empty by mistake.
- The open scene's objects come back by themselves when a save loads.
- Two quick clicks on a scene in the Library tab open it.
- Named scenes. The Scene tab shows the open scene's name (Enter renames it and its file) and where it is, with Save, Save as, New and Open. Every change is still saved at once; Ctrl+S confirms it and Ctrl+Shift+S saves a copy under a new name, which becomes the open scene.
- The Library: one folder for the EDGE tools' work, kept in `%APPDATA%\EDGE\library.json`, offered at `Documents\EDGE Library` (Make the Library on the Library tab, or any folder in Settings). Make your own folders in it and keep scenes there. The Library is never needed: scenes can stay in the open REDcode project (`source\scenes`) or on This PC.
- The Library tab: every scene in the Library, the open REDcode project and This PC as one tree of folders, with each scene's object count and when it changed. Pick a scene to open it (or double-click), a folder for New scene here, Save open scene here or New folder.
- Show a scene in the world beside the one you are editing (Show in world on the Library tab). Its objects cannot be selected; open the scene to change it. Needs REDnode 0.58.0 or later.
- EDGEbuilder opens the scene you had open last time when it starts, and shows again the scenes that were shown, once a save is loaded.
- A service for other packages and AI assistants: `scenes()` lists every scene with its place, folder, object count and whether it is open or shown; `refs(scene)` gives a scene's objects with the node references the bake gives them (`edgebuilder/<scene>/<id>`), kinds, positions and rotations, for EDGEquest (https://github.com/Edgemodders/EDGEbuilder/issues/3). Both read without asking (`edgebuilder__scenes`, `edgebuilder__refs`). The event `scene-changed` follows the open scene.

**Changed**

- The page covers the whole game view at any width (REDnode's `"fill": "screen"`, REDnode 0.50.0 and later), so the viewport and gizmo work on 21:9 and wider screens; the window stays at the right edge.
- A long message keeps its lines and pushes the tabs down instead of running into them.

## 0.5.8 (2026-11-02)

B3-1 Arrange. Tested on game 2.5 with REDnode 0.52.1. 0.5.0 to 0.5.7 were test builds only. In the game, Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+X, Ctrl+V and Esc need REDnode 0.52.0 or later.

**New**

- A busy bar when a scene change takes more than half a second: what it is, how far (`Rebuild previews: 3 of 9`), how long, and how many of your later clicks wait behind it. In Edit it also shows at the top of the view. Stop places no more previews for that change; what waits still runs.
- Esc or a right-click cancels what is in progress in the viewport: a drag, a Drop at click, a box, a copy's move. In the game Esc needs REDnode 0.52.0 or later; with an older REDnode, Esc leaves interactive mode and a right-click cancels.
- Enter in a field of the Selected panel applies it and leaves the field, so Ctrl+Z then undoes the change rather than the field's text.
- Several objects at once: Ctrl+click adds an object to the selection (in the world and in the Scene list), Shift+drag selects everything in a box. Moving, turning and scaling act on all of them, around their middle; G, R, S, the axis keys, typed numbers and Ctrl snapping work as for one. Delete and Drop to floor act on each.
- Groups: Ctrl+G groups the selection, Ctrl+Shift+G ungroups. A click on an object in a group selects the whole group; Alt+click picks just that object. Groups can hold groups, have a name you can change, and open and close in the Scene list, which is now a tree.
- Duplicate: Ctrl+D copies the selection, its groups with it, and the copy follows the mouse until a click places it; a right-click takes it back. With Edit off the copy goes beside the original.
- Undo and redo: Ctrl+Z and Ctrl+Y (or Ctrl+Shift+Z), and buttons on the Scene tab, for the last 100 changes of the session: drops, moves, turns, scales, Apply, Drop to floor, deletes, copies, grouping, renaming and Clear scene. In the game, Ctrl+Z and Ctrl+Y need REDnode 0.52.0 or later; with an older REDnode, use the buttons.
- Copy, cut and paste: Ctrl+C copies the selection, groups included, and Ctrl+X cuts it (copies, then deletes; Ctrl+Z puts it back); Ctrl+V pastes it where the cursor points, standing on the surface there (with Edit off, where Drop where I look puts things). Paste as often as you like; the copy stays for the session, even after the originals are deleted.
- A drop shows the Scene tab with the new object in the Selected panel, as a click on an object does.
- With several objects selected, the Selected panel shows their middle: Apply moves them there, Turn by turns them around it, Scale by scales them from it.

**Changed**

- Undo, Redo and Rebuild previews place previews only for objects within 300 m of V or the editor camera. Farther objects stay in the scene, and the message says how many; Rebuild previews near them places them. Before, each one far away held everything else up for 10 seconds, drops included.
- The found count is shorter and in the kind's own word: `1 mesh found`, `4 entities found`, `0 assets found for "chair"`. The tab already says where.

## 0.4.1 (2026-10-30)

Tested on game 2.5 with REDnode 0.48.1 and REDbridge's build with mod reading (https://github.com/Edgemodders/REDbridge/issues/12, released in REDbridge 0.12.0). 0.4.0 was a test build only.

**New**

- Browse lists the meshes and entities of installed mods (`archive\pc\mod` and REDmod's `mods\<name>\archives`), tagged with the mod's name, and of the project open in REDcode (0.10.5 or later). New tabs: Everywhere, Game, Mods, Project. A mod's name in the search box finds its files. A mod file with a game file's path says it changes that file.
- Mod archives are read once and again only when one changes; a project's new files show up as they are saved.
- The Scene tab says which mods and which REDcode project the scene needs.
- The found count says what it is filtered by (the search text, meshes or entities only, the game, mods or the project), so an empty list says why.
- While Edit is on, other packages' windows are hidden (REDnode's solo mode). Allow Solo for EDGEbuilder in REDnode's Mod Manager; without it they stay, and EDGEbuilder says so once.
- After an archive swap (REDcode's Pack and Play), previews that use a swapped file come back showing the new version, where the scene has them, and stay selected.
- A mod's or project's mesh or entity shows its size and appearances in Picked, and drops with its own box for the gizmo. Needs REDbridge 0.12.0 or later (EDGEdeck: Get REDbridge); with an older one it drops with a 1 m box and says so.

**Changed**

- Mesh previews are REDnode's own mesh props (`world.spawn` with `mesh`), which REDnode can spawn again after an archive swap.

## 0.3.4 (2026-10-29)

Tested on game 2.5 with REDnode 0.45.0.

**Changed**

- REDdeck is now EDGEdeck: EDGEbuilder finds the REDbridge EDGEdeck fetched, under `globalStorage\edgemodders.edgedeck`.

**Fixed**

- With a REDnode from before its EDGEdeck update, which says REDbridge is not installed, EDGEbuilder runs the copy it finds itself instead of stopping.

## 0.3.3 (2026-10-16)

**New**

- Drop at click: the next click in the world places the picked asset there, facing the camera. Esc cancels.
- The Settings fields show the REDbridge and game folder in use (`Automatic: ...`).

**Changed**

- The two Settings switches (the editor camera, hiding the HUD) apply at once while Edit is on, and Edit says when one is off.
- Typing on the Assets tab searches.
- The help lines sit at the bottom centre, clear of REDnode's launcher.
- The log names EDGEbuilder's version.

## 0.3.2 (2026-10-15)

**Changed**

- With REDnode 0.22.0 or later, the cursor stays put and hidden while you look, orbit or pan with the right or middle mouse button, so the view keeps turning however far the mouse moves. Esc ends it.

## 0.3.1 (2026-10-14)

**Fixed**

- The game's HUD stays hidden when a save loads with Edit on.
- Looking, orbiting and dragging keep going when the cursor crosses the EDGEbuilder window.
- The help line wraps instead of running off the screen.

## 0.3.0 (2026-10-14)

**New**

- The editor camera: with Edit on, EDGEbuilder looks through a camera of its own and V stays put. Right mouse to look and fly (W A S D Q E), middle mouse to orbit and pan, the wheel to dolly, F to frame.
- Builder mode hides the game's HUD while Edit is on.
- Drop where I look puts an asset on the surface the camera looks at.

## 0.2.2 (2026-10-14)

**Fixed**

- The gizmo is drawn only while Edit is on.
- A dragged object follows the cursor more closely.

## 0.2.1 (2026-10-14)

**Fixed**

- A failed drop no longer leaves an invisible object in the scene.
- The asset index from last time loads at once, so search works before REDbridge is allowed.
- Objects in the scene but not in the world are pointed out when the game is ready.

## 0.2.0 (2026-10-14)

**New**

- Position: an Edit switch turns the game view into a viewport. Click to select; drag the gizmo's arrows and ring; G, R and S with axis locks and typed numbers; Ctrl+E to the floor; mesh scale; numbers in the Selected panel.

**Changed**

- REDbridge comes from REDnode (0.17.0 or later): allow it for EDGEbuilder in the Mod Manager. Codeware 1.14 or later is declared as a requirement.

## 0.1.1 (2026-10-13)

**Fixed**

- A "No game" state instead of a wrong Codeware warning.
- The message line sits under the status pills, so it is always visible.
- Each asset is listed once (31,571 instead of 32,416).

## 0.1.0 (2026-10-13)

**New**

- Browse and drop: the asset index from the player's own game files through REDbridge, search, Drop in front of me, select, delete, Rebuild previews after a save loads.
