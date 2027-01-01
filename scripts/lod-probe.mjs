// Level-of-detail probe, round 1 (B4-4, docs/detail.md, L-1): what a baked mesh node's lodLevelScales does.
// Ten cardboard piles (cardboard_pile_a.mesh: four levels, 2,520 / 512 / 144 / 14 triangles, switching at 6, 12
// and 18 m) in a row, each with one lodLevelScales value. sector.build writes plain mesh nodes with the default
// (all bits set); this rewrites the field through CR2W JSON, so no REDbridge change is needed to learn the answer.
// Seen from about 20 m, a pile the game draws at its roughest level is a block of 14 triangles.
//   npm run build
//   node scripts/lod-probe.mjs <out folder> [--x X --y Y] [--yaw DEGREES] [--ground z,z,...]
// The out folder must not be there yet: the probe writes <out>/project and <out>/mod (archive\pc\mod\..., for
// EDGEdeck) and deletes nothing. --ground is the ground's height under each pile, in row order (asked of the game
// with a raycast); without it the heights run in a straight line from 51.8 to 53.0 m, the Badlands ground the
// solid probe stood on (docs/testing.md, "B4 Bake").
// EDGEBUILDER_BRIDGE and EDGEBUILDER_GAME as for the smoke test.
import * as fs from "node:fs";
import * as path from "node:path";
import { BridgeClient, isGameFolder } from "../dist/core.mjs";

const args = process.argv.slice(2);
const out = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const exe = process.env.EDGEBUILDER_BRIDGE;
const game = [process.env.EDGEBUILDER_GAME, "E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077", "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077"].find((p) => p && isGameFolder(p));
if (!out || !exe || !game) {
  console.error("usage: EDGEBUILDER_BRIDGE=<REDbridge.exe> node scripts/lod-probe.mjs <out folder> [--x X --y Y] [--yaw DEGREES] [--ground z,z,...]");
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
// The solid probe's Badlands row: from (1840.9, -753.3) east-south-east, the way to (1871.3, -763.3).
const start = [num("x", 1840.9), num("y", -753.3)];
const yawDeg = args.includes("--yaw") ? num("yaw", 0) : (Math.atan2(-(1871.3 - 1840.9), -763.3 - -753.3) * 180) / Math.PI;
const yaw = (yawDeg * Math.PI) / 180;
const along = [-Math.sin(yaw), Math.cos(yaw)];
const ground = args.includes("--ground") ? args[args.indexOf("--ground") + 1].split(",").map(Number) : [];

const name = "edgebuilder_lod_probe";
const pile = "base\\environment\\decoration\\garbage\\trash\\cardboard_pile\\cardboard_pile_a.mesh";
const Spacing = 3.2;

// One value each. The bytes are read low to high; the game's own nodes hold 0xFFFFFFFF all but always, a few
// instanced meshes 0x00000000, and one instanced destructible 0x00FF0000 (the probe's census, 2027-01-01).
const rows = [
  { id: "a_default", value: 0xffffffff, note: "the default, as every bake writes it: the reference" },
  { id: "b_zero", value: 0x00000000, note: "all bytes 0 (eight instanced entries in the game hold this)" },
  { id: "c_game", value: 0x00ff0000, note: "the one other value the game holds (an instanced destructible)" },
  { id: "d_byte0", value: 0xffffff00, note: "byte 0 cleared: the first change (6 m) only" },
  { id: "e_byte1", value: 0xffff00ff, note: "byte 1 cleared: the second change (12 m) only" },
  { id: "f_byte2", value: 0xff00ffff, note: "byte 2 cleared: the third change (18 m) only" },
  { id: "g_byte3", value: 0x00ffffff, note: "byte 3 cleared: a fourth change this mesh does not have" },
  { id: "h_half", value: 0x7f7f7f7f, note: "every byte 127" },
  { id: "i_quarter", value: 0x40404040, note: "every byte 64" },
  { id: "j_one", value: 0x01010101, note: "every byte 1" },
];
const hex = (v) => "0x" + (v >>> 0).toString(16).padStart(8, "0");

rows.forEach((r, k) => {
  const west = k * Spacing;
  const z = ground[k] ?? 51.8 + ((53.0 - 51.8) * west) / 32;
  r.position = [start[0] + along[0] * west, start[1] + along[1] * west, z];
});
const scene = {
  format: 1,
  name,
  game: "2.5",
  groups: [],
  objects: rows.map((r) => ({ id: r.id, kind: "mesh", resource: pile, appearance: "default", transform: { position: r.position, rotation: [0, 0, 0, 1], scale: [1, 1, 1] }, streaming: { primary: 120, secondary: 120 } })),
};

const project = path.resolve(out, "project");
const mod = path.resolve(out, "mod");
fs.mkdirSync(project, { recursive: true });

const bridge = new BridgeClient(exe, game);
bridge.start();
try {
  const info = await bridge.info();
  console.log(`REDbridge ${info.version}, game ${info.gameVersion ?? "?"}`);
  const built = await bridge.call("sector.build", { project, scene });
  console.log(`sector.build: ${built.nodes} nodes; warnings: ${built.warnings.length ? built.warnings.join("; ") : "none"}`);

  const jsonFile = path.resolve(out, "sector.json");
  await bridge.call("cr2w.fileToJson", { file: built.sector, outFile: jsonFile });
  const doc = JSON.parse(fs.readFileSync(jsonFile, "utf8"));
  const nodes = doc.Data.RootChunk.nodes;
  if (nodes.length !== rows.length) throw new Error(`expected ${rows.length} nodes, found ${nodes.length}`);
  nodes.forEach((n, k) => {
    if (!("lodLevelScales" in n.Data)) throw new Error(`${rows[k].id}: a ${n.Data.$type} has no lodLevelScales`);
    n.Data.lodLevelScales = rows[k].value >>> 0;
  });
  fs.writeFileSync(jsonFile, JSON.stringify(doc));
  await bridge.call("cr2w.fromJson", { outFile: built.sector, jsonFile });
  fs.rmSync(jsonFile);

  // It reads back as written: each node's class, place and value.
  const back = await bridge.call("sector.nodes", { path: built.sectorPath, root: path.join(project, "source", "archive") });
  const opened = (await bridge.call("cr2w.open", { file: built.sector })).doc;
  const values = ((await bridge.call("cr2w.search", { doc: opened, query: "lodLevelScales", limit: 100 })).hits ?? []).map((h) => Number(h.preview));
  await bridge.call("cr2w.close", { doc: opened }).catch(() => undefined);
  if (back.items.length !== rows.length || values.length !== rows.length) throw new Error(`read back ${back.items.length} items and ${values.length} values, expected ${rows.length}`);
  back.items.forEach((item, k) => {
    const r = rows[k];
    if (values[k] >>> 0 !== r.value >>> 0) throw new Error(`${r.id}: read back ${hex(values[k])}, wrote ${hex(r.value)}`);
    const p = item.transform.position;
    console.log(`  ${String(k + 1).padStart(2)} ${r.id}: ${item.kind}, at ${p[0].toFixed(2)} ${p[1].toFixed(2)} ${p[2].toFixed(2)}, lodLevelScales ${hex(values[k])} (${r.note})`);
  });

  const archiveDir = path.join(mod, "archive", "pc", "mod");
  fs.mkdirSync(archiveDir, { recursive: true });
  await bridge.call("project.pack", { dir: path.join(project, "source", "archive"), outDir: archiveDir, modName: name });
  fs.copyFileSync(built.xl, path.join(archiveDir, `${name}.archive.xl`));
  console.log(`row: from ${rows[0].position.map((v) => v.toFixed(1)).join(", ")} to ${rows[rows.length - 1].position.map((v) => v.toFixed(1)).join(", ")}, ${Spacing} m apart, heading ${yawDeg.toFixed(0)} degrees`);
  console.log(`mod folder: ${mod}`);
  for (const f of fs.readdirSync(archiveDir)) console.log(`  archive\\pc\\mod\\${f} (${fs.statSync(path.join(archiveDir, f)).size} bytes)`);
} catch (e) {
  console.error(String(e?.message ?? e).slice(0, 1500));
  console.error(bridge.log.slice(-12).join("\n").slice(0, 1500));
  process.exitCode = 1;
} finally {
  bridge.stop();
}
