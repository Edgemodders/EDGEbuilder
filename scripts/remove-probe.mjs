// Remove anything, R0's half outside the game (docs/world-objects.md, "Remove anything (R0, R1)").
// What stands near a point, read from the game's sectors through REDbridge: per node kind, entries and the
// copies one entry places (R-1, R-6); where collision is kept and whether a mesh's own collision can be found
// by place (R-2); far stand-ins in coarser sectors (R-3); occluders (R-4).
//   npm run build
//   node scripts/remove-probe.mjs [--x X --y Y --z Z] [--r METRES] [--out report.json]
// The default point is the Watson street of the bake probes. EDGEBUILDER_BRIDGE and EDGEBUILDER_GAME as for
// the smoke test. Reads only; writes nothing but the report.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { BridgeClient, isGameFolder } from "../dist/core.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const exe = process.env.EDGEBUILDER_BRIDGE;
const game = [process.env.EDGEBUILDER_GAME, "E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077", "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077"].find((p) => p && isGameFolder(p));
if (!exe || !game) {
  console.error("usage: EDGEBUILDER_BRIDGE=<REDbridge.exe> node scripts/remove-probe.mjs [--x X --y Y --z Z] [--r METRES] [--out report.json]");
  process.exit(2);
}
const at = [Number(opt("x", -1439.15)), Number(opt("y", 1214.04)), Number(opt("z", 23.07))];
const r = Number(opt("r", 30));
const out = opt("out", null);

const near = (it) => {
  const boxes = it.instanceBounds ?? (it.bounds ? [it.bounds] : null);
  if (boxes) return boxes.some((b) => b.min.every((v, k) => v <= at[k] + r) && b.max.every((v, k) => v >= at[k] - r));
  const p = it.transform.position;
  return Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) <= r;
};
const inside = (b, p, pad = 0.05) => p.every((v, k) => v >= b.min[k] - pad && v <= b.max[k] + pad);
const volume = (b) => (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]) * (b.max[2] - b.min[2]);
const isMesh = (kind) => /Mesh/.test(kind) && !/Proxy|Occluder|Collision/.test(kind);

const bridge = new BridgeClient(exe, game);
bridge.start();
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "remove-probe-"));
try {
  const info = await bridge.info();
  console.log(`REDbridge ${info.version}; point ${at.join(", ")}, ${r} m`);
  const found = await bridge.call("sector.find", { box: { min: at.map((v) => v - r), max: at.map((v) => v + r) } });
  const report = { point: at, radius: r, sectors: [] };

  for (const s of found.sectors) {
    const nodes = await bridge.call("sector.nodes", { path: s.path, bounds: true });
    const items = nodes.items.filter(near);
    if (!items.length) continue;
    const kinds = {};
    for (const it of items) {
      const k = (kinds[it.kind] ??= { entries: 0, copies: 0, manyCopies: 0, farOnly: 0 });
      k.entries++;
      k.copies += it.instances?.length ?? 1;
      if ((it.instances?.length ?? 1) > 1) k.manyCopies++;
      if (it.hide?.near) k.farOnly++;
    }
    const entry = { path: s.path, kind: s.kind, level: s.level, near: items.length, kinds };

    // R-2: the sector's cooked collision, actor by actor, each given to the smallest mesh box that holds it.
    if (s.level === 0 && kinds.worldCookedCollisionNode) {
      const file = path.join(scratch, "sector.json");
      await bridge.call("cr2w.toJson", { path: s.path, outFile: file });
      const root = JSON.parse(fs.readFileSync(file, "utf8")).Data.RootChunk;
      fs.rmSync(file);
      const actors = [];
      for (const n of root.nodes.map((x) => x.Data).filter((x) => x.$type === "worldCookedCollisionNode")) {
        n.compiledData.Data.CollisionNodes.forEach((inner, k) =>
          inner.actors.forEach((a, i) => {
            const p = a.transform.Position;
            actors.push({ inner: k, actor: i, of: inner.actors.length, at: [p.x.Bits / 131072, p.y.Bits / 131072, p.z.Bits / 131072] });
          }),
        );
      }
      const meshes = nodes.items.filter((it) => isMesh(it.kind) && (it.instanceBounds ?? it.bounds));
      const owners = new Map();
      for (const a of actors) {
        let best = null;
        for (const m of meshes) {
          for (const b of m.instanceBounds ?? [m.bounds]) {
            if (inside(b, a.at) && (!best || volume(b) < best.v)) best = { m, v: volume(b) };
          }
        }
        if (best) owners.set(best.m, (owners.get(best.m) ?? 0) + 1);
      }
      const byKind = {};
      for (const m of meshes.filter(near)) {
        const k = (byKind[m.kind] ??= { entries: 0, withOwnActors: 0 });
        k.entries++;
        if (owners.has(m)) k.withOwnActors++;
      }
      const given = [...owners.values()].reduce((x, y) => x + y, 0);
      entry.collision = { actors: actors.length, innerNodes: new Set(actors.map((a) => a.inner)).size, largestInner: Math.max(...actors.map((a) => a.of)), givenToAMesh: given, inNoMeshBox: actors.length - given, byKind };
    }
    report.sectors.push(entry);
    const c = entry.collision ? `; collision: ${entry.collision.actors} actors in ${entry.collision.innerNodes} entries, ${entry.collision.inNoMeshBox} in no mesh's box` : "";
    console.log(`level ${s.level} ${s.kind} ${path.basename(s.path)}: ${items.length} near${c}`);
  }

  // The summary: per level, the kinds that draw, and which of them only show from far.
  const sum = {};
  for (const s of report.sectors) {
    for (const [kind, k] of Object.entries(s.kinds)) {
      const t = ((sum[s.level] ??= {})[kind] ??= { entries: 0, copies: 0, manyCopies: 0, farOnly: 0 });
      for (const f of Object.keys(t)) t[f] += k[f];
    }
  }
  report.byLevel = sum;
  for (const [level, kinds] of Object.entries(sum)) {
    const drawn = Object.entries(kinds).filter(([kind]) => /Mesh|Decal|Occluder/.test(kind));
    console.log(`level ${level}: ${drawn.map(([kind, k]) => `${kind.replace(/^world/, "")} ${k.entries}${k.copies > k.entries ? ` (${k.copies} copies)` : ""}${k.farOnly ? ` [${k.farOnly} far only]` : ""}`).join(", ")}`);
  }
  for (const s of report.sectors.filter((x) => x.collision)) {
    console.log(`collision in ${path.basename(s.path)}: ${JSON.stringify(s.collision.byKind)}`);
  }
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1) + "\n");
} catch (e) {
  console.error(String(e?.message ?? e).slice(0, 1500));
  console.error(bridge.log.slice(-12).join("\n").slice(0, 1500));
  process.exitCode = 1;
} finally {
  bridge.stop();
  fs.rmSync(scratch, { recursive: true, force: true });
}
