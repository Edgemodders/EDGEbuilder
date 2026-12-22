// Remove anything, R0's in-game half, step 7 (docs/testing.md, "R0 Remove anything: the probe in game"):
// the bake of R0's removals, written by REDbridge's sector.build as ArchiveXL edits of the game's own
// sector, as a mod folder for EDGEdeck. No EDGEbuilder in the loop.
//   npm run build
//   node scripts/remove-probe-bake.mjs <out folder>
// EDGEBUILDER_BRIDGE: a REDbridge with removals of some copies or actors (0.24.0, on REDbridge's main from
// 2026-12-14). EDGEBUILDER_GAME as for the smoke test. Writes <out>/project (where sector.build writes) and
// <out>/mod (archive\pc\mod\edgebuilder_remove_probe.archive.xl, nothing else: removals alone add no sector).
import * as fs from "node:fs";
import * as path from "node:path";
import { BridgeClient, isGameFolder } from "../dist/core.mjs";

const out = process.argv[2];
const exe = process.env.EDGEBUILDER_BRIDGE;
const game = [process.env.EDGEBUILDER_GAME, "E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077", "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077"].find((p) => p && isGameFolder(p));
if (!out || !exe || !game) {
  console.error("usage: EDGEBUILDER_BRIDGE=<REDbridge.exe> node scripts/remove-probe-bake.mjs <out folder>");
  process.exit(2);
}

// R0's targets, read from game 2.51's sector (testing.md lists them with their places).
const sector = "base\\worlds\\03_night_city\\_compiled\\default\\exterior_-23_18_0_0.streamingsector";
const removals = [
  // T1 the cargo crate, the whole entry; its collision actor (entry 3579, actor 24) is left, for R-2 baked.
  { sector, index: 2614, kind: "cookedStaticMeshNode" },
  // T1's lid, its own entry: it stayed in the air in step 2 and may have stopped V, so it goes too (R0's run, 2026-12-22).
  { sector, index: 2580, kind: "cookedStaticMeshNode" },
  // T2 one of three trash cans: copy 0 only (R-6).
  { sector, index: 3232, kind: "instancedMeshNode", instances: [0] },
  // T3 one of four soda cans: copy 0 only (R-6, a destructible).
  { sector, index: 1410, kind: "instancedDestructibleMeshNode", instances: [0] },
  // T4 the ad stand's collision actor alone; the stand stays (R-2: an actor deletion).
  { sector, index: 3581, kind: "cookedCollisionNode", actors: [4] },
];

const name = "edgebuilder_remove_probe";
const project = path.resolve(out, "project");
const archiveDir = path.resolve(out, "mod", "archive", "pc", "mod");
fs.rmSync(path.resolve(out), { recursive: true, force: true });
fs.mkdirSync(path.join(project, "source", "archive"), { recursive: true });
fs.mkdirSync(archiveDir, { recursive: true });

const bridge = new BridgeClient(exe, game);
bridge.start();
try {
  const info = await bridge.info();
  console.log(`REDbridge ${info.version}, game ${info.gameVersion ?? "?"}`);
  const scene = { format: 1, name, game: info.gameVersion ?? "2.51", groups: [], objects: [] };
  const built = await bridge.call("sector.build", { project, scene, removals });
  for (const r of built.removed ?? []) console.log(`removed: entry ${r.index} ${r.kind}${r.instances ? ` copies ${r.instances.join(",")}` : ""}${r.actors ? ` actors ${r.actors.join(",")}` : ""}${r.proxyOf ? ` (stand-in of ${r.proxyOf.index})` : ""}`);
  for (const r of built.refused ?? []) console.log(`refused: entry ${r.index}: ${r.why}`);
  if (!built.xl) throw new Error("nothing was written");
  fs.copyFileSync(built.xl, path.join(archiveDir, `${name}.archive.xl`));
  console.log(`mod folder: ${path.resolve(out, "mod")}`);
  console.log(fs.readFileSync(built.xl, "utf8"));
} catch (e) {
  console.error(String(e?.message ?? e).slice(0, 1500));
  console.error(bridge.log.slice(-12).join("\n").slice(0, 1500));
  process.exitCode = 1;
} finally {
  bridge.stop();
}
