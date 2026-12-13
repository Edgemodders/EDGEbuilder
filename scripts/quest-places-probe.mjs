// Quest places probe, round 1 (B4c-0): does the game use quest places a mod's sector holds?
// docs/quest-places.md has the questions (Q-1 to Q-9); docs/testing.md, "B4c-0 Quest places probe", the steps.
// Round 1 answers Q-1 to Q-5 and gives Q-6 its spot: a map marker, trigger areas, a spot.
// Round 2 (the stage: a community, an empty crowd area, a prefab variant) comes after it.
//
// sector.build writes plain mesh nodes, so each place is first written as a stand-in crate with the place's
// `ref`, which gives its entry the right global id, and then its node is rewritten here through CR2W JSON.
// The node shapes are the game's own classes, with every value set by this script (docs/quest-places.md,
// "What the game uses"); no game file is copied.
//
// Two sectors, as two scenes: `edgebuilder_quest_probe` (an Exterior block, as any bake) and
// `edgebuilder_quest_probe_prefab` (its block's descriptor turned into a Quest one with its own prefab).
// One .xl lists both blocks.
//   npm run build
//   node scripts/quest-places-probe.mjs <out folder> [--x X --y Y --z Z] [--yaw DEGREES]
// --yaw is the way the row runs (the game's yaw: 0 north, 90 west). The default is the Watson street of
// the bake probes, going west. EDGEBUILDER_BRIDGE and EDGEBUILDER_GAME as for the smoke test.
// Writes <out>/project, <out>/mod (archive\pc\mod\..., for EDGEdeck) and <out>/refs.json, the NodeRefs
// the test quest uses (EDGEquest #13).
import * as fs from "node:fs";
import * as path from "node:path";
import { BridgeClient, isGameFolder } from "../dist/core.mjs";

const args = process.argv.slice(2);
const out = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const exe = process.env.EDGEBUILDER_BRIDGE;
const game = [process.env.EDGEBUILDER_GAME, "E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077", "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077"].find((p) => p && isGameFolder(p));
if (!out || !exe || !game) {
  console.error("usage: EDGEBUILDER_BRIDGE=<REDbridge.exe> node scripts/quest-places-probe.mjs <out folder> [--x X --y Y --z Z] [--yaw DEGREES]");
  process.exit(2);
}
const num = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const start = [num("x", -1439.15), num("y", 1214.04), num("z", 23.07)];
const yaw = (num("yaw", 90) * Math.PI) / 180;
const along = [-Math.sin(yaw), Math.cos(yaw)];
// The row's own heading as a quaternion about the vertical, so a turned area turns with the row.
const turn = (degrees) => {
  const h = ((num("yaw", 90) + degrees) * Math.PI) / 360;
  return [0, 0, Math.sin(h), Math.cos(h)];
};

const name = "edgebuilder_quest_probe";
const prefabScene = "edgebuilder_quest_probe_prefab";
const crate = "base\\environment\\decoration\\containers\\cargo\\cargo_crate\\cargo_crate_a.mesh";
const standing = "base\\workspots\\common\\ground\\generic__stand_ground__wait__03.workspot";

// The two forms of a reference Q-4 compares. A: EDGEbuilder's own, as its bakes write today. B: a game-style
// path. A node's global id is the FNV-1a 64 of its reference with every # left out (as REDbridge reads the
// game's sectors); the quest writes B with its #.
const formA = (id) => `edgebuilder/${name}/${id}`;
const formB = (id) => `$/mod/edgebuilder/${name}/#${id}`;
const prefabRef = `$/mod/edgebuilder/${name}/#${prefabScene}`;
const unhashed = (text) => text.replaceAll("#", "");
function fnv(text) {
  let h = 0xcbf29ce484222325n;
  for (const c of Buffer.from(text, "utf8")) h = BigInt.asUintN(64, (h ^ BigInt(c)) * 0x100000001b3n);
  return h;
}

const cname = (value) => ({ $type: "CName", $storage: "string", $value: value });
const nodeRef = (text) => ({ $type: "NodeRef", $storage: text ? "string" : "uint64", $value: text ?? "0" });
const common = (debug) => ({
  debugName: cname(`{${debug}}`),
  isHostOnly: 0,
  isVisibleInGame: 1,
  proxyScale: null,
  sourcePrefabHash: "0",
  tag: "None",
  tagExt: "None",
});

// An area's outline: the corner count, each corner as x, y, z, w (w = 1), then the height (Q-5).
function outlineBuffer(corners, height) {
  const b = Buffer.alloc(4 + corners.length * 16 + 4);
  let o = b.writeUInt32LE(corners.length, 0);
  for (const [x, y] of corners) {
    o = b.writeFloatLE(x, o);
    o = b.writeFloatLE(y, o);
    o = b.writeFloatLE(0, o);
    o = b.writeFloatLE(1, o);
  }
  b.writeFloatLE(height, o);
  return b.toString("base64");
}
const square = (half) => [[-half, -half], [half, -half], [half, half], [-half, half]];

let handles = 9000;
const handle = () => String(handles++);

function marker(id) {
  return {
    $type: "worldStaticMarkerNode",
    data: { HandleId: handle(), Data: { $type: "worldNullMarker" } },
    ...common(id),
    isEnabled: 1,
    tags: { $type: "redTagList", tags: [cname(id)] },
  };
}

function area(id, half, height, corners = square(half)) {
  return {
    $type: "worldTriggerAreaNode",
    color: { $type: "Color", Alpha: 128, Blue: 0, Green: 230, Red: 252 },
    ...common(id),
    notifiers: [{ HandleId: handle(), Data: { $type: "questTriggerNotifier_Quest", excludeChannels: 0, includeChannels: "TC_Default", isEnabled: 1 } }],
    outline: {
      HandleId: handle(),
      Data: {
        $type: "AreaShapeOutline",
        buffer: outlineBuffer(corners, height),
        height,
        points: corners.map(([x, y]) => ({ $type: "Vector3", X: x, Y: y, Z: 0 })),
      },
    },
  };
}

function spot(id) {
  return {
    $type: "worldAISpotNode",
    crowdBlacklist: { $type: "redTagList", tags: [] },
    crowdWhitelist: { $type: "redTagList", tags: [] },
    ...common(id),
    disableBumps: 0,
    isWorkspotInfinite: 0,
    isWorkspotStatic: 0,
    lookAtTarget: nodeRef(),
    markings: [cname("edgebuilder_probe_spot")],
    spot: {
      HandleId: handle(),
      Data: {
        $type: "AIActionSpot",
        ActorBodytypeE3: "Undefined",
        clippingSpaceOrientation: 180,
        clippingSpaceRange: 120,
        enabledWhenMasterOccupied: 0,
        masterNodeRef: nodeRef(),
        resource: { DepotPath: { $type: "ResourcePath", $storage: "string", $value: standing }, Flags: "Soft" },
        snapToGround: 1,
        useClippingSpace: 0,
      },
    },
    spotDef: null,
    useCrowdBlacklist: 0,
    useCrowdWhitelist: 0,
  };
}

// What each kind's entry gets, from the game's own (flags, streaming priority).
const Entry = {
  marker: { flags: "FLAG_AllowForceStreamIn", priority: "1", streaming: 512 },
  area: { flags: "FLAG_AllowForceStreamIn, FLAG_Quest", priority: "255", streaming: 100 },
  spot: { flags: "FLAG_AllowForceStreamIn, FLAG_Quest", priority: "1", streaming: 150 },
  crate: null,
};

// Going along the row (metres from the start). `quest` is the text a quest file writes; `ref` what the
// bake hashes (the same text, with no #). Q-5's areas are 4 m across, 3 m high, unless said.
const places = [
  { id: "landmark", kind: "crate", at: 0, note: "a crate, to find the row", ref: formA("landmark") },
  { id: "marker_a", kind: "marker", at: 2, form: "A", asks: "Q-3, Q-4", note: "map marker, reference form A" },
  { id: "marker_b", kind: "marker", at: 4, form: "B", asks: "Q-3, Q-4", note: "map marker, reference form B" },
  { id: "area_a", kind: "area", at: 9, form: "A", asks: "Q-1, Q-4, Q-5", note: "trigger area in the Exterior block, form A, 4 x 4 x 3 m", make: () => area("area_a", 2, 3) },
  { id: "area_b", kind: "area", at: 16, form: "B", asks: "Q-1, Q-4", note: "trigger area in the Exterior block, form B, 4 x 4 x 3 m", make: () => area("area_b", 2, 3) },
  { id: "area_scaled", kind: "area", at: 23, form: "A", asks: "Q-5", note: "trigger area, a 2 m square that its entry scales 1.5 across and 3 along: 3 m across the row, 6 m along it, 3 m high", make: () => area("area_scaled", 1, 3), scale: [1.5, 3, 1], rotation: turn(0) },
  { id: "area_turned", kind: "area", at: 31, form: "A", asks: "Q-5", note: "trigger area, its own corners: 2 m across, 6 m long, turned 45 degrees off the row", corners: [[-1, -3], [1, -3], [1, 3], [-1, 3]], rotation: turn(45) },
  { id: "spot", kind: "spot", at: 38, form: "A", asks: "Q-6", note: "a spot: standing and waiting, facing along the row", rotation: turn(0) },
  { id: "area_quest", kind: "area", at: 45, prefab: true, asks: "Q-2, Q-4", note: "trigger area in the Quest block, under the probe's own prefab", make: () => area("area_quest", 2, 3) },
];
for (const p of places) {
  p.position = [start[0] + along[0] * p.at, start[1] + along[1] * p.at, start[2]];
  if (!p.ref) {
    p.quest = p.prefab ? `${prefabRef}/#${p.id}` : p.form === "B" ? formB(p.id) : formA(p.id);
    p.ref = unhashed(p.quest);
  }
}
// area_turned: its own corners, a 2 x 6 m rectangle.
{
  const t = places.find((p) => p.id === "area_turned");
  t.make = () => area("area_turned", 1, 3, t.corners);
}

const project = path.resolve(out, "project");
const mod = path.resolve(out, "mod");
fs.rmSync(path.resolve(out), { recursive: true, force: true });
fs.mkdirSync(project, { recursive: true });

const sceneOf = (sceneName, list) => ({
  format: 1,
  name: sceneName,
  game: "2.5",
  groups: [],
  objects: list.map((p) => ({
    id: p.id,
    ref: p.ref,
    kind: "mesh",
    resource: crate,
    appearance: "default",
    transform: { position: p.position, rotation: p.rotation ?? [0, 0, 0, 1], scale: p.scale ?? [1, 1, 1] },
    streaming: Entry[p.kind] ? { primary: Entry[p.kind].streaming, secondary: Entry[p.kind].streaming } : { primary: 120, secondary: 96 },
  })),
});

const bridge = new BridgeClient(exe, game);
bridge.start();
try {
  const info = await bridge.info();
  console.log(`REDbridge ${info.version}, game ${info.gameVersion ?? "?"}, ${info.files} files`);
  const xls = [];
  const blocks = [];
  for (const [sceneName, list] of [[name, places.filter((p) => !p.prefab)], [prefabScene, places.filter((p) => p.prefab)]]) {
    const built = await bridge.call("sector.build", { project, scene: sceneOf(sceneName, list) });
    console.log(`${sceneName}: ${built.nodes} nodes; warnings: ${built.warnings.length ? built.warnings.join("; ") : "none"}`);
    xls.push(built.xl);
    blocks.push(built.blockPath);

    const jsonFile = path.resolve(out, "sector.json");
    await bridge.call("cr2w.fileToJson", { file: built.sector, outFile: jsonFile });
    const doc = JSON.parse(fs.readFileSync(jsonFile, "utf8"));
    const sector = doc.Data.RootChunk;
    list.forEach((p, n) => {
      const entry = sector.nodeData.Data[n];
      const wrote = BigInt(entry.globalNodeId.hash);
      if (wrote !== fnv(p.ref)) throw new Error(`${p.id}: sector.build wrote id ${wrote}, FNV-1a 64 of '${p.ref}' is ${fnv(p.ref)}`);
      p.id64 = String(wrote);
      const e = Entry[p.kind];
      if (!e) return;
      sector.nodes[n].Data = p.make ? p.make() : p.kind === "marker" ? marker(p.id) : spot(p.id);
      entry.nodeFlags = e.flags;
      entry.streamingPriority = e.priority;
      // Not a mesh: it streams from its own place, as the game's quest nodes do.
      const at = { $type: "Vector3", X: p.position[0], Y: p.position[1], Z: p.position[2] };
      entry.streamingRefPoint = at;
      entry.secondaryRefPointPosition = at;
    });
    if (sceneName === prefabScene) sector.category = "Quest";
    fs.writeFileSync(jsonFile, JSON.stringify(doc));
    await bridge.call("cr2w.fromJson", { outFile: built.sector, jsonFile });

    if (sceneName === prefabScene) {
      await bridge.call("cr2w.fileToJson", { file: built.block, outFile: jsonFile });
      const blockDoc = JSON.parse(fs.readFileSync(jsonFile, "utf8"));
      const d = blockDoc.Data.RootChunk.descriptors[0];
      d.category = "Quest";
      d.questPrefabNodeRef = nodeRef(prefabRef);
      fs.writeFileSync(jsonFile, JSON.stringify(blockDoc));
      await bridge.call("cr2w.fromJson", { outFile: built.block, jsonFile });
      await bridge.call("cr2w.fileToJson", { file: built.block, outFile: jsonFile });
      const back = JSON.parse(fs.readFileSync(jsonFile, "utf8")).Data.RootChunk.descriptors[0];
      console.log(`  block: category ${back.category}, prefab ${JSON.stringify(back.questPrefabNodeRef)}`);
      if (back.category !== "Quest") throw new Error("the prefab's block did not keep category Quest");
    }

    // It reads back as written: each node's class and place, an area's outline.
    await bridge.call("cr2w.fileToJson", { file: built.sector, outFile: jsonFile });
    const again = JSON.parse(fs.readFileSync(jsonFile, "utf8")).Data.RootChunk;
    console.log(`  sector: category ${again.category}`);
    again.nodes.forEach((x, n) => {
      const p = list[n];
      const node = x.Data;
      const want = { marker: "worldStaticMarkerNode", area: "worldTriggerAreaNode", spot: "worldAISpotNode", crate: "worldMeshNode" }[p.kind];
      if (node.$type !== want) throw new Error(`${p.id}: read back ${node.$type}, wrote ${want}`);
      // The buffer's last float is the height the game reads; the `height` field reads back as 2 whatever
      // is written (2 is its default), so it is not the one to trust.
      const raw = node.outline?.Data ? Buffer.from(node.outline.Data.buffer, "base64") : null;
      const shape = raw ? `, ${raw.readUInt32LE(0)} corners, height ${raw.readFloatLE(raw.length - 4)} in the buffer (field ${node.outline.Data.height})` : "";
      console.log(`  ${p.id}: ${node.$type}, flags ${again.nodeData.Data[n].nodeFlags}${shape} (${p.note})`);
    });
    fs.rmSync(jsonFile);
  }

  // One .xl for both blocks.
  const archiveDir = path.join(mod, "archive", "pc", "mod");
  fs.mkdirSync(archiveDir, { recursive: true });
  for (const x of xls) fs.rmSync(x);
  await bridge.call("project.pack", { dir: path.join(project, "source", "archive"), outDir: archiveDir, modName: name });
  const xl = [
    `# EDGEbuilder's quest places probe, round 1 (docs/testing.md, "B4c-0 Quest places probe").`,
    `# ArchiveXL merges both streaming blocks into the world's: the Exterior one and the Quest prefab's.`,
    `streaming:`,
    `  blocks:`,
    ...blocks.map((b) => `    - ${b}`),
    ``,
  ].join("\n");
  fs.writeFileSync(path.join(archiveDir, `${name}.archive.xl`), xl);
  console.log(`mod folder: ${mod}`);
  for (const f of fs.readdirSync(archiveDir)) console.log(`  archive\\pc\\mod\\${f} (${fs.statSync(path.join(archiveDir, f)).size} bytes)`);

  // The references the test quest uses.
  const refs = {
    note: "EDGEbuilder's quest places probe, round 1. `quest` is the NodeRef text a quest file writes; `id` the node's global id (FNV-1a 64 of `quest` with every # left out).",
    prefab: prefabRef,
    prefabId: String(fnv(unhashed(prefabRef))),
    places: places.filter((p) => Entry[p.kind]).map((p) => ({ name: p.id, kind: p.kind, form: p.prefab ? "B, under the prefab" : p.form, quest: p.quest, id: p.id64, position: p.position.map((v) => Number(v.toFixed(2))), asks: p.asks, note: p.note })),
  };
  fs.writeFileSync(path.resolve(out, "refs.json"), JSON.stringify(refs, null, 2) + "\n");
  console.log(`references: ${path.resolve(out, "refs.json")}`);
  for (const p of refs.places) console.log(`  ${p.name.padEnd(12)} ${p.quest}`);
  console.log(`  prefab       ${refs.prefab}`);
} catch (e) {
  console.error(String(e?.message ?? e).slice(0, 1500));
  console.error(bridge.log.slice(-12).join("\n").slice(0, 1500));
  process.exitCode = 1;
} finally {
  bridge.stop();
}
