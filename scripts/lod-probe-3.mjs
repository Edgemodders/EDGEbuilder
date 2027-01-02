// Level-of-detail probe, round 3 (B4-4, docs/detail.md, L-3): what full detail costs at scale. Round 2 found that a
// baked entity whose mesh component has forceLODLevel 0 keeps its finest level. Here nine groups of the cardboard pile
// of rounds 1 and 2: 200, 1,000 and 5,000 of them, each as plain mesh nodes, as entities with no setting and as
// entities with forceLODLevel 0. Each group is a square grid 1.6 m apart, in a sector of its own, 700 m from the
// next, 400 m up over the Badlands (clear of any hill; the ground there is not known to the probe), streaming to
// 300 m, so one group is in at a time. The entities are round 2's copy of crate_red.ent with the pile as their main
// mesh and the crate's lid and decal parts switched off (isEnabled 0), so only the pile draws.
//   npm run build
//   node scripts/lod-probe-3.mjs <out folder> [--z Z]
// The out folder must not be there yet: the probe writes <out>/project and <out>/mod and deletes nothing.
// EDGEBUILDER_BRIDGE and EDGEBUILDER_GAME as for the smoke test.
import * as fs from "node:fs";
import * as path from "node:path";
import { BridgeClient, isGameFolder } from "../dist/core.mjs";

const args = process.argv.slice(2);
const out = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const exe = process.env.EDGEBUILDER_BRIDGE;
const game = [process.env.EDGEBUILDER_GAME, "E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077", "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077"].find((p) => p && isGameFolder(p));
if (!out || !exe || !game) {
  console.error("usage: EDGEBUILDER_BRIDGE=<REDbridge.exe> node scripts/lod-probe-3.mjs <out folder> [--z Z]");
  process.exit(2);
}
if (fs.existsSync(path.resolve(out))) {
  console.error(`${path.resolve(out)} is there already: name a new folder (the probe deletes nothing).`);
  process.exit(2);
}
const zi = args.indexOf("--z");
const Z = zi >= 0 ? Number(args[zi + 1]) : 400;

const pile = "base\\environment\\decoration\\garbage\\trash\\cardboard_pile\\cardboard_pile_a.mesh";
const crate = "base\\gameplay\\devices\\disposal\\appearances\\crate_red.ent";
const folder = "edgebuilder\\lod_probe_3";
const Spacing = 1.6;
const Apart = 700;
const counts = [200, 1000, 5000];
const kinds = [
  { id: "node", note: "plain mesh nodes, as a bake writes today" },
  { id: "entity", note: "entities with no setting", set: {} },
  { id: "full", note: "entities with forceLODLevel 0", set: { forceLODLevel: 0 } },
];
// Rows of the 3 x 3 by count (south), columns by kind (east), from round 1's Badlands row.
const origin = [1840.9, -753.3];

const project = path.resolve(out, "project");
const archive = path.join(project, "source", "archive");
const mod = path.resolve(out, "mod");
fs.mkdirSync(path.join(archive, ...folder.split("\\")), { recursive: true });

const bridge = new BridgeClient(exe, game);
bridge.start();
try {
  const info = await bridge.info();
  console.log(`REDbridge ${info.version}`);
  const baseFile = path.resolve(out, "crate_red.ent.json");
  await bridge.call("cr2w.toJson", { path: crate, outFile: baseFile });
  const base = fs.readFileSync(baseFile, "utf8");
  fs.rmSync(baseFile);
  for (const k of kinds.filter((x) => x.set)) {
    const doc = JSON.parse(base);
    let swapped = 0;
    let off = 0;
    const visit = (o) => {
      if (!o || typeof o !== "object") return;
      if (typeof o.$type === "string" && /^ent(Physical)?MeshComponent$/.test(o.$type)) {
        if (o.name?.$value === "Mesh") {
          o.mesh = { DepotPath: { $type: "ResourcePath", $storage: "string", $value: pile }, Flags: "Default" };
          Object.assign(o, k.set);
          swapped++;
        } else {
          o.isEnabled = 0;
          off++;
        }
      }
      for (const v of Object.values(o)) if (v && typeof v === "object") visit(v);
    };
    visit(doc.Data.RootChunk);
    if (!swapped) throw new Error("crate_red.ent has no component named Mesh any more");
    k.resource = `${folder}\\pile_${k.id}.ent`;
    const jsonFile = path.resolve(out, `pile_${k.id}.ent.json`);
    fs.writeFileSync(jsonFile, JSON.stringify(doc));
    await bridge.call("cr2w.fromJson", { outFile: path.join(archive, ...k.resource.split("\\")), jsonFile });
    fs.rmSync(jsonFile);
    console.log(`  ${k.resource}: the pile in ${swapped} places, ${off} other mesh components switched off`);
  }

  const xls = [];
  const groups = [];
  for (const [ci, count] of counts.entries()) {
    for (const [ki, k] of kinds.entries()) {
      const side = Math.ceil(Math.sqrt(count));
      const corner = [origin[0] + ki * Apart, origin[1] - ci * Apart];
      const objects = [];
      for (let n = 0; n < count; n++) {
        const at = [corner[0] + (n % side) * Spacing, corner[1] - Math.floor(n / side) * Spacing, Z];
        objects.push({ id: `${k.id}_${n}`, kind: k.set ? "entity" : "mesh", resource: k.set ? k.resource : pile, appearance: "default", transform: { position: at, rotation: [0, 0, 0, 1], scale: [1, 1, 1] }, streaming: { primary: 300, secondary: 300 } });
      }
      const name = `edgebuilder_lod_cost_${k.id}_${count}`;
      const t = Date.now();
      const built = await bridge.call("sector.build", { project, scene: { format: 1, name, game: "2.5", groups: [], objects }, root: archive });
      xls.push(built.xl);
      const middle = [corner[0] + ((side - 1) * Spacing) / 2, corner[1] - ((Math.ceil(count / side) - 1) * Spacing) / 2, Z];
      groups.push({ name, count, kind: k.id, note: k.note, middle, width: (side - 1) * Spacing });
      console.log(`  ${name}: ${built.nodes} nodes in ${((Date.now() - t) / 1000).toFixed(1)} s; warnings: ${built.warnings.length ? built.warnings.slice(0, 3).join("; ") : "none"}`);
    }
  }

  const archiveDir = path.join(mod, "archive", "pc", "mod");
  fs.mkdirSync(archiveDir, { recursive: true });
  await bridge.call("project.pack", { dir: archive, outDir: archiveDir, modName: "edgebuilder_lod_probe_3" });
  for (const xl of xls) fs.copyFileSync(xl, path.join(archiveDir, path.basename(xl)));
  console.log("groups (the middle of each grid; a square this wide):");
  for (const g of groups) console.log(`  ${g.name}: ${g.note}, middle ${g.middle.map((v) => v.toFixed(1)).join(", ")}, ${g.width.toFixed(0)} m wide`);
  console.log(`mod folder: ${mod}`);
  for (const f of fs.readdirSync(archiveDir)) console.log(`  archive\\pc\\mod\\${f} (${fs.statSync(path.join(archiveDir, f)).size} bytes)`);
} catch (e) {
  console.error(String(e?.message ?? e).slice(0, 1500));
  console.error(bridge.log.slice(-12).join("\n").slice(0, 1500));
  process.exitCode = 1;
} finally {
  bridge.stop();
}
