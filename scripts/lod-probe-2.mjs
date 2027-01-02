// Level-of-detail probe, round 2 (B4-4, docs/detail.md, L-2): does a baked entity whose mesh component forces a
// level keep it? Round 1 found that a mesh node's lodLevelScales only brings level changes closer. Here each object
// is an entity of our own, a copy of the game's crate_red.ent (no appearances: its components are what the game
// draws) whose main mesh is the cardboard pile of round 1 (four levels, switching at 6, 12 and 18 m), with one
// setting on its mesh components; beside them a plain mesh node of the same pile, as round 1 baked it.
//   npm run build
//   node scripts/lod-probe-2.mjs <out folder> [--x X --y Y] [--ground z,z,...]
// The out folder must not be there yet: the probe writes <out>/project and <out>/mod and deletes nothing. The row
// runs as round 1's, 6 m to its north-north-east, so both can stand at once.
// EDGEBUILDER_BRIDGE and EDGEBUILDER_GAME as for the smoke test.
import * as fs from "node:fs";
import * as path from "node:path";
import { BridgeClient, isGameFolder } from "../dist/core.mjs";

const args = process.argv.slice(2);
const out = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const exe = process.env.EDGEBUILDER_BRIDGE;
const game = [process.env.EDGEBUILDER_GAME, "E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077", "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077"].find((p) => p && isGameFolder(p));
if (!out || !exe || !game) {
  console.error("usage: EDGEBUILDER_BRIDGE=<REDbridge.exe> node scripts/lod-probe-2.mjs <out folder> [--x X --y Y] [--ground z,z,...]");
  process.exit(2);
}
if (fs.existsSync(path.resolve(out))) {
  console.error(`${path.resolve(out)} is there already: name a new folder (the probe deletes nothing).`);
  process.exit(2);
}
const num = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
// Round 1's row ran from (1840.9, -753.3) towards (1871.3, -763.3); this one 6 m to the side, the same way.
const dir = [30.4 / 32, -10.0 / 32];
const side = [-dir[1], dir[0]];
const start = [num("x", 1840.9 + side[0] * 6), num("y", -753.3 + side[1] * 6)];
const ground = args.includes("--ground") ? args[args.indexOf("--ground") + 1].split(",").map(Number) : [];

const name = "edgebuilder_lod_probe_2";
const pile = "base\\environment\\decoration\\garbage\\trash\\cardboard_pile\\cardboard_pile_a.mesh";
const crate = "base\\gameplay\\devices\\disposal\\appearances\\crate_red.ent";
const folder = "edgebuilder\\lod_probe_2";
const Spacing = 3.2;

const rows = [
  { id: "a_node", note: "a plain mesh node, as round 1's pile 1: the reference" },
  { id: "b_entity", note: "the entity with no setting: the entity's own reference", set: {} },
  { id: "c_force0", note: "forceLODLevel 0: the finest level", set: { forceLODLevel: 0 } },
  { id: "d_force3", note: "forceLODLevel 3: the roughest level, to see the field is read at all", set: { forceLODLevel: 3 } },
  { id: "e_cinematic", note: "forcedLodDistance Cinematic", set: { forcedLodDistance: "Cinematic" } },
  { id: "f_background", note: "forcedLodDistance Background", set: { forcedLodDistance: "Background" } },
];
rows.forEach((r, k) => {
  const along = k * Spacing;
  const z = ground[k] ?? 51.8 + ((53.0 - 51.8) * along) / 32;
  r.position = [start[0] + dir[0] * along, start[1] + dir[1] * along, z];
  if (r.set) r.resource = `${folder}\\pile_${r.id}.ent`;
});

const project = path.resolve(out, "project");
const archive = path.join(project, "source", "archive");
const mod = path.resolve(out, "mod");
fs.mkdirSync(path.join(archive, ...folder.split("\\")), { recursive: true });

const bridge = new BridgeClient(exe, game);
bridge.start();
try {
  const info = await bridge.info();
  console.log(`REDbridge ${info.version}`);

  // The entities: crate_red.ent as JSON, its main mesh the pile, one setting on every mesh component.
  const baseFile = path.resolve(out, "crate_red.ent.json");
  await bridge.call("cr2w.toJson", { path: crate, outFile: baseFile });
  const base = fs.readFileSync(baseFile, "utf8");
  fs.rmSync(baseFile);
  for (const r of rows.filter((x) => x.set)) {
    const doc = JSON.parse(base);
    let meshes = 0;
    let swapped = 0;
    const visit = (o) => {
      if (!o || typeof o !== "object") return;
      if (typeof o.$type === "string" && /^ent(Physical)?MeshComponent$/.test(o.$type)) {
        meshes++;
        if (o.name?.$value === "Mesh") {
          o.mesh = { DepotPath: { $type: "ResourcePath", $storage: "string", $value: pile }, Flags: "Default" };
          swapped++;
        }
        Object.assign(o, r.set);
      }
      for (const v of Object.values(o)) if (v && typeof v === "object") visit(v);
    };
    visit(doc.Data.RootChunk);
    if (!swapped) throw new Error(`${r.id}: crate_red.ent has no component named Mesh any more`);
    const jsonFile = path.resolve(out, `pile_${r.id}.ent.json`);
    fs.writeFileSync(jsonFile, JSON.stringify(doc));
    const entFile = path.join(archive, ...r.resource.split("\\"));
    await bridge.call("cr2w.fromJson", { outFile: entFile, jsonFile });
    fs.rmSync(jsonFile);
    // It reads back as written.
    const opened = (await bridge.call("cr2w.open", { file: entFile })).doc;
    const lods = ((await bridge.call("cr2w.search", { doc: opened, query: "forceLODLevel", limit: 50 })).hits ?? []).map((h) => h.preview);
    const dists = ((await bridge.call("cr2w.search", { doc: opened, query: "forcedLodDistance", limit: 50 })).hits ?? []).map((h) => h.preview);
    await bridge.call("cr2w.close", { doc: opened }).catch(() => undefined);
    console.log(`  ${r.resource}: ${meshes} mesh components (${swapped} now the pile); forceLODLevel ${[...new Set(lods)].join("/")}, forcedLodDistance ${[...new Set(dists)].join("/")}`);
  }

  const scene = {
    format: 1,
    name,
    game: "2.5",
    groups: [],
    objects: rows.map((r) => ({ id: r.id, kind: r.set ? "entity" : "mesh", resource: r.set ? r.resource : pile, appearance: "default", transform: { position: r.position, rotation: [0, 0, 0, 1], scale: [1, 1, 1] }, streaming: { primary: 120, secondary: 120 } })),
  };
  const built = await bridge.call("sector.build", { project, scene, root: archive });
  console.log(`sector.build: ${built.nodes} nodes; warnings: ${built.warnings.length ? built.warnings.join("; ") : "none"}`);
  const back = await bridge.call("sector.nodes", { path: built.sectorPath, root: archive });
  if (back.items.length !== rows.length) throw new Error(`read back ${back.items.length} items, expected ${rows.length}`);
  back.items.forEach((item, k) => {
    const p = item.transform.position;
    console.log(`  ${k + 1} ${rows[k].id}: ${item.kind}${item.resource ? ` ${path.win32.basename(item.resource)}` : ""}, at ${p[0].toFixed(2)} ${p[1].toFixed(2)} ${p[2].toFixed(2)} (${rows[k].note})`);
  });

  const archiveDir = path.join(mod, "archive", "pc", "mod");
  fs.mkdirSync(archiveDir, { recursive: true });
  await bridge.call("project.pack", { dir: archive, outDir: archiveDir, modName: name });
  fs.copyFileSync(built.xl, path.join(archiveDir, `${name}.archive.xl`));
  console.log(`row: from ${rows[0].position.map((v) => v.toFixed(1)).join(", ")} to ${rows[rows.length - 1].position.map((v) => v.toFixed(1)).join(", ")}, ${Spacing} m apart`);
  console.log(`mod folder: ${mod}`);
  for (const f of fs.readdirSync(archiveDir)) console.log(`  archive\\pc\\mod\\${f} (${fs.statSync(path.join(archiveDir, f)).size} bytes)`);
} catch (e) {
  console.error(String(e?.message ?? e).slice(0, 1500));
  console.error(bridge.log.slice(-12).join("\n").slice(0, 1500));
  process.exitCode = 1;
} finally {
  bridge.stop();
}
