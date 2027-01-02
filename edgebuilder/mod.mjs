// Built from src/ by build.mjs; edit the TypeScript, not this file.

// src/mod.ts
import * as fs11 from "node:fs";
import * as os2 from "node:os";
import * as path13 from "node:path";
import { createHash as createHash2 } from "node:crypto";
import { spawn as spawn2 } from "node:child_process";
import { api, archives, channel, game, kernel, pkg, service, ui, world as world2 } from "rednode";

// src/bridge.ts
import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
var BridgeError = class extends Error {
};
var KernelBridge = class {
  constructor(handle) {
    this.handle = handle;
  }
  running = true;
  info() {
    return this.handle.call("bridge.info");
  }
  list(prefix, offset, limit = 5e3) {
    return this.handle.call("archive.list", { prefix, offset, limit });
  }
  meshInfoMany(paths, from) {
    return this.handle.call("mesh.infoMany", { paths, ...from });
  }
  openMod(archivePath) {
    return this.handle.call("archive.openMod", { path: archivePath });
  }
  sectorBuild(params) {
    return this.handle.call("sector.build", { ...params });
  }
  tweakRecords(query) {
    return this.handle.call("tweakdb.records", { ...query });
  }
  call(method, params) {
    return this.handle.call(method, params);
  }
  stop() {
  }
};
var BridgeClient = class {
  constructor(exe, gameDir2, dotnetRoot = defaultDotnetRoot()) {
    this.exe = exe;
    this.gameDir = gameDir2;
    this.dotnetRoot = dotnetRoot;
  }
  process;
  buffer = Buffer.alloc(0);
  nextId = 1;
  pending = /* @__PURE__ */ new Map();
  log = [];
  onExit;
  get running() {
    return this.process !== void 0 && this.process.exitCode === null && !this.process.killed;
  }
  start() {
    if (this.running) return;
    const env = { ...process.env };
    if (this.dotnetRoot) env.DOTNET_ROOT = this.dotnetRoot;
    const args = this.gameDir ? ["--game", this.gameDir] : [];
    const child = spawn(this.exe, args, { env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    this.process = child;
    child.stderr.on("data", (chunk) => {
      for (const line of chunk.toString("utf8").split(/\r?\n/)) {
        if (line.trim()) {
          this.log.push(line);
          if (this.log.length > 200) this.log.shift();
        }
      }
    });
    child.stdout.on("data", (chunk) => this.receive(chunk));
    child.on("exit", (code) => {
      for (const p of this.pending.values()) p.reject(new BridgeError(`REDbridge exited (${code ?? "signal"})`));
      this.pending.clear();
      this.onExit?.(code);
    });
    child.on("error", (err) => {
      for (const p of this.pending.values()) p.reject(err);
      this.pending.clear();
    });
  }
  stop() {
    if (this.process && this.process.exitCode === null) {
      this.process.stdin?.end();
      const p = this.process;
      setTimeout(() => {
        if (p.exitCode === null) p.kill();
      }, 2e3).unref();
    }
    this.process = void 0;
  }
  call(method, params) {
    if (!this.running) return Promise.reject(new BridgeError("REDbridge is not running"));
    const id = this.nextId++;
    const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", id, method, params: params ?? {} }), "utf8");
    return new Promise((resolve6, reject) => {
      this.pending.set(id, { resolve: resolve6, reject });
      this.process.stdin.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r
\r
`, "ascii"), body]));
    });
  }
  receive(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    for (; ; ) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n");
      if (headerEnd < 0) return;
      const header = this.buffer.subarray(0, headerEnd).toString("ascii");
      const m = /content-length:\s*(\d+)/i.exec(header);
      if (!m) {
        this.buffer = this.buffer.subarray(headerEnd + 4);
        continue;
      }
      const length = Number(m[1]);
      const start = headerEnd + 4;
      if (this.buffer.length < start + length) return;
      const text2 = this.buffer.subarray(start, start + length).toString("utf8");
      this.buffer = this.buffer.subarray(start + length);
      let msg;
      try {
        msg = JSON.parse(text2);
      } catch {
        continue;
      }
      if (typeof msg.id !== "number") continue;
      const p = this.pending.get(msg.id);
      if (!p) continue;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new BridgeError(msg.error.message ?? "REDbridge error"));
      else p.resolve(msg.result);
    }
  }
  info() {
    return this.call("bridge.info");
  }
  list(prefix, offset, limit = 5e3) {
    return this.call("archive.list", { prefix, offset, limit });
  }
  meshInfoMany(paths, from) {
    return this.call("mesh.infoMany", { paths, ...from });
  }
  openMod(archivePath) {
    return this.call("archive.openMod", { path: archivePath });
  }
  sectorBuild(params) {
    return this.call("sector.build", { ...params });
  }
  tweakRecords(query) {
    return this.call("tweakdb.records", { ...query });
  }
};
function defaultDotnetRoot() {
  const root = path.join(process.env.LOCALAPPDATA ?? "", "Microsoft", "dotnet");
  try {
    const has10 = fs.readdirSync(path.join(root, "shared", "Microsoft.NETCore.App")).some((v2) => v2.startsWith("10."));
    return has10 ? root : void 0;
  } catch {
    return void 0;
  }
}
function compareTags(a, b) {
  const pa = a.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pb[i] ?? 0) !== (pa[i] ?? 0)) return (pb[i] ?? 0) - (pa[i] ?? 0);
  return 0;
}
function findBridge(setting) {
  if (setting && fs.existsSync(setting)) return setting;
  const appData = process.env.APPDATA ?? "";
  for (const code of ["Code", "Code - Insiders", "VSCodium"]) {
    const dir = path.join(appData, code, "User", "globalStorage", "edgemodders.edgedeck", "bridge");
    try {
      const tags = fs.readdirSync(dir).filter((t) => fs.existsSync(path.join(dir, t, "REDbridge.exe")));
      tags.sort(compareTags);
      if (tags.length) return path.join(dir, tags[0], "REDbridge.exe");
    } catch {
    }
  }
  return void 0;
}
function isGameFolder(dir) {
  return !!dir && fs.existsSync(path.join(dir, "bin", "x64", "Cyberpunk2077.exe"));
}

// src/index.ts
import * as fs2 from "node:fs";
import * as path2 from "node:path";

// src/explore.ts
function exploreSegments(root, assetPath) {
  if (root !== "people") return assetPath.split("\\");
  const name = assetPath.replace(/^character\./i, "");
  const cut2 = name.indexOf("_");
  return cut2 > 0 ? [name.slice(0, cut2).toLowerCase(), assetPath] : [assetPath];
}

// src/index.ts
var IndexPrefixes = ["base\\environment", "ep1\\environment", "base\\items", "ep1\\items", "base\\gameplay\\devices"];
var PageSize = 5e3;
var AssetIndex = class {
  constructor(dir) {
    this.dir = dir;
  }
  entries = [];
  info = {};
  game = "";
  file = "";
  /** Mods' and the open project's assets (B2c), searched beside the game's. */
  extra = [];
  /** The game's people (B3c, npcs.ts), searched with the game's own files. */
  npcs = [];
  gamePaths;
  /** Loads the index for this game, if one was built. */
  load(game2) {
    this.game = game2;
    this.file = path2.join(this.dir, `${game2}.json`);
    try {
      const data = JSON.parse(fs2.readFileSync(this.file, "utf8"));
      if (data.format !== 1 || !Array.isArray(data.entries)) return false;
      this.entries = unique(data.entries);
      this.info = data.info ?? {};
      this.gamePaths = void 0;
      return true;
    } catch {
      return false;
    }
  }
  /** Loads the newest index on disk, for searching before REDbridge says which game this is. */
  loadNewest() {
    let newest;
    try {
      for (const f of fs2.readdirSync(this.dir)) {
        if (!f.endsWith(".json")) continue;
        const t = fs2.statSync(path2.join(this.dir, f)).mtimeMs;
        if (!newest || t > newest.t) newest = { game: f.slice(0, -5), t };
      }
    } catch {
      return false;
    }
    return newest ? this.load(newest.game) : false;
  }
  save() {
    fs2.mkdirSync(this.dir, { recursive: true });
    const data = { format: 1, game: this.game, built: (/* @__PURE__ */ new Date()).toISOString(), entries: this.entries, info: this.info };
    fs2.writeFileSync(this.file, JSON.stringify(data));
  }
  /** Reads the index from the game through the bridge. Pages of 5,000 files per folder prefix. */
  async build(bridge2, game2, progress2) {
    this.game = game2;
    this.file = path2.join(this.dir, `${game2}.json`);
    const entries = [];
    for (const prefix of IndexPrefixes) {
      let offset = 0;
      let total = 0;
      do {
        const page = await bridge2.list(prefix, offset, PageSize);
        total = page.total;
        for (const f of page.items) {
          const kind = kindOf(f.name);
          if (kind) entries.push({ path: f.name, kind, size: f.size });
        }
        offset += page.items.length;
        progress2?.(`${prefix}: ${Math.min(offset, total).toLocaleString()} of ${total.toLocaleString()} files, ${entries.length.toLocaleString()} assets so far`);
        if (page.items.length === 0) break;
      } while (offset < total);
    }
    entries.sort((a, b) => a.path.localeCompare(b.path));
    this.entries = unique(entries);
    this.gamePaths = void 0;
    this.save();
  }
  /** Whether a path is one of the indexed game files. */
  isGamePath(p) {
    this.gamePaths ??= new Set(this.entries.map((e) => e.path.toLowerCase()));
    return this.gamePaths.has(p.replace(/\//g, "\\").toLowerCase());
  }
  /**
   * Substring search over paths, file-name matches first. Mods' and the project's files come first
   * and also match by their mod's or project's name. With no text, `from` other than game lists them all.
   */
  search(text2, kind, limit = 200, from = "all") {
    const terms = text2.toLowerCase().split(/\s+/).filter(Boolean);
    const out = [];
    const pools = from === "game" ? [this.entries, this.npcs] : from === "all" ? [this.extra, this.entries, this.npcs] : [this.extra];
    for (const pool of pools) {
      for (const e of pool) {
        if (kind !== "all" && e.kind !== kind) continue;
        if (from === "mods" && e.source?.kind !== "mod") continue;
        if (from === "project" && e.source?.kind !== "project") continue;
        const score = this.score(e, terms);
        if (score < 0) continue;
        out.push({ e, score: score + (e.source ? 0.5 : 0) });
        if (out.length > limit * 20) break;
      }
    }
    out.sort((a, b) => b.score - a.score || a.e.path.length - b.e.path.length);
    return out.slice(0, limit).map((x) => x.e);
  }
  /**
   * How well an entry matches every term: 2 for the file name (a person's record or in-game name), 1 for
   * the path or the source's name; -1 when a term misses.
   */
  score(e, terms) {
    const lower = e.kind === "npc" ? e.path.toLowerCase().replace(/^character\./, "") : e.path.toLowerCase();
    const name = e.kind === "npc" ? `${lower} ${(e.name ?? "").toLowerCase()}` : lower.slice(lower.lastIndexOf("\\") + 1);
    const source = e.source?.name.toLowerCase() ?? "";
    let score = 0;
    for (const t of terms) {
      if (name.includes(t)) score += 2;
      else if (lower.includes(t) || source.includes(t)) score += 1;
      else return -1;
    }
    return score;
  }
  /**
   * The Explorer's places (0.14.0): the game's own files, each mod, the open project, and the game's people,
   * with how many assets each holds.
   */
  exploreRoots() {
    const roots = [];
    if (this.entries.length) roots.push({ id: "game", label: "Game", count: this.entries.length });
    const mods = /* @__PURE__ */ new Map();
    let project2;
    for (const e of this.extra) {
      if (e.source?.kind === "mod") mods.set(e.source.name, (mods.get(e.source.name) ?? 0) + 1);
      else if (e.source?.kind === "project") project2 = { name: e.source.name, count: (project2?.count ?? 0) + 1 };
    }
    if (project2) roots.push({ id: "project", label: `Project ${project2.name}`, count: project2.count });
    for (const [name, count] of [...mods].sort((x, y) => x[0].localeCompare(y[0]))) roots.push({ id: `mod:${name}`, label: `Mod ${name}`, count });
    if (this.npcs.length) roots.push({ id: "people", label: "People", count: this.npcs.length });
    return roots;
  }
  /**
   * One folder of an Explorer place: its folders, each with how many assets are under it, and the files
   * directly in it (the first `limit`). With `text`, every file under the folder that matches, as the search does.
   * `dir` is the folder's path inside the place, backslashes, any case; empty for the top.
   */
  explore(root, dir, text2 = "", limit = 400) {
    const want = dir ? dir.toLowerCase().split("\\").filter(Boolean) : [];
    const terms = text2.toLowerCase().split(/\s+/).filter(Boolean);
    const folders = /* @__PURE__ */ new Map();
    const items = [];
    let total = 0;
    for (const e of this.poolOf(root)) {
      const seg = exploreSegments(root, e.path);
      if (seg.length <= want.length) continue;
      let under = true;
      for (let i = 0; i < want.length && under; i++) under = seg[i].toLowerCase() === want[i];
      if (!under) continue;
      if (terms.length) {
        if (this.score(e, terms) < 0) continue;
      } else if (seg.length > want.length + 1) {
        const key = seg[want.length].toLowerCase();
        const f = folders.get(key);
        if (f) f.count++;
        else folders.set(key, { name: seg[want.length], count: 1 });
        continue;
      }
      total++;
      if (items.length < limit) items.push(e);
    }
    const byName = (x, y) => x.localeCompare(y, void 0, { sensitivity: "base", numeric: true });
    items.sort((x, y) => byName(x.path, y.path));
    return { folders: [...folders.values()].sort((x, y) => byName(x.name, y.name)), items, total };
  }
  poolOf(root) {
    if (root === "game") return this.entries;
    if (root === "people") return this.npcs;
    if (root === "project") return this.extra.filter((e) => e.source?.kind === "project");
    if (root.startsWith("mod:")) {
      const name = root.slice(4);
      return this.extra.filter((e) => e.source?.kind === "mod" && e.source.name === name);
    }
    return [];
  }
  /** What the bridge knows about an asset, asked once and remembered. */
  async lookAt(bridge2, assetPath) {
    const known = this.info[assetPath];
    if (known && !known.error && known.hasCollision !== void 0) return known;
    const [r] = await bridge2.meshInfoMany([assetPath]);
    const info = r?.error ? { appearances: [], error: r.error } : { bounds: r?.bounds ?? void 0, appearances: r?.appearances ?? [], hasCollision: r?.hasCollision ?? null };
    this.info[assetPath] = info;
    try {
      this.save();
    } catch {
    }
    return info;
  }
};
function unique(entries) {
  const seen2 = /* @__PURE__ */ new Set();
  return entries.filter((e) => {
    const key = e.path.toLowerCase();
    if (seen2.has(key)) return false;
    seen2.add(key);
    return true;
  });
}
function kindOf(file) {
  const lower = file.toLowerCase();
  if (lower.endsWith(".mesh")) return "mesh";
  if (lower.endsWith(".ent")) return "entity";
  return void 0;
}

// src/npcs.ts
import * as fs3 from "node:fs";
import * as path3 from "node:path";
var PersonBounds = { min: [-0.3, -0.3, 0], max: [0.3, 0.3, 1.8] };
var Flats = ["fullDisplayName", "displayName", "entityTemplatePath", "appearanceName"];
var PageSize2 = 2e3;
function isRecord(assetPath) {
  return /^Character\./i.test(assetPath);
}
function textOf(v2) {
  if (typeof v2 === "string") return v2;
  if (v2 && typeof v2 === "object" && "text" in v2) return String(v2.text ?? "");
  return "";
}
function npcEntry(item) {
  const record = item.path;
  if (!record || !isRecord(record) || record.includes("_inline")) return void 0;
  const f = item.flats ?? {};
  const template = typeof f.entityTemplatePath === "string" ? f.entityTemplatePath : "";
  if (!template) return void 0;
  const name = textOf(f.fullDisplayName) || textOf(f.displayName);
  const look = typeof f.appearanceName === "string" && f.appearanceName !== "None" ? f.appearanceName : "";
  return { path: record, kind: "npc", size: 0, template, ...name && !/^LocKey#/i.test(name) ? { name } : {}, ...look ? { appearance: look } : {} };
}
var NpcList = class {
  /** `dir` is the asset index's folder; the list lives in its `npcs` folder, so the index never reads it. */
  constructor(dir) {
    this.dir = dir;
  }
  entries = [];
  game = "";
  byRecord;
  fileFor(game2) {
    return path3.join(this.dir, "npcs", `${game2}.json`);
  }
  /** Loads the list for this game, if one was read. */
  load(game2) {
    try {
      const data = JSON.parse(fs3.readFileSync(this.fileFor(game2), "utf8"));
      if (data.format !== 1 || !Array.isArray(data.entries)) return false;
      this.take(game2, data.entries);
      return true;
    } catch {
      return false;
    }
  }
  /** Reads every `Character` record from the game's TweakDB, in pages. The first TweakDB call takes about 12 s. */
  async build(bridge2, game2, progress2) {
    const entries = [];
    let offset = 0;
    let total = 0;
    do {
      const page = await bridge2.tweakRecords({ type: "Character", flats: Flats, offset, limit: PageSize2, resolveLocKeys: true });
      total = page.total;
      for (const item of page.items) {
        const e = npcEntry(item);
        if (e) entries.push(e);
      }
      offset += page.items.length;
      progress2?.(`Character records: ${Math.min(offset, total).toLocaleString()} of ${total.toLocaleString()}, ${entries.length.toLocaleString()} people so far`);
      if (!page.items.length) break;
    } while (offset < total);
    entries.sort((a, b) => a.path.localeCompare(b.path));
    this.take(game2, entries);
    fs3.mkdirSync(path3.dirname(this.fileFor(game2)), { recursive: true });
    const data = { format: 1, game: game2, built: (/* @__PURE__ */ new Date()).toISOString(), entries };
    fs3.writeFileSync(this.fileFor(game2), JSON.stringify(data));
  }
  /** The row for a record, any case. */
  find(record) {
    if (!record) return void 0;
    this.byRecord ??= new Map(this.entries.map((e) => [e.path.toLowerCase(), e]));
    return this.byRecord.get(record.toLowerCase());
  }
  take(game2, entries) {
    this.game = game2;
    this.entries = entries;
    this.byRecord = void 0;
  }
};

// src/sources.ts
import * as fs4 from "node:fs";
import * as path4 from "node:path";
var NeedsNewerBridge = "Its size and appearances need REDbridge 0.12.0 or later (EDGEdeck: Get REDbridge); it can still be dropped, with a 1 m box for the gizmo.";
function modArchives(gameDir2) {
  const out = [];
  const loose = path4.join(gameDir2, "archive", "pc", "mod");
  for (const f of list(loose)) if (f.toLowerCase().endsWith(".archive")) out.push({ file: path4.join(loose, f), mod: f.slice(0, -".archive".length) });
  const redmods = path4.join(gameDir2, "mods");
  for (const m of list(redmods)) {
    const dir = path4.join(redmods, m, "archives");
    for (const f of list(dir)) if (f.toLowerCase().endsWith(".archive")) out.push({ file: path4.join(dir, f), mod: m });
  }
  return out;
}
function modFolders(gameDir2) {
  return [path4.join(gameDir2, "archive", "pc", "mod"), path4.join(gameDir2, "mods")];
}
function isSectorPath(p) {
  return p.toLowerCase().endsWith(".streamingsector");
}
function sectorKey(p) {
  return p.replace(/\//g, "\\").toLowerCase();
}
function list(dir) {
  try {
    return fs4.readdirSync(dir);
  } catch {
    return [];
  }
}
var ModSources = class {
  constructor(cacheFile) {
    this.cacheFile = cacheFile;
    try {
      const data = JSON.parse(fs4.readFileSync(cacheFile, "utf8"));
      if (data.format === 1 && data.archives) this.archives = data.archives;
    } catch {
    }
  }
  /** By archive path. */
  archives = {};
  /** The open project's loose files. */
  project = [];
  /** The project's source\archive, where its loose files are read from. */
  projectRoot;
  /** What mesh.info said about the project's files, by file and its time: they change while the modder works. */
  projectInfo = /* @__PURE__ */ new Map();
  get archiveCount() {
    return Object.keys(this.archives).length;
  }
  /** The open project's names (its own and its mod name), lowercased: its packed archive is named by one. */
  projectNames = /* @__PURE__ */ new Set();
  /**
   * Every mod entry, then the project's. A file the project holds and its own packed archive (Import's
   * pack, REDcode's Pack and Play) also holds is one row: the project's, marked `inGame`.
   */
  entries() {
    const out = [];
    const key = (p) => p.replace(/\//g, "\\").toLowerCase();
    const inProject = new Set(this.project.map((e) => key(e.path)));
    const packed = /* @__PURE__ */ new Set();
    for (const [file, a] of Object.entries(this.archives)) {
      const own = this.projectNames.has(a.mod.toLowerCase()) || this.projectNames.has(path4.basename(file).replace(/\.archive$/i, "").toLowerCase());
      for (const e of a.entries) {
        if (own && inProject.has(key(e.path))) packed.add(key(e.path));
        else out.push(e);
      }
    }
    for (const e of this.project) out.push(packed.has(key(e.path)) ? { ...e, source: { ...e.source, inGame: true } } : e);
    return out;
  }
  get modAssets() {
    let n = 0;
    for (const a of Object.values(this.archives)) n += a.entries.length;
    return n;
  }
  /**
   * Reads the mod archives that are new or changed since last time and forgets the ones gone.
   * `isGamePath` says whether a path is one of the game's own files (a mod's file then replaces it).
   * Returns whether anything changed. One unreadable archive is skipped and named in `failed`.
   */
  async refreshMods(bridge2, files, isGamePath, progress2) {
    let changed = false;
    const failed = [];
    const seen2 = /* @__PURE__ */ new Set();
    for (const { file, mod } of files) {
      seen2.add(file);
      let stat;
      try {
        stat = fs4.statSync(file);
      } catch {
        continue;
      }
      const known = this.archives[file];
      if (known && known.size === stat.size && known.mtime === stat.mtimeMs && known.mod === mod && known.sectors) continue;
      progress2?.(`Reading ${path4.basename(file)}`);
      try {
        const archive = await bridge2.openMod(file);
        const entries = [];
        const sectors = [];
        for (const item of archive.items) {
          if (isSectorPath(item.name)) sectors.push(sectorKey(item.name));
          const kind = kindOf(item.name);
          if (!kind) continue;
          const entry = { path: item.name, kind, size: item.size, source: { kind: "mod", name: mod, file } };
          if (isGamePath(item.name)) entry.replaces = true;
          entries.push(entry);
        }
        entries.sort((a, b) => a.path.localeCompare(b.path));
        this.archives[file] = { mod, size: stat.size, mtime: stat.mtimeMs, entries, sectors };
        changed = true;
      } catch (err) {
        failed.push(`${path4.basename(file)}: ${err.message}`);
      }
    }
    for (const file of Object.keys(this.archives)) {
      if (!seen2.has(file)) {
        delete this.archives[file];
        changed = true;
      }
    }
    if (changed) this.save();
    return { changed, failed };
  }
  /** Reads the meshes and entities among the project's loose files, as the game paths they will have once packed. */
  scanProject(project2, isGamePath) {
    this.project = [];
    this.projectSectors.clear();
    if (project2?.archive !== this.projectRoot) this.projectInfo.clear();
    this.projectRoot = project2?.archive;
    this.projectNames = new Set([project2?.name, project2?.modName].filter((n) => !!n).map((n) => n.toLowerCase()));
    if (!project2) return;
    const walk = (dir, rel) => {
      let names;
      try {
        names = fs4.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const d of names) {
        const full = path4.join(dir, d.name);
        const gamePath = rel ? `${rel}\\${d.name}` : d.name;
        if (d.isDirectory()) walk(full, gamePath);
        else {
          if (isSectorPath(d.name)) this.projectSectors.add(sectorKey(gamePath));
          const kind = kindOf(d.name);
          if (!kind) continue;
          let size = 0;
          try {
            size = fs4.statSync(full).size;
          } catch {
          }
          const entry = { path: gamePath, kind, size, source: { kind: "project", name: project2.name, file: full } };
          if (isGamePath(gamePath)) entry.replaces = true;
          this.project.push(entry);
        }
      }
    };
    walk(project2.archive, "");
    this.project.sort((a, b) => a.path.localeCompare(b.path));
  }
  /** The project's streaming sectors (its bakes), as game paths lowercased. */
  projectSectors = /* @__PURE__ */ new Set();
  /**
   * Where REDbridge reads a sector that is not the game's own: the mod archive that holds it (what the game
   * loads), else the project's loose files (a bake not packed yet); undefined for the game's sectors. Without
   * it, sector.nodes looks in the game's archives only and a bake's sector "is not in the loaded archives"
   * (found in game on 2026-12-14).
   */
  sectorSource(sectorPath) {
    const key = sectorKey(sectorPath);
    for (const [file, a] of Object.entries(this.archives)) if (a.sectors?.includes(key)) return { archive: file };
    if (this.projectRoot && this.projectSectors.has(key)) return { root: this.projectRoot };
    return void 0;
  }
  /**
   * The size and appearances of a mod's or the project's file, through REDbridge's mesh.info with
   * the archive or the project folder (REDbridge 0.12.0 and later), asked once per version of the file.
   * An older REDbridge answers with NeedsNewerBridge as the error.
   */
  async lookAt(bridge2, entry) {
    const from = entry.source;
    if (!from) throw new Error(`${entry.path} is a game file`);
    let cache;
    let key = entry.path;
    if (from.kind === "mod") {
      const archive = this.archives[from.file];
      if (!archive) return { appearances: [], error: `${from.name} is no longer installed` };
      cache = archive.info ??= {};
      const known = cache[key];
      if (known && !known.error && known.hasCollision !== void 0) return known;
    } else {
      let mtime2 = 0;
      try {
        mtime2 = fs4.statSync(from.file).mtimeMs;
      } catch {
        return { appearances: [], error: `${entry.path} is no longer in the project` };
      }
      key = `${from.file}|${mtime2}`;
      cache = this.projectInfo;
      const known = cache.get(key);
      if (known && !known.error && known.hasCollision !== void 0) return known;
    }
    let info;
    try {
      const [r] = await bridge2.meshInfoMany([entry.path], from.kind === "mod" ? { archive: from.file } : { root: this.projectRoot });
      if (r?.error && /not in the loaded archives/i.test(r.error)) info = { appearances: [], error: NeedsNewerBridge };
      else info = r?.error ? { appearances: [], error: r.error } : { bounds: r?.bounds ?? void 0, appearances: r?.appearances ?? [], hasCollision: r?.hasCollision ?? null };
    } catch (err) {
      const why = err.message;
      info = { appearances: [], error: /param|argument|signature|method/i.test(why) ? NeedsNewerBridge : why };
    }
    if (cache instanceof Map) cache.set(key, info);
    else {
      cache[key] = info;
      if (!info.error) this.save();
    }
    return info;
  }
  save() {
    try {
      fs4.mkdirSync(path4.dirname(this.cacheFile), { recursive: true });
      const data = { format: 1, archives: this.archives };
      fs4.writeFileSync(this.cacheFile, JSON.stringify(data));
    } catch {
    }
  }
};
function sceneNeeds(resources, sources2) {
  const byPath = /* @__PURE__ */ new Map();
  for (const e of sources2) if (!e.replaces) byPath.set(e.path.toLowerCase(), e);
  const needs = /* @__PURE__ */ new Set();
  for (const r of resources) {
    if (!r) continue;
    const e = byPath.get(r.replace(/\//g, "\\").toLowerCase());
    if (e?.source) needs.add(e.source.kind === "project" ? `${e.source.name} (REDcode project)` : e.source.name);
  }
  return [...needs].sort((a, b) => a.localeCompare(b));
}

// src/math.ts
var add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var len = (a) => Math.hypot(a[0], a[1], a[2]);
var norm = (a) => {
  const l = len(a);
  return l > 1e-9 ? mul(a, 1 / l) : [0, 0, 0];
};
function qMul(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
}
function qNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
function qAxisAngle(axis, degrees) {
  const n = norm(axis);
  const h = degrees * Math.PI / 360;
  const s = Math.sin(h);
  return [n[0] * s, n[1] * s, n[2] * s, Math.cos(h)];
}
function qRotate(q, v2) {
  const u = [q[0], q[1], q[2]];
  const t = mul(cross(u, v2), 2);
  return add(add(v2, mul(t, q[3])), cross(u, t));
}
var v = (r) => [r.X, r.Y, r.Z];
function basisFromMatrix(m) {
  return { pos: v(m.W), right: norm(v(m.X)), fwd: norm(v(m.Y)), up: norm(v(m.Z)) };
}
function qLook(l) {
  return qNorm(qMul(qAxisAngle([0, 0, 1], l.yaw), qAxisAngle([1, 0, 0], l.pitch)));
}
function lookOf(fwd) {
  const f = norm(fwd);
  return { yaw: Math.atan2(-f[0], f[1]) * 180 / Math.PI, pitch: Math.asin(Math.max(-1, Math.min(1, f[2]))) * 180 / Math.PI };
}

// src/paths.ts
var Alpha = 0.5;
var Tiny = 1e-6;
function segmentsOf(path14) {
  const pts = path14.points;
  const n = pts.length;
  if (n < 2) return [];
  const closed = !!path14.closed && n > 2;
  const count = closed ? n : n - 1;
  const at = (i) => pts[(i % n + n) % n].position;
  const out = [];
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % n;
    const p1 = at(i);
    const p2 = at(j);
    const p0 = closed || i > 0 ? at(i - 1) : sub(mul(p1, 2), p2);
    const p3 = closed || j < n - 1 ? at(j + 1) : sub(mul(p2, 2), p1);
    const smooth1 = (pts[i].join ?? "smooth") === "smooth";
    const smooth2 = (pts[j].join ?? "smooth") === "smooth";
    const d1 = Math.pow(len(sub(p1, p0)), Alpha);
    const d2 = Math.pow(len(sub(p2, p1)), Alpha);
    const d3 = Math.pow(len(sub(p3, p2)), Alpha);
    let b1 = p1;
    let b2 = p2;
    if (d2 > Tiny) {
      if (smooth1) b1 = d1 > Tiny ? mul(add(add(mul(p2, d1 * d1), mul(p0, -d2 * d2)), mul(p1, 2 * d1 * d1 + 3 * d1 * d2 + d2 * d2)), 1 / (3 * d1 * (d1 + d2))) : add(p1, mul(sub(p2, p1), 1 / 3));
      if (smooth2) b2 = d3 > Tiny ? mul(add(add(mul(p1, d3 * d3), mul(p3, -d2 * d2)), mul(p2, 2 * d3 * d3 + 3 * d3 * d2 + d2 * d2)), 1 / (3 * d3 * (d3 + d2))) : add(p2, mul(sub(p1, p2), 1 / 3));
    }
    out.push({ from: i, to: j, p: [p1, b1, b2, p2] });
  }
  return out;
}
function bezier(s, u) {
  const [a, b, c, d] = s.p;
  const v2 = 1 - u;
  return add(add(mul(a, v2 * v2 * v2), mul(b, 3 * v2 * v2 * u)), add(mul(c, 3 * v2 * u * u), mul(d, u * u * u)));
}
function samplePath(path14, perSegment = 32) {
  const segs = segmentsOf(path14);
  if (!segs.length) return path14.points.length ? [{ at: path14.points[0].position, along: 0, segment: 0, u: 0 }] : [];
  const out = [{ at: segs[0].p[0], along: 0, segment: 0, u: 0 }];
  segs.forEach((s, k) => {
    const straight = (path14.points[s.from].join ?? "smooth") === "corner" && (path14.points[s.to].join ?? "smooth") === "corner";
    const steps = straight ? 1 : perSegment;
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const at = bezier(s, u);
      const last = out[out.length - 1];
      out.push({ at, along: last.along + len(sub(at, last.at)), segment: k, u });
    }
  });
  return out;
}
function pathLength(path14) {
  const s = samplePath(path14);
  return s.length ? s[s.length - 1].along : 0;
}
function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  let bb = b;
  if (d < 0) {
    d = -d;
    bb = [-b[0], -b[1], -b[2], -b[3]];
  }
  if (d > 0.9995) return qNorm([a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]);
  const th = Math.acos(d);
  const s = Math.sin(th);
  const wa = Math.sin((1 - t) * th) / s;
  const wb = Math.sin(t * th) / s;
  return [a[0] * wa + bb[0] * wb, a[1] * wa + bb[1] * wb, a[2] * wa + bb[2] * wb, a[3] * wa + bb[3] * wb];
}
function facingOn(path14, s, u) {
  const a = path14.points[s.from].facing;
  const b = path14.points[s.to].facing;
  if (a && b) return slerp(a, b, u);
  return a ?? b;
}
function pointAt(path14, distance, samples = samplePath(path14)) {
  if (!samples.length) return void 0;
  const segs = segmentsOf(path14);
  const d = Math.max(0, Math.min(distance, samples[samples.length - 1].along));
  let i = 1;
  while (i < samples.length - 1 && samples[i].along < d) i++;
  const a = samples[Math.max(0, i - 1)];
  const b = samples[Math.min(samples.length - 1, i)];
  const span = b.along - a.along;
  const f = span > Tiny ? (d - a.along) / span : 0;
  const at = add(a.at, mul(sub(b.at, a.at), f));
  const tangent = span > Tiny ? mul(sub(b.at, a.at), 1 / span) : [0, 1, 0];
  if (!segs.length) return { at, facing: path14.points[0]?.facing, tangent };
  const seg = segs[b.segment];
  const u = b.segment === a.segment ? a.u + (b.u - a.u) * f : b.u * f;
  return { at, facing: facingOn(path14, seg, u), tangent };
}
function resample(path14, step2) {
  const samples = samplePath(path14);
  const total = samples.length ? samples[samples.length - 1].along : 0;
  const out = [];
  const s = Math.max(0.05, step2);
  for (let d = 0; d < total; d += s) {
    const p = pointAt(path14, d, samples);
    out.push({ at: p.at, ...p.facing ? { facing: p.facing } : {}, along: d });
  }
  const end = pointAt(path14, total, samples);
  if (end) out.push({ at: end.at, ...end.facing ? { facing: end.facing } : {}, along: total });
  return out;
}
function pathInWorld(path14, t) {
  const rot = t.rotation;
  const s = t.scale;
  return {
    closed: path14.closed,
    points: path14.points.map((p) => ({
      position: add(t.position, qRotate(rot, [p.position[0] * s[0], p.position[1] * s[1], p.position[2] * s[2]])),
      ...p.join ? { join: p.join } : {},
      ...p.facing ? { facing: qNorm(qMul(rot, p.facing)) } : {}
    }))
  };
}
function toPathSpace(t, world3, facing) {
  const r = t.rotation;
  const inv = [-r[0], -r[1], -r[2], r[3]];
  const local = qRotate(inv, sub(world3, t.position));
  const s = t.scale;
  const position = [local[0] / (s[0] || 1), local[1] / (s[1] || 1), local[2] / (s[2] || 1)];
  return { position, ...facing ? { facing: qNorm(qMul(inv, facing)) } : {} };
}
function readPath(data) {
  if (!data || typeof data !== "object") return void 0;
  const d = data;
  if (!Array.isArray(d.points)) return void 0;
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every((v2) => typeof v2 === "number" && Number.isFinite(v2));
  const points = [];
  for (const p of d.points) {
    const q = p;
    if (!q || !nums(q.position, 3)) continue;
    points.push({
      position: [...q.position],
      ...q.join === "corner" || q.join === "smooth" ? { join: q.join } : {},
      ...nums(q.facing, 4) ? { facing: [...q.facing] } : {}
    });
  }
  return { ...d.closed === true ? { closed: true } : {}, points };
}

// src/arrange.ts
function groupChain(id, groups) {
  const chain = [];
  const seen2 = /* @__PURE__ */ new Set();
  for (let g = groups.find((x) => x.id === id); g && !seen2.has(g.id); g = groups.find((x) => x.id === g.parent)) {
    seen2.add(g.id);
    chain.push(g.id);
  }
  return chain;
}
function membersOf(groupId, objects, groups) {
  return objects.filter((o) => groupChain(o.group, groups).includes(groupId));
}
function selectionUnits(selected, objects, groups) {
  const sel = new Set(selected);
  const whole = (g) => membersOf(g, objects, groups).every((o) => sel.has(o.id));
  const unitGroups = /* @__PURE__ */ new Set();
  const unitObjects = [];
  for (const o of objects) {
    if (!sel.has(o.id)) continue;
    const chain = groupChain(o.group, groups);
    let unit;
    for (const g of chain) {
      if (whole(g)) unit = g;
      else break;
    }
    if (unit) unitGroups.add(unit);
    else unitObjects.push(o.id);
  }
  return { groups: [...unitGroups], objects: unitObjects };
}
function freshId(base, taken) {
  if (!taken.has(base)) return base;
  const stem = base.replace(/_\d+$/, "");
  for (let n = 2; ; n++) if (!taken.has(`${stem}_${n}`)) return `${stem}_${n}`;
}
function nextGroupName(groups) {
  const names = new Set(groups.map((g) => g.name));
  for (let n = 1; ; n++) if (!names.has(`Group ${n}`)) return `Group ${n}`;
}
function makeGroup(selected, objects, groups, name = nextGroupName(groups)) {
  const units = selectionUnits(selected, objects, groups);
  if (units.groups.length + units.objects.length < 1) return void 0;
  const parents = /* @__PURE__ */ new Set([
    ...units.groups.map((g) => groups.find((x) => x.id === g).parent),
    ...units.objects.map((id2) => objects.find((o) => o.id === id2).group ?? null)
  ]);
  const id = freshId("grp_1", new Set(groups.map((g) => g.id)));
  groups.push({ id, name, parent: parents.size === 1 ? [...parents][0] : null });
  for (const g of units.groups) groups.find((x) => x.id === g).parent = id;
  for (const oid of units.objects) objects.find((o) => o.id === oid).group = id;
  return id;
}
function ungroup(selected, objects, groups) {
  const units = selectionUnits(selected, objects, groups);
  for (const gid of units.groups) {
    const g = groups.find((x) => x.id === gid);
    for (const o of objects) if (o.group === gid) o.group = g.parent ?? void 0;
    for (const inner of groups) if (inner.parent === gid) inner.parent = g.parent;
    groups.splice(groups.indexOf(g), 1);
  }
  for (const oid of units.objects) {
    const o = objects.find((x) => x.id === oid);
    if (o.group) o.group = groups.find((x) => x.id === o.group)?.parent ?? void 0;
  }
  for (const o of objects) if (!o.group) delete o.group;
  return units.groups.length;
}
function pruneGroups(objects, groups) {
  for (let changed = true; changed; ) {
    changed = false;
    for (const g of [...groups]) {
      const used = objects.some((o) => o.group === g.id) || groups.some((x) => x.parent === g.id);
      if (!used) {
        groups.splice(groups.indexOf(g), 1);
        changed = true;
      }
    }
  }
}
function duplicate(selected, objects, groups, offset = [0, 0, 0]) {
  const units = selectionUnits(selected, objects, groups);
  const takenObjects = new Set(objects.map((o) => o.id));
  const takenGroups = new Set(groups.map((g) => g.id));
  const newGroups = [];
  const groupMap = /* @__PURE__ */ new Map();
  const copyGroup = (gid, parent) => {
    const g = groups.find((x) => x.id === gid);
    const id = freshId(g.id, takenGroups);
    takenGroups.add(id);
    groupMap.set(gid, id);
    newGroups.push({ id, name: g.name, parent });
    for (const inner of groups) if (inner.parent === gid) copyGroup(inner.id, id);
  };
  for (const gid of units.groups) copyGroup(gid, groups.find((x) => x.id === gid).parent);
  const copies = [];
  const sel = new Set(selected);
  for (const o of objects) {
    if (!sel.has(o.id)) continue;
    const id = freshId(o.id, takenObjects);
    takenObjects.add(id);
    const { entityId: _live, ...rest } = o;
    const copy2 = JSON.parse(JSON.stringify(rest));
    copy2.id = id;
    copy2.transform.position = add(o.transform.position, offset);
    const group2 = o.group && groupMap.get(o.group);
    if (group2) copy2.group = group2;
    copies.push(copy2);
  }
  return { objects: copies, groups: newGroups };
}
function copyOf(selected, objects, groups) {
  const c = duplicate(selected, objects, groups);
  const copied = new Set(c.groups.map((g) => g.id));
  for (const g of c.groups) if (g.parent && !copied.has(g.parent)) g.parent = null;
  for (const o of c.objects) if (o.group && !copied.has(o.group)) delete o.group;
  return c;
}
function pasteOf(clip, objects, groups, offset) {
  const takenObjects = new Set(objects.map((o) => o.id));
  const takenGroups = new Set(groups.map((g) => g.id));
  const groupMap = /* @__PURE__ */ new Map();
  const newGroups = clip.groups.map((g) => {
    const id = freshId(g.id, takenGroups);
    takenGroups.add(id);
    groupMap.set(g.id, id);
    return { ...g, id };
  });
  for (const g of newGroups) g.parent = g.parent ? groupMap.get(g.parent) ?? null : null;
  const newObjects = clip.objects.map((o) => {
    const id = freshId(o.id, takenObjects);
    takenObjects.add(id);
    const copy2 = JSON.parse(JSON.stringify(o));
    copy2.id = id;
    copy2.transform.position = add(o.transform.position, offset);
    const group2 = o.group && groupMap.get(o.group);
    if (group2) copy2.group = group2;
    else delete copy2.group;
    return copy2;
  });
  return { objects: newObjects, groups: newGroups };
}
function standPoint(objects) {
  const b = boxOf(objects);
  if (!b) return centreOf(objects.map((o) => o.transform));
  return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, b.min[2]];
}
function centreOf(ts) {
  if (!ts.length) return [0, 0, 0];
  let c = [0, 0, 0];
  for (const t of ts) c = add(c, t.position);
  return mul(c, 1 / ts.length);
}
function upright(q) {
  const [x, y, z, w] = q;
  const fx = 2 * (x * y - w * z);
  const fy = 1 - 2 * (x * x + z * z);
  const half = Math.atan2(-fx, fy) / 2;
  return [0, 0, Math.sin(half), Math.cos(half)];
}
function boxOf(objects) {
  let min;
  let max;
  for (const o of objects) {
    if (o.kind === "path" && o.path?.points.length) {
      for (const pt of pathInWorld(o.path, o.transform).points) {
        const p = pt.position;
        min = min ? [Math.min(min[0], p[0]), Math.min(min[1], p[1]), Math.min(min[2], p[2])] : [...p];
        max = max ? [Math.max(max[0], p[0]), Math.max(max[1], p[1]), Math.max(max[2], p[2])] : [...p];
      }
      continue;
    }
    const b = o.bounds ?? { min: [-0.5, -0.5, 0], max: [0.5, 0.5, 1] };
    const t = o.transform;
    for (let i = 0; i < 8; i++) {
      const local = [(i & 1 ? b.max[0] : b.min[0]) * t.scale[0], (i & 2 ? b.max[1] : b.min[1]) * t.scale[1], (i & 4 ? b.max[2] : b.min[2]) * t.scale[2]];
      const p = add(t.position, qRotate(t.rotation, local));
      min = min ? [Math.min(min[0], p[0]), Math.min(min[1], p[1]), Math.min(min[2], p[2])] : p;
      max = max ? [Math.max(max[0], p[0]), Math.max(max[1], p[1]), Math.max(max[2], p[2])] : p;
    }
  }
  return min && max ? { min, max } : void 0;
}
function collisionKey(resource) {
  return (resource ?? "").replace(/\//g, "\\").toLowerCase();
}
function boxCollision(o) {
  return o.props?.collision === "box";
}
var SeenFromRange = [5, 2e3];
function streamingFor(metres) {
  if (metres === null) return void 0;
  const m = Math.round(Math.min(SeenFromRange[1], Math.max(SeenFromRange[0], metres)));
  return { primary: m, secondary: m };
}

// src/bake.ts
import { createHash } from "node:crypto";
import * as fs6 from "node:fs";
import * as path6 from "node:path";

// src/scenes.ts
import { execFile, execFileSync } from "node:child_process";
import * as fs5 from "node:fs";
import * as os from "node:os";
import * as path5 from "node:path";
var SceneEnding = ".scene.json";
function libraryConfigFile() {
  return path5.join(process.env.APPDATA ?? path5.join(os.homedir(), "AppData", "Roaming"), "EDGE", "library.json");
}
function readLibraryRoot(file = libraryConfigFile()) {
  try {
    const root = JSON.parse(fs5.readFileSync(file, "utf8")).root;
    return typeof root === "string" && root.trim() ? root.trim() : void 0;
  } catch {
    return void 0;
  }
}
function writeLibraryRoot(root, file = libraryConfigFile()) {
  root = path5.resolve(root);
  fs5.mkdirSync(root, { recursive: true });
  let data = {};
  try {
    data = JSON.parse(fs5.readFileSync(file, "utf8"));
  } catch {
  }
  fs5.mkdirSync(path5.dirname(file), { recursive: true });
  fs5.writeFileSync(file, JSON.stringify({ ...data, root }, null, 2));
}
function documentsFolder() {
  const fallback = path5.join(os.homedir(), "Documents");
  if (process.platform !== "win32") return fallback;
  try {
    const out = execFileSync("reg", ["query", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders", "/v", "Personal"], { encoding: "utf8", windowsHide: true, timeout: 5e3 });
    const m = /Personal\s+REG_(?:EXPAND_)?SZ\s+(.+)/.exec(out);
    if (!m) return fallback;
    return m[1].trim().replace(/%([^%]+)%/g, (all, name) => process.env[name] ?? all);
  } catch {
    return fallback;
  }
}
function toRecycleBin(file) {
  if (process.platform !== "win32") return Promise.reject(new Error("the Recycle Bin is Windows' only"));
  const script = "Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($env:EDGEBUILDER_RECYCLE, 'OnlyErrorDialogs', 'SendToRecycleBin')";
  return new Promise((resolve6, reject) => {
    execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { env: { ...process.env, EDGEBUILDER_RECYCLE: file }, windowsHide: true, timeout: 2e4 }, (err, _out, stderr) => {
      if (err) return reject(new Error(String(stderr).trim().split(/\r?\n/)[0] || err.message));
      if (fs5.existsSync(file)) return reject(new Error("Windows left it where it was"));
      resolve6();
    });
  });
}
function suggestedLibraryRoot() {
  return path5.join(documentsFolder(), "EDGE Library");
}
function slugOf(name) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/^_+|_+$/g, "") || "scene";
}
function refOf(sceneName, o) {
  return o.ref ?? `edgebuilder/${slugOf(sceneName)}/${o.id}`;
}
function fileNameOf(name) {
  return slugOf(name) + SceneEnding;
}
function folderIn(root, folder) {
  const full = path5.resolve(root, folder ?? "");
  const rel = path5.relative(path5.resolve(root), full);
  if (rel.startsWith("..") || path5.isAbsolute(rel)) throw new Error(`${folder} is outside ${root}`);
  return full;
}
function cleanFolderName(name) {
  const clean = name.replace(/[<>:"/\\|?*\x00-\x1f]+/g, " ").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "");
  if (!clean || clean === "." || clean === "..") throw new Error("Give the folder a name");
  return clean;
}
function whereIs(file, roots) {
  for (const r of roots) {
    const rel = path5.relative(path5.resolve(r.dir), path5.resolve(file));
    if (!rel.startsWith("..") && !path5.isAbsolute(rel)) return { place: r.place, folder: path5.dirname(rel).replace(/\\/g, "/").replace(/^\.$/, "") };
  }
  return void 0;
}
var MaxDepth = 8;
var MaxScenes = 2e3;
function worldCounts(edits) {
  const list2 = Array.isArray(edits) ? edits : [];
  return { removals: list2.filter((e) => e?.action === "remove").length, doors: list2.filter((e) => e?.action === "door").length };
}
var seen = /* @__PURE__ */ new Map();
function describe(file, st) {
  const known = seen.get(file);
  if (known && known.size === st.size && known.mtime === st.mtimeMs) return known;
  let out;
  const fallback = path5.basename(file).slice(0, -SceneEnding.length);
  try {
    const data = JSON.parse(fs5.readFileSync(file, "utf8"));
    if (typeof data.format !== "number" || !Array.isArray(data.objects)) throw new Error("not an EDGEbuilder scene");
    out = {
      name: typeof data.name === "string" && data.name.trim() ? data.name : fallback,
      ...typeof data.id === "string" && data.id ? { id: data.id } : {},
      objects: data.objects.length,
      ...worldCounts(data.worldEdits)
    };
  } catch (err) {
    out = { name: fallback, objects: 0, removals: 0, doors: 0, error: err.message };
  }
  seen.set(file, { size: st.size, mtime: st.mtimeMs, ...out });
  return out;
}
function scanShelf(root) {
  const shelf = { ...root, folders: [], scenes: [] };
  const walk = (dir, rel, depth) => {
    let names;
    try {
      names = fs5.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    names.sort((a, b) => a.name.localeCompare(b.name, void 0, { sensitivity: "base" }));
    for (const d of names) {
      if (shelf.scenes.length >= MaxScenes) return;
      const full = path5.join(dir, d.name);
      const sub3 = rel ? `${rel}/${d.name}` : d.name;
      if (d.isDirectory()) {
        if (d.name.startsWith(".") || d.name.toLowerCase().endsWith(".bake") || d.name.toLowerCase().endsWith(".asset") || d.name === "node_modules" || depth >= MaxDepth) continue;
        shelf.folders.push(sub3);
        walk(full, sub3, depth + 1);
      } else if (d.isFile() && d.name.toLowerCase().endsWith(SceneEnding)) {
        let st;
        try {
          st = fs5.statSync(full);
        } catch {
          continue;
        }
        shelf.scenes.push({ place: root.place, file: full, folder: rel, changed: st.mtimeMs, ...describe(full, st) });
      }
    }
  };
  walk(root.dir, "", 0);
  return shelf;
}

// src/worldedits.ts
var DoorClasses = /* @__PURE__ */ new Set(["Door", "BunkerDoor", "MovableWallScreen", "Window"]);
var MeshNodeKinds = [
  "worldMeshNode",
  "worldInstancedMeshNode",
  "worldInstancedDestructibleMeshNode",
  "worldCookedStaticMeshNode",
  "worldStaticMeshNode",
  "worldBendedMeshNode",
  // 2.51 cooks bent meshes too (walls by R0's bench; 1,422 in the registry, none of worldBendedMeshNode): 2026-12-28.
  "worldCookedBendedMeshNode",
  "worldFoliageNode",
  // R1 point 4 (agreed 2026-12-22): destruction nodes, baked and physical. R0 found the trash cans' concrete
  // frame (baked) hides live but could not be picked, and the ad stand's physical one (PlayerBlocker) blocks V.
  "worldBakedDestructionNode",
  "worldPhysicalDestructionNode"
];
function kindOfClass(type) {
  if (type === "FakeDoor") return "fakeDoor";
  if (DoorClasses.has(type) || /door/i.test(type)) return "door";
  return void 0;
}
var CollisionNodeKinds = ["worldCookedCollisionNode", "worldCollisionNode"];
var PartReach = 0.05;
var StandArea = 9;
function gatherParts(picked, items) {
  const out = [];
  const b = picked.box;
  const touches = (o) => [0, 1, 2].every((i) => o.min[i] <= b.max[i] + PartReach && o.max[i] >= b.min[i] - PartReach);
  for (const it of items) {
    if (it.index === picked.index) continue;
    if (MeshNodeKinds.includes(it.kind) && it.transform && it.bounds) {
      const p = it.transform.position;
      if (Math.abs(p[0] - picked.position[0]) > PartReach || Math.abs(p[1] - picked.position[1]) > PartReach) continue;
      if (!touches(it.bounds)) continue;
      const inside = [0, 1, 2].every((i) => it.bounds.min[i] >= b.min[i] - PartReach && it.bounds.max[i] <= b.max[i] + PartReach);
      out.push({ kind: "entry", index: it.index, nodeKind: it.kind, resource: it.resource ?? void 0, position: p, why: it.bounds.min[2] >= b.max[2] - PartReach ? "on it" : inside ? "in it" : "same place" });
    } else if (CollisionNodeKinds.includes(it.kind) && it.actors?.length) {
      const actors = it.actors.map((a, i) => ({ a, i })).filter(({ a }) => a.position[0] >= b.min[0] - PartReach && a.position[0] <= b.max[0] + PartReach && a.position[1] >= b.min[1] - PartReach && a.position[1] <= b.max[1] + PartReach && a.position[2] >= b.min[2] - 0.3 && a.position[2] <= b.max[2] + PartReach).map(({ i }) => i);
      if (actors.length) out.push({ kind: "actors", index: it.index, nodeKind: it.kind, position: it.transform?.position ?? [0, 0, 0], actors });
    }
  }
  const area = (o) => (o.max[0] - o.min[0]) * (o.max[1] - o.min[1]);
  const taken = /* @__PURE__ */ new Set([picked.index, ...out.map((g) => g.index)]);
  let bases = area(b) > StandArea ? [] : [b, ...out.flatMap((g) => g.kind === "entry" ? [items.find((i) => i.index === g.index)?.bounds].filter((x) => !!x) : [])];
  for (let layer = 0; layer < 2 && bases.length; layer++) {
    const next = [];
    const standsOn = (o) => {
      const mid = [(o.min[0] + o.max[0]) / 2, (o.min[1] + o.max[1]) / 2];
      return bases.some((base) => Math.abs(o.min[2] - base.max[2]) <= PartReach && mid[0] >= base.min[0] && mid[0] <= base.max[0] && mid[1] >= base.min[1] && mid[1] <= base.max[1] && area(o) <= area(base) + 0.01);
    };
    for (const it of items) {
      if (taken.has(it.index) || !MeshNodeKinds.includes(it.kind) || !it.transform || !it.bounds) continue;
      const copies = it.instanceBounds && it.instanceBounds.length > 1 ? it.instanceBounds : void 0;
      const on = copies ? copies.map((o, i) => standsOn(o) ? i : -1).filter((i) => i >= 0) : standsOn(it.bounds) ? [0] : [];
      if (!on.length) continue;
      taken.add(it.index);
      next.push(...copies ? on.map((i) => copies[i]) : [it.bounds]);
      const some = copies && on.length < copies.length ? on : void 0;
      const position = some && it.instances?.[some[0]] ? it.instances[some[0]].position : it.transform.position;
      out.push({ kind: "entry", index: it.index, nodeKind: it.kind, resource: it.resource ?? void 0, position, why: "stands on it", ...some ? { instances: some } : {} });
    }
    bases = next;
  }
  return out;
}
function collisionSectors(picked, box) {
  const m = /^(.*\\)exterior_-?\d+_-?\d+_-?\d+_\d+\.streamingsector$/i.exec(picked);
  if (!m) return [];
  const out = /* @__PURE__ */ new Set();
  for (let level = 0; level <= 6; level++) {
    const c = 64 * 2 ** level;
    const lo = box.min.map((v2) => Math.floor(v2 / c));
    const hi = box.max.map((v2) => Math.floor(v2 / c));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) out.add(`${m[1]}exterior_${x}_${y}_${z}_${level}.streamingsector`);
  }
  out.forEach((s) => s.toLowerCase() === picked.toLowerCase() && out.delete(s));
  return [...out].slice(0, 32);
}
function placePart(part, items) {
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= 0.1;
  if (part.actors?.length) {
    const it = items.find((i) => i.index === part.node.entry);
    return it && it.kind === part.node.type && (it.actors?.length ?? 0) > Math.max(...part.actors) ? { at: "here" } : { at: "lost" };
  }
  const fp = part.fingerprint;
  const fits = (i) => i.kind === part.node.type && (!fp?.resource || !i.resource || i.resource.toLowerCase() === fp.resource.toLowerCase()) && (!fp || !i.transform || near(i.transform.position, fp.position));
  const at = items.find((i) => i.index === part.node.entry);
  if (at && fits(at)) return { at: "here" };
  const moved = fp ? items.find((i) => i.index !== part.node.entry && fits(i)) : void 0;
  return moved ? { at: "moved", entry: moved.index, node: moved.node } : { at: "lost" };
}
var NotHiddenLive = ["worldInstancedMeshNode"];
function hidesLive(kind) {
  return !NotHiddenLive.includes(kind);
}
var BentNodeKinds = ["worldBendedMeshNode", "worldCookedBendedMeshNode"];
function meshUnderRay(hits, physicsHit) {
  const fits = (h) => !BentNodeKinds.includes(h.kind) || h.fromHit === true;
  return physicsHit ? hits.find((h) => h.holdsHit && fits(h)) : hits.find(fits);
}
var DecalNodeKinds = ["worldCookedStaticDecalNode", "worldStaticDecalNode"];
var DecalReach = 0.3;
function isNodeKind(what) {
  return what === "mesh" || what === "decal";
}
function decalUnderRay(hits, wallAt, hitPoint) {
  const reached = hits.filter((h) => h.distance !== void 0 && (wallAt === void 0 || h.distance <= wallAt + DecalReach));
  if (wallAt === void 0) return reached[0];
  if (!hitPoint) return reached.find((h) => h.holdsHit !== false);
  let best;
  for (const h of reached) {
    if (!h.bounds) {
      if (h.holdsHit !== false && !best) best = { h, off: 1 };
      continue;
    }
    const off = boxOffCentre(h.bounds, hitPoint);
    if (off === void 0) continue;
    if (!best || off < best.off) best = { h, off };
  }
  return best?.h;
}
var DecalHold = 0.02;
function boxOffCentre(b, p) {
  let worst = 0;
  for (let i = 0; i < 3; i++) {
    if (p[i] < b.min[i] - DecalHold || p[i] > b.max[i] + DecalHold) return void 0;
    const half = Math.max((b.max[i] - b.min[i]) / 2, DecalHold);
    worst = Math.max(worst, Math.abs(p[i] - (b.min[i] + b.max[i]) / 2) / half);
  }
  return worst;
}
var KindLabels = { door: "Doors", fakeDoor: "Painted-on doors", mesh: "Meshes", decal: "Decals" };
var DefaultKinds = ["door", "fakeDoor"];
function registryId(n) {
  return `${n.sectorHash}:${n.entry}`;
}
function idText(id) {
  if (id === null || id === void 0 || id === "") return null;
  try {
    const n = BigInt(id);
    return n === 0n ? null : n.toString();
  } catch {
    return null;
  }
}
function sameId(a, b) {
  const x = idText(a);
  return x !== null && x === idText(b);
}
function questWarnings(ref, sector) {
  const out = [];
  if (ref && /(^|[\\/#{_])(q|sq|mq|ep1_|mws_)\d{2,3}_/i.test(ref)) out.push("A quest addresses this object (its reference names a quest): removing it may break that mission or open unfinished space.");
  if (sector && /\\quest_[0-9a-f]+\.streamingsector$/i.test(sector)) out.push("It is in one of the game's quest sectors, which quests switch on and off: removing it may change a mission.");
  return out;
}
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var sub2 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function rayToSegment(origin, dir, a, b) {
  const u = dir;
  const v2 = sub2(b, a);
  const w = sub2(origin, a);
  const uu = dot(u, u);
  const uv = dot(u, v2);
  const vv = dot(v2, v2);
  const uw = dot(u, w);
  const vw = dot(v2, w);
  const d = uu * vv - uv * uv;
  const t = Math.max(0, Math.min(1, d > 1e-9 ? (uu * vw - uv * uw) / d : vv > 0 ? vw / vv : 0));
  const s = Math.max(0, dot(sub2(add2(a, scale(v2, t)), origin), u) / uu);
  const p = add2(origin, scale(u, s));
  const q = add2(a, scale(v2, t));
  return { gap: Math.hypot(...sub2(p, q)), along: s };
}
function add2(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function scale(a, k) {
  return [a[0] * k, a[1] * k, a[2] * k];
}
var DoorHeight = 2.2;
var DoorReach = 0.8;
function doorUnderRay(origin, dir, doors, wallAt) {
  let best;
  for (const door of doors) {
    const top = [door.position[0], door.position[1], door.position[2] + DoorHeight];
    const r = rayToSegment(origin, dir, door.position, top);
    if (r.gap > DoorReach || r.along <= 0) continue;
    if (wallAt !== void 0 && r.along > wallAt + 0.75) continue;
    const better = !best || r.along < best.along - 0.5 || Math.abs(r.along - best.along) <= 0.5 && r.gap < best.gap;
    if (better) best = { door, ...r };
  }
  return best?.door;
}
function editId(label, edits, prefix = "remove") {
  const base = (label.match(/([a-z0-9_]+)\.(ent|mesh)\b/i)?.[1] ?? label).toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "edit";
  const taken = new Set(edits.map((e) => e.id));
  let id = `${prefix}_${base}`;
  for (let n = 2; taken.has(id); n++) id = `${prefix}_${base}_${n}`;
  return id;
}
function editFor(edits, node, action = "remove") {
  return edits.find((e) => e.action === action && e.node.sectorHash.toLowerCase() === node.sectorHash.toLowerCase() && e.node.entry === node.entry);
}
function doorStateText(d) {
  if (!d) return "";
  return [d.open === void 0 ? "" : d.open ? "open" : "closed", d.locked === void 0 ? "" : d.locked ? "locked" : "unlocked"].filter(Boolean).join(", ");
}
function doorAfter(now, act) {
  if (act === "open" || act === "close") return { ...now, open: act === "open" };
  return { ...now, locked: act === "lock" };
}
function doorActions(now, want) {
  const out = [];
  if (want.locked !== void 0 && now.locked !== void 0 && want.locked !== now.locked) out.push("ActionToggleLock");
  if (want.open !== void 0 && now.open !== void 0 && want.open !== now.open) out.push(want.open ? "ActionSetOpened" : "ActionSetClosed");
  return out;
}
function editsDiff(before, after) {
  const key = (e) => `${e.action}|${registryId(e.node).toLowerCase()}|${e.action === "door" ? JSON.stringify(e.door ?? {}) : ""}${e.instances?.length ? `|i${e.instances.join(",")}` : ""}${e.parts?.length ? `|p${e.parts.map((p) => `${registryId(p.node).toLowerCase()}:${p.actors?.join(",") ?? ""}`).join(";")}` : ""}`;
  const was = new Set(before.map(key));
  const now = new Set(after.map(key));
  return { hide: after.filter((e) => !was.has(key(e))), show: before.filter((e) => !now.has(key(e))) };
}
function readableEdits(edits) {
  if (!Array.isArray(edits)) return [];
  return edits.filter(
    (e) => !!e && typeof e === "object" && (e.action === "remove" || e.action === "door" && typeof e.door === "object") && typeof e.node?.sectorHash === "string" && Number.isInteger(e.node?.entry)
  );
}
var FindNear = 0.1;
function pathKey(p) {
  if (!p || !/[\\/]/.test(p)) return void 0;
  return p.replace(/\//g, "\\").toLowerCase();
}
function gapTo(e, n) {
  const at = e.fingerprint.position;
  let best = Infinity;
  for (const p of n.places) best = Math.min(best, Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]));
  return best;
}
function looksLike(e, n) {
  if (n.kind !== e.node.type) return false;
  if (e.node.globalId) return sameId(n.id, e.node.globalId);
  const a = pathKey(e.fingerprint.resource);
  const b = pathKey(n.resource);
  if (a && b && a !== b) return false;
  if (gapTo(e, n) <= FindNear) return true;
  const at = e.fingerprint.position;
  return /Instanced/.test(n.kind) && !!n.bounds && at.every((v2, i) => v2 >= n.bounds.min[i] - FindNear && v2 <= n.bounds.max[i] + FindNear);
}
function findAgain(e, nodes) {
  const same = nodes.filter((n) => looksLike(e, n));
  if (same.length <= 1 || e.node.globalId) return same[0];
  return same.reduce((x, y) => gapTo(e, y) < gapTo(e, x) ? y : x);
}
function placeAgain(e, nodes) {
  const there = nodes.find((n) => n.entry === e.node.entry);
  if (there && looksLike(e, there)) return { at: "same" };
  const found = findAgain(e, nodes);
  return found ? { at: "moved", entry: found.entry, node: found.node } : { at: "lost" };
}
var FarText = "From far off the game may still draw it: far views are merged meshes of many objects, and a removal cannot change them.";
function removeNotes(kind, copies) {
  const out = [];
  if (/Instanced/.test(kind)) {
    if (copies && copies > 1) out.push(`Its entry places ${copies} copies of this mesh as one: Remove takes all ${copies}, or pick one copy below (that one goes only in a bake).`);
    else if (copies === void 0) out.push("Its entry may place several copies of this mesh as one: Remove takes them all.");
  } else if (/Foliage/.test(kind)) out.push("It holds many plants as one: Remove takes them all.");
  if (/Mesh/.test(kind) && !/Proxy|Occluder|Collision/.test(kind)) out.push(FarText);
  return out;
}
var LostText = "not found after a game update: its sector changed and nothing in it looks like it any more, so it is not removed. Remove it again from where it is now, then Restore this one.";

// src/bake.ts
var Bakeable = /* @__PURE__ */ new Set(["mesh", "entity", "light"]);
function bakeInput(name, game2, groups, objects) {
  const kept = objects.filter((o) => Bakeable.has(o.kind));
  return {
    scene: {
      format: 1,
      name,
      ...game2 ? { game: game2 } : {},
      groups,
      // A writer's own `meta` (G1) is never baked.
      objects: kept.map(({ entityId: _entityId, meta: _meta, ...o }) => o)
    },
    skipped: objects.filter((o) => !Bakeable.has(o.kind)).map((o) => ({ id: o.id, kind: o.kind }))
  };
}
function solidForBake(objects, noCollision) {
  return objects.map((o) => {
    if (!o.solid || !noCollision.has(collisionKey(o.resource))) return o;
    const { solid: _solid, ...rest } = o;
    return rest;
  });
}
function atLeast(version, min) {
  if (!version) return true;
  const v2 = version.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < min.length; i++) if ((v2[i] ?? 0) !== min[i]) return (v2[i] ?? 0) > min[i];
  return true;
}
function bakeRemovals(edits = []) {
  const named = edits.filter((e) => e.action === "remove" && e.node.sector);
  const removalsAsked = edits.filter((e) => e.action === "remove");
  const removals = [];
  for (const e of named) {
    removals.push({ sector: e.node.sector, index: e.node.entry, kind: e.node.type, ...e.node.globalId ? { hash: e.node.globalId } : {}, ...e.instances?.length ? { instances: [...e.instances] } : {} });
    for (const p of e.parts ?? []) {
      if (!p.node.sector) continue;
      removals.push({ sector: p.node.sector, index: p.node.entry, kind: p.node.type, ...p.node.globalId ? { hash: p.node.globalId } : {}, ...p.actors?.length ? { actors: [...p.actors] } : {}, ...p.instances?.length ? { instances: [...p.instances] } : {} });
    }
  }
  return { removals, unnamed: removalsAsked.filter((e) => !named.includes(e)) };
}
function needsPartRemovals(removals) {
  return removals.some((r) => !!r.instances?.length || !!r.actors?.length);
}
function bakeHash(objects, edits = []) {
  const parts = objects.filter((o) => Bakeable.has(o.kind)).map((o) => [o.id, o.kind, o.resource ?? "", o.appearance ?? "", o.transform, o.streaming ?? null, o.ref ?? "", o.props ?? null, ...o.kind === "mesh" && o.solid ? ["solid"] : []]);
  const removals = edits.filter((e) => e.action === "remove").map((e) => [e.action, e.node.sector.toLowerCase(), e.node.entry, e.node.type, ...e.instances?.length ? [{ i: e.instances }] : [], ...e.parts?.length ? [{ p: e.parts.map((p) => [p.node.sector.toLowerCase(), p.node.entry, p.actors ?? null, ...p.instances?.length ? [p.instances] : []]) }] : []]);
  return createHash("sha256").update(JSON.stringify(removals.length ? [parts, removals] : parts)).digest("hex").slice(0, 16);
}
function checkBake(input) {
  const out = [];
  const say2 = (tone, text2) => out.push({ tone, text: text2 });
  if (!input.file) {
    say2("error", "No scene is open: open one or make one on the Library tab.");
    return out;
  }
  const { skipped, scene: scene2 } = bakeInput(input.name, void 0, [], input.objects);
  const { removals, unnamed } = bakeRemovals(input.worldEdits);
  if (!scene2.objects.length && !removals.length) say2("error", "The scene has nothing to bake yet.");
  if (!input.project && input.redcodeMissing)
    say2("error", "No REDcode project can be seen: REDcode's REDnode package is not in the game, and it tells EDGEbuilder which project is open. REDcode puts it in when its Game Path setting is this game's folder (and REDnode: Install Package is on); then press Refresh. REDcode's output says whether it did.");
  else if (!input.project) say2("error", "No REDcode project is open. A bake goes into a project: open or make one in REDcode (VS Code), and this tab picks it up (Refresh asks again).");
  if (!input.bridgeReady) say2("error", "REDbridge is not ready, and it writes the bake. The pills at the top say why.");
  const ids = /* @__PURE__ */ new Set();
  for (const o of scene2.objects) {
    if (o.kind !== "light" && !o.resource) say2("error", `${o.id} has no resource.`);
    if (ids.has(o.id)) say2("error", `Two objects are called ${o.id}.`);
    ids.add(o.id);
    const numbers = [...o.transform.position, ...o.transform.rotation, ...o.transform.scale];
    if (numbers.some((n) => !Number.isFinite(n))) say2("error", `${o.id} has a position, turn or scale that is not a number.`);
  }
  const people = skipped.filter((s) => s.kind === "npc");
  const paths = skipped.filter((s) => s.kind === "path");
  const others = skipped.filter((s) => s.kind !== "npc" && s.kind !== "path");
  if (paths.length) say2("info", `${paths.length === 1 ? "A path is" : `${paths.length} paths are`} not baked: a path is data for other tools, such as EDGEdirector's camera, which read it from the scene file. ${paths.map((s) => s.id).join(", ")}.`);
  if (people.length) say2("info", `${people.length === 1 ? "An NPC is" : `${people.length} NPCs are`} never baked: ${people.length === 1 ? "it shows" : "they show"} only while EDGEbuilder or another package loads the scene. ${people.map((s) => s.id).join(", ")}.`);
  if (others.length) say2("warn", `Left out, since a bake cannot make them yet: ${others.map((s) => s.id).join(", ")}.`);
  if (input.sameNameFrom) say2("warn", `This project has a bake with this name, from ${input.sameNameFrom}. Baking replaces it. A different name keeps both.`);
  if (input.needs.length) say2("warn", `Anyone playing this bake needs: ${input.needs.join(", ")}.`);
  const boxed = scene2.objects.filter((o) => o.kind === "mesh" && boxCollision(o));
  const meshes = scene2.objects.filter((o) => o.kind === "mesh" && !boxCollision(o));
  if (boxed.length) {
    say2("info", `${boxed.length === 1 ? "A mesh gets" : `${boxed.length} meshes get`} one collision box of ${boxed.length === 1 ? "its" : "their"} size at the bake (props.collision "box"): V, bullets and cars stop at the box.`);
    if (input.bridgeVersion && !atLeast(input.bridgeVersion, [0, 25, 0])) say2("warn", `REDbridge ${input.bridgeVersion} makes no fitted collision box: V walks through ${boxed.length === 1 ? "that mesh" : "those meshes"}. Update it to 0.25.0 or later (EDGEdeck: Get REDbridge).`);
  }
  const noData = meshes.filter((o) => o.solid && input.noCollision?.has(collisionKey(o.resource)));
  const solid = meshes.filter((o) => o.solid && !noData.includes(o));
  const drawOnly = meshes.filter((o) => !o.solid && input.noCollision?.has(collisionKey(o.resource))).length;
  const plain = meshes.length - solid.length - noData.length - drawOnly;
  if (noData.length) {
    const names = [...new Set(noData.map((o) => path6.win32.basename(o.resource ?? o.id)))];
    say2("warn", `${noData.length === 1 ? "A mesh has" : `${noData.length} meshes have`} no collision data, so V walks through ${noData.length === 1 ? "it" : "them"}: ${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}. An entity with a collider can stand in.`);
  }
  if (solid.length && !atLeast(input.bridgeVersion, [0, 12, 0])) say2("warn", `REDbridge ${input.bridgeVersion} writes no solid meshes: V walks through all of them. Update it to 0.12.0 or later (EDGEdeck: Get REDbridge).`);
  const seenFar = meshes.filter((o) => o.streaming);
  if (seenFar.length && !atLeast(input.bridgeVersion, [0, 12, 1])) say2("warn", `REDbridge ${input.bridgeVersion} does not pass Seen from on to the game's own hide distance: ${seenFar.length === 1 ? "a mesh with Seen from shows" : `${seenFar.length} meshes with Seen from show`} only as far as the game allows for ${seenFar.length === 1 ? "its" : "their"} size (about 60 m for a crate). Update it to 0.12.1 or later (EDGEdeck: Get REDbridge).`);
  if (unnamed.length) say2("warn", `Left out, since the sector ${unnamed.length === 1 ? "it is in has" : "they are in have"} no name (REDbridge was not running when ${unnamed.length === 1 ? "it was" : "they were"} removed): ${unnamed.map((e) => e.label).join(", ")}. Restore and remove ${unnamed.length === 1 ? "it" : "them"} again.`);
  if (removals.length && input.bridgeVersion && !atLeast(input.bridgeVersion, [0, 16, 0])) say2("error", `REDbridge ${input.bridgeVersion} cannot bake removals: it needs 0.16.0 or later. Update it in EDGEdeck (Get REDbridge) or REDnode's Mod Manager.`);
  else if (needsPartRemovals(removals) && input.bridgeVersion && !atLeast(input.bridgeVersion, [0, 25, 0])) say2("error", `REDbridge ${input.bridgeVersion} would remove whole entries where one copy or one collision piece is asked: single copies and collision pieces need REDbridge 0.25.0 or later. Update it in EDGEdeck (Get REDbridge) or REDnode's Mod Manager.`);
  for (const p of input.replacedSectors ?? []) {
    const n = (input.worldEdits ?? []).filter((e) => e.action === "remove" && e.node.sector.toLowerCase() === p.toLowerCase()).length;
    say2("warn", `This project has its own ${path6.win32.basename(p)}, which replaces the game's: its entries change, so ArchiveXL refuses ${n === 1 ? "the removal" : `the ${n} removals`} in it and removes nothing there. Remove them from the project's sector instead, or leave that sector out of the project.`);
  }
  const doorStates = (input.worldEdits ?? []).filter((e) => e.action === "door").length;
  if (doorStates) say2("info", `${doorStates === 1 ? "A door's state is" : `${doorStates} doors' states are`} kept while the scene is open in EDGEbuilder. A bake can't set a door's state, so the bake leaves ${doorStates === 1 ? "it" : "them"} out.`);
  const standIns = removals.some((r) => r.hash);
  const removedEdits = (input.worldEdits ?? []).filter((e) => e.action === "remove");
  const objectsRemoved = removedEdits.filter((e) => e.node.sector).length;
  if (objectsRemoved) say2("info", `${objectsRemoved === 1 ? "1 of the game's own objects is" : `${objectsRemoved} of the game's own objects are`} removed: the bake writes ${objectsRemoved === 1 ? "it" : "them"} as ArchiveXL node deletions${standIns ? `, with ${objectsRemoved === 1 ? "its" : "their"} stand-in meshes` : ""}, so the baked mod needs ArchiveXL.${standIns ? " Finding the stand-ins can take half a minute the first time." : ""}`);
  const many = removedEdits.filter((e) => (e.copies ?? 1) > 1 && !e.instances?.length);
  if (many.length) say2("info", `${many.length === 1 ? "1 removal takes" : `${many.length} removals take`} several copies of a mesh at once (${many.reduce((n, e) => n + (e.copies ?? 1), 0)} in all): the game places them as one entry, and a removal takes the whole entry.`);
  const someCopies = removedEdits.filter((e) => e.instances?.length);
  if (someCopies.length) say2("info", `${someCopies.length === 1 ? "1 removal takes" : `${someCopies.length} removals take`} only some copies of an entry (${someCopies.map((e) => `${e.instances.length} of ${e.copies ?? "?"}`).join(", ")}): the bake removes just those; the game kept them in view until then.`);
  const parts = removedEdits.flatMap((e) => e.parts ?? []);
  const actors = parts.reduce((n, p) => n + (p.actors?.length ?? 0), 0);
  const entries = parts.filter((p) => !p.actors?.length).length;
  const taken = [...entries ? [`${entries} part${entries === 1 ? "" : "s"} at the same place (a lid, a player blocker)`] : [], ...actors ? [`${actors} collision piece${actors === 1 ? "" : "s"}, which go only in the bake`] : []];
  if (taken.length) say2("info", `Taken along: ${taken.join(" and ")}.`);
  if (removedEdits.some((e) => e.what === "mesh")) say2("info", `Removed meshes: ${FarText.charAt(0).toLowerCase()}${FarText.slice(1)}`);
  if (plain) say2("info", `${plain} mesh${plain === 1 ? " is" : "es are"} set not solid: V walks through ${plain === 1 ? "it" : "them"}. The Solid switch on the Scene tab changes that.`);
  if (drawOnly) say2("info", `${drawOnly} mesh${drawOnly === 1 ? " has" : "es have"} no collision data, so ${drawOnly === 1 ? "it only draws" : "they only draw"}: V walks through ${drawOnly === 1 ? "it" : "them"}. A part asking for a collision box, or an entity with a collider, can stand in.`);
  if (solid.length) say2("info", `${solid.length} mesh${solid.length === 1 ? "" : "es"} will stop V, bullets and cars. Entities keep their own collision.`);
  return out;
}
function settleXl(xlFile, slug, blockPath) {
  const text2 = fs6.readFileSync(xlFile, "utf8");
  if (/^streaming:/m.test(text2)) return xlFile;
  const file = path6.join(path6.dirname(xlFile), `${slug}.archive.xl`);
  fs6.writeFileSync(file, `# Written by EDGEbuilder: adds the baked sector to the world.
streaming:
  blocks:
    - ${blockPath}
`);
  if (path6.resolve(file) !== path6.resolve(xlFile)) fs6.rmSync(xlFile, { force: true });
  return file;
}
var recordFile = (project2, slug) => path6.join(project2.raw, "edgebuilder", `${slug}.bake.json`);
function writeRecord(project2, record) {
  const file = recordFile(project2, record.slug);
  fs6.mkdirSync(path6.dirname(file), { recursive: true });
  fs6.writeFileSync(file, JSON.stringify(record, null, 2));
}
function bakesIn(project2) {
  if (!project2) return [];
  const root = path6.join(project2.archive, "edgebuilder");
  const withSector = namesIn(root).filter((slug) => fs6.existsSync(path6.join(root, slug, `${slug}.streamingsector`)));
  const xlDir = path6.join(project2.resources, "archive", "pc", "mod");
  const removalsOnly = namesIn(path6.join(project2.raw, "edgebuilder")).filter((n) => n.endsWith(".bake.json")).map((n) => n.slice(0, -".bake.json".length)).filter((slug) => !withSector.includes(slug) && fs6.existsSync(path6.join(xlDir, `${slug}.archive.xl`)));
  const out = [];
  for (const slug of [...withSector, ...removalsOnly]) {
    let record = { slug, name: slug };
    try {
      record = { ...record, ...JSON.parse(fs6.readFileSync(recordFile(project2, slug), "utf8")) };
    } catch {
    }
    out.push(record);
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
function removeBake(project2, slug) {
  if (slugOf(slug) !== slug) throw new Error(`${slug} is not a bake's name`);
  fs6.rmSync(path6.join(project2.archive, "edgebuilder", slug), { recursive: true, force: true });
  for (const name of [`${slug}.archive.xl`, `${slug}.xl`]) fs6.rmSync(path6.join(project2.resources, "archive", "pc", "mod", name), { force: true });
  fs6.rmSync(recordFile(project2, slug), { force: true });
}
function deployedBakes(gameDir2) {
  const found = /* @__PURE__ */ new Map();
  if (!gameDir2) return found;
  const redmods = path6.join(gameDir2, "mods");
  const dirs = [path6.join(gameDir2, "archive", "pc", "mod"), ...namesIn(redmods).map((m) => path6.join(redmods, m, "archives"))];
  for (const dir of dirs) {
    for (const name of namesIn(dir)) {
      if (!name.toLowerCase().endsWith(".xl")) continue;
      let text2 = "";
      try {
        text2 = fs6.readFileSync(path6.join(dir, name), "utf8");
      } catch {
        continue;
      }
      for (const m of text2.matchAll(/edgebuilder[\\/]([a-z0-9_]+)[\\/]\1\.streamingblock/gi)) found.set(m[1].toLowerCase(), name);
      for (const m of text2.matchAll(/sector\.build for the EDGEbuilder scene "([a-z0-9_]+)"/gi)) found.set(m[1].toLowerCase(), name);
    }
  }
  return found;
}
function namesIn(dir) {
  try {
    return fs6.readdirSync(dir);
  } catch {
    return [];
  }
}
var BakeFolderEnding = ".bake";
function bakeFolderProject(dir) {
  const source = path6.join(dir, "source");
  return { name: path6.basename(dir).replace(/\.bake$/i, ""), dir, archive: path6.join(source, "archive"), raw: path6.join(source, "raw"), resources: path6.join(source, "resources") };
}
function newBakeId() {
  return createHash("sha256").update(`${Date.now()}-${Math.random()}-${process.pid}`).digest("hex").slice(0, 16);
}
function readBakeMeta(dir) {
  const data = JSON.parse(fs6.readFileSync(path6.join(dir, "bake.json"), "utf8"));
  if (data.format !== 1 || typeof data.id !== "string" || !Array.isArray(data.scenes)) throw new Error("not an EDGEbuilder bake");
  return data;
}
function writeBakeMeta(dir, meta) {
  fs6.mkdirSync(dir, { recursive: true });
  fs6.writeFileSync(path6.join(dir, "bake.json"), JSON.stringify(meta, null, 2));
}
function freeBakeDir(parent, name) {
  const base = slugOf(name);
  for (let n = 1; ; n++) {
    const dir = path6.join(parent, `${base}${n === 1 ? "" : `_${n}`}${BakeFolderEnding}`);
    if (!fs6.existsSync(dir)) return dir;
  }
}
function libraryPath(root, file) {
  const rel = path6.relative(root, file);
  return rel.startsWith("..") || path6.isAbsolute(rel) ? file : rel.replace(/\\/g, "/");
}
function fromLibraryPath(root, p) {
  return path6.isAbsolute(p) ? p : path6.join(root, ...p.split("/"));
}
function scanBakes(root) {
  const out = [];
  if (!root) return out;
  const walk = (dir, rel, depth) => {
    let names;
    try {
      names = fs6.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const d of names) {
      if (!d.isDirectory() || d.name.startsWith(".") || d.name === "node_modules") continue;
      const full = path6.join(dir, d.name);
      if (d.name.toLowerCase().endsWith(BakeFolderEnding)) {
        try {
          out.push({ dir: full, folder: rel, meta: readBakeMeta(full) });
        } catch (err) {
          out.push({ dir: full, folder: rel, error: err.message });
        }
      } else if (depth < 8) walk(full, rel ? `${rel}/${d.name}` : d.name, depth + 1);
    }
  };
  walk(root, "", 0);
  return out.sort((a, b) => a.dir.localeCompare(b.dir));
}
function bakeFilesOf(slug) {
  return [
    `source/archive/edgebuilder/${slug}/${slug}.streamingsector`,
    `source/archive/edgebuilder/${slug}/${slug}.streamingblock`,
    `source/resources/archive/pc/mod/${slug}.archive.xl`,
    `source/raw/edgebuilder/${slug}.bake.json`
  ];
}
var noteFile = (projectDir) => path6.join(projectDir, "source", "library.json");
function readNote(projectDir) {
  try {
    const data = JSON.parse(fs6.readFileSync(noteFile(projectDir), "utf8"));
    if (Array.isArray(data?.items)) return { ...data, format: 1, items: data.items };
  } catch {
  }
  return { format: 1, items: [] };
}
function writeNote(projectDir, note) {
  fs6.mkdirSync(path6.dirname(noteFile(projectDir)), { recursive: true });
  fs6.writeFileSync(noteFile(projectDir), JSON.stringify(note, null, 2));
}
function libraryBakesIn(projectDir) {
  const out = /* @__PURE__ */ new Map();
  for (const item of readNote(projectDir).items) {
    if (item.by !== "edgebuilder" || item.kind !== "bake" || !item.id) continue;
    for (const f of item.files) {
      const m = /^source\/archive\/edgebuilder\/([^/]+)\//.exec(f);
      if (m) out.set(m[1], { id: item.id, version: item.version, path: item.path });
    }
  }
  return out;
}
function includeClashes(project2, meta) {
  const fromLibrary = libraryBakesIn(project2.dir);
  const have = new Set(bakesIn(project2).map((b) => b.slug));
  return meta.scenes.map((s) => s.slug).filter((slug) => have.has(slug) && fromLibrary.get(slug)?.id !== meta.id);
}
function includeBake(dir, meta, project2, libraryRoot2) {
  const note = readNote(project2.dir);
  const before = note.items.find((i) => i.by === "edgebuilder" && i.kind === "bake" && i.id === meta.id);
  const files = [];
  for (const s of meta.scenes) {
    for (const rel of bakeFilesOf(s.slug)) {
      const from = path6.join(dir, ...rel.split("/"));
      if (!fs6.existsSync(from)) continue;
      const to = path6.join(project2.dir, ...rel.split("/"));
      fs6.mkdirSync(path6.dirname(to), { recursive: true });
      if (rel.endsWith(".bake.json")) {
        const record = JSON.parse(fs6.readFileSync(from, "utf8"));
        fs6.writeFileSync(to, JSON.stringify({ ...record, library: { id: meta.id, name: meta.name, version: meta.version } }, null, 2));
      } else fs6.copyFileSync(from, to);
      files.push(rel);
    }
  }
  for (const old of before?.files ?? []) {
    if (files.includes(old) || !/^source\/(archive\/edgebuilder|resources\/archive\/pc\/mod|raw\/edgebuilder)\//.test(old)) continue;
    const file = path6.join(project2.dir, ...old.split("/"));
    fs6.rmSync(file, { force: true });
    if (/^source\/archive\/edgebuilder\/[^/]+\//.test(old)) {
      try {
        fs6.rmdirSync(path6.dirname(file));
      } catch {
      }
    }
  }
  const item = { id: meta.id, kind: "bake", path: libraryPath(libraryRoot2, dir), version: meta.version, added: (/* @__PURE__ */ new Date()).toISOString(), by: "edgebuilder", files };
  note.items = [...note.items.filter((i) => i !== before), item];
  writeNote(project2.dir, note);
  return files;
}
function forgetInNote(projectDir, slug) {
  const note = readNote(projectDir);
  const mine = new Set(bakeFilesOf(slug));
  let changed = false;
  note.items = note.items.flatMap((i) => {
    if (i.by !== "edgebuilder" || i.kind !== "bake" || !i.files.some((f) => mine.has(f))) return [i];
    changed = true;
    const files = i.files.filter((f) => !mine.has(f));
    return files.length ? [{ ...i, files }] : [];
  });
  if (changed) writeNote(projectDir, note);
}

// src/scene.ts
import { randomBytes } from "node:crypto";
import * as fs7 from "node:fs";
import * as path7 from "node:path";
function readSceneFile(file) {
  const data = JSON.parse(fs7.readFileSync(file, "utf8"));
  if (!knownFormat(data)) throw new Error(`not a format 1, 2 or 3 scene`);
  return data;
}
function forReader(data) {
  const { worldEdits: _edits, ...rest } = data;
  const objects = rest.objects.filter((o) => o.kind !== "path");
  return { ...rest, objects, format: objects.some((o) => o.kind === "npc") ? 2 : 1 };
}
function formatOf(objects, worldEdits) {
  if (worldEdits?.length || objects.some((o) => o.kind === "path")) return 3;
  return objects.some((o) => o.kind === "npc") ? 2 : 1;
}
function newSceneId() {
  return randomBytes(8).toString("hex");
}
var Scene = class {
  /** The file the scene is saved to after every change; another scene opened (B3-2) changes it. */
  constructor(file) {
    this.file = file;
  }
  name = "Working scene";
  /** Kept from the file, or made at the first save (`save`); Save as clears it for a new one. */
  id;
  /** The game version the file says it was made against; kept, not set (B3-2). */
  game;
  /** The program that wrote the file, when one did (G1); kept, not set. */
  generator;
  objects = [];
  groups = [];
  /** D1: the game's own objects this scene removes. */
  worldEdits = [];
  /** Where an unreadable scene file was moved, so the next save does not overwrite it. */
  setAside;
  load() {
    let text2;
    try {
      text2 = fs7.readFileSync(this.file, "utf8");
    } catch {
      return false;
    }
    try {
      const data = JSON.parse(text2);
      if (!knownFormat(data)) throw new Error(`not a format 1, 2 or 3 scene`);
      this.take(data);
      return true;
    } catch (err) {
      this.setAside = `${this.file}.unreadable-${(/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-")}`;
      try {
        fs7.renameSync(this.file, this.setAside);
      } catch {
        this.setAside = void 0;
      }
      this.loadError = err.message;
      return false;
    }
  }
  loadError;
  /** Makes this the scene in `data`, saved to `file` from now on. */
  take(data, file = this.file) {
    this.file = file;
    this.name = data.name || path7.basename(file).replace(/\.scene\.json$/i, "");
    this.id = typeof data.id === "string" && data.id ? data.id : void 0;
    this.game = typeof data.game === "string" ? data.game : void 0;
    this.generator = data.generator && typeof data.generator === "object" ? JSON.parse(JSON.stringify(data.generator)) : void 0;
    this.objects = data.objects.map((o) => JSON.parse(JSON.stringify(o)));
    for (const o of this.objects) if (o.kind === "path") o.path = readPath(o.path) ?? { points: [] };
    this.groups = Array.isArray(data.groups) ? data.groups.map((g) => ({ id: g.id, name: g.name, parent: g.parent ?? null })) : [];
    for (const o of this.objects) if (o.group && !this.groups.some((g) => g.id === o.group)) delete o.group;
    this.worldEdits = readableEdits(data.worldEdits).map((e) => JSON.parse(JSON.stringify(e)));
  }
  /** The scene as its file keeps it. */
  data() {
    return {
      format: formatOf(this.objects, this.worldEdits),
      name: this.name,
      ...this.id ? { id: this.id } : {},
      ...this.game ? { game: this.game } : {},
      ...this.generator ? { generator: this.generator } : {},
      groups: this.groups,
      objects: this.objects.map(({ entityId: _live, ...rest }) => rest),
      ...this.worldEdits.length ? { worldEdits: this.worldEdits } : {}
    };
  }
  /** Called after each save, for the service's scene-changed event. */
  onSave;
  /** No file: the scene was closed, and nothing is open. */
  save() {
    if (!this.file) return;
    this.id ??= newSceneId();
    fs7.mkdirSync(path7.dirname(this.file), { recursive: true });
    fs7.writeFileSync(this.file, JSON.stringify(this.data(), null, 2));
    this.onSave?.();
  }
  /** A new object; `record` for a person (the `npc` kind), whose id comes from the record's name. */
  add(kind, resource, transform, appearance, record) {
    const from = resource ? path7.basename(resource).replace(/\.[^.]+$/, "") : record ? record.replace(/^Character\./i, "") : "";
    const base = from ? from.replace(/[^a-z0-9_-]+/gi, "_").toLowerCase() : kind;
    const id = freshId(base, new Set(this.objects.map((o2) => o2.id)));
    const o = { id, kind, ...resource ? { resource } : {}, ...record ? { record } : {}, appearance, transform };
    this.objects.push(o);
    this.save();
    return o;
  }
  remove(id) {
    const i = this.objects.findIndex((o) => o.id === id);
    if (i < 0) return void 0;
    const [gone2] = this.objects.splice(i, 1);
    pruneGroups(this.objects, this.groups);
    this.save();
    return gone2;
  }
  /** A copy of the scene as it is now, for Undo. */
  state() {
    return JSON.parse(JSON.stringify({ objects: this.objects.map(({ entityId: _live, ...rest }) => rest), groups: this.groups, worldEdits: this.worldEdits }));
  }
  /**
   * Puts the scene back to `s`, keeping the previews of objects that are still there (by id). Returns
   * what the mod has to do: spawn objects that came back, spawn again those whose file, appearance or
   * scale changed, move those that moved, and remove the previews of objects that are gone; and the
   * world edits to apply (`hide`) and to take back (`show`).
   */
  restore(s) {
    const before = new Map(this.objects.map((o) => [o.id, o]));
    const edits = editsDiff(this.worldEdits, s.worldEdits ?? []);
    this.worldEdits = JSON.parse(JSON.stringify(s.worldEdits ?? []));
    const out = { spawn: [], respawn: [], move: [], gone: [], ...edits };
    this.objects = s.objects.map((saved) => {
      const o = JSON.parse(JSON.stringify(saved));
      const was = before.get(o.id);
      before.delete(o.id);
      if (!was) out.spawn.push(o);
      if (!was?.entityId) return o;
      o.entityId = was.entityId;
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      if (was.kind !== o.kind || was.resource !== o.resource || was.record !== o.record || was.appearance !== o.appearance || !same(was.transform.scale, o.transform.scale)) out.respawn.push(o);
      else if (!same(was.transform.position, o.transform.position) || !same(was.transform.rotation, o.transform.rotation)) out.move.push(o);
      return o;
    });
    out.gone = [...before.values()].filter((o) => o.entityId);
    this.groups = JSON.parse(JSON.stringify(s.groups));
    this.save();
    return out;
  }
  get(id) {
    return id ? this.objects.find((o) => o.id === id) : void 0;
  }
  /** Forgets every preview: after a save loads, the entities are gone. */
  forgetPreviews() {
    for (const o of this.objects) delete o.entityId;
  }
  /** Clear scene: its objects and groups go. Its world edits stay: they are not objects, and Restore takes each back. */
  clear() {
    this.objects = [];
    this.groups = [];
    this.save();
  }
};
function knownFormat(data) {
  return (data.format === 1 || data.format === 2 || data.format === 3) && Array.isArray(data.objects);
}
function yawToQuaternion(yawDegrees) {
  const half = yawDegrees * Math.PI / 360;
  return [0, 0, Math.sin(half), Math.cos(half)];
}

// src/sectors.ts
import * as path8 from "node:path";
var FnvOffset = 0xcbf29ce484222325n;
var FnvPrime = 0x100000001b3n;
var Mask = 0xffffffffffffffffn;
function sectorHash(depotPath) {
  let h = FnvOffset;
  for (const byte of Buffer.from(depotPath.toLowerCase().replace(/\//g, "\\"), "utf8")) {
    h ^= BigInt(byte);
    h = h * FnvPrime & Mask;
  }
  return `0x${h.toString(16)}`;
}
function sectorName(depotPath) {
  return path8.win32.basename(depotPath).replace(/\.streamingsector$/i, "");
}
var SectorKinds = {
  exterior: ["exterior"],
  interior: ["interior"],
  quest: ["quest"],
  other: ["navigation", "alwaysLoaded", "unknown"]
};
function bridgeKinds(on) {
  return on.flatMap((k) => SectorKinds[k] ?? []);
}
function levelsOf(level) {
  if (level === null || level === void 0) return void 0;
  return level >= 3 ? [3, 4, 5, 6, 7, 8] : [level];
}
function sectorMatches(s, text2) {
  const t = text2.trim().toLowerCase();
  if (!t) return true;
  const cell = t.match(/^(-?\d+)[\s_,]+(-?\d+)(?:[\s_,]+(-?\d+))?$/);
  if (cell) {
    if (!s.grid) return false;
    return s.grid[0] === Number(cell[1]) && s.grid[1] === Number(cell[2]) && (cell[3] === void 0 || s.grid[2] === Number(cell[3]));
  }
  const p = s.path.toLowerCase();
  return t.split(/\s+/).every((w) => p.includes(w));
}
function distanceToMiddle(p, box) {
  return Math.hypot(...[0, 1, 2].map((i) => p[i] - (box.min[i] + box.max[i]) / 2));
}
function sectorRows(found, at, limit) {
  const order = ["exterior", "interior", "quest"];
  const rank = (k) => order.includes(k) ? order.indexOf(k) : order.length;
  const rows = found.map(
    (s) => ({
      path: s.path,
      name: sectorName(s.path),
      kind: s.kind,
      level: s.level,
      ...s.grid ? { grid: s.grid } : {},
      block: s.block,
      ...s.variants ? { variants: s.variants } : {},
      ...s.replaces ? { replaces: true } : {},
      ...at ? { distance: distanceToMiddle(at, s.box) } : {}
    })
  );
  rows.sort((a, b) => a.level - b.level || (at ? (a.distance ?? 0) - (b.distance ?? 0) : rank(a.kind) - rank(b.kind)) || a.name.localeCompare(b.name));
  return rows.slice(0, limit);
}
function shortKind(kind) {
  return kind.replace(/^world/, "").replace(/Node$/, "") || kind;
}
function nodeMatches(item, text2) {
  const t = text2.trim().toLowerCase();
  if (!t) return true;
  const hay = [item.kind, item.resource ?? item.resourceHash ?? "", item.ref ?? "", item.appearance ?? "", `#${item.index}`].join(" ").toLowerCase();
  return t.split(/\s+/).every((w) => hay.includes(w));
}
function nodeRows(items, text2, limit, keep) {
  const hits = items.filter((i) => nodeMatches(i, text2));
  const shown = hits.slice(0, limit);
  const kept = keep === void 0 ? void 0 : hits.find((i) => i.index === keep);
  if (kept && !shown.includes(kept)) shown.push(kept);
  return {
    matching: hits.length,
    rows: shown.map(
      (i) => ({
        entry: i.index,
        node: i.node,
        kind: i.kind,
        ...i.resource ? { resource: i.resource } : i.resourceHash ? { resource: i.resourceHash } : {},
        ...i.ref ? { ref: i.ref } : {},
        ...i.hash ? { hash: i.hash } : {},
        ...i.appearance ? { appearance: i.appearance } : {},
        // An instanced entry's own place is the world's origin (its copies keep theirs): its first copy's place, so a
        // fly goes there and a removal's place is a copy's (find again looks for it among the copies). R0 run, 2026-12-22.
        position: placeOf(i),
        ...i.instances?.length ? { copies: i.instances.length } : {}
      })
    )
  };
}
function placeOf(i) {
  const first = i.instances?.[0]?.position;
  const p = first && first.length === 3 ? first : i.transform.position;
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0];
}
function placesEntity(kind) {
  return /Entity|Device/.test(kind) && kind !== "worldEntityProxyMeshNode";
}
function editsInSector(edits, depotPath) {
  if (!Array.isArray(edits)) return 0;
  const p = depotPath.toLowerCase();
  const h = sectorHash(depotPath);
  return edits.filter((e) => e?.action === "remove" && (e.node?.sector && e.node.sector.toLowerCase() === p || e.node?.sectorHash?.toLowerCase() === h)).length;
}

// src/move.ts
import { world } from "rednode";
async function movePreview(o, position, rotation) {
  if (!o.entityId || o.kind === "npc") return false;
  return world.move(o.entityId, { x: position[0], y: position[1], z: position[2] }, { i: rotation[0], j: rotation[1], k: rotation[2], r: rotation[3] });
}
function sameTransform(a, b) {
  const near = (x, y) => x.every((v2, i) => Math.abs(v2 - y[i]) < 1e-5);
  return near(a.position, b.position) && near(a.rotation, b.rotation) && near(a.scale, b.scale);
}

// src/removals.ts
import * as fs8 from "node:fs";
import * as path9 from "node:path";
function boxesOf(item, copy2) {
  const copies = item.instances && item.instances.length > 1 ? item.instances.map((c, i) => ({ position: c.position, box: item.instanceBounds?.[i] })) : [];
  const around = copy2 !== void 0 ? [copies[copy2]].filter(Boolean) : copies.length ? copies : [{ position: item.transform?.position, box: item.bounds }];
  return around.filter((a) => !!a.box && !!a.position);
}
var pieces = (n) => `collision, ${n} piece${n === 1 ? "" : "s"}`;
function offerOf(g, items, sector, hash, elsewhere = false) {
  const of = items.find((i) => i.index === g.index);
  const node = { sector, sectorHash: hash, entry: g.index, node: of?.node ?? -1, type: g.nodeKind };
  const level = elsewhere ? `, level ${/_(\d+)\.streamingsector$/i.exec(sector)?.[1] ?? "?"}` : "";
  if (g.kind === "actors") return { node, label: `${pieces(g.actors.length)}${level}`, fingerprint: { position: g.position }, actors: g.actors, why: elsewhere ? "its collision, kept in another sector" : "its collision", on: true };
  const copies = g.instances?.length ? `, cop${g.instances.length === 1 ? "y" : "ies"} ${g.instances.map((i) => i + 1).join(", ")}` : "";
  return { node, label: `${shortKind(g.nodeKind)} ${g.resource ? path9.win32.basename(g.resource) : `#${g.index}`}${copies}`, fingerprint: { resource: g.resource, position: g.position }, why: g.why, on: true, ...g.instances?.length ? { instances: g.instances } : {} };
}
function mergeGathered(lists) {
  const merged = /* @__PURE__ */ new Map();
  for (const g of lists.flat()) {
    const had = merged.get(g.index);
    if (had?.kind === "actors" && g.kind === "actors") had.actors = [.../* @__PURE__ */ new Set([...had.actors, ...g.actors])].sort((x, y) => x - y);
    else if (had?.kind === "entry" && g.kind === "entry") {
      if (!had.instances?.length || !g.instances?.length) had.instances = void 0;
      else had.instances = [.../* @__PURE__ */ new Set([...had.instances, ...g.instances])].sort((x, y) => x - y);
    } else if (!had) merged.set(g.index, { ...g, ...g.kind === "entry" && g.instances ? { instances: [...g.instances] } : {} });
  }
  return [...merged.values()];
}
function partsFor(item, items, sector, hash, copy2) {
  return mergeGathered(boxesOf(item, copy2).map((a) => gatherParts({ index: item.index, position: a.position, box: a.box }, items))).map((g) => offerOf(g, items, sector, hash));
}
function collisionPartsIn(boxes, items, sector) {
  const collision = items.filter((i) => CollisionNodeKinds.includes(i.kind) && i.actors?.length);
  if (!collision.length) return [];
  const hash = sectorHash(sector);
  return mergeGathered(boxes.map((a) => gatherParts({ index: -1, position: a.position, box: a.box }, collision))).map((g) => offerOf(g, items, sector, hash, true));
}
function boxAround(boxes) {
  if (!boxes.length) return void 0;
  const min = [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.box.min[i])));
  const max = [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.box.max[i])));
  return { min, max };
}
var keptPart = ({ node, label, fingerprint, actors, instances }) => ({ node, label, fingerprint, ...actors?.length ? { actors } : {}, ...instances?.length ? { instances } : {} });
function mergeParts(into, parts) {
  const added = [];
  const kept = into.parts ?? [];
  for (const x of parts) {
    const had = kept.find((y) => y.node.entry === x.node.entry && y.node.sector.toLowerCase() === x.node.sector.toLowerCase());
    if (!had) {
      kept.push(keptPart(x));
      added.push(x);
    } else if (had.actors && x.actors) had.actors = [.../* @__PURE__ */ new Set([...had.actors, ...x.actors])].sort((a, b) => a - b);
    else if (had.instances?.length) {
      if (!x.instances?.length) had.instances = void 0;
      else had.instances = [.../* @__PURE__ */ new Set([...had.instances, ...x.instances])].sort((a, b) => a - b);
    }
  }
  into.parts = kept.length ? kept : void 0;
  return added;
}
function replacedSectors(project2, edits) {
  const sectors = [...new Set(edits.filter((e) => e.action === "remove" && e.node.sector).map((e) => e.node.sector))];
  return sectors.filter((p) => fs8.existsSync(path9.join(project2.archive, ...p.split(/[\\/]/))));
}

// src/models.ts
import * as fs9 from "node:fs";
import * as path10 from "node:path";
var MaxModels = 2e3;
var MaxDepth2 = 8;
var PropEnding = ".prop.asset";
function deskDir(env = process.env) {
  return path10.join(env.LOCALAPPDATA ?? path10.join(env.USERPROFILE ?? "", "AppData", "Local"), "EDGEfab", "desk");
}
function propName(folder) {
  try {
    const a = JSON.parse(fs9.readFileSync(path10.join(folder, "asset.json"), "utf8"));
    if (typeof a.name === "string" && a.name) return a.name;
  } catch {
  }
  return path10.basename(folder).slice(0, -PropEnding.length);
}
function scanModels(place2, root) {
  const out = [];
  if (!root) return out;
  const walk = (dir, rel, depth) => {
    let names;
    try {
      names = fs9.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    names.sort((a, b) => a.name.localeCompare(b.name, void 0, { sensitivity: "base" }));
    for (const d of names) {
      if (out.length >= MaxModels) return;
      const full = path10.join(dir, d.name);
      const lower = d.name.toLowerCase();
      if (d.isDirectory()) {
        if (lower.endsWith(PropEnding)) {
          out.push({ place: place2, file: full, folder: rel, name: propName(full), kind: "prop", changed: mtime(full) });
          continue;
        }
        if (d.name.startsWith(".") || lower.endsWith(".bake") || lower.endsWith(".asset") || d.name === "node_modules" || depth >= MaxDepth2) continue;
        walk(full, rel ? `${rel}/${d.name}` : d.name, depth + 1);
      } else if (d.isFile() && lower.endsWith(".glb")) {
        let st;
        try {
          st = fs9.statSync(full);
        } catch {
          continue;
        }
        out.push({ place: place2, file: full, folder: rel, name: d.name.slice(0, -4), kind: "glb", bytes: st.size, changed: st.mtimeMs });
      }
    }
  };
  walk(root, "", 0);
  return out;
}
function mtime(p) {
  try {
    return fs9.statSync(p).mtimeMs;
  } catch {
    return 0;
  }
}
var MaxListed = 3e3;
function filePlaces(known, env = process.env) {
  const home = env.USERPROFILE ?? env.HOME ?? "";
  const out = [];
  const add3 = (label, dir, kind) => {
    if (!dir || out.some((p) => p.dir.toLowerCase() === dir.toLowerCase())) return;
    if (isDir(dir)) out.push({ label, dir, kind });
  };
  for (const k of known) add3(k.label, k.dir, "known");
  if (home) {
    add3("Desktop", path10.join(home, "Desktop"), "user");
    add3("Documents", path10.join(home, "Documents"), "user");
    add3("Downloads", path10.join(home, "Downloads"), "user");
  }
  if (process.platform === "win32") for (const c of "CDEFGHIJKLMNOPQRSTUVWXYZ") add3(`${c}:`, `${c}:\\`, "drive");
  else add3("/", "/", "drive");
  return out;
}
function listFolder(dir) {
  const at = path10.resolve(dir);
  const parent = path10.dirname(at);
  const listing = { dir: at, parent: parent !== at ? parent : void 0, folders: [], files: [] };
  let names;
  try {
    names = fs9.readdirSync(at, { withFileTypes: true });
  } catch (err) {
    listing.why = err.code === "ENOENT" ? `There is no folder at ${at}.` : `This folder cannot be read (${err.code ?? "an error"}).`;
    return listing;
  }
  names.sort((a, b) => a.name.localeCompare(b.name, void 0, { sensitivity: "base", numeric: true }));
  for (const d of names) {
    if (listing.folders.length + listing.files.length >= MaxListed) {
      listing.more = true;
      break;
    }
    const full = path10.join(at, d.name);
    const lower = d.name.toLowerCase();
    const folder = d.isDirectory() || d.isSymbolicLink() && isDir(full);
    if (folder) {
      if (d.name.startsWith(".") || d.name.startsWith("$") || d.name === "System Volume Information") continue;
      if (lower.endsWith(PropEnding)) listing.folders.push({ name: d.name, path: full, prop: propName(full), changed: mtime(full) });
      else listing.folders.push({ name: d.name, path: full, changed: mtime(full) });
    } else if (d.isFile() && lower.endsWith(".glb")) {
      let st;
      try {
        st = fs9.statSync(full);
      } catch {
        continue;
      }
      listing.files.push({ name: d.name, path: full, bytes: st.size, changed: st.mtimeMs });
    }
  }
  return listing;
}
function isDir(p) {
  try {
    return fs9.statSync(p).isDirectory();
  } catch {
    return false;
  }
}
function checkModelPath(p) {
  const file = p.trim().replace(/^"(.*)"$/, "$1");
  if (!file) return { ok: false, why: "Type the full path of a .glb file." };
  const lower = file.toLowerCase();
  if (lower.endsWith(PropEnding.toLowerCase()) && fs9.existsSync(path10.join(file, "asset.json"))) return { ok: true, kind: "prop", file };
  if (!lower.endsWith(".glb")) return { ok: false, why: "Import takes a .glb file (a textured glTF in one file), or a prop from EDGEfab's Desk." };
  if (!fs9.existsSync(file)) return { ok: false, why: `There is no file at ${file}.` };
  return { ok: true, kind: "glb", file };
}

// src/tools.ts
import * as fs10 from "node:fs";
import * as path11 from "node:path";
import { pathToFileURL } from "node:url";
var ToolRole = "edgebuilder-tool";
var ToolWidths = { min: 320, max: 840, fallback: 420 };
var text = (v2, fallback = "") => typeof v2 === "string" ? v2 : fallback;
function readTool(dir) {
  let m;
  try {
    m = JSON.parse(fs10.readFileSync(path11.join(dir, "rednode-app.json"), "utf8"));
  } catch {
    return null;
  }
  if (!Array.isArray(m.provides) || !m.provides.includes(ToolRole)) return null;
  const t = m.edgebuilderTool ?? {};
  const id = text(m.id, path11.basename(dir));
  const name = text(m.name, id);
  const width = typeof t.width === "number" && Number.isFinite(t.width) ? Math.round(t.width) : ToolWidths.fallback;
  const info = {
    id,
    name,
    version: text(m.version, "?"),
    label: text(t.label, name),
    description: text(t.description, text(m.description)),
    dir,
    ui: "",
    url: "",
    width: Math.min(ToolWidths.max, Math.max(ToolWidths.min, width)),
    wants: Array.isArray(t.wants) ? t.wants.filter((w) => typeof w === "string") : []
  };
  const ui2 = text(t.ui);
  if (!m.edgebuilderTool) info.problem = `its rednode-app.json provides "${ToolRole}" but has no "edgebuilderTool" block`;
  else if (!ui2) info.problem = `its "edgebuilderTool" names no "ui" module`;
  else if (!/\.(m?js)$/i.test(ui2)) info.problem = `its "ui" (${ui2}) is not a .js or .mjs module`;
  else {
    const file = path11.resolve(dir, ui2);
    if (!file.startsWith(path11.resolve(dir) + path11.sep)) info.problem = `its "ui" (${ui2}) is outside its own folder`;
    else {
      try {
        const st = fs10.statSync(file);
        info.ui = file;
        info.url = `${pathToFileURL(file).href}?v=${Math.round(st.mtimeMs)}`;
      } catch {
        info.problem = `its "ui" (${ui2}) is not there`;
      }
    }
  }
  return info;
}
function findTools(dirs, skip) {
  const found = /* @__PURE__ */ new Map();
  for (const root of dirs) {
    let names;
    try {
      names = fs10.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    } catch {
      continue;
    }
    for (const n of names) {
      const dir = path11.join(root, n);
      if (skip && path11.resolve(dir) === path11.resolve(skip)) continue;
      const t = readTool(dir);
      if (t && !found.has(t.id)) found.set(t.id, t);
    }
  }
  return [...found.values()].sort((a, b) => a.label.localeCompare(b.label));
}

// src/wikiPages.ts
function isWikiUrl(url) {
  return /^https:\/\/edgemodders\.ai\/wiki\/[a-z0-9/-]+\.html(#[a-z0-9-]+)?$/.test(url);
}

// src/fab.ts
import { createRequire } from "node:module";
import * as path12 from "node:path";
var loaded;
function loadFab(packageDir) {
  if (loaded) return loaded;
  const require2 = createRequire(path12.join(packageDir, "mod.mjs"));
  const core = require2("./fab.cjs");
  if (typeof core.makeModel !== "function" || typeof core.addToProject !== "function") throw new Error("fab.cjs is not EDGEfab's core.");
  loaded = core;
  return loaded;
}
function isTextureLine(line) {
  return /\.xbm\s*$/i.test(line.trim());
}

// src/protocol.ts
var Features = {
  openInRedcode: true,
  tools: true,
  /** The book buttons and the wiki drawer (#14, built 2026-12-13): on for their test; off for a release until it passes. */
  wiki: true
};
var AnyLook = "Any: the game picks";

// src/mod.ts
var EmptyEntity = "base\\gameplay\\loot\\containers\\common_suitcases\\appearances\\suitcase_small_placeholder.ent";
var SpawnDistance = 3;
var ResultLimit = 120;
var settingsFile = path13.join(pkg.dataDir, "settings.json");
var settings = {};
try {
  settings = JSON.parse(fs11.readFileSync(settingsFile, "utf8"));
} catch {
}
var dataScenes = path13.join(pkg.dataDir, "scenes");
var WorkingScene = path13.join(dataScenes, "working.scene.json");
var sessionFile = path13.join(pkg.dataDir, "session.json");
var session = {};
try {
  session = JSON.parse(fs11.readFileSync(sessionFile, "utf8"));
} catch {
}
var lastGone = session.open && !fs11.existsSync(session.open) && path13.resolve(session.open).toLowerCase() !== WorkingScene.toLowerCase() ? session.open : void 0;
var scene = new Scene(session.open === "" ? "" : session.open && !lastGone ? session.open : WorkingScene);
if (scene.file) scene.load();
else scene.name = "";
var onScenes = new Map((session.on ?? []).filter((f) => fs11.existsSync(f) && f !== scene.file).map((f) => [f, 0]));
var libraryRoot = readLibraryRoot();
var suggestedRoot = suggestedLibraryRoot();
var past = [];
var future = [];
var HistoryLength = 100;
var duplicates = 0;
var index = new AssetIndex(path13.join(pkg.dataDir, "index"));
var npcs = new NpcList(path13.join(pkg.dataDir, "index"));
var sources = new ModSources(path13.join(pkg.dataDir, "sources", "mods.json"));
index.extra = sources.entries();
var bridge;
var blockedRetry;
var ownBridge;
var gameKey = "";
var state = {
  noCollision: [],
  ready: true,
  world: "unknown",
  bridge: { status: "off" },
  index: { status: "none", count: 0 },
  npcs: { status: "none", count: 0 },
  results: [],
  query: { text: "", kind: "all", from: "all" },
  sources: { mods: { archives: sources.archiveCount, assets: sources.modAssets }, project: null },
  scene: { name: scene.name, objects: scene.objects, groups: scene.groups, worldEdits: scene.worldEdits, file: scene.file, needs: [] },
  worldObjects: { kinds: settings.worldKinds ?? DefaultKinds, status: "idle", things: [] },
  sectors: { status: "idle", text: "", kinds: ["exterior", "interior", "quest"], level: null, found: [], total: 0 },
  library: { root: libraryRoot, suggested: suggestedRoot, shelves: [], on: [], bakes: [], models: [], modelPlaces: [] },
  bake: { project: null, checks: [], stale: false, list: [] },
  selected: [],
  history: { undo: 0, redo: 0 },
  settings: { ...settings, settingsFile },
  inUse: {},
  tools: []
};
function publish() {
  const at = whereIs(scene.file, placeRoots());
  state.scene = { name: scene.name, objects: scene.objects, groups: scene.groups, worldEdits: scene.worldEdits, file: scene.file, needs: sceneNeeds(scene.objects.map((o) => o.resource), index.extra), place: at?.place, folder: at?.folder };
  state.library.root = libraryRoot;
  state.library.on = [...onScenes.keys()];
  state.selected = state.selected.filter((id) => scene.get(id));
  state.history = { undo: past.length, redo: future.length };
  state.settings = { ...settings, settingsFile };
  state.inUse.gameDir = gameDir();
  channel.post({ type: "state", state });
}
function say(text2, tone = "info") {
  state.message = { text: text2, tone };
  console.log(text2);
  publish();
}
function gameDir() {
  if (isGameFolder(settings.gameDir)) return settings.gameDir;
  let dir = pkg.dir;
  for (let i = 0; i < 6; i++) {
    dir = path13.dirname(dir);
    if (isGameFolder(dir)) return dir;
  }
  return void 0;
}
async function startBridge() {
  bridge?.stop();
  bridge = void 0;
  clearTimeout(blockedRetry);
  if (!settings.bridgePath && !ownBridge && typeof kernel?.bridge === "function") return startKernelBridge(kernel.bridge);
  const exe = findBridge(settings.bridgePath) ?? ownBridge;
  if (!exe) {
    state.bridge = { status: "missing", detail: `No REDbridge found. Install it with EDGEdeck (Get REDbridge), or put its path in ${settingsFile} as "bridgePath".` };
    state.index = { status: "none", count: 0 };
    publish();
    return;
  }
  const dir = gameDir();
  state.inUse.bridge = exe;
  state.bridge = { status: "starting", path: exe, detail: dir ? void 0 : "The game folder was not found; set gameDir in the settings" };
  publish();
  const b = new BridgeClient(exe, dir);
  b.onExit = (code) => {
    if (bridge === b) {
      state.bridge = { status: "failed", path: exe, detail: `REDbridge exited (${code ?? "signal"}). ${b.log.slice(-3).join(" | ")}` };
      bridge = void 0;
      publish();
    }
  };
  try {
    b.start();
    bridge = b;
    const info = await b.info();
    if (!info.gameLoaded) throw new Error("the bridge has no game loaded; set gameDir in the settings");
    await bridgeReady(info, exe);
  } catch (err) {
    state.bridge = { status: "failed", path: exe, detail: `${err.message}. ${b.log.slice(-3).join(" | ")}` };
    publish();
  }
}
async function startKernelBridge(get) {
  state.bridge = { status: "starting", detail: "Asking REDnode for REDbridge" };
  publish();
  try {
    const handle = await get();
    state.inUse.bridge = `Shared by REDnode${handle.source ? `: the copy from ${handle.source}` : ""}${handle.version ? `, ${handle.version}` : ""}`;
    const b = new KernelBridge(handle);
    bridge = b;
    const info = await b.info();
    if (!info.gameLoaded) throw new Error("REDnode's REDbridge has no game loaded");
    await bridgeReady(info, handle.source ?? "REDnode");
  } catch (err) {
    bridge = void 0;
    const why = err.message;
    if (/allow/i.test(why)) {
      state.bridge = { status: "blocked", detail: "Allow REDbridge for EDGEbuilder in REDnode's Mod Manager: select EDGEbuilder, Permissions, switch Allowed on." };
      publish();
      blockedRetry = setTimeout(() => void startBridge(), 5e3);
    } else if (/not installed/i.test(why)) {
      ownBridge = findBridge();
      if (ownBridge) {
        console.log(`REDnode found no REDbridge; running the one EDGEdeck fetched: ${ownBridge}`);
        return startBridge();
      }
      state.bridge = { status: "missing", detail: why };
      publish();
    } else {
      state.bridge = { status: "failed", detail: why };
      publish();
    }
  }
}
async function bridgeReady(info, source) {
  state.bridge = { status: "ready", path: source, version: info.version };
  bakeSoon();
  gameKey = `${info.archives}-${info.files}`;
  console.log(`REDbridge ${info.version} ready (${source}), ${info.files} files in ${info.archives} archives`);
  publish();
  if (index.load(gameKey)) {
    state.index = { status: "ready", count: index.entries.length, file: index.file };
    publish();
  } else {
    await buildIndex();
  }
  await refreshMods();
  await readNpcs();
}
async function readNpcs(again = false) {
  if (!again && npcs.load(gameKey)) {
    index.npcs = npcs.entries;
    state.npcs = { status: "ready", count: npcs.entries.length };
    return runSearch();
  }
  if (!bridge?.running || !gameKey) return;
  state.npcs = { status: "reading", count: 0, progress: "Reading the game's people from TweakDB (about 15 s the first time)" };
  publish();
  try {
    await npcs.build(bridge, gameKey, (text2) => {
      state.npcs = { status: "reading", count: 0, progress: text2 };
      publish();
    });
    index.npcs = npcs.entries;
    state.npcs = { status: "ready", count: npcs.entries.length };
    console.log(`NPC list read: ${npcs.entries.length.toLocaleString()} people from the game's Character records`);
    runSearch();
  } catch (err) {
    state.npcs = { status: "failed", count: 0, progress: err.message };
    say(`NPCs are not listed: ${err.message}. They need REDbridge 0.8.0 or later.`, "warn");
    publish();
  }
}
async function buildIndex() {
  if (!bridge?.running || !gameKey) return say("REDbridge is not running; the index needs it.", "warn");
  state.index = { status: "building", count: 0, progress: "starting" };
  publish();
  try {
    await index.build(bridge, gameKey, (text2) => {
      state.index = { status: "building", count: index.entries.length, progress: text2 };
      publish();
    });
    state.index = { status: "ready", count: index.entries.length, file: index.file };
    say(`Asset index built: ${index.entries.length.toLocaleString()} meshes and entities.`, "ok");
    runSearch();
  } catch (err) {
    state.index = { status: "failed", count: 0, progress: err.message };
    say(`The asset index failed: ${err.message}`, "error");
  }
}
var modsBusy = false;
var modsAgain = false;
async function refreshMods() {
  const dir = gameDir();
  if (!bridge?.running || !dir) return;
  if (modsBusy) {
    modsAgain = true;
    return;
  }
  modsBusy = true;
  try {
    do {
      modsAgain = false;
      const { changed, failed } = await sources.refreshMods(bridge, modArchives(dir), (p) => index.isGamePath(p), (text2) => {
        state.sources.mods.reading = text2;
        publish();
      });
      if (failed.length) console.log(`Mod archives not read: ${failed.join("; ")}`);
      state.sources.mods = { archives: sources.archiveCount, assets: sources.modAssets };
      if (changed) console.log(`Mods: ${sources.modAssets} meshes and entities in ${sources.archiveCount} archives`);
      sourcesChanged();
    } while (modsAgain && bridge?.running);
  } catch (err) {
    state.sources.mods = { archives: sources.archiveCount, assets: sources.modAssets };
    say(`The mod archives could not be read: ${err.message}`, "warn");
  } finally {
    modsBusy = false;
  }
}
var toolWatchers = /* @__PURE__ */ new Map();
function scanTools() {
  if (!Features.tools) {
    state.tools = [];
    return;
  }
  let dirs = [];
  try {
    dirs = pkg.appsDirs ?? [];
  } catch {
  }
  if (!dirs.length) dirs = [path13.dirname(pkg.dir)];
  state.tools = findTools(dirs, pkg.dir);
  const want = new Set(state.tools.map((t) => t.dir));
  for (const [dir, w] of toolWatchers) {
    if (want.has(dir)) continue;
    w.close();
    toolWatchers.delete(dir);
  }
  for (const dir of want) {
    if (toolWatchers.has(dir)) continue;
    try {
      toolWatchers.set(dir, fs11.watch(dir, { recursive: true }, toolsChanged));
    } catch {
    }
  }
}
var toolsChanged = debounced(() => {
  scanTools();
  publish();
}, 300);
function sourcesChanged() {
  index.extra = sources.entries();
  runSearch();
}
function debounced(run, ms = 1500) {
  let timer;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };
}
var modWatchers = [];
function watchMods() {
  const dir = gameDir();
  if (!dir || modWatchers.length) return;
  const changed = debounced(() => void refreshMods());
  for (const folder of modFolders(dir)) {
    try {
      modWatchers.push(fs11.watch(folder, { recursive: true }, changed));
    } catch {
    }
  }
}
var project = null;
var projectWatch;
var projectChanged = debounced(() => scanProject());
function scanProject() {
  sources.scanProject(project, (p) => index.isGamePath(p));
  state.sources.project = project ? { name: project.name, dir: project.dir, archive: project.archive, assets: sources.project.length } : null;
  sourcesChanged();
}
function setProject(next) {
  if (next?.archive !== project?.archive) {
    projectWatch?.close();
    projectWatch = void 0;
    if (next) {
      try {
        projectWatch = fs11.watch(next.archive, { recursive: true }, projectChanged);
      } catch {
      }
      console.log(`REDcode project: ${next.name} (${next.archive})`);
    } else if (project) {
      console.log("REDcode project closed");
    }
  }
  bakeSoon();
  project = next;
  scanLibrary();
  scanProject();
}
var redcodeProjects = [];
var focusedProject = null;
var pickedDir = null;
function applyProjects() {
  const picked = pickedDir ? redcodeProjects.find((p) => sameFile(p.dir, pickedDir)) : void 0;
  if (pickedDir && !picked && redcodeProjects.length) {
    console.log(`The picked REDcode project (${pickedDir}) is no longer open: following the window used last`);
    pickedDir = null;
  }
  state.sources.projects = redcodeProjects.length > 1 ? redcodeProjects.map((p) => ({ name: p.name, dir: p.dir })) : void 0;
  state.sources.picked = pickedDir;
  setProject(picked ?? focusedProject ?? redcodeProjects[0] ?? null);
}
function pickProject(dir) {
  pickedDir = dir && redcodeProjects.some((p) => sameFile(p.dir, dir)) ? dir : null;
  applyProjects();
  say(pickedDir ? `Working with the REDcode project ${project?.name ?? dir}: bakes and imports go into it.` : "Following REDcode: the project in the VS Code window used last.", "ok");
}
var redcode;
var redcodeRetry;
var redcodeFailed = false;
async function connectRedcode() {
  if (typeof service?.connect !== "function") return;
  clearTimeout(redcodeRetry);
  try {
    const handle = await service.connect("redcode");
    handle.$on("project-changed", (p) => {
      focusedProject = p;
      applyProjects();
    });
    handle.$on("projects-changed", (list2) => {
      redcodeProjects = Array.isArray(list2) ? list2 : [];
      applyProjects();
    });
    redcode = handle;
    redcodeFailed = false;
    state.sources.redcode = true;
    await readRedcodeProjects();
  } catch (err) {
    redcode = void 0;
    redcodeFailed = true;
    state.sources.redcode = false;
    console.log(`REDcode's service is not there (${err.message}); looking again in a minute, or at Refresh. Browse lists the game and mods meanwhile.`);
    redcodeRetry = setTimeout(() => void connectRedcode(), 6e4);
    lookAtBakes();
    publish();
  }
}
async function readRedcodeProjects() {
  if (!redcode) return;
  focusedProject = await redcode.project();
  const list2 = await redcode.$call("projects").catch(() => null);
  redcodeProjects = Array.isArray(list2) ? list2 : focusedProject ? [focusedProject] : [];
  applyProjects();
}
var openNotAllowed = 0;
async function openInRedcode(sector, entry) {
  if (!Features.openInRedcode) return;
  if (!sector) return say("This node's sector is not known yet: REDbridge names it once it has read the sector.", "warn");
  if (!redcode) await connectRedcode();
  if (!redcode) return say("REDcode is not there: its REDnode package comes with REDcode, in VS Code. Open in REDcode needs REDcode 0.10.18 or later.", "warn");
  const name = sector.split(/[\\/]/).pop()?.replace(/\.streamingsector$/i, "") ?? sector;
  const where = entry === void 0 ? name : `${name}, entry #${entry}`;
  try {
    const answer = await redcode.$call("openSector", { sector, entry });
    openNotAllowed = 0;
    if (answer?.opened) say(`Opened in REDcode: ${where}. VS Code does not come to the front by itself.`, "ok");
    else say(`REDcode did not open ${where}: ${(answer?.why ?? "no answer").replace(/\.$/, "")}.`, "warn");
  } catch (err) {
    const text2 = err.message ?? String(err);
    if (/has no function "openSector"/.test(text2)) say("This REDcode cannot open a sector from the game yet: Open in REDcode needs REDcode 0.10.18 or later.", "warn");
    else if (/not allowed/i.test(text2))
      say(
        ++openNotAllowed === 1 ? "Open in REDcode needs your OK once: in REDnode's Mod Manager, EDGEbuilder, Calls, allow redcode.openSector." : `Still waiting for your OK (pressed ${openNotAllowed} times): in REDnode's Mod Manager, pick EDGEbuilder, then under Calls allow redcode.openSector.`,
        "warn"
      );
    else if (/switched off/i.test(text2)) say("REDcode's openSector is switched off for mods: switch it on in REDnode's Tools Manager.", "warn");
    else say(`REDcode did not open ${where}: ${text2}`, "warn");
  }
}
function openInBrowser(url) {
  if (!Features.wiki) return;
  if (!isWikiUrl(url)) return say(`Not a page of the EDGE wiki, so not opened: ${url}`, "warn");
  try {
    const p = spawn2("rundll32.exe", ["url.dll,FileProtocolHandler", url], { detached: true, stdio: "ignore", windowsHide: true });
    p.on("error", (err) => say(`Your browser did not open: ${err.message}. The page is ${url}`, "warn"));
    p.unref();
    say(`Opened in your browser: ${url}`, "ok");
  } catch (err) {
    say(`Your browser did not open: ${err.message}. The page is ${url}`, "warn");
  }
}
async function askRedcodeAgain() {
  if (!redcode) return connectRedcode();
  try {
    await readRedcodeProjects();
  } catch {
    redcode = void 0;
    await connectRedcode();
  }
}
function sourceOf(assetPath) {
  const lower = assetPath.toLowerCase();
  return index.extra.find((e) => !e.replaces && e.path.toLowerCase() === lower);
}
async function inGameArchives(assetPath) {
  if (index.isGamePath(assetPath)) return true;
  if (!bridge?.running) return false;
  try {
    const page = await bridge.list(assetPath.replace(/\//g, "\\"), 0, 1);
    return page.items.some((f) => f.name.toLowerCase() === assetPath.replace(/\//g, "\\").toLowerCase());
  } catch {
    return false;
  }
}
async function lookAtPerson(record) {
  const e = npcs.find(record);
  if (!e?.template) return { appearances: [], bounds: PersonBounds, error: `${record} is not in the NPC list` };
  const own = e.appearance ? [e.appearance] : [AnyLook];
  if (!bridge?.running) return { appearances: own, bounds: PersonBounds };
  const info = await index.lookAt(bridge, e.template);
  const rest = (info.appearances ?? []).filter((a) => a !== e.appearance);
  return { appearances: [...own, ...rest], bounds: PersonBounds, ...info.error ? { error: info.error } : {} };
}
async function currentLook(entityId) {
  try {
    const entity = await world2.entity(entityId);
    const name = entity ? await entity.GetCurrentAppearanceName() : "";
    return name && name !== "None" ? name : void 0;
  } catch {
    return void 0;
  }
}
function assetInfo(b, assetPath) {
  const entry = sourceOf(assetPath);
  return entry ? sources.lookAt(b, entry) : index.lookAt(b, assetPath);
}
function worldBlocker() {
  switch (state.world) {
    case "no-game":
      return "Not connected to the game. Start the game with REDnode, then load a save.";
    case "no-save":
      return "Load a save first.";
    case "no-codeware":
      return "The world API is not available: REDnode needs Codeware 1.14 or later in the game.";
    default:
      return "The world is not ready yet; try again in a moment.";
  }
}
async function checkWorld() {
  const before = state.world;
  try {
    const s = await game.state();
    if (!s.connected) state.world = "no-game";
    else if (await world2.available()) state.world = "ready";
    else state.world = s.mainMenu ? "no-save" : "no-codeware";
  } catch {
    state.world = "unknown";
  }
  if (state.world === "ready" && before !== "ready" && !editorCam && readBuilderRecord()) {
    await builderStop();
    say("Builder mode was still on from last time (EDGEbuilder stopped while Edit was on); V's camera and HUD are back.", "info");
    return;
  }
  if (state.world === "ready" && before !== "ready") {
    void startRegistry().then(() => applyEdits());
    void checkPins();
    lookAtBakes();
    void inTurn("Show scenes that are on", () => reloadOn());
    previewsBackSoon();
  }
  publish();
}
async function inFrontOfPlayer() {
  const player = await api.GetPlayer(game.instance);
  if (!player) throw new Error("No player: load a save first");
  const p = await player.GetWorldPosition();
  const f = await player.GetWorldForward();
  const yaw = Math.atan2(f.X, -f.Y) * 180 / Math.PI;
  return { position: [p.X + f.X * SpawnDistance, p.Y + f.Y * SpawnDistance, p.Z], yaw };
}
var SurfaceReach = 1e3;
var NoSurface = `within ${SurfaceReach} m. The ground is solid only near the camera: fly closer and try again.`;
async function dropPlace(at) {
  if (at) {
    const { hit } = await raycast(at.origin, add(at.origin, mul(at.dir, SurfaceReach)));
    if (!hit) console.log(`Drop at click: nothing there within ${SurfaceReach} m; dropping 8 m along the line`);
    return { position: hit ?? add(at.origin, mul(at.dir, 8)), yaw: Math.atan2(at.dir[0], -at.dir[1]) * 180 / Math.PI };
  }
  if (editorCam) {
    try {
      const b = basisFromMatrix(await editorCam.component.GetLocalToWorld());
      const { hit } = await raycast(b.pos, add(b.pos, mul(b.fwd, 60)));
      const position = hit ?? add(b.pos, mul(b.fwd, 6));
      const yaw = Math.atan2(b.fwd[0], -b.fwd[1]) * 180 / Math.PI;
      return { position, yaw };
    } catch (err) {
      console.log(`Drop at the camera: ${err.message}; dropping in front of V`);
    }
  }
  return inFrontOfPlayer();
}
var probeNext;
var probing = false;
async function runProbes() {
  if (probing) return;
  probing = true;
  try {
    while (probeNext) {
      const m = probeNext;
      probeNext = void 0;
      try {
        const { hit } = await raycast(m.origin, add(m.origin, mul(m.dir, SurfaceReach)));
        const yaw = Math.atan2(m.dir[0], -m.dir[1]) * 180 / Math.PI;
        const rotation = yawToQuaternion(yaw);
        channel.post({ type: "probe", seq: m.seq, position: hit ?? add(m.origin, mul(m.dir, 8)), rotation, hit: !!hit });
      } catch {
      }
    }
  } finally {
    probing = false;
  }
}
var previewDir = path13.join(pkg.dataDir, "previews");
var previewQueue = [];
var previewing = false;
function previewKey(assetPath) {
  const from = sourceOf(assetPath)?.source;
  let stamp = "game";
  if (from) {
    try {
      const st = fs11.statSync(from.file);
      stamp = `${from.file}|${st.size}|${Math.round(st.mtimeMs)}`;
    } catch {
      stamp = from.file;
    }
  }
  return { key: createHash2("sha1").update(`${stamp}|${assetPath.toLowerCase()}`).digest("hex").slice(0, 24), from };
}
async function previewModel(assetPath, key, from) {
  const glb = path13.join(previewDir, "glb", `${key}.glb`);
  if (fs11.existsSync(glb)) return fs11.readFileSync(glb);
  if (!bridge?.running) throw new Error("Previews need REDbridge");
  const work = path13.join(previewDir, "work", key);
  const archiveDir = path13.join(work, "archive");
  const rawDir = path13.join(work, "raw");
  const file = path13.join(archiveDir, ...assetPath.split("\\"));
  try {
    fs11.mkdirSync(path13.dirname(file), { recursive: true });
    if (from?.kind === "project") fs11.copyFileSync(from.file, file);
    else if (from?.kind === "mod") {
      const r2 = await bridge.call("archive.extractFromMod", { archivePath: from.file, items: [{ path: assetPath, outFile: file }] });
      if (r2.failed?.length || !fs11.existsSync(file)) throw new Error(`not found in ${path13.basename(from.file)}`);
    } else await bridge.call("archive.extract", { path: assetPath, outFile: file });
    const r = await bridge.call("project.export", { file, archiveDir, rawDir, options: { meshBinary: true, meshMaterials: false, meshLodFilter: true } });
    const out = path13.join(rawDir, ...assetPath.replace(/\.mesh$/i, ".glb").split("\\"));
    const made = fs11.existsSync(out) ? out : r.written?.find((w) => /\.glb$/i.test(w) && fs11.existsSync(w));
    if (!made) throw new Error("REDbridge made no model from it");
    fs11.mkdirSync(path13.dirname(glb), { recursive: true });
    fs11.copyFileSync(made, glb);
    return fs11.readFileSync(glb);
  } finally {
    fs11.rmSync(work, { recursive: true, force: true });
  }
}
var PreviewPartsMax = 16;
async function previewParts(assetPath, key, from) {
  if (kindOf(assetPath) === "mesh") return [{ glb: (await previewModel(assetPath, key, from)).toString("base64") }];
  if (!bridge?.running) throw new Error("Previews need REDbridge");
  const where = from?.kind === "mod" ? { archive: from.file } : from?.kind === "project" && project ? { root: project.archive } : {};
  const info = await bridge.call("mesh.info", { path: assetPath, ...where });
  if (info.error) throw new Error(info.error);
  const meshes = (info.parts ?? []).filter((p) => p.mesh && !p.error).slice(0, PreviewPartsMax);
  if (!meshes.length) throw new Error("it draws no mesh");
  const parts = [];
  let why = "";
  for (const p of meshes) {
    try {
      const k = previewKey(p.mesh);
      parts.push({ glb: (await previewModel(p.mesh, k.key, k.from)).toString("base64"), offset: p.offset, scale: p.scale });
    } catch (err) {
      why ||= `${path13.basename(p.mesh)}: ${err.message}`;
    }
  }
  if (!parts.length) throw new Error(why || "none of its meshes could be read");
  return parts;
}
async function runPreviews() {
  if (previewing) return;
  previewing = true;
  try {
    for (let next = previewQueue.shift(); next; next = previewQueue.shift()) {
      const { key, from } = previewKey(next.path);
      const png = path13.join(previewDir, "png", `${key}.png`);
      try {
        if (!next.glb && fs11.existsSync(png)) channel.post({ type: "preview", path: next.path, key, png: fs11.readFileSync(png).toString("base64") });
        else channel.post({ type: "preview", path: next.path, key, parts: await previewParts(next.path, key, from) });
      } catch (err) {
        channel.post({ type: "preview", path: next.path, key, error: err.message });
      }
    }
  } finally {
    previewing = false;
  }
}
function savePreview(key, png) {
  if (!/^[0-9a-f]{24}$/.test(key)) return;
  try {
    fs11.mkdirSync(path13.join(previewDir, "png"), { recursive: true });
    fs11.writeFileSync(path13.join(previewDir, "png", `${key}.png`), Buffer.from(png, "base64"));
  } catch (err) {
    console.log(`A preview picture could not be kept: ${err.message}`);
  }
}
function noPreview(o) {
  return o.kind === "light" || o.kind === "path";
}
async function spawnPreview(o) {
  if (o.kind === "path") return;
  const [x, y, z] = o.transform.position;
  const [i, j, k, r] = o.transform.rotation;
  const position = { x, y, z };
  const orientation = { i, j, k, r };
  let id;
  if (o.kind === "mesh") {
    const [sx, sy, sz] = o.transform.scale;
    ({ id } = await world2.spawn({ mesh: o.resource, meshAppearance: o.appearance ?? "default", scale: { x: sx, y: sy, z: sz }, position, orientation, alwaysSpawned: true, tags: ["edgebuilder"] }));
  } else if (o.kind === "entity") {
    ({ id } = await world2.spawn({ template: o.resource, position, orientation, appearance: o.appearance, alwaysSpawned: true, tags: ["edgebuilder"] }));
  } else if (o.kind === "npc") {
    const from = o.record ? { record: o.record } : { template: o.resource };
    ({ id } = await world2.spawn({ ...from, position, orientation, appearance: o.appearance, npc: true, alwaysSpawned: true, tags: ["edgebuilder"] }));
  } else {
    throw new Error(`Previews of ${o.kind} objects come in a later phase`);
  }
  o.entityId = id.hash;
}
async function removePreview(o) {
  if (!o.entityId) return;
  try {
    await world2.remove(o.entityId);
  } catch (err) {
    console.log(`Remove ${o.id}: ${err.message}`);
  }
  delete o.entityId;
}
var outlinesOff = false;
async function highlight(o, on) {
  if (!o?.entityId || on && outlinesOff) return;
  try {
    const entity = await world2.entity(o.entityId);
    if (!entity) return;
    const event = await api.$new("entRenderHighlightEvent", { seeThroughWalls: true, opacity: on ? 1 : 0, outlineIndex: on ? 1 : 0, fillIndex: 0 });
    await entity.QueueEvent(event);
  } catch (err) {
    console.log(`Highlight ${o.id} ${on ? "on" : "off"}: ${err.message}`);
  }
}
var toPoint = (p) => ({ x: p[0], y: p[1], z: p[2] });
var toQuat = (q) => ({ i: q[0], j: q[1], k: q[2], r: q[3] });
async function place(o, t) {
  if (o.kind !== "mesh") t = { ...t, scale: [1, 1, 1] };
  if (o.kind === "npc") t = { ...t, rotation: upright(t.rotation) };
  const scaled = t.scale.some((s, i) => Math.abs(s - o.transform.scale[i]) > 1e-6);
  const same = sameTransform(o.transform, t);
  o.transform = t;
  if (!o.entityId) return;
  if (o.kind === "npc") {
    if (!same) await movePerson(o);
  } else if (scaled) await respawn(o);
  else await movePreview(o, t.position, t.rotation);
}
async function movePerson(o) {
  const [x, y, z] = o.transform.position;
  const yaw = 2 * Math.atan2(o.transform.rotation[2], o.transform.rotation[3]) * 180 / Math.PI;
  try {
    const entity = o.entityId ? await world2.entity(o.entityId) : null;
    const ai = entity ? await entity.GetAIControllerComponent() : null;
    if (entity && ai) {
      await ai.SendCommand(await api.$new("AITeleportCommand", { position: { X: x, Y: y, Z: z, W: 1 }, rotation: yaw, doNavTest: false }));
      await new Promise((r) => setTimeout(r, 400));
      const p = await entity.GetWorldPosition();
      const off = Math.hypot(p.X - x, p.Y - y);
      if (off < 0.3) {
        await ai.SendCommand(await api.$new("AIHoldPositionCommand", { duration: 86400 }));
        console.log(`${o.id} moved by the AI's teleport command`);
        return;
      }
      console.log(`${o.id} not moved by the AI's teleport command (${off.toFixed(1)} m off): spawned again`);
    }
  } catch (err) {
    console.log(`${o.id}: the AI's teleport command failed (${err.message}): spawned again`);
  }
  await respawn(o);
}
async function respawn(o) {
  if (o.kind === "npc" && o.entityId) {
    const old = o.entityId;
    if (await trySpawn(o)) await world2.remove(old).catch((err) => console.log(`Remove ${o.id}: ${err.message}`));
    else o.entityId = old;
    if (state.selected.includes(o.id)) await highlight(o, true);
    return;
  }
  await removePreview(o);
  await trySpawn(o);
  if (state.selected.includes(o.id)) await highlight(o, true);
}
async function spawnAll(objects, logWord = "Preview of") {
  const out = { shown: 0, failed: 0 };
  const todo = objects.filter((o) => !noPreview(o));
  for (const [i, o] of todo.entries()) {
    if (stopAsked) {
      out.failed += todo.length - i;
      console.log(`Stopped: ${todo.length - i} preview${todo.length - i === 1 ? "" : "s"} not placed`);
      break;
    }
    progress(i, todo.length);
    if (await trySpawn(o, logWord)) out.shown++;
    else out.failed++;
  }
  return out;
}
async function trySpawn(o, logWord = "Preview of") {
  if (noPreview(o) || state.world !== "ready") return false;
  try {
    await spawnPreview(o);
    return true;
  } catch (err) {
    console.log(`${logWord} ${o.id}: ${err.message}`);
    return false;
  }
}
async function setTransforms(items, merge = false) {
  const known = items.filter((i) => scene.get(i.id));
  if (!known.length) return;
  if (!merge || !past.length) step();
  for (const i of known) await place(scene.get(i.id), i.transform);
  scene.save();
  publish();
}
function refreshRemovedBy() {
  const by = (t) => {
    const node = t.node;
    if (node) return editFor(scene.worldEdits, node)?.id;
    return scene.worldEdits.find((x) => x.action === "remove" && (sameId(x.node.globalId, t.key) || registryId(x.node).toLowerCase() === t.key.toLowerCase()))?.id;
  };
  for (const t of state.worldObjects.things) t.removedBy = by(t);
  const p = state.worldObjects.picked;
  if (p) p.removedBy = by(p);
}
function step(before = scene.state()) {
  past.push({ ...before, selected: before.selected ?? [...state.selected] });
  if (past.length > HistoryLength) past.shift();
  future.length = 0;
}
async function travel(from, to, word) {
  const s = from.pop();
  if (!s) return say(`Nothing to ${word.toLowerCase()}.`, "info");
  to.push({ ...scene.state(), selected: [...state.selected] });
  const ch = scene.restore(s);
  const standIns = await changeEdits(ch.show, ch.hide);
  refreshRemovedBy();
  const count = (edits, action) => edits.filter((e) => e.action === action).length;
  const doorsChanged = new Set([...ch.show, ...ch.hide].filter((e) => e.action === "door").map((e) => registryId(e.node))).size;
  for (const o of ch.gone) await removePreview(o);
  for (const o of ch.respawn) await respawn(o);
  for (const o of ch.move) {
    if (o.kind === "npc") await movePerson(o);
    else await movePreview(o, o.transform.position, o.transform.rotation).catch(() => void 0);
  }
  const spawned = await spawnAll(ch.spawn);
  scene.save();
  const moved = ch.move.length + ch.respawn.length;
  const missing = spawned.failed ? [`${spawned.failed} not in the world: Rebuild previews`] : [];
  const what = [
    moved ? `${moved} moved back` : "",
    ch.spawn.length ? `${ch.spawn.length} back${missing.length ? ` (${missing.join("; ")})` : ""}` : "",
    ch.gone.length ? `${ch.gone.length} taken out` : "",
    count(ch.hide, "remove") ? `${count(ch.hide, "remove")} removed from the world again` : "",
    count(ch.show, "remove") ? `${count(ch.show, "remove")} back in the world` : "",
    doorsChanged ? `${doorsChanged} door${doorsChanged === 1 ? "" : "s"} ${word === "Undo" ? "set back" : "set again"}` : ""
  ].filter(Boolean);
  state.message = { text: `${word}${what.length ? `: ${what.join(", ")}` : ""}.${standInNote(standIns)}`, tone: "ok" };
  console.log(state.message.text);
  const changed = [...ch.spawn, ...ch.respawn, ...ch.move].map((o) => o.id);
  await select(changed.length ? changed : s.selected ?? state.selected);
}
var FloorGroups = ["Static", "Terrain", "PlayerBlocker", "Dynamic"];
async function raycast(start, end) {
  const queries = await api.GameInstance.GetSpatialQueriesSystem(game.instance);
  if (!queries) return { tried: ["no spatial queries"] };
  let hit;
  let best = Infinity;
  const tried = [];
  for (const group2 of FloorGroups) {
    try {
      const r = await queries.SyncRaycastByCollisionGroup({ X: start[0], Y: start[1], Z: start[2], W: 1 }, { X: end[0], Y: end[1], Z: end[2], W: 1 }, group2, null, false, false);
      const p = r.out?.result?.position;
      tried.push(`${group2}: ${r.result && p ? p.Z.toFixed(2) : "miss"}`);
      if (r.result && p) {
        const at = [p.X, p.Y, p.Z];
        const d = Math.hypot(...sub(at, start));
        if (d < best) {
          best = d;
          hit = at;
        }
      }
    } catch (err) {
      tried.push(`${group2}: ${err.message}`);
    }
  }
  return { hit, tried };
}
var BringReach = 300;
async function bringV() {
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  if (!editorCam) return say("Bring V needs the editor camera: switch Edit on (Settings: Editor camera) and fly where V should stand.", "warn");
  const b = basisFromMatrix(await editorCam.component.GetLocalToWorld());
  const { hit } = await raycast(b.pos, add(b.pos, [0, 0, -BringReach]));
  if (!hit) return say(`No floor under the camera within ${BringReach} m, so V stays where V is. The ground is solid only near the camera: fly lower and try again.`, "warn");
  const yaw = Math.atan2(-b.fwd[0], b.fwd[1]) * 180 / Math.PI;
  await game.player.teleport({ x: hit[0], y: hit[1], z: hit[2] + 0.05, yaw });
  console.log(`Bring V: to ${hit.map((v2) => v2.toFixed(2)).join(", ")}, ${(b.pos[2] - hit[2]).toFixed(1)} m below the camera`);
  say(`V is on the floor under the camera, ${(b.pos[2] - hit[2]).toFixed(1)} m below it. Switch Edit off to play V there.`, "ok");
}
async function dropToFloor(ids) {
  const objects = ids.map((id) => scene.get(id)).filter((o) => !!o);
  if (!objects.length) return;
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  const items = [];
  let fell = 0;
  for (const o of objects) {
    const t = await floorUnder(o);
    if (!t) continue;
    fell = o.transform.position[2] - t.position[2];
    items.push({ id: o.id, transform: t });
  }
  if (!items.length) return say(objects.length === 1 ? `Nothing solid below ${NoSurface}` : `Nothing solid below any of them ${NoSurface}`, "warn");
  await setTransforms(items);
  const missed = objects.length - items.length;
  if (objects.length === 1) say(`Dropped ${objects[0].id} to the floor, ${fell.toFixed(2)} m down.`, "ok");
  else say(`Dropped ${items.length} objects to the floor${missed ? `; ${missed} had nothing solid below ${NoSurface}` : ""}.`, missed ? "warn" : "ok");
}
async function floorUnder(o) {
  const [x, y, z] = o.transform.position;
  const lowest = (o.bounds?.min[2] ?? 0) * o.transform.scale[2];
  const startZ = z + lowest + 0.05;
  const { hit, tried } = await raycast([x, y, startZ], [x, y, startZ - SurfaceReach]);
  const floor = hit?.[2];
  console.log(`Drop to floor ${o.id} from z ${startZ.toFixed(2)}: ${tried.join("; ")}`);
  return floor === void 0 ? void 0 : { ...o.transform, position: [x, y, floor - lowest] };
}
var builderFile = path13.join(pkg.dataDir, "builder-mode.json");
var CameraName = "edgebuilder_camera";
var HudHiddenTier = 4;
var editorCam;
var tierWatch;
function readBuilderRecord() {
  try {
    return JSON.parse(fs11.readFileSync(builderFile, "utf8"));
  } catch {
    return void 0;
  }
}
function writeBuilderRecord(r) {
  fs11.mkdirSync(pkg.dataDir, { recursive: true });
  fs11.writeFileSync(builderFile, JSON.stringify(r));
}
async function sceneTierBoard() {
  const player = await api.GetPlayer(game.instance);
  if (!player) throw new Error("no player");
  const defs = await api.GetAllBlackboardDefs();
  const psm = await defs.$get("PlayerStateMachine");
  const system = await api.GameInstance.GetBlackboardSystem(game.instance);
  const board = await system.GetLocalInstanced(await player.GetEntityID(), psm);
  if (!board) throw new Error("V's player-state blackboard is not there");
  return { board, id: await psm.$get("SceneTier") };
}
async function setSceneTier(value) {
  try {
    const { board, id } = await sceneTierBoard();
    const before = await board.GetInt(id);
    await board.SetInt(id, value, true);
    const now = await board.GetInt(id);
    console.log(`Scene tier ${before} -> ${value}${now === value ? "" : `, but it reads ${now}`}`);
    return before;
  } catch (err) {
    console.log(`Scene tier not set: ${err.message}`);
    return void 0;
  }
}
function watchTier() {
  stopTierWatch();
  let busy = false;
  tierWatch = setInterval(() => {
    if (busy) return;
    busy = true;
    void (async () => {
      try {
        const { board, id } = await sceneTierBoard();
        const now = await board.GetInt(id);
        if (now === HudHiddenTier) return;
        const record = readBuilderRecord() ?? {};
        record.sceneTier = now;
        writeBuilderRecord(record);
        console.log(`The game set scene tier ${now}; hiding the HUD again`);
        await board.SetInt(id, HudHiddenTier, true);
      } catch {
      } finally {
        busy = false;
      }
    })();
  }, 1e3);
}
function stopTierWatch() {
  if (tierWatch) clearInterval(tierWatch);
  tierWatch = void 0;
}
async function playerCameraBack() {
  try {
    const player = await api.GetPlayer(game.instance);
    const fpp = player ? await player.GetFPPCameraComponent() : null;
    if (fpp) await fpp.Activate(0, false);
  } catch (err) {
    console.log(`V's camera: ${err.message}`);
  }
}
var builderOn = false;
var soloOn = false;
var soloAsked = false;
async function setSolo(on) {
  if (typeof ui?.solo !== "function" || on === soloOn) return;
  try {
    await ui.solo(on);
    soloOn = on;
  } catch (err) {
    if (on && !soloAsked) {
      soloAsked = true;
      say(`Other windows stay while editing (${err.message.replace(/^rednode:\s*/, "")}). To hide them, allow Solo for EDGEbuilder in REDnode's Mod Manager.`, "info");
    }
  }
}
var builderQueue = Promise.resolve();
function queued(op) {
  builderQueue = builderQueue.then(op, op);
  return builderQueue;
}
var sceneQueue = Promise.resolve();
var waiting = 0;
var running;
var BusyAfter = 500;
function inTurn(what, op) {
  waiting++;
  if (state.busy) showBusy();
  const run = async () => {
    running = { what, since: Date.now() };
    stopAsked = false;
    const timer = setTimeout(showBusy, BusyAfter);
    try {
      await op();
    } finally {
      clearTimeout(timer);
      running = void 0;
      waiting--;
      if (state.busy) {
        state.busy = void 0;
        publish();
      }
    }
  };
  sceneQueue = sceneQueue.then(run, run);
  return sceneQueue;
}
function showBusy() {
  if (!running) return;
  state.busy = { ...running, waiting: Math.max(0, waiting - 1) };
  publish();
}
var stopAsked = false;
function progress(done, total) {
  if (!running) return;
  running.done = done;
  running.total = total;
  if (state.busy) showBusy();
}
async function playerPose() {
  const player = await api.GetPlayer(game.instance);
  const fpp = player ? await player.GetFPPCameraComponent() : null;
  if (!fpp) throw new Error("V's camera is not available");
  const b = basisFromMatrix(await fpp.GetLocalToWorld());
  const camSys = await api.GameInstance.GetCameraSystem(game.instance);
  const fov = camSys ? await camSys.GetActiveCameraFOV() : 0;
  return { position: b.pos, rotation: qLook(lookOf(b.fwd)), fov };
}
async function cameraOn(pose) {
  if (editorCam) return;
  const component = await api.$new("gameCameraComponent", { name: CameraName });
  const { id, entity } = await world2.spawn({ template: EmptyEntity, position: toPoint(pose.position), orientation: toQuat(pose.rotation), components: [component], alwaysSpawned: true, tags: ["edgebuilder", CameraName] });
  writeBuilderRecord({ ...readBuilderRecord(), entityId: id.hash });
  const attached = entity ? await entity.FindComponentByName(CameraName) : null;
  const cam = attached ?? component;
  if (pose.fov > 1) await cam.SetFOV(pose.fov);
  await cam.Activate(0, false);
  editorCam = { id: id.hash, component: cam };
}
async function cameraOff() {
  const record = readBuilderRecord();
  const camId = editorCam?.id ?? record?.entityId;
  if (editorCam) {
    try {
      await editorCam.component.Deactivate(0, false);
    } catch {
    }
  }
  if (camId) {
    try {
      await world2.remove(camId);
    } catch {
    }
  }
  if (camId || editorCam) await playerCameraBack();
  editorCam = void 0;
  if (record?.entityId) {
    delete record.entityId;
    writeBuilderRecord(record);
  }
}
async function hudOff() {
  if (tierWatch) return true;
  const before = await setSceneTier(HudHiddenTier);
  if (before === void 0) return false;
  writeBuilderRecord({ ...readBuilderRecord(), sceneTier: before === HudHiddenTier || before === 0 ? 1 : before });
  watchTier();
  return true;
}
async function hudOn() {
  stopTierWatch();
  const record = readBuilderRecord();
  if (record?.sceneTier === void 0) return;
  await setSceneTier(record.sceneTier);
  delete record.sceneTier;
  writeBuilderRecord(record);
}
function publishCamera() {
  state.camera = editorCam || builderPaused ? { entityId: editorCam?.id, hudHidden: !!tierWatch, paused: builderPaused } : void 0;
  publish();
}
var builderPaused = false;
async function pauseBuilder() {
  if (!builderOn || builderPaused) return;
  builderPaused = true;
  if (editorCam) {
    try {
      await editorCam.component.Deactivate(0, false);
    } catch {
    }
    await playerCameraBack();
  }
  await hudOn();
  for (const id of state.selected) await highlight(scene.get(id), false);
  outlinesOff = true;
  await worldOutlinesOff();
  console.log("Builder mode paused (the overlay is not interactive): V's camera and HUD are back");
  publishCamera();
}
async function resumeBuilder() {
  if (!builderOn || !builderPaused) return;
  builderPaused = false;
  if (editorCam) {
    try {
      await editorCam.component.Activate(0, false);
    } catch (err) {
      console.log(`The editor camera did not come back (${err.message}): V's camera stays`);
      await cameraOff();
    }
  }
  if (settings.hideHud !== false) await hudOff();
  outlinesOff = false;
  for (const id of state.selected) await highlight(scene.get(id), true);
  pickedOutlined = true;
  await syncOutlines();
  console.log("Builder mode resumed");
  publishCamera();
}
function switchesNote() {
  const off = [settings.editorCamera === false ? "EDGEbuilder's own camera" : "", settings.hideHud === false ? "hiding the game's HUD" : ""].filter(Boolean);
  if (!off.length) return void 0;
  return `${settings.editorCamera === false ? "Editing from V's camera" : "Editing"}: ${off.join(" and ")} ${off.length === 1 ? "is" : "are"} off in Settings.`;
}
async function builderStart(pose) {
  if (builderOn) return;
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  builderOn = true;
  try {
    if (settings.editorCamera !== false) await cameraOn(pose);
  } catch (err) {
    say(`The editor camera could not start (${err.message}); editing with V's camera.`, "warn");
    await cameraOff();
  }
  const hidden = settings.hideHud !== false && await hudOff();
  await setSolo(true);
  console.log(`Builder mode on: ${editorCam ? `editor camera ${editorCam.id}` : "V's camera"}${hidden ? ", HUD hidden" : ""}`);
  const note = switchesNote();
  if (note) say(note, "info");
  outlinesOff = false;
  for (const id of state.selected) await highlight(scene.get(id), true);
  pickedOutlined = true;
  await syncOutlines();
  publishCamera();
}
async function builderSwitches() {
  if (!builderOn) return;
  try {
    if (settings.editorCamera === false && editorCam) {
      await cameraOff();
      console.log("Editor camera off from Settings");
    } else if (settings.editorCamera !== false && !editorCam) {
      await cameraOn(await playerPose());
      console.log(`Editor camera ${editorCam.id} on from Settings`);
    }
  } catch (err) {
    say(`The editor camera could not start (${err.message}); editing with V's camera.`, "warn");
    await cameraOff();
  }
  if (settings.hideHud === false && tierWatch) await hudOn();
  else if (settings.hideHud !== false && !tierWatch) await hudOff();
  publishCamera();
}
async function builderStop() {
  const record = readBuilderRecord();
  const wasOn = builderOn || !!record;
  builderOn = false;
  builderPaused = false;
  await cameraOff();
  await hudOn();
  stopTierWatch();
  await setSolo(false);
  state.camera = void 0;
  try {
    fs11.rmSync(builderFile, { force: true });
  } catch {
  }
  if (wasOn) console.log("Builder mode off");
  for (const id of state.selected) await highlight(scene.get(id), false);
  outlinesOff = true;
  await worldOutlinesOff();
  publish();
}
var NearRadius = 30;
var NearFresh = 4e3;
var WorldOutline = 2;
var HoverOutline = 3;
var liveThings = /* @__PURE__ */ new Map();
var nearAt = 0;
var hovered;
var pendingHides = /* @__PURE__ */ new Map();
var hideTimer;
var onEdits = /* @__PURE__ */ new Map();
var pathNames = /* @__PURE__ */ new Map();
var pickSeq = 0;
async function pathOf(hash) {
  if (!hash) return "";
  const known = pathNames.get(hash);
  if (known !== void 0) return known;
  if (!bridge?.running) return "";
  let name = "";
  try {
    name = (await bridge.call("hash.resolve", { hash }))?.path ?? "";
  } catch {
  }
  pathNames.set(hash, name);
  return name;
}
async function startRegistry() {
  const wo = state.worldObjects;
  if (typeof world2.nodeRegistry !== "function" || typeof world2.setVisible !== "function") {
    wo.status = "unavailable";
    wo.note = "Picking and removing the game's own objects needs REDnode 0.67.3 or later.";
    return false;
  }
  try {
    const s = await world2.nodeRegistry();
    wo.registry = { sectors: s.sectors, nodes: s.setups };
    if (wo.status === "unavailable") wo.status = "idle";
    wo.note = state.world === "ready" && !s.sectors ? "REDnode's world node registry started after this save loaded, so it knows no part of the world yet: load the save again, or fast travel, and doors can be removed." : !s.canHide ? "REDnode's world node registry cannot hide nodes in this game version, so removals cannot show in the game." : void 0;
    return true;
  } catch (err) {
    if (state.world !== "ready") {
      console.log(`REDnode's world node registry waits for the game: ${err.message}`);
      return false;
    }
    wo.status = "unavailable";
    wo.note = `REDnode's world node registry did not start: ${err.message}`;
    console.log(wo.note);
    return false;
  }
}
async function doorStateOf(entity) {
  try {
    const ps = await entity.GetDevicePS();
    if (!ps) return void 0;
    const ask = (p) => p.then((v2) => typeof v2 === "boolean" ? v2 : void 0).catch(() => void 0);
    const [open, lock, sealed, lift] = await Promise.all([ask(ps.IsOpen()), ask(ps.IsLocked()), ask(ps.IsSealed()), ask(ps.IsLiftDoor())]);
    const locked = lift ? sealed : lock;
    const setup = await ps.$get("doorProperties").catch(() => null);
    const initial = typeof setup?.initialDoorState === "string" ? setup.initialDoorState : void 0;
    const closesItself = typeof setup?.automaticallyClosesItself === "boolean" ? setup.automaticallyClosesItself : void 0;
    return { open, locked, sealed, initial, closesItself, ...lift ? { lift } : {} };
  } catch {
    return void 0;
  }
}
async function lookNear() {
  const wo = state.worldObjects;
  if (state.world !== "ready" || typeof world2.near !== "function") return wo.things;
  wo.status = "looking";
  publish();
  const kinds = new Set(wo.kinds);
  const things = [];
  liveThings.clear();
  try {
    for (const e of await world2.near({ radius: NearRadius })) {
      const what = kindOfClass(e.type);
      if (!what || !kinds.has(what)) continue;
      liveThings.set(e.id.hash, e.entity);
      let template = "";
      try {
        template = await pathOf((await world2.files(e.entity)).template);
      } catch {
      }
      const p = await e.entity.GetWorldPosition();
      const word = what === "fakeDoor" ? "Painted-on door" : e.type;
      const label = [word, template ? path13.basename(template) : "", e.appearance ? `(${e.appearance})` : ""].filter(Boolean).join(" ");
      things.push({
        key: e.id.hash,
        what,
        className: e.type,
        label,
        resource: template || void 0,
        appearance: e.appearance || void 0,
        position: [p.X, p.Y, p.Z],
        distance: e.distance,
        door: what === "door" ? await doorStateOf(e.entity) : void 0,
        removedBy: scene.worldEdits.find((x) => x.action === "remove" && sameId(x.node.globalId, e.id.hash))?.id,
        stateBy: scene.worldEdits.find((x) => x.action === "door" && sameId(x.node.globalId, e.id.hash))?.id
      });
    }
  } catch (err) {
    console.log(`Doors near V: ${err.message}`);
  }
  nearAt = Date.now();
  wo.things = things;
  wo.status = "ready";
  publish();
  return things;
}
async function outlineThing(key, colour) {
  try {
    if (key.includes(":")) {
      if (cannotOutline.has(key)) return;
      const kind = kindOfKey.get(key) ?? [state.worldObjects.picked, ...state.worldObjects.things].find((t) => t?.key === key)?.className;
      if (kind && !hidesLive(kind)) {
        if (colour && !cannotOutline.has(key)) console.log(`Outline ${key}: the game gives REDnode nothing to outline for ${kind}; Add Pin marks it instead`);
        cannotOutline.add(key);
        return;
      }
      if (typeof world2.highlight === "function") await world2.highlight(key, colour ? { outline: colour, fill: 1 } : null);
      return;
    }
    const entity = liveThings.get(key) ?? await world2.entity(key);
    if (!entity) return;
    const event = await api.$new("entRenderHighlightEvent", { seeThroughWalls: false, opacity: colour ? 1 : 0, outlineIndex: colour, fillIndex: 0 });
    await entity.QueueEvent(event);
  } catch (err) {
    const message = err.message;
    if (!/no longer exists/.test(message)) console.log(`Outline ${key}: ${message}`);
  }
}
var cannotOutline = /* @__PURE__ */ new Set();
var kindOfKey = /* @__PURE__ */ new Map();
var outlined = /* @__PURE__ */ new Map();
var pickedOutlined = true;
var outlineRun = Promise.resolve();
function wantedOutlines() {
  const want = /* @__PURE__ */ new Map();
  if (hovered) want.set(hovered, HoverOutline);
  const picked = state.worldObjects.picked?.key;
  if (picked && pickedOutlined) want.set(picked, WorldOutline);
  return want;
}
function syncOutlines() {
  outlineRun = outlineRun.then(async () => {
    const want = wantedOutlines();
    for (const key of [...outlined.keys()]) {
      if (want.has(key)) continue;
      outlined.delete(key);
      await outlineThing(key, 0);
    }
    for (const [key, colour] of want) {
      if (outlined.get(key) === colour) continue;
      outlined.set(key, colour);
      await outlineThing(key, colour);
    }
  });
  return outlineRun;
}
async function worldOutlinesOff() {
  pickedOutlined = false;
  hovered = void 0;
  await syncOutlines();
}
async function clearPicked() {
  if (!state.worldObjects.picked) return;
  state.worldObjects.picked = void 0;
  await syncOutlines();
}
function refOfNode(n, sector) {
  const id = idText(n.nodeId);
  return { sector, sectorHash: n.sector, entry: n.instance, node: n.index, type: n.kind, ...id ? { globalId: id } : {} };
}
async function nodesAt(position) {
  if (typeof world2.pick !== "function") return [];
  const [x, y, z] = position;
  return (await world2.pick({ from: { x, y, z: z + 3 }, dir: { x: 0, y: 0, z: -1 }, max: 6, limit: 40, all: true, physics: false, order: "nearest", helpers: true })).hits;
}
function proxiesAmong(hits, owner, position) {
  const proxies = hits.filter((h) => h.kind === "worldEntityProxyMeshNode");
  const byId = owner?.proxyId ? proxies.filter((h) => sameId(h.nodeId, owner.proxyId)) : [];
  if (byId.length) return byId;
  return proxies.filter((h) => Math.hypot(h.position[0] - position[0], h.position[1] - position[1], h.position[2] - position[2]) < 0.05);
}
async function findNode(p, seq) {
  if (typeof world2.pick !== "function" || typeof world2.node !== "function") {
    p.note = "Finding its node needs REDnode 0.67.3 or later.";
    return;
  }
  try {
    let node;
    const hits = [];
    if (isNodeKind(p.what)) {
      node = await world2.node(p.key) ?? void 0;
    } else {
      hits.push(...await nodesAt(p.position));
      node = hits.find((n) => sameId(n.nodeId, p.key) || sameId(n.entity, p.key));
    }
    if (seq !== pickSeq) return;
    if (!node) {
      p.note = state.worldObjects.registry?.sectors ? "Its node was not found in REDnode's world node registry, so it cannot be removed yet. Move away and back, or load the save again." : "REDnode's world node registry knows no part of the world yet: load the save again, or fast travel, then pick it again.";
      return;
    }
    const found = node;
    let sector = await pathOf(found.sector);
    if (!sector) sector = [p.fromSector, state.sectors.open?.path].find((s) => !!s && sectorHash(s) === found.sector.toLowerCase()) ?? "";
    p.node = refOfNode(found, sector);
    if (isNodeKind(p.what) && placesEntity(found.kind)) hits.push(...await nodesAt(p.position));
    const proxies = isNodeKind(p.what) && !placesEntity(found.kind) ? [] : proxiesAmong(hits, found, p.position);
    if (proxies.length) p.proxies = await Promise.all(proxies.map(async (h) => refOfNode(h, await pathOf(h.sector))));
    p.note = void 0;
    if (bridge?.running && sector) {
      try {
        const items = await sectorRecord(sector);
        const item = items.find((i) => i.index === found.instance);
        if (item?.ref) p.ref = item.ref;
        if (item) p.copies = item.instances?.length ?? 1;
        if (item?.instances && item.instances.length > 1) p.copyPlaces = item.instances.map((c) => c.position);
        if (item && isNodeKind(p.what)) {
          pickRecord = { key: p.key, sector, sectorHash: found.sector, items, position: p.position };
          p.parts = partsFor(item, items, sector, found.sector);
          void addOtherCollision(p, item, sector, seq);
        }
        if (!p.resource && item?.resource) {
          p.resource = item.resource;
          if (!p.appearance && item.appearance) p.appearance = item.appearance;
          if (isNodeKind(p.what)) p.label = `${found.kind.replace(/^world|Node$/g, "")} ${path13.basename(item.resource)}`;
        }
      } catch (err) {
        console.log(`${p.label}: its sector record was not read (${err.message})`);
      }
    }
    if (p.what === "mesh" && p.collision === void 0 && p.resource && /\.mesh$/i.test(p.resource)) {
      const c = await meshCollision(p.resource).catch(() => void 0);
      p.collision = c === void 0 ? null : c;
    }
    if (seq !== pickSeq) return;
    p.warnings = [...questWarnings(p.ref, sector), ...removeNotes(found.kind, p.copies)];
  } catch (err) {
    p.note = `Its node was not found: ${err.message}`;
  }
}
var recordCache = /* @__PURE__ */ new Map();
var pickRecord;
async function sectorRecord(sector) {
  const key = sector.toLowerCase();
  const had = recordCache.get(key);
  if (had) return had;
  const r = await bridge.call("sector.nodes", { path: sector, bounds: true, ...sources.sectorSource(sector) });
  const items = r.items ?? [];
  recordCache.set(key, items);
  return items;
}
async function otherCollisionRecords(sector, box, told) {
  const out = [];
  const sectors = collisionSectors(sector, box);
  for (const [n, s] of sectors.entries()) {
    if (!bridge?.running) break;
    if (!recordCache.has(s.toLowerCase())) told?.(n, sectors.length);
    let items;
    try {
      items = await sectorRecord(s);
    } catch {
      recordCache.set(s.toLowerCase(), []);
      continue;
    }
    if (items.some((i) => i.actors?.length)) out.push({ sector: s, items });
  }
  return out;
}
function addOtherCollision(p, item, sector, seq) {
  const around = boxAround(boxesOf(item));
  if (!around || !pickRecord) return;
  const record = pickRecord;
  record.reading = (async () => {
    const others = await otherCollisionRecords(sector, around, (done, of) => {
      if (seq !== pickSeq) return;
      p.partsReading = `${done + 1} of ${of}`;
      publish();
    }).catch(() => []);
    const was = p.partsReading;
    p.partsReading = void 0;
    if (seq !== pickSeq || pickRecord !== record) return;
    record.others = others;
    const more = others.flatMap((o) => collisionPartsIn(boxesOf(item, p.copy), o.items, o.sector));
    if (more.length) p.parts = [...p.parts ?? [], ...more];
    if (more.length || was) publish();
  })();
  void record.reading.finally(() => {
    if (record.reading) record.reading = void 0;
  });
}
function chooseCopy(copy2) {
  const p = state.worldObjects.picked;
  if (!p || !p.node || !pickRecord || pickRecord.key !== p.key) return;
  const item = pickRecord.items.find((i) => i.index === p.node.entry);
  if (!item) return;
  const n = item.instances?.length ?? 1;
  p.copy = copy2 !== null && copy2 >= 0 && copy2 < n ? copy2 : void 0;
  if (p.copy !== void 0 && item.instances?.[p.copy]) p.position = item.instances[p.copy].position;
  else if (pickRecord.position) p.position = pickRecord.position;
  const boxes = boxesOf(item, p.copy);
  p.parts = [...partsFor(item, pickRecord.items, pickRecord.sector, pickRecord.sectorHash, p.copy), ...(pickRecord.others ?? []).flatMap((o) => collisionPartsIn(boxes, o.items, o.sector))];
}
function tickPart(index2, on) {
  const part = state.worldObjects.picked?.parts?.[index2];
  if (part) part.on = on;
}
async function pickThing(t, late) {
  const seq = ++pickSeq;
  await clearPicked();
  if (state.selected.length) await select([]);
  if (seq !== pickSeq) return;
  const p = { ...t, warnings: [], note: "Looking for its node..." };
  state.worldObjects.picked = p;
  pickedOutlined = true;
  void late?.then((x) => {
    if (!x || seq !== pickSeq || state.worldObjects.picked !== p) return;
    Object.assign(p, x);
    publish();
  });
  await syncOutlines();
  publish();
  await findNode(p, seq);
  if (seq === pickSeq) publish();
}
async function meshCollision(resource) {
  if (!resource || !/.mesh$/i.test(resource)) return void 0;
  const known = sourceOf(resource) ? void 0 : index.info[resource];
  if (known && !known.error && known.hasCollision !== void 0) return known.hasCollision;
  const b = bridge;
  if (!b?.running || state.bridge.status !== "ready") return void 0;
  const info = await assetInfo(b, resource).catch(() => void 0);
  return info && !info.error ? info.hasCollision ?? null : void 0;
}
async function pickMesh(n, physicsHit) {
  const resource = await pathOf(n.resource);
  const collision = meshCollision(resource).then((c) => c === void 0 ? void 0 : { collision: c });
  await pickThing({
    // The game's physics stopped the line inside its bounds: solid there.
    ray: { solid: !!n.holdsHit, distance: n.holdsHit ? physicsHit?.distance : void 0 },
    scale: n.scale,
    box: n.bounds,
    orientation: n.orientation,
    key: n.id,
    what: nodeWhat(n.kind),
    className: n.kind,
    label: `${n.kind.replace(/^world|Node$/g, "")} ${resource ? path13.basename(resource) : n.id}`,
    resource: resource || void 0,
    appearance: n.appearance ?? void 0,
    position: n.position,
    removedBy: editFor(scene.worldEdits, { sectorHash: n.sector, entry: n.instance })?.id
  }, collision);
}
var nodeWhat = (cls) => DecalNodeKinds.includes(cls) ? "decal" : "mesh";
var freeKinds = () => [.../* @__PURE__ */ new Set([...state.worldObjects.kinds, "mesh"])];
async function pickTarget(origin, dir, kinds) {
  if (kinds.includes("door") || kinds.includes("fakeDoor")) {
    if (Date.now() - nearAt > NearFresh) await lookNear();
    const { hit } = await raycast(origin, add(origin, mul(dir, 80)));
    const door = doorUnderRay(origin, dir, state.worldObjects.things.filter((t) => t.what !== "mesh" && kinds.includes(t.what)), hit ? Math.hypot(...sub(hit, origin)) : void 0);
    if (door) return { door };
  }
  if (kinds.includes("decal") && typeof world2.pick === "function") {
    try {
      const r = await world2.pick({ from: toPoint(origin), dir: toPoint(dir), max: 80, limit: 8, kinds: DecalNodeKinds, groups: FloorGroups });
      const n = decalUnderRay(r.hits, r.physicsHit?.distance, r.physicsHit?.point);
      if (n) return { node: n, physicsHit: r.physicsHit };
    } catch (err) {
      console.log(`Decal pick: ${err.message}`);
    }
  }
  if (kinds.includes("mesh") && typeof world2.pick === "function") {
    try {
      const r = await world2.pick({ from: toPoint(origin), dir: toPoint(dir), max: 80, limit: 8, kinds: MeshNodeKinds, groups: FloorGroups });
      const physicsHit = r.physicsHit;
      const n = meshUnderRay(r.hits, !!physicsHit);
      return n ? { node: n, physicsHit } : physicsHit ? { physicsHit } : void 0;
    } catch (err) {
      console.log(`Mesh pick: ${err.message}`);
    }
  }
  return void 0;
}
async function worldPick(origin, dir, free = false) {
  const kinds = free ? freeKinds() : state.worldObjects.kinds;
  if (state.world !== "ready" || !kinds.length || state.worldObjects.status === "unavailable") {
    await clearPicked();
    return publish();
  }
  const t = await pickTarget(origin, dir, kinds);
  if (t?.door) return pickThing(t.door);
  if (t?.node) return pickMesh(t.node, t.physicsHit);
  await clearPicked();
  if (t?.physicsHit) say("Nothing to pick there: what the click hit is not something EDGEbuilder can pick (a wall the game keeps only in a sector's collision, part of a bigger piece such as a road, or a machine or other device).", "info");
  publish();
}
var hoverNext;
var hoverSentKey = null;
var hoverLooking = false;
async function runHover() {
  if (hoverLooking) return;
  hoverLooking = true;
  try {
    while (hoverNext !== void 0) {
      const next = hoverNext;
      hoverNext = void 0;
      if (!next || state.world !== "ready" || state.worldObjects.status === "unavailable") {
        await hoverThing(null);
        await tellHover(null);
        continue;
      }
      const t = await pickTarget(next.origin, next.dir, next.free ? freeKinds() : state.worldObjects.kinds);
      await hoverThing(next.outline ? t?.door?.key ?? t?.node?.id ?? null : null);
      await tellHover(t);
    }
  } finally {
    hoverLooking = false;
  }
}
async function tellHover(t) {
  const key = t?.door?.key ?? t?.node?.id ?? null;
  if (key === hoverSentKey) return;
  hoverSentKey = key;
  let thing = null;
  if (t?.door) thing = t.door;
  else if (t?.node) {
    const n = t.node;
    const resource = await pathOf(n.resource);
    thing = {
      key: n.id,
      what: nodeWhat(n.kind),
      className: n.kind,
      label: `${n.kind.replace(/^world|Node$/g, "")} ${resource ? path13.basename(resource) : n.id}`,
      resource: resource || void 0,
      appearance: n.appearance ?? void 0,
      position: n.position,
      scale: n.scale,
      box: n.bounds,
      orientation: n.orientation,
      ray: { solid: !!n.holdsHit },
      collision: sourceOf(resource) ? void 0 : index.info[resource]?.hasCollision,
      removedBy: editFor(scene.worldEdits, { sectorHash: n.sector, entry: n.instance })?.id
    };
  }
  if (thing) kindOfKey.set(thing.key, thing.className);
  channel.post({ type: "hover", thing });
  if (thing && thing.what === "mesh" && thing.collision === void 0) {
    const c = await meshCollision(thing.resource);
    if (c !== void 0 && hoverSentKey === key) channel.post({ type: "hover", thing: { ...thing, collision: c } });
  }
}
async function hoverThing(key) {
  hovered = key ?? void 0;
  await syncOutlines();
}
var ProxyLooks = 30;
var proxyLooks = /* @__PURE__ */ new Map();
async function findProxies(e) {
  if (isNodeKind(e.what) && !placesEntity(e.node.type) || e.proxies?.length) return;
  const id = registryId(e.node);
  const tries = proxyLooks.get(id) ?? 0;
  if (tries >= ProxyLooks) return;
  proxyLooks.set(id, tries + 1);
  try {
    const hits = await nodesAt(e.fingerprint.position);
    const owner = hits.find((h) => h.sector.toLowerCase() === e.node.sectorHash.toLowerCase() && h.instance === e.node.entry);
    const found = proxiesAmong(hits, owner, e.fingerprint.position);
    if (!found.length) return;
    e.proxies = await Promise.all(found.map(async (h) => refOfNode(h, await pathOf(h.sector))));
    if (scene.worldEdits.includes(e)) scene.save();
    console.log(`${e.id}: its proxy mesh found (${e.proxies.map((x) => registryId(x)).join(", ")})`);
  } catch (err) {
    console.log(`${e.id}: looking for its proxy: ${err.message}`);
  }
}
var confirmedEdits = /* @__PURE__ */ new WeakSet();
var sectorLooksCache = /* @__PURE__ */ new Map();
function lookOfNode(n) {
  return { entry: n.instance, node: n.index, kind: n.kind, id: n.nodeId, resource: n.resource, places: [n.position], bounds: n.bounds };
}
function sectorLooks(sector) {
  if (!bridge?.running || !sector) return Promise.resolve([]);
  const key = sector.toLowerCase();
  let p = sectorLooksCache.get(key);
  if (!p) {
    p = bridge.call("sector.nodes", { path: sector, ...sources.sectorSource(sector) }).then((r) => (r.items ?? []).map((i) => ({ entry: i.index, node: i.node, kind: i.kind, id: i.hash, resource: i.resource, places: [i.transform.position, ...(i.instances ?? []).map((c) => c.position)] })));
    p.catch(() => sectorLooksCache.delete(key));
    sectorLooksCache.set(key, p);
  }
  return p;
}
function renumberEdit(e, entry, node) {
  const was = e.node.entry;
  pendingHides.delete(registryId(e.node));
  e.node = { ...e.node, entry, node };
  console.log(`${e.id}: found again at entry ${entry} of ${e.node.sector || e.node.sectorHash} (it was ${was}): the game's files changed`);
  if (scene.worldEdits.includes(e)) scene.save();
}
function loseEdit(e, why) {
  const lost = state.worldObjects.lost ??= {};
  if (lost[e.id] === why) return;
  lost[e.id] = why;
  console.log(`${e.id} (${e.label}): ${why}`);
  publish();
}
async function checkProxies(e) {
  if (!e.proxies?.length || typeof world2.node !== "function") return;
  for (const p of e.proxies) {
    const n = await world2.node(registryId(p)).catch(() => null);
    if (!n) continue;
    const at = e.fingerprint.position;
    if (n.kind !== "worldEntityProxyMeshNode" || Math.hypot(n.position[0] - at[0], n.position[1] - at[1], n.position[2] - at[2]) > 1) {
      console.log(`${e.id}: its stand-in at ${registryId(p)} is something else now (${n.kind}); looking for it again`);
      delete e.proxies;
      if (scene.worldEdits.includes(e)) scene.save();
      return;
    }
  }
}
async function placeEdit(e) {
  if (confirmedEdits.has(e)) return "ok";
  if (typeof world2.node !== "function") return "ok";
  const n = await world2.node(registryId(e.node)).catch(() => null);
  if (n && looksLike(e, lookOfNode(n))) {
    confirmedEdits.add(e);
    await checkProxies(e);
    return "ok";
  }
  const hits = (await nodesAt(e.fingerprint.position).catch(() => [])).filter((h) => h.sector.toLowerCase() === e.node.sectorHash.toLowerCase());
  if (!n && !hits.length) return "wait";
  let found = placeAgain(e, hits.map(lookOfNode));
  if (found.at !== "moved") {
    const all = await sectorLooks(e.node.sector).catch(() => []);
    if (all.length) found = placeAgain(e, all);
    else if (found.at === "lost") {
      loseEdit(e, `${LostText} (Without REDbridge only the nodes near its place were looked at.)`);
      return "lost";
    }
  }
  if (found.at === "lost") {
    loseEdit(e, LostText);
    return "lost";
  }
  if (found.at === "moved") renumberEdit(e, found.entry, found.node);
  confirmedEdits.add(e);
  await checkProxies(e);
  return "ok";
}
async function placeEditsForBake(edits) {
  const lost = [];
  for (const e of edits.filter((x) => x.action === "remove" && x.node.sector)) {
    const all = await sectorLooks(e.node.sector).catch((err) => {
      console.log(`${e.id}: its sector was not read to check it (${err.message}); baked by its number`);
      return [];
    });
    if (!all.length) continue;
    const found = placeAgain(e, all);
    if (found.at === "moved") renumberEdit(e, found.entry, found.node);
    if (found.at === "lost") {
      loseEdit(e, LostText);
      lost.push(e);
    } else confirmedEdits.add(e);
    if (e.parts?.length && found.at !== "lost") {
      const kept = [];
      for (const part of e.parts) {
        const items = await sectorRecord(part.node.sector).catch(() => []);
        if (!items.length) {
          kept.push(part);
          continue;
        }
        const where = placePart(part, items);
        if (where.at === "lost") console.log(`${e.id}: ${part.label} (entry ${part.node.entry}) was not found in ${path13.basename(part.node.sector)}; left out of the bake`);
        else {
          if (where.at === "moved") {
            console.log(`${e.id}: ${part.label} found again at entry ${where.entry} (was ${part.node.entry})`);
            part.node = { ...part.node, entry: where.entry, ...where.node !== void 0 ? { node: where.node } : {} };
          }
          kept.push(part);
        }
      }
      if (kept.length !== e.parts.length || kept.some((p, i) => p !== e.parts[i])) {
        e.parts = kept.length ? kept : void 0;
        scene.save();
      }
    }
  }
  return lost;
}
async function hideNode(id, what) {
  try {
    return await world2.setVisible(id, false);
  } catch (err) {
    console.log(`Remove ${what}: ${err.message}`);
    return false;
  }
}
var hidesWith = (p) => !p.actors?.length && !p.instances?.length;
async function hideEdit(e) {
  if (typeof world2.setVisible !== "function" || state.world !== "ready") return false;
  const where = await placeEdit(e);
  if (where === "lost") {
    pendingHides.delete(registryId(e.node));
    return false;
  }
  if (where === "wait") {
    pendingHides.set(registryId(e.node), e);
    hideAgainSoon();
    return false;
  }
  const id = registryId(e.node);
  const live = typeof world2.node === "function" ? await world2.node(id).catch(() => null) : null;
  if (live && !live.streamed) {
    pendingHides.set(id, e);
    hideAgainSoon();
    return false;
  }
  let done = e.instances?.length ? true : await hideNode(id, e.id);
  for (const part of e.parts ?? []) if (hidesWith(part) && !await hideNode(registryId(part.node), `${part.label} with ${e.id}`)) done = false;
  await findProxies(e);
  for (const p of e.proxies ?? []) if (!await hideNode(registryId(p), `the proxy of ${e.id}`)) done = false;
  const proxyMissing = (!isNodeKind(e.what) || placesEntity(e.node.type)) && !e.proxies?.length && (proxyLooks.get(id) ?? 0) < ProxyLooks;
  if (done && !proxyMissing) pendingHides.delete(id);
  else {
    pendingHides.set(id, e);
    hideAgainSoon();
  }
  return done;
}
async function showEdit(e) {
  const id = registryId(e.node);
  pendingHides.delete(id);
  const hiddenBy = (x) => [...x.instances?.length ? [] : [x.node], ...(x.parts ?? []).filter(hidesWith).map((p) => p.node), ...x.proxies ?? []];
  const stillHidden = new Set([...scene.worldEdits, ...[...onEdits.values()].flat()].filter((x) => x.action === "remove").flatMap(hiddenBy).map((n) => registryId(n).toLowerCase()));
  if (stillHidden.has(id.toLowerCase()) && !e.parts?.length) return true;
  if (typeof world2.setVisible !== "function") return true;
  const shown = hiddenBy(e).filter((n) => !stillHidden.has(registryId(n).toLowerCase()));
  if (!shown.length) return true;
  for (const n of shown) {
    try {
      await world2.setVisible(registryId(n), true);
    } catch (err) {
      console.log(`Restore ${e.id}: ${err.message}`);
    }
  }
  if (isNodeKind(e.what) || !e.node.globalId || state.world !== "ready") return true;
  const there = await world2.entity(e.node.globalId).catch(() => null);
  if (!there) console.log(`${e.id}: its entity is not in the game, so its stand-in shows until its area loads again`);
  return !!there;
}
function standInNote(n) {
  return n ? ` ${n === 1 ? "It shows as its stand-in" : `${n} show as their stand-ins`} until the area loads again (fast travel away and back, or load a save): removed before the last load, the working ${n === 1 ? "door is" : "doors are"} not in the game yet.` : "";
}
var waitSaid = 0;
function hideAgainSoon() {
  if (hideTimer) return;
  hideTimer = setTimeout(() => {
    hideTimer = void 0;
    if (!pendingHides.size || state.world !== "ready") return;
    void (async () => {
      for (const e of [...pendingHides.values()]) await hideEdit(e);
      if (pendingHides.size && pendingHides.size !== waitSaid) console.log(`${pendingHides.size} removal${pendingHides.size === 1 ? "" : "s"} wait for their part of the world to load`);
      waitSaid = pendingHides.size;
    })();
  }, 1e4);
}
async function applyEdits() {
  if (state.world !== "ready") return;
  doorsIn.clear();
  await keepDoors();
  const removals = (edits) => edits.filter((e) => e.action === "remove");
  if (state.bake.inGame && removals(scene.worldEdits).length) {
    console.log(`World edits: ${scene.name}'s bake is in the game (${state.bake.inGame}), which removes them; nothing to hide`);
    for (const e of removals(scene.worldEdits)) pendingHides.delete(registryId(e.node));
  }
  const all = removals([...state.bake.inGame ? [] : scene.worldEdits, ...[...onEdits.values()].flat()]);
  state.worldObjects.lost = void 0;
  if (!all.length) return;
  let done = 0;
  for (const e of all) if (await hideEdit(e)) done++;
  const lost = all.filter((e) => state.worldObjects.lost?.[e.id]).length;
  console.log(`World edits: ${done} of ${all.length} removal${all.length === 1 ? "" : "s"} in the game${lost ? `; ${lost} not found after a game update` : ""}${done + lost < all.length ? "; the rest when their part of the world loads" : ""}`);
  const lostHere = scene.worldEdits.filter((e) => state.worldObjects.lost?.[e.id]);
  if (lostHere.length) say(`${lostHere.length === 1 ? `${lostHere[0].label} was` : `${lostHere.length} of ${scene.name}'s removals were`} not found after a game update, so ${lostHere.length === 1 ? "it is" : "they are"} not removed: the Scene tab marks ${lostHere.length === 1 ? "it" : "them"}.`, "warn");
}
var pinIds = /* @__PURE__ */ new Map();
function publishPins() {
  state.worldObjects.pinned = [...pinIds.keys()];
}
async function togglePin(at) {
  const p = state.worldObjects.picked;
  if (!p) return say("Pick something first: with Edit on, click it, or pick it on the World tab.", "warn");
  if (typeof world2.pin !== "function") return say("Pins need a newer REDnode (world.pin).", "warn");
  const had = pinIds.get(p.key);
  if (had !== void 0) {
    pinIds.delete(p.key);
    try {
      await world2.unpin(had);
    } catch {
    }
  } else {
    const [x, y, z] = at ?? p.position;
    const title = (p.resource ? path13.basename(p.resource) : p.label).slice(0, 80);
    const text2 = (p.node ? `entry ${p.node.entry} in ${path13.basename(p.node.sector || p.node.sectorHash)}` : p.className).slice(0, 160);
    try {
      pinIds.set(p.key, await world2.pin({ at: { x, y, z }, title, text: text2 }));
    } catch (err) {
      say(`Add Pin: ${err.message}`, "warn");
    }
  }
  publishPins();
}
async function checkPins() {
  if (!pinIds.size || typeof world2.pins !== "function") return;
  try {
    const live = new Set((await world2.pins()).map((x) => x.id));
    for (const [key, id] of pinIds) if (!live.has(id)) pinIds.delete(key);
  } catch {
    return;
  }
  publishPins();
  publish();
}
async function removePicked() {
  const p = state.worldObjects.picked;
  if (!scene.file) return say(NoScene, "warn");
  if (!p) return say("Pick a door first: with Edit on, click one, or pick it on the World tab.", "warn");
  if (!p.node) {
    await findNode(p, pickSeq);
    if (!p.node) return say(`${p.label}: ${p.note ?? "its node was not found"}`, "warn");
  }
  if (pickRecord?.key === p.key && pickRecord.reading) {
    say(`Reading ${p.label}'s collision in coarser sectors first (${p.partsReading ?? "a moment"})...`, "info");
    publish();
    await pickRecord.reading;
    if (state.worldObjects.picked !== p) return;
  }
  const already = editFor(scene.worldEdits, p.node);
  if (already && already.instances?.length && p.copy !== void 0 && !already.instances.includes(p.copy)) {
    step();
    already.instances = [...already.instances, p.copy].sort((a, b) => a - b);
    for (const x of mergeParts(already, (p.parts ?? []).filter((x2) => x2.on))) if (hidesWith(x)) await hideNode(registryId(x.node), `${x.label} with ${already.id}`);
    p.removedBy = already.id;
    if (already.copies && already.instances.length >= already.copies) {
      already.instances = void 0;
      scene.save();
      await hideEdit(already);
      return say(
        `Copy ${p.copy + 1} of ${p.label} joins ${already.id}: that is all ${already.copies} copies, so it removes the whole entry now.${hidesLive(already.node.type) ? "" : " The game cannot hide this kind of mesh live, so they stay in view until you bake."}`,
        "ok"
      );
    }
    scene.save();
    return say(`Copy ${p.copy + 1} of ${p.label} joins ${already.id}: the bake removes copies ${already.instances.map((i) => i + 1).join(", ")}. The game keeps them in view until then.`, "ok");
  }
  if (already) return say(`${p.label} is removed already (${already.id}). Restore on the Scene tab brings it back.`, "info");
  step();
  const parts = (p.parts ?? []).filter((x) => x.on).map(keptPart);
  const edit = {
    id: editId(p.label, scene.worldEdits),
    action: "remove",
    what: p.what,
    label: p.label,
    node: p.node,
    fingerprint: { ...p.resource ? { resource: p.resource } : {}, ...p.appearance ? { appearance: p.appearance } : {}, position: p.position },
    ...p.proxies?.length ? { proxies: p.proxies } : {},
    ...p.ref ? { ref: p.ref } : {},
    ...p.copies && p.copies > 1 ? { copies: p.copies } : {},
    ...p.copy !== void 0 ? { instances: [p.copy] } : {},
    ...parts.length ? { parts } : {}
  };
  scene.worldEdits.push(edit);
  scene.save();
  confirmedEdits.add(edit);
  await outlineThing(p.key, 0);
  const hidden = await hideEdit(edit);
  p.removedBy = edit.id;
  for (const t of state.worldObjects.things) if (t.key === p.key) t.removedBy = edit.id;
  const actors = parts.reduce((n, x) => n + (x.actors?.length ?? 0), 0);
  const bakeOnly = [edit.instances ? `copy ${edit.instances[0] + 1} stays in view until you bake` : "", actors ? `its collision (${actors} piece${actors === 1 ? "" : "s"}) goes only in the bake, so V may still bump into it` : ""].filter(Boolean).join("; ");
  const along = parts.length - parts.filter((x) => x.actors?.length).length;
  say(
    edit.instances ? `Copy ${edit.instances[0] + 1} of ${p.label} is in the scene's removals${along ? `, with ${along} part${along === 1 ? "" : "s"} at its place` : ""}: ${bakeOnly}. Restore on the Scene tab, or Undo, brings it back.` : !hidesLive(edit.node.type) ? `${p.label} is in the scene's removals${along ? `, with ${along} part${along === 1 ? "" : "s"} at its place (hidden now)` : ""}: the game cannot hide this kind of mesh live, so it stays in view until you bake${actors ? `, and so does its collision` : ""}. Restore on the Scene tab, or Undo, brings it back.` : hidden ? `Removed ${p.label} from the world${along ? `, with ${along} part${along === 1 ? "" : "s"} at its place` : ""}. It stays gone while this scene is open in EDGEbuilder${bakeOnly ? `; ${bakeOnly}` : ""}. Restore on the Scene tab, or Undo, brings it back.` : `${p.label} is in the scene's removals, but the game did not hide it yet (the log says why); it is tried again while you play.`,
    hidden || edit.instances || !hidesLive(edit.node.type) ? "ok" : "warn"
  );
}
async function restoreEdit(id) {
  const e = scene.worldEdits.find((x) => x.id === id);
  if (!e) return publish();
  step();
  scene.worldEdits = scene.worldEdits.filter((x) => x !== e);
  scene.save();
  if (state.worldObjects.lost?.[e.id]) {
    delete state.worldObjects.lost[e.id];
    return say(`Restored ${e.label}: it is out of the scene. It was not removed, since it was not found after a game update. Undo puts it back in the scene.`, "ok");
  }
  const working = await unapplyEdit(e);
  for (const t of [...state.worldObjects.things, ...state.worldObjects.picked ? [state.worldObjects.picked] : []]) {
    if (t.removedBy === id) t.removedBy = void 0;
    if (t.stateBy === id) t.stateBy = void 0;
  }
  if (e.action === "door") {
    void refreshPickedDoor();
    return say(`${e.label} is no longer kept ${doorStateText(e.door)}${e.before ? `: it is back as it was (${doorStateText(e.before)})` : ""}. Undo keeps it again.`, "ok");
  }
  say(`Restored ${e.label}: it is back in the world. Undo removes it again.${standInNote(working ? 0 : 1)}`, working ? "ok" : "info");
}
var DoorWatch = 4e3;
var doorTimer;
var doorsIn = /* @__PURE__ */ new Set();
var autoCloses = /* @__PURE__ */ new Set();
function doorEdits() {
  return [...scene.worldEdits, ...[...onEdits.values()].flat()].filter((e) => e.action === "door");
}
async function doorEntity(e) {
  if (!e.node.globalId || state.world !== "ready") return null;
  return world2.entity(e.node.globalId).catch(() => null);
}
async function setClosesItself(entity, value) {
  try {
    const ps = await entity.GetDevicePS();
    const setup = await ps?.$get("doorProperties");
    if (!ps || !setup || typeof setup !== "object") return false;
    if (setup.automaticallyClosesItself === value) return true;
    await ps.$set("doorProperties", { ...setup, automaticallyClosesItself: value });
    const back = await ps.$get("doorProperties");
    return back?.automaticallyClosesItself === value;
  } catch (err) {
    console.log(`A door's closing by itself was not changed: ${err.message}`);
    return false;
  }
}
async function runDoorActions(entity, now, want) {
  const acts = doorActions(now, want);
  if (!acts.length) return 0;
  const ps = await entity.GetDevicePS();
  const persistency = await api.GameInstance.GetPersistencySystem(game.instance);
  const run = async (a) => persistency.QueuePSDeviceEvent(await ps[a]());
  if (!now.lift || !acts.includes("ActionToggleLock")) {
    for (const a of acts) await run(a);
    return acts.length;
  }
  const seal = want.locked === true;
  if (seal && now.open) await run("ActionSetClosed");
  await setSealed(ps, persistency, seal);
  if (!seal && want.open === true && !now.open) await run("ActionSetOpened");
  return acts.length;
}
async function setSealed(ps, persistency, sealed) {
  try {
    await persistency.QueuePSDeviceEvent(await ps.ActionToggleSeal());
  } catch (err) {
    console.log(`A door's seal action was refused (${err.message}): its state is set instead`);
  }
  await new Promise((r) => setTimeout(r, 500));
  if (await ps.IsSealed() !== sealed) await ps.SetIsSealed(sealed);
}
async function enforceDoor(e, entity) {
  if (!e.door) return false;
  const door = entity ?? await doorEntity(e);
  if (!door) return false;
  const now = await doorStateOf(door);
  if (!now) return false;
  const id = registryId(e.node).toLowerCase();
  try {
    if (e.door.open === true && now.closesItself !== false) {
      if (await setClosesItself(door, false)) autoCloses.delete(id);
      else autoCloses.add(id);
    }
    const n = await runDoorActions(door, now, e.door);
    if (n) console.log(`${e.id}: ${doorStateText(now)} \u2192 ${doorStateText({ ...now, ...e.door })}`);
    return true;
  } catch (err) {
    console.log(`${e.id}: its state was not set: ${err.message}`);
    return false;
  }
}
async function revertDoor(e) {
  const id = registryId(e.node).toLowerCase();
  doorsIn.delete(id);
  autoCloses.delete(id);
  if (doorEdits().some((x) => registryId(x.node).toLowerCase() === id)) return true;
  const door = await doorEntity(e);
  if (!door) {
    if (state.world === "ready") console.log(`${e.id}: its door is not in the world, so it stays as the save has it`);
    return true;
  }
  const now = await doorStateOf(door);
  if (!now || !e.before) return true;
  if (e.before.closesItself !== void 0) await setClosesItself(door, e.before.closesItself);
  try {
    await runDoorActions(door, now, { open: e.door?.open === void 0 ? void 0 : e.before.open, locked: e.door?.locked === void 0 ? void 0 : e.before.locked });
  } catch (err) {
    console.log(`${e.id}: it was not put back: ${err.message}`);
  }
  return true;
}
async function keepDoors() {
  const edits = doorEdits();
  if (!edits.length || state.world !== "ready") {
    if (!edits.length && doorTimer) {
      clearInterval(doorTimer);
      doorTimer = void 0;
    }
    if (!edits.length) doorsIn.clear();
    return;
  }
  if (!doorTimer) doorTimer = setInterval(() => void keepDoors(), DoorWatch);
  for (const e of edits) {
    const id = registryId(e.node).toLowerCase();
    const door = await doorEntity(e);
    if (!door) {
      doorsIn.delete(id);
      continue;
    }
    if (!doorsIn.has(id)) {
      if (await enforceDoor(e, door)) doorsIn.add(id);
    } else if (autoCloses.has(id)) {
      await enforceDoor(e, door);
    }
  }
}
async function applyEdit(e) {
  if (e.action !== "door") return hideEdit(e);
  const done = await enforceDoor(e);
  if (done) doorsIn.add(registryId(e.node).toLowerCase());
  void keepDoors();
  return done;
}
async function unapplyEdit(e) {
  const done = e.action === "door" ? await revertDoor(e) : await showEdit(e);
  void keepDoors();
  return done;
}
async function changeEdits(back, on) {
  const staying = new Set(on.filter((e) => e.action === "door").map((e) => registryId(e.node).toLowerCase()));
  let standIns = 0;
  for (const e of back) {
    if (e.action === "door" && staying.has(registryId(e.node).toLowerCase())) continue;
    if (!await unapplyEdit(e)) standIns++;
  }
  for (const e of on) await applyEdit(e);
  return standIns;
}
async function refreshPickedDoor() {
  const p = state.worldObjects.picked;
  if (!p || p.what !== "door") return;
  await new Promise((r) => setTimeout(r, 1500));
  if (state.worldObjects.picked !== p) return;
  const entity = liveThings.get(p.key) ?? await world2.entity(p.key).catch(() => null);
  if (!entity) return;
  p.door = await doorStateOf(entity);
  for (const t of state.worldObjects.things) if (t.key === p.key) t.door = p.door;
  publish();
}
async function doorAction(act) {
  const p = state.worldObjects.picked;
  if (!scene.file) return say(NoScene, "warn");
  if (!p || p.what !== "door") return say("Pick a door that opens first: with Edit on, click one, or pick it on the World tab.", "warn");
  if (!p.node) {
    await findNode(p, pickSeq);
    if (!p.node) return say(`${p.label}: ${p.note ?? "its node was not found"}`, "warn");
  }
  const removed = editFor(scene.worldEdits, p.node);
  if (removed) return say(`${p.label} is removed from the world (${removed.id}): Restore it on the Scene tab first.`, "info");
  const entity = liveThings.get(p.key) ?? await world2.entity(p.key).catch(() => null);
  if (!entity) return say(`${p.label} is not in the world now: go near it, then pick it again.`, "warn");
  const now = await doorStateOf(entity);
  if (!now || now.open === void 0 && now.locked === void 0) return say(`${p.label} has no state the game lets EDGEbuilder set.`, "warn");
  const old = editFor(scene.worldEdits, p.node, "door");
  const want = doorAfter(old?.door ?? {}, act);
  step();
  let e;
  if (old) {
    old.door = want;
    e = old;
  } else {
    e = {
      id: editId(p.label, scene.worldEdits, "door"),
      action: "door",
      what: "door",
      label: p.label,
      node: p.node,
      fingerprint: { ...p.resource ? { resource: p.resource } : {}, ...p.appearance ? { appearance: p.appearance } : {}, position: p.position },
      door: want,
      before: { open: now.open, locked: now.locked, ...now.closesItself !== void 0 ? { closesItself: now.closesItself } : {} },
      ...p.ref ? { ref: p.ref } : {}
    };
    scene.worldEdits.push(e);
  }
  scene.save();
  if (want.open !== true && e.before?.closesItself === true) await setClosesItself(entity, true);
  const done = await applyEdit(e);
  p.stateBy = e.id;
  for (const t of state.worldObjects.things) if (t.key === p.key) t.stateBy = e.id;
  say(
    done ? `${p.label}: kept ${doorStateText(want)} while this scene is open in EDGEbuilder (the door's state is also in your save).${now.lift && want.locked ? " It is an elevator's door, so it is sealed: the elevator cannot open it." : ""} Restore on the Scene tab, or Undo, puts it back as it was.` : `${p.label}: kept ${doorStateText(want)} in the scene, but the game did not take it yet (the log says why); it is tried again when the door comes into the world.`,
    done ? "ok" : "warn"
  );
  void refreshPickedDoor();
}
function setKinds(kinds) {
  const known = kinds.filter((k) => k in KindLabels);
  state.worldObjects.kinds = known;
  saveSettings({ worldKinds: known });
  if (state.worldObjects.picked && !state.worldObjects.picked.fromSector && !known.includes(state.worldObjects.picked.what)) void clearPicked();
}
var SectorRowsShown = 200;
var SectorNodesShown = 300;
var sectorItems = [];
var sectorFindSeq = 0;
var sectorOpenSeq = 0;
var flySeq = 0;
var sessionHidden = /* @__PURE__ */ new Set();
async function vPosition() {
  try {
    const player = await api.GetPlayer(game.instance);
    if (!player) return void 0;
    const p = await player.GetWorldPosition();
    return [p.X, p.Y, p.Z];
  } catch {
    return void 0;
  }
}
async function sectorLoaded(hash) {
  if (typeof world2.node !== "function" || state.world !== "ready") return void 0;
  try {
    return !!await world2.node(`${hash}:0`);
  } catch {
    return void 0;
  }
}
var noBridgeForSectors = "REDbridge is not running, and it reads the game's sectors. The pills at the top say why.";
async function findSectors(m) {
  const sx = state.sectors;
  sx.kinds = m.kinds.filter((k) => k in SectorKinds);
  sx.level = m.level;
  sx.around = m.around;
  sx.text = m.text ?? "";
  if (!bridge?.running) {
    sx.status = "unavailable";
    sx.note = noBridgeForSectors;
    return publish();
  }
  const empty = (note) => {
    sx.found = [];
    sx.total = 0;
    sx.status = "ready";
    sx.note = note;
    publish();
  };
  if (!sx.kinds.length) return empty("Switch a kind on.");
  if (m.around === "text" && !sx.text.trim()) return empty("Type part of a sector's name, such as watson or interior, or a grid cell, such as -22 19.");
  let at;
  if (m.around !== "text") {
    if (state.world !== "ready") return empty("Load a save: the sectors around V or the camera are listed then.");
    at = m.around === "camera" && m.at ? m.at : await vPosition();
    if (!at) return empty("V's place is not known yet.");
  }
  const seq = ++sectorFindSeq;
  sx.status = "looking";
  sx.note = void 0;
  publish();
  try {
    const started = Date.now();
    const levels = levelsOf(sx.level);
    const r = await bridge.call("sector.find", {
      kinds: bridgeKinds(sx.kinds),
      ...levels ? { levels } : {},
      ...at ? { box: { min: [at[0] - 1, at[1] - 1, at[2] - 1], max: [at[0] + 1, at[1] + 1, at[2] + 1] } } : {}
    });
    if (seq !== sectorFindSeq) return;
    const hits = m.around === "text" ? r.sectors.filter((s) => sectorMatches(s, sx.text)) : r.sectors;
    sx.found = sectorRows(hits, at, SectorRowsShown);
    sx.total = hits.length;
    await Promise.all(
      sx.found.map(async (row) => {
        const on = await sectorLoaded(sectorHash(row.path));
        if (on !== void 0) row.streamed = on;
      })
    );
    if (seq !== sectorFindSeq) return;
    sx.status = "ready";
    console.log(`Sectors ${m.around === "text" ? `matching "${sx.text}"` : `around ${m.around === "V" ? "V" : "the camera"}`}: ${hits.length} (${Date.now() - started} ms)`);
  } catch (err) {
    if (seq !== sectorFindSeq) return;
    const msg = err.message;
    sx.status = "ready";
    sx.found = [];
    sx.total = 0;
    sx.note = /not found|unknown method/i.test(msg) ? "This REDbridge cannot list sectors: it needs 0.12.0 or later (EDGEdeck: Get REDbridge)." : `REDbridge could not list the sectors: ${msg}`;
  }
  publish();
}
async function showSectorRows() {
  const view = state.sectors.open;
  if (!view || view.status !== "ready") return;
  const { rows, matching } = nodeRows(sectorItems, view.filter, SectorNodesShown, view.selected);
  view.matching = matching;
  view.loaded = await sectorLoaded(view.hash);
  for (const r of rows) {
    if (sessionHidden.has(`${view.hash}:${r.entry}`)) r.hidden = true;
    r.streamed = null;
  }
  if (view.loaded && typeof world2.node === "function") {
    for (let i = 0; i < rows.length; i += 40) {
      await Promise.all(
        rows.slice(i, i + 40).map(async (r) => {
          try {
            const n = await world2.node(`${view.hash}:${r.entry}`);
            r.streamed = n ? n.streamed : null;
          } catch {
            r.streamed = null;
          }
        })
      );
    }
  }
  if (state.sectors.open === view) view.nodes = rows;
}
async function openSector(depotPath) {
  const known = state.sectors.open;
  if (known && known.path.toLowerCase() === depotPath.toLowerCase() && known.status === "ready") return known;
  const seq = ++sectorOpenSeq;
  const row = state.sectors.found.find((r) => r.path.toLowerCase() === depotPath.toLowerCase());
  const view = { path: depotPath, hash: sectorHash(depotPath), kind: row?.kind ?? "", level: row?.level ?? 0, status: "reading", total: 0, matching: 0, filter: "", nodes: [] };
  state.sectors.open = view;
  sectorItems = [];
  publish();
  if (!bridge?.running) {
    view.status = "error";
    view.error = noBridgeForSectors;
    publish();
    return view;
  }
  try {
    const started = Date.now();
    const r = await bridge.call("sector.nodes", { path: depotPath, ...sources.sectorSource(depotPath) });
    if (seq !== sectorOpenSeq) return view;
    sectorItems = r.items ?? [];
    if (r.kind) view.kind = r.kind;
    if (typeof r.level === "number") view.level = r.level;
    view.total = sectorItems.length;
    view.status = "ready";
    for (const w of r.warnings ?? []) console.log(`${sectorName(depotPath)}: ${w}`);
    console.log(`${sectorName(depotPath)}: ${view.total} entries (${Date.now() - started} ms)`);
    await showSectorRows();
  } catch (err) {
    if (seq !== sectorOpenSeq) return view;
    view.status = "error";
    view.error = `REDbridge could not read it: ${err.message}`;
  }
  publish();
  return view;
}
async function filterSector(text2) {
  const view = state.sectors.open;
  if (!view) return;
  view.filter = text2;
  await showSectorRows();
  publish();
}
async function sectorThing(view, item) {
  const key = `${view.hash}:${item.index}`;
  const resource = item.resource ?? void 0;
  const position = placeOf(item);
  if (placesEntity(item.kind) && item.hash) {
    const entity = await world2.entity(item.hash).catch(() => null);
    const cls = entity ? String(await entity.GetClassName().catch(() => "")) : "";
    const what = kindOfClass(cls);
    if (entity && what) {
      liveThings.set(item.hash, entity);
      return {
        key: item.hash,
        what,
        fromSector: view.path,
        className: cls,
        label: [what === "fakeDoor" ? "Painted-on door" : cls, resource ? path13.basename(resource) : "", item.appearance ? `(${item.appearance})` : ""].filter(Boolean).join(" "),
        resource,
        appearance: item.appearance ?? void 0,
        position,
        door: what === "door" ? await doorStateOf(entity) : void 0,
        removedBy: scene.worldEdits.find((x) => x.action === "remove" && sameId(x.node.globalId, item.hash))?.id,
        stateBy: scene.worldEdits.find((x) => x.action === "door" && sameId(x.node.globalId, item.hash))?.id
      };
    }
  }
  return {
    key,
    what: nodeWhat(item.kind),
    fromSector: view.path,
    className: item.kind,
    label: `${shortKind(item.kind)} ${resource ? path13.basename(resource) : `#${item.index}`}`,
    resource,
    appearance: item.appearance ?? void 0,
    position,
    removedBy: editFor(scene.worldEdits, { sectorHash: view.hash, entry: item.index })?.id
  };
}
async function selectSectorEntry(entry) {
  const view = state.sectors.open;
  const item = sectorItems.find((i) => i.index === entry);
  if (!view || !item) return { selected: false, streamed: false };
  view.selected = entry;
  if (!view.nodes.some((r) => r.entry === entry)) await showSectorRows();
  const t = await sectorThing(view, item);
  await pickThing(t);
  const n = typeof world2.node === "function" ? await world2.node(`${view.hash}:${entry}`).catch(() => null) : null;
  const p = state.worldObjects.picked;
  if (p && !p.node && !n) p.note = "Not streamed in now: go near it (or fly there) for the game to load it, then pick it again.";
  publish();
  return { selected: true, streamed: !!n?.streamed };
}
async function hideSectorEntry(entry, hidden) {
  const view = state.sectors.open;
  if (!view || typeof world2.setVisible !== "function") return;
  const id = `${view.hash}:${entry}`;
  try {
    const done = await world2.setVisible(id, !hidden);
    if (hidden && done) sessionHidden.add(id);
    if (!hidden) sessionHidden.delete(id);
    if (hidden && !done) say(`Entry ${entry} was not hidden: it is not streamed in now.`, "info");
  } catch (err) {
    say(`Entry ${entry}: ${err.message}`, "warn");
  }
  for (const r of view.nodes) if (r.entry === entry) r.hidden = sessionHidden.has(id);
  publish();
}
async function serviceSelect(where) {
  if (!where?.sector || !Number.isInteger(where.entry)) throw new Error("select takes { sector, entry }: the sector's depot path and a node data entry");
  const view = await openSector(where.sector);
  if (view.status !== "ready") return { selected: false, streamed: false, why: view.error ?? "the sector is not read yet" };
  if (!sectorItems.some((i) => i.index === where.entry)) return { selected: false, streamed: false, why: `the sector has no entry ${where.entry} (it has ${view.total})` };
  return selectSectorEntry(where.entry);
}
async function serviceFocus(where) {
  if (state.world !== "ready") return { focused: false, why: "No save is loaded in the game." };
  const r = await serviceSelect(where);
  if (!r.selected) return { focused: false, why: r.why };
  if (state.settings.editorCamera === false) {
    const note = "Picked, but the camera stays with V: EDGEbuilder's Editor camera setting is off.";
    say(note);
    return { focused: true, streamed: r.streamed, note };
  }
  const item = sectorItems.find((i) => i.index === where.entry);
  if (item) state.sectors.fly = { seq: ++flySeq, position: placeOf(item) };
  publish();
  if (overlayMode && overlayMode !== "interactive") {
    const note = "The camera is there. Press F10 in the game to look around and fly (right button held, W A S D).";
    say(note);
    return { focused: true, streamed: r.streamed, note };
  }
  return { focused: true, streamed: r.streamed };
}
function serviceScenesEditing(sector) {
  if (!sector) throw new Error("scenesEditing takes a sector's depot path");
  const out = [];
  for (const sc of listScenes()) {
    let removals = 0;
    try {
      removals = sc.open ? editsInSector(scene.worldEdits, sector) : editsInSector(JSON.parse(fs11.readFileSync(sc.file, "utf8")).worldEdits, sector);
    } catch {
      continue;
    }
    if (removals) out.push({ name: sc.name, file: sc.file, place: sc.place, removals });
  }
  return out;
}
function runSearch() {
  const blank = !state.query.text.trim() && (state.query.from === "all" || state.query.from === "game");
  state.results = !blank && (index.entries.length || index.extra.length) ? index.search(state.query.text, state.query.kind, ResultLimit, state.query.from) : [];
  publish();
}
async function drop(assetPath, appearance, at, like) {
  if (!scene.file) return say(NoScene, "warn");
  const person = isRecord(assetPath) ? npcs.find(assetPath) : void 0;
  if (isRecord(assetPath) && !person) return say(`${assetPath} is not in the NPC list.`, "warn");
  const kind = person ? "npc" : kindOf(assetPath);
  if (!kind) return say(`${assetPath} is not a mesh or an entity template.`, "warn");
  const look = person ? appearance === AnyLook ? void 0 : appearance ?? person.appearance : appearance;
  if (state.world !== "ready") await checkWorld();
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  const waiting2 = unswapped.get(assetKey(assetPath));
  if (waiting2) {
    const why = await swapIn(waiting2);
    if (why) return say(`${path13.basename(assetPath, ".ent")} was imported, but it is not in the game yet: ${why}. Then press Drop again.`, "warn");
    unswapped.delete(assetKey(assetPath));
    console.log(`Swapped ${path13.basename(waiting2)} in for ${assetPath}`);
  }
  let added;
  const before = scene.state();
  try {
    const place2 = await dropPlace(at);
    const t = { position: place2.position, rotation: yawToQuaternion(place2.yaw), scale: [1, 1, 1] };
    const o = person ? scene.add("npc", void 0, t, look, person.path) : scene.add(kind, assetPath, t, look);
    added = o;
    if (kind === "mesh") o.solid = true;
    if (person) {
      o.bounds = PersonBounds;
      o.props = { behaviour: "idle" };
    }
    if (like) {
      if (like.scale && !person) o.transform.scale = [...like.scale];
      if (kind === "mesh" && like.solid !== void 0) o.solid = like.solid;
      if (like.streaming) o.streaming = { ...like.streaming };
      if (person && like.props) o.props = { ...like.props };
    }
    let sized = true;
    if (bridge?.running && !person) {
      try {
        const info = await assetInfo(bridge, assetPath);
        if (info.bounds) o.bounds = info.bounds;
        else sized = false;
      } catch {
      }
    }
    const started = Date.now();
    await spawnPreview(o);
    if (person && !o.appearance && o.entityId) o.appearance = await currentLook(o.entityId);
    scene.save();
    step(before);
    await select([o.id]);
    const from = sourceOf(assetPath)?.source;
    const note = from?.kind === "project" && from.inGame ? ` From the REDcode project ${from.name}, packed and in the game.` : from?.kind === "project" ? await inGameArchives(assetPath) ? ` From the REDcode project ${from.name}, at a game file's path: the game shows its own version until the project is packed and loaded (REDcode's Pack and Play).` : ` From the REDcode project ${from.name}: the game shows it once the project is packed and loaded (REDcode's Pack and Play).` : from?.kind === "mod" ? ` From ${from.name}.${sized ? "" : " Its size is not known, so the gizmo uses a 1 m box."}` : "";
    const what = person ? `${person.name ?? person.path}${o.appearance ? ` (${o.appearance})` : ""}` : path13.basename(assetPath);
    say(`Dropped ${what} in ${Date.now() - started} ms.${note}`, "ok");
  } catch (err) {
    if (added) {
      await removePreview(added);
      scene.remove(added.id);
    }
    say(`Drop failed, nothing was added: ${err.message}`, "error");
  }
}
async function newPath(at) {
  if (!scene.file) return say(NoScene, "warn");
  if (!at) at = state.world === "ready" ? (await dropPlace()).position : [0, 0, 0];
  const before = scene.state();
  const o = scene.add("path", void 0, { position: [...at], rotation: [0, 0, 0, 1], scale: [1, 1, 1] });
  o.name = `Path ${scene.objects.filter((x) => x.kind === "path").length}`;
  o.path = { points: [] };
  scene.save();
  step(before);
  await select([o.id]);
  say(`${o.name} is new and selected. With Edit on, fly the camera to each place and press P for a point there (Shift+P: on the surface under the cursor).`, "ok");
  newPathHint = { id: o.id, text: state.message?.text ?? "" };
}
async function changePath(id, c) {
  const o = scene.get(id);
  if (!o || o.kind !== "path") return say("Select a path first: New path on the Scene tab makes one.", "warn");
  const p = o.path ??= { points: [] };
  const before = scene.state();
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < p.points.length;
  if (c.op === "add" || c.op === "addOnSurface") {
    let world3;
    let facing = c.op === "add" ? c.facing : void 0;
    if (c.op === "addOnSurface") {
      const { hit } = await raycast(c.ray.origin, add(c.ray.origin, mul(c.ray.dir, SurfaceReach)));
      if (!hit) return say(`No surface under the cursor ${NoSurface}`, "warn");
      world3 = hit;
      facing = void 0;
    } else world3 = c.at;
    const local = toPathSpace(o.transform, world3, facing);
    const at = c.after !== void 0 && valid(c.after) ? c.after + 1 : p.points.length;
    p.points.splice(at, 0, { position: local.position, ...local.facing ? { facing: local.facing } : {} });
    say(`${o.name ?? o.id}: point ${at + 1} added, ${p.points.length} point${p.points.length === 1 ? "" : "s"}. P adds another; click a point to move it.`, "ok");
  } else if (c.op === "set") {
    if (!valid(c.index)) return;
    const local = toPathSpace(o.transform, c.at, c.facing);
    const was = p.points[c.index];
    p.points[c.index] = { ...was, position: local.position, ...local.facing ? { facing: local.facing } : {} };
  } else if (c.op === "remove") {
    if (!valid(c.index)) return;
    p.points.splice(c.index, 1);
  } else if (c.op === "join") {
    if (!valid(c.index)) return;
    if (c.join === "corner") p.points[c.index].join = "corner";
    else delete p.points[c.index].join;
  } else {
    if (c.closed) p.closed = true;
    else delete p.closed;
  }
  step(before);
  scene.save();
  publish();
}
var newPathHint;
async function select(ids) {
  ids = ids.filter((id, i) => scene.get(id) && ids.indexOf(id) === i);
  if (newPathHint && state.message?.text === newPathHint.text && !(ids.length === 1 && ids[0] === newPathHint.id)) {
    state.message = { text: "", tone: "ok" };
    newPathHint = void 0;
  }
  if (ids.length) await clearPicked();
  const off = state.selected.filter((id) => !ids.includes(id));
  const on = outlinesOff ? ids : ids.filter((id) => !state.selected.includes(id));
  state.selected = ids;
  outlinesOff = false;
  for (const id of off) await highlight(scene.get(id), false);
  for (const id of on) await highlight(scene.get(id), true);
  publish();
}
async function remove(ids) {
  const objects = ids.map((id) => scene.get(id)).filter((o) => !!o);
  if (!objects.length) return;
  step();
  for (const o of objects) {
    await removePreview(o);
    scene.remove(o.id);
  }
  say(objects.length === 1 ? `Removed ${objects[0].id}. Undo brings it back.` : `Removed ${objects.length} objects. Undo brings them back.`, "ok");
}
function group(ids) {
  const before = scene.state();
  const id = makeGroup(ids.filter((x) => scene.get(x)), scene.objects, scene.groups);
  if (!id) return say("Select something to group first.", "warn");
  step(before);
  scene.save();
  const g = scene.groups.find((x) => x.id === id);
  say(`Grouped ${ids.length} object${ids.length === 1 ? "" : "s"} as ${g.name}. A click on one now selects the group; Alt+click picks one.`, "ok");
}
function ungroup2(ids) {
  const before = scene.state();
  const opened = ungroup(ids.filter((x) => scene.get(x)), scene.objects, scene.groups);
  if (JSON.stringify(before) === JSON.stringify(scene.state())) return say("Nothing selected is in a group.", "info");
  step(before);
  scene.save();
  say(opened ? `Ungrouped ${opened} group${opened === 1 ? "" : "s"}.` : "Taken out of the group.", "ok");
}
function rename(groupId, name) {
  const g = scene.groups.find((x) => x.id === groupId);
  name = name.trim();
  if (!g || !name || name === g.name) return publish();
  step();
  g.name = name;
  scene.save();
  say(`Renamed the group ${name}.`, "ok");
}
var clipboard;
function copy(ids) {
  ids = ids.filter((x) => scene.get(x));
  if (!ids.length) return say("Select something to copy first.", "warn");
  clipboard = copyOf(ids, scene.objects, scene.groups);
  const n = clipboard.objects.length;
  say(`Copied ${n} object${n === 1 ? "" : "s"}. Ctrl+V pastes ${n === 1 ? "it" : "them"} where the cursor points.`, "ok");
}
async function cut(ids) {
  ids = ids.filter((x) => scene.get(x));
  if (!ids.length) return say("Select something to cut first.", "warn");
  clipboard = copyOf(ids, scene.objects, scene.groups);
  await remove(ids);
  const n = clipboard.objects.length;
  say(`Cut ${n} object${n === 1 ? "" : "s"}. Ctrl+V pastes ${n === 1 ? "it" : "them"} where the cursor points; Ctrl+Z puts ${n === 1 ? "it" : "them"} back.`, "ok");
}
async function paste(at) {
  if (!scene.file) return say(NoScene, "warn");
  if (!clipboard) return say("Nothing copied yet: select something and press Ctrl+C.", "warn");
  if (state.world !== "ready") await checkWorld();
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  const spot = await dropPlace(at);
  step();
  const p = pasteOf(clipboard, scene.objects, scene.groups, sub(spot.position, standPoint(clipboard.objects)));
  scene.groups.push(...p.groups);
  scene.objects.push(...p.objects);
  const r = await spawnAll(p.objects);
  scene.save();
  const n = p.objects.length;
  const missing = n - r.shown;
  state.message = { text: `Pasted ${n} object${n === 1 ? "" : "s"}${missing ? ` (${missing} not in the world)` : ""}.`, tone: missing ? "warn" : "ok" };
  console.log(state.message.text);
  await select(p.objects.map((o) => o.id));
}
async function duplicate2(ids, offset) {
  ids = ids.filter((x) => scene.get(x));
  if (!ids.length) return say("Select something to copy first.", "warn");
  if (state.world !== "ready") await checkWorld();
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  step();
  const copies = duplicate(ids, scene.objects, scene.groups, offset);
  scene.groups.push(...copies.groups);
  scene.objects.push(...copies.objects);
  let shown = 0;
  for (const o of copies.objects) if (await trySpawn(o)) shown++;
  scene.save();
  state.duplicated = { seq: ++duplicates, ids: copies.objects.map((o) => o.id) };
  const n = copies.objects.length;
  state.message = {
    text: `Copied ${n} object${n === 1 ? "" : "s"}${shown < n ? ` (${n - shown} not in the world)` : ""}.${offset ? "" : " Move the copy and click to place it; Esc takes it back."}`,
    tone: shown < n ? "warn" : "ok"
  };
  await select(state.duplicated.ids);
}
async function rebuild() {
  if (state.world !== "ready") await checkWorld();
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  const r = await spawnAll(
    scene.objects.filter((o) => !o.entityId),
    "Rebuild"
  );
  scene.save();
  const n = r.shown;
  say(`${n} preview${n === 1 ? "" : "s"} back in the world${r.failed ? `; ${r.failed} the game did not place (the log says why)` : ""}.`, r.failed ? "warn" : "ok");
}
var PreviewsBackDelay = 2e3;
var previewsTimer;
var backWhenIn = false;
function previewsBackSoon(delay = PreviewsBackDelay) {
  clearTimeout(previewsTimer);
  previewsTimer = setTimeout(() => void inTurn("Put previews back", () => previewsBack()), delay);
}
var RetryFor = 9e4;
var RetryEvery = 5e3;
async function previewsBack() {
  if (state.world !== "ready") return;
  const away = scene.objects.filter((o) => !o.entityId && !noPreview(o));
  if (!away.length) return void (backWhenIn = false);
  if (!(await game.state()).world) {
    backWhenIn = true;
    console.log(`${scene.name}: ${away.length} object${away.length === 1 ? "" : "s"} wait for V to be in the world`);
    previewsBackSoon();
    return;
  }
  backWhenIn = false;
  lookAtBakes();
  if (state.bake.inGame) return say(BakedOff(scene.name, state.bake.inGame), "info");
  const kept = new Set(scene.objects.map((o) => o.entityId));
  kept.add(editorCam?.id);
  for (const s of world2.spawned?.() ?? []) if (!s.scene && s.attached && !kept.has(s.id.hash)) await world2.remove(s.id).catch(() => false);
  const r = await spawnAll(away, "Back");
  const again = r.failed > 0 && !stopAsked && Date.now() - attachedAt < RetryFor;
  if (again) {
    console.log(`${scene.name}: ${r.failed} not placed yet; trying again in ${RetryEvery / 1e3} s`);
    previewsBackSoon(RetryEvery);
  }
  say(`${scene.name}: ${r.shown} of ${away.length} object${away.length === 1 ? "" : "s"} back in the world${r.failed ? `; ${r.failed} the game did not place${again ? " yet, trying again" : " (the log says why)"}` : ""}.`, r.failed && !again ? "warn" : "ok");
}
async function goTo(id) {
  const o = scene.get(id);
  if (!o) return;
  if (state.world !== "ready") return say(worldBlocker(), "warn");
  const noCamera = state.settings.editorCamera === false ? " The editor camera is off in Settings, so the view stayed where it is." : "";
  if (!o.entityId && !noPreview(o)) {
    try {
      await spawnPreview(o);
    } catch (err) {
      console.log(`Go to ${id}: ${err.message}`);
      await select([id]);
      return say(`${id} is selected, but the game did not place its preview (the log says why). There is no gizmo without a preview; its numbers in the Selected Object panel still work.${noCamera}`, "warn");
    }
  }
  await select([id]);
  await highlight(o, true);
  await spawnAll(scene.objects.filter((x) => !x.entityId));
  say(`${id} is selected.${noCamera}`, "ok");
}
function peek(file) {
  try {
    const d = readSceneFile(file);
    state.library.peek = { file, name: d.name, objects: d.objects, groups: d.groups ?? [] };
  } catch (err) {
    delete state.library.peek;
    say(`${path13.basename(file)} cannot be read: ${err.message}.`, "error");
  }
  publish();
}
async function removeFromScene(file, id) {
  if (sameFile(file, scene.file)) return remove([id]);
  const other = new Scene(file);
  try {
    other.load();
    if (!other.remove(id)) return peek(file);
  } catch (err) {
    return say(`${path13.basename(file)}: ${err.message}.`, "error");
  }
  const shown = [...onScenes.keys()].find((f) => sameFile(f, file));
  if (shown && state.world === "ready") await loadOn(shown).catch((err) => console.log(`${path13.basename(shown)} not shown: ${err.message}`));
  scanLibrary();
  peek(file);
  say(`Removed ${id} from ${other.name}. That scene is not open, so Undo cannot bring it back.`, "ok");
}
async function clear() {
  if (!scene.objects.length && !scene.groups.length) return say("The scene is already empty.", "info");
  step();
  for (const o of scene.objects) await removePreview(o);
  scene.clear();
  state.selected = [];
  say("Scene cleared. Undo brings it back.", "ok");
}
function placeRoots() {
  const out = [];
  if (libraryRoot) out.push({ place: "library", dir: libraryRoot, label: "Library" });
  if (project) out.push({ place: "project", dir: path13.join(path13.dirname(project.archive), "scenes"), label: `Project: ${project.name}` });
  out.push({ place: "data", dir: dataScenes, label: "This PC" });
  return out;
}
function rootOf(place2) {
  const r = placeRoots().find((x) => x.place === place2);
  if (r) return r;
  throw new Error(place2 === "library" ? "Set the Library folder in Settings first." : "No REDcode project is open.");
}
function scanLibrary() {
  state.library.shelves = placeRoots().map(scanShelf);
  scanModelPlaces();
  libraryBakeDirs = scanBakes(libraryRoot).map(({ dir, folder }) => ({ dir, folder }));
  lookAtLibraryBakes();
}
function whereText(file) {
  const roots = placeRoots();
  const at = whereIs(file, roots);
  if (!at) return file;
  const label = roots.find((r) => r.place === at.place).label;
  return at.folder ? `${label} > ${at.folder.replace(/\//g, " > ")}` : label;
}
function writeSession() {
  try {
    fs11.mkdirSync(pkg.dataDir, { recursive: true });
    fs11.writeFileSync(sessionFile, JSON.stringify({ open: scene.file, on: [...onScenes.keys()] }, null, 2));
  } catch (err) {
    console.log(`session.json not written: ${err.message}`);
  }
}
var sameFile = (a, b) => path13.resolve(a).toLowerCase() === path13.resolve(b).toLowerCase();
var switchStandIns = 0;
async function switchTo(data, file) {
  for (const o of scene.objects) await removePreview(o);
  const leaving = scene.worldEdits;
  scene.worldEdits = [];
  switchStandIns = 0;
  for (const e of leaving) if (!await unapplyEdit(e)) switchStandIns++;
  await clearPicked();
  state.selected = [];
  state.duplicated = void 0;
  past.length = 0;
  future.length = 0;
  scene.take(data, file);
  writeSession();
  lookAtBakes();
  await applyEdits();
}
var NoScene = "No scene is open: open one or make one on the Library tab.";
async function closeScene() {
  if (!scene.file) return say("No scene is open.", "info");
  const was = scene.name;
  const where = whereText(scene.file);
  await switchTo({ format: 1, name: "", groups: [], objects: [] }, "");
  scanLibrary();
  scene.onSave?.();
  say(`Closed ${was}. It is saved in ${where}; the Library tab opens it again.${standInNote(switchStandIns)}`, "ok");
}
async function openScene(file) {
  if (sameFile(file, scene.file)) return say(`${scene.name} is already open.`, "info");
  let data;
  try {
    data = readSceneFile(file);
  } catch (err) {
    return say(`${path13.basename(file)} cannot be opened: ${err.message}.`, "error");
  }
  const wasOn = [...onScenes.keys()].find((f) => sameFile(f, file));
  if (wasOn) await sceneOff(wasOn);
  await switchTo(data, file);
  scanLibrary();
  scene.onSave?.();
  const n = scene.objects.length;
  if (state.world !== "ready") return say(`Opened ${scene.name} (${whereText(file)}), ${n} object${n === 1 ? "" : "s"}. Rebuild previews once a save is loaded.`, "ok");
  lookAtBakes();
  if (state.bake.inGame) return say(BakedOff(scene.name, state.bake.inGame), "info");
  const r = await spawnAll(scene.objects);
  const rest = r.failed ? [`${r.failed} the game did not place`] : [];
  say(`Opened ${scene.name} (${whereText(file)}): ${r.shown} of ${n} object${n === 1 ? "" : "s"} in the world${rest.length ? `; ${rest.join("; ")}` : ""}.`, r.failed ? "warn" : "ok");
}
function newFile(name, place2, folder) {
  name = name.trim();
  if (!name) throw new Error("Give the scene a name.");
  const dir = folderIn(rootOf(place2).dir, folder);
  const file = path13.join(dir, fileNameOf(name));
  if (fs11.existsSync(file)) throw new Error(`${whereText(file)} already has a scene called ${path13.basename(file)}: open it, or pick another name.`);
  return { name, file };
}
function attempt(make) {
  try {
    return make();
  } catch (err) {
    say(err.message, "warn");
    return void 0;
  }
}
async function newScene(name, place2, folder) {
  const t = attempt(() => newFile(name, place2, folder));
  if (!t) return;
  const was = scene.name;
  await switchTo({ format: 1, name: t.name, groups: [], objects: [] }, t.file);
  scene.save();
  scanLibrary();
  say(`New scene ${t.name} in ${whereText(t.file)}.${was ? ` ${was} is saved where it was; the Library tab opens it again.` : ""}`, "ok");
}
function saveAs(name, place2, folder) {
  if (!scene.file) return say(NoScene, "warn");
  const t = attempt(() => newFile(name, place2, folder));
  if (!t) return;
  const was = scene.file;
  scene.file = t.file;
  scene.name = t.name;
  scene.id = void 0;
  scene.save();
  writeSession();
  scanLibrary();
  say(`Saved as ${t.name} in ${whereText(t.file)}; that is the open scene now. The one before is still in ${whereText(was)}.`, "ok");
}
function renameScene(name) {
  if (!scene.file) return publish();
  name = name.trim();
  if (!name || name === scene.name) return publish();
  const was = scene.file;
  const file = path13.join(path13.dirname(was), fileNameOf(name));
  const sameName = sameFile(file, was);
  if (!sameName && fs11.existsSync(file)) return say(`${whereText(file)} already has a scene called ${path13.basename(file)}. Pick another name.`, "warn");
  scene.name = name;
  scene.file = file;
  scene.save();
  if (!sameName) {
    try {
      fs11.rmSync(was, { force: true });
    } catch (err) {
      console.log(`The old file ${was} was not removed: ${err.message}`);
    }
  }
  writeSession();
  scanLibrary();
  say(`Renamed the scene ${name}${sameName ? "" : ` (${path13.basename(file)})`}.`, "ok");
}
async function deleteScene(file) {
  const known = state.library.shelves.flatMap((sh) => sh.scenes).find((sc) => sameFile(sc.file, file));
  if (!known) return say("That scene is not in the Library, the project or This PC any more: Refresh and pick it again.", "warn");
  const where = whereText(known.file);
  const wasOn = [...onScenes.keys()].find((f) => sameFile(f, known.file));
  if (wasOn) await sceneOff(wasOn);
  const wasOpen = sameFile(known.file, scene.file);
  if (wasOpen) {
    await switchTo({ format: 1, name: "", groups: [], objects: [] }, "");
    scene.onSave?.();
  }
  try {
    await toRecycleBin(known.file);
  } catch (err) {
    scanLibrary();
    return say(`${known.name} was not deleted: ${err.message}. Its file is still in ${where}.`, "error");
  }
  scanLibrary();
  lookAtBakes();
  say(`Deleted ${known.name} from ${where}: its file is in the Recycle Bin, where Windows can put it back. Bakes made from it stay.${wasOpen ? standInNote(switchStandIns) : ""}`, "ok");
}
function saveNow() {
  scene.save();
  scanLibrary();
  say(`Saved ${scene.name} in ${whereText(scene.file)}. (EDGEbuilder saves after every change.)`, "ok");
}
async function loadOn(file) {
  if (typeof world2.load !== "function") throw new Error("Showing other scenes needs REDnode 0.40.1 or later");
  const data = readSceneFile(file);
  const r = await world2.load(forReader(data), { name: file, wait: false, alwaysSpawned: true });
  for (const s of r.skipped) console.log(`${path13.basename(file)}: ${s.object} not shown: ${s.why}`);
  onScenes.set(file, r.spawned.length);
  const edits = readableEdits(data.worldEdits);
  if (edits.length) {
    onEdits.set(file, edits);
    for (const e of edits) await applyEdit(e);
  } else onEdits.delete(file);
  return r.spawned.length;
}
async function sceneOn(file) {
  if (sameFile(file, scene.file)) return say("That is the open scene: its objects are in the world already.", "info");
  try {
    readSceneFile(file);
  } catch (err) {
    return say(`${path13.basename(file)} cannot be shown: ${err.message}.`, "error");
  }
  onScenes.set(file, 0);
  writeSession();
  if (state.world !== "ready") return say(`${path13.basename(file)} is on; it shows once a save is loaded.`, "info");
  const n = await loadOn(file);
  say(`Showing ${path13.basename(file)}: ${n} object${n === 1 ? "" : "s"}. They cannot be selected: open the scene to change it.`, "ok");
}
async function sceneOff(file) {
  const known = [...onScenes.keys()].find((f) => sameFile(f, file)) ?? file;
  onScenes.delete(known);
  writeSession();
  console.log(`No longer showing ${path13.basename(known)}`);
  const edits = onEdits.get(known) ?? [];
  onEdits.delete(known);
  for (const e of edits) await unapplyEdit(e);
  if (typeof world2.unload === "function") await world2.unload(known).catch((err) => console.log(`Unload ${known}: ${err.message}`));
  publish();
}
async function reloadOn() {
  if (!onScenes.size || state.world !== "ready") return;
  let n = 0;
  for (const file of [...onScenes.keys()]) {
    if (!fs11.existsSync(file)) {
      onScenes.delete(file);
      continue;
    }
    try {
      if (inGameNow.has(slugOf(readSceneFile(file).name))) continue;
      n += await loadOn(file);
    } catch (err) {
      console.log(`${path13.basename(file)} not shown: ${err.message}`);
    }
  }
  writeSession();
  console.log(`Scenes on: ${onScenes.size}, ${n} objects placed`);
  publish();
}
function setLibraryRoot(root) {
  root = root.trim().replace(/^"(.*)"$/, "$1");
  if (!root || !path13.isAbsolute(root)) return say(`Give the Library a full folder path, such as ${suggestedRoot}.`, "warn");
  const inside = (dir) => {
    if (!dir) return false;
    const rel = path13.relative(path13.resolve(dir), path13.resolve(root));
    return !rel.startsWith("..") && !path13.isAbsolute(rel);
  };
  if (inside(gameDir()) || inside(pkg.dir) || inside(pkg.dataDir)) return say("The Library cannot be inside the game's folder or EDGEbuilder's own folders: deploys and reloads would touch it. Pick another folder.", "warn");
  try {
    writeLibraryRoot(root);
  } catch (err) {
    return say(`The Library folder could not be made: ${err.message}`, "error");
  }
  libraryRoot = path13.resolve(root);
  scanLibrary();
  say(`The Library is ${libraryRoot}. Every EDGE tool uses this folder.`, "ok");
}
function newFolder(folder, name) {
  if (!libraryRoot) return say("Set the Library folder in Settings first.", "warn");
  const root = libraryRoot;
  const dir = attempt(() => path13.join(folderIn(root, folder), cleanFolderName(name)));
  if (!dir) return;
  fs11.mkdirSync(dir, { recursive: true });
  scanLibrary();
  say(`Made the folder ${whereText(path13.join(dir, "x"))}.`, "ok");
}
function listScenes() {
  scanLibrary();
  publish();
  return state.library.shelves.flatMap(
    (sh) => sh.scenes.filter((s) => !s.error).map((s) => ({
      name: s.name,
      ...sameFile(s.file, scene.file) && scene.id ? { id: scene.id } : s.id ? { id: s.id } : {},
      file: s.file,
      place: s.place,
      folder: s.folder,
      objects: sameFile(s.file, scene.file) ? scene.objects.length : s.objects,
      changed: new Date(s.changed).toISOString(),
      open: sameFile(s.file, scene.file),
      on: [...onScenes.keys()].some((f) => sameFile(f, s.file))
    }))
  );
}
function serviceScene(which) {
  if (!which && !scene.file) throw new Error("No scene is open: name one, as scenes() gives them");
  if (!which || sameFile(which, scene.file) || which.toLowerCase() === scene.name.toLowerCase() || which === scene.id) return { data: scene.data(), file: scene.file };
  const all = listScenes();
  const found = all.find((s) => path13.isAbsolute(which) && sameFile(s.file, which)) ?? all.find((s) => s.id === which) ?? all.find((s) => s.name.toLowerCase() === which.toLowerCase());
  if (!found) throw new Error(`No scene "${which}": scenes() lists them`);
  return { data: readSceneFile(found.file), file: found.file };
}
function servicePaths(which) {
  const { data, file } = serviceScene(which);
  return {
    scene: data.name,
    file,
    paths: data.objects.filter((o) => o.kind === "path").map((o) => {
      const world3 = pathInWorld(readPath(o.path) ?? { points: [] }, o.transform);
      return {
        id: o.id,
        name: o.name ?? o.id,
        closed: !!world3.closed,
        length: Math.round(pathLength(world3) * 1e3) / 1e3,
        points: world3.points.map((p) => ({ position: p.position, join: p.join ?? "smooth", ...p.facing ? { facing: p.facing } : {} }))
      };
    })
  };
}
function servicePathSample(a) {
  const { data } = serviceScene(a.scene || void 0);
  const o = data.objects.find((x) => x.id === a.id && x.kind === "path");
  if (!o) throw new Error(`No path "${a.id}" in ${data.name}: paths() lists them`);
  const world3 = pathInWorld(readPath(o.path) ?? { points: [] }, o.transform);
  const step2 = Math.max(0.05, Number(a.step) || 0.5);
  const samples = resample(world3, step2);
  return { id: o.id, length: samples.length ? samples[samples.length - 1].along : 0, step: step2, samples };
}
function sceneRefs(which) {
  const { data, file } = serviceScene(which);
  return {
    scene: data.name,
    file,
    refs: data.objects.map((o) => ({
      id: o.id,
      ref: refOf(data.name, o),
      kind: o.kind,
      ...o.resource ? { resource: o.resource } : {},
      ...o.record ? { record: o.record } : {},
      ...o.appearance ? { appearance: o.appearance } : {},
      ...o.group ? { group: o.group } : {},
      position: o.transform.position,
      rotation: o.transform.rotation
    }))
  };
}
var changedTimer;
scene.onSave = () => {
  bakeSoon();
  if (typeof service?.emit !== "function") return;
  clearTimeout(changedTimer);
  changedTimer = setTimeout(() => service.emit("scene-changed", { name: scene.name, id: scene.file ? scene.id ?? "" : "", file: scene.file, objects: scene.objects.length }), 500);
};
function saveSettings(next) {
  settings = { ...settings, ...next };
  for (const k of Object.keys(settings)) if (settings[k] === void 0 || settings[k] === "") delete settings[k];
  fs11.mkdirSync(pkg.dataDir, { recursive: true });
  fs11.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
}
channel.on((m) => {
  void (async () => {
    switch (m.type) {
      case "hello":
        publish();
        break;
      case "search":
        state.query = { text: m.text, kind: m.kind, from: m.from ?? state.query.from };
        runSearch();
        break;
      case "look":
        state.looked = { path: m.path };
        if (isRecord(m.path)) {
          state.looked = { path: m.path, info: await lookAtPerson(m.path).catch((err) => ({ appearances: [], bounds: PersonBounds, error: err.message })) };
          publish();
          break;
        }
        if (!bridge?.running) state.looked.info = (sourceOf(m.path) ? void 0 : index.info[m.path]) ?? { appearances: [], error: "Size and appearances need REDbridge; it can still be dropped." };
        publish();
        if (bridge?.running) {
          try {
            state.looked = { path: m.path, info: await assetInfo(bridge, m.path) };
          } catch (err) {
            state.looked = { path: m.path, info: { appearances: [], error: err.message } };
          }
          publish();
        }
        break;
      case "drop":
        await inTurn("Drop", () => drop(m.path, m.appearance, m.at, m.like));
        break;
      case "drop.probe":
        probeNext = { seq: m.seq, origin: m.origin, dir: m.dir };
        await runProbes();
        break;
      case "preview.ask":
        {
          const asked = m.paths.filter((p) => kindOf(p)).map((p) => ({ path: p, glb: !!m.glb }));
          previewQueue = m.glb ? [...asked, ...previewQueue.filter((q) => !asked.some((a) => a.path === q.path))] : [...previewQueue.filter((q) => q.glb), ...asked];
        }
        await runPreviews();
        break;
      case "explore": {
        const found = index.explore(m.root, m.dir, m.text ?? "");
        channel.post({ type: "explore", seq: m.seq, root: m.root, dir: m.dir, text: m.text ?? "", roots: index.exploreRoots(), ...found });
        break;
      }
      case "tools.scan":
        scanTools();
        publish();
        break;
      case "tools.log": {
        const t = state.tools.find((x) => x.id === m.id);
        const line = `Tool "${t?.label ?? m.id}": ${m.text}`;
        if (m.tone === "error") console.error(line);
        else if (m.tone === "warn") console.warn(line);
        else console.log(line);
        break;
      }
      case "files": {
        const places = filePlaces(state.library.modelPlaces.map((p) => ({ label: p.label, dir: p.dir })));
        const dir = m.dir || places[0]?.dir || os2.homedir();
        channel.post({ type: "files", seq: m.seq, places, ...listFolder(dir) });
        break;
      }
      case "preview.save":
        savePreview(m.key, m.png);
        break;
      case "select":
        await inTurn("Select", () => select(m.ids));
        break;
      case "world.pick":
        try {
          await worldPick(m.origin, m.dir, !!m.free);
        } finally {
          state.worldObjects.picks = (state.worldObjects.picks ?? 0) + 1;
          publish();
        }
        break;
      case "world.hoverRay":
        hoverNext = m.ray ? { origin: m.ray.origin, dir: m.ray.dir, free: !!m.free, outline: m.outline !== false } : null;
        await runHover();
        break;
      case "world.select": {
        const t = state.worldObjects.things.find((x) => x.key === m.key);
        if (t) await pickThing(t);
        break;
      }
      case "world.hover":
        await hoverThing(m.key);
        break;
      case "world.clear":
        await clearPicked();
        publish();
        break;
      case "world.refresh":
        if (!state.worldObjects.registry?.sectors) await startRegistry();
        await lookNear();
        publish();
        break;
      case "world.kinds":
        setKinds(m.kinds);
        await lookNear();
        publish();
        break;
      case "world.remove":
        await inTurn("Remove from world", () => removePicked());
        break;
      case "world.copy":
        chooseCopy(m.copy);
        publish();
        break;
      case "world.part":
        tickPart(m.index, m.on);
        publish();
        break;
      case "world.pin":
        await togglePin(m.at);
        publish();
        break;
      case "project.pick":
        pickProject(m.dir);
        break;
      case "sectors.find":
        await findSectors(m);
        break;
      case "sectors.open":
        await openSector(m.path);
        break;
      case "sectors.close":
        state.sectors.open = void 0;
        sectorItems = [];
        sectorOpenSeq++;
        publish();
        break;
      case "sectors.filter":
        await filterSector(m.text);
        break;
      case "sectors.select":
        await selectSectorEntry(m.entry);
        break;
      case "sectors.hide":
        await hideSectorEntry(m.entry, m.hidden);
        break;
      case "redcode.openSector":
        await openInRedcode(m.sector, m.entry);
        break;
      case "wiki.browser":
        openInBrowser(m.url);
        break;
      case "world.door":
        await inTurn("Door", () => doorAction(m.act));
        break;
      case "world.restore":
        await inTurn("Restore", () => restoreEdit(m.id));
        break;
      case "delete":
        await inTurn("Delete", () => remove(m.ids));
        break;
      case "group":
        await inTurn("Group", () => group(m.ids));
        break;
      case "ungroup":
        await inTurn("Ungroup", () => ungroup2(m.ids));
        break;
      case "rename":
        await inTurn("Rename", () => rename(m.group, m.name));
        break;
      case "duplicate":
        await inTurn("Copy", () => duplicate2(m.ids, m.offset));
        break;
      case "copy":
        await inTurn("Copy", () => copy(m.ids));
        break;
      case "cut":
        await inTurn("Cut", () => cut(m.ids));
        break;
      case "paste":
        await inTurn("Paste", () => paste(m.at));
        break;
      case "stop":
        if (running) stopAsked = true;
        break;
      case "undo":
        await inTurn("Undo", () => travel(past, future, "Undo"));
        break;
      case "scene.open":
        await inTurn("Open scene", () => openScene(m.file));
        break;
      case "scene.new":
        await inTurn("New scene", () => newScene(m.name, m.place, m.folder));
        break;
      case "scene.close":
        await inTurn("Close scene", () => closeScene());
        break;
      case "scene.delete":
        await inTurn("Delete scene", () => deleteScene(m.file));
        break;
      case "scene.saveAs":
        await inTurn("Save as", () => saveAs(m.name, m.place, m.folder));
        break;
      case "scene.rename":
        await inTurn("Rename scene", () => renameScene(m.name));
        break;
      case "scene.save":
        await inTurn("Save", () => saveNow());
        break;
      case "scene.on":
        await inTurn(m.on ? "Show scene" : "Hide scene", () => m.on ? sceneOn(m.file) : sceneOff(m.file));
        break;
      case "scene.peek":
        peek(m.file);
        break;
      case "scene.goTo":
        await inTurn("Go to object", () => goTo(m.id));
        break;
      case "scene.removeFrom":
        await inTurn("Delete", () => removeFromScene(m.file, m.id));
        break;
      case "library.root":
        setLibraryRoot(m.root);
        break;
      case "library.folder":
        newFolder(m.folder, m.name);
        break;
      case "library.refresh":
        await askRedcodeAgain();
        scanLibrary();
        publish();
        break;
      case "bake":
        await inTurn("Bake", () => bakeOpenScene());
        break;
      case "import":
        await inTurn("Import", () => importModel(m));
        break;
      case "bake.refresh":
        await askRedcodeAgain();
        lookAtBakes();
        publish();
        break;
      case "bake.remove":
        await inTurn("Remove bake", () => removeBake2(m.slug));
        break;
      case "lbake.new":
        await inTurn("Bake into the Library", () => newLibraryBake(m.file, m.name, m.folder));
        break;
      case "lbake.add":
        await inTurn("Bake into the Library", () => editLibraryBake(m.dir, "add", m.file));
        break;
      case "lbake.drop":
        await inTurn("Take a scene out of a bake", () => editLibraryBake(m.dir, "drop", m.slug));
        break;
      case "lbake.rebake":
        await inTurn("Bake again", () => editLibraryBake(m.dir, "rebake"));
        break;
      case "lbake.include":
        await inTurn("Include in project", () => includeLibraryBake(m.dir));
        break;
      case "lbake.delete":
        await inTurn("Delete bake", () => deleteLibraryBake(m.dir));
        break;
      case "redo":
        await inTurn("Redo", () => travel(future, past, "Redo"));
        break;
      case "rebuild":
        await inTurn("Rebuild previews", () => rebuild());
        break;
      case "clear":
        await inTurn("Clear scene", () => clear());
        break;
      case "index.build":
        await buildIndex();
        await readNpcs(true);
        break;
      case "bridge.restart":
        await startBridge();
        break;
      case "builder.start":
        await queued(() => builderStart(m.pose));
        break;
      case "builder.stop":
        await queued(() => builderStop());
        break;
      case "window.close":
        try {
          await queued(async () => {
            if (builderOn || soloOn || readBuilderRecord()) await builderStop();
          });
        } finally {
          channel.post({ type: "closing" });
        }
        break;
      case "transform":
        await inTurn("Move", () => setTransforms(m.items, m.merge));
        break;
      case "path.new":
        await inTurn("New path", () => newPath(m.at));
        break;
      case "path":
        await inTurn("Path", () => changePath(m.id, m.change));
        break;
      case "floor":
        await inTurn("Drop to floor", () => dropToFloor(m.ids));
        break;
      case "bringV":
        await inTurn("Bring V", () => bringV());
        break;
      case "solid":
        await inTurn("Solid", () => setSolid(m.ids, m.on));
        break;
      case "seenFrom":
        await inTurn("Seen from", () => setSeenFrom(m.ids, m.metres));
        break;
      case "log":
        console.log(m.text);
        break;
      case "settings":
        {
          const bridgeChanged = "bridgePath" in m && m.bridgePath !== settings.bridgePath || "gameDir" in m && m.gameDir !== settings.gameDir;
          const next = {};
          for (const k of ["bridgePath", "gameDir", "hideHud", "editorCamera"]) if (k in m) next[k] = m[k];
          saveSettings(next);
          say(bridgeChanged ? "Settings saved; restarting REDbridge." : "Settings saved.", "info");
          if ("hideHud" in m || "editorCamera" in m) await queued(() => builderSwitches());
          if (bridgeChanged) await startBridge();
        }
        break;
    }
  })().catch((err) => say(`${m.type}: ${err.message}`, "error"));
});
var inGameNow = /* @__PURE__ */ new Map();
var BakedOff = (name, xl) => `${name} is baked and in the game (${xl}), so its previews stay off and nothing stands twice. Rebuild previews on the Scene tab brings them back to edit it.`;
function bakeProject() {
  return project ? { name: project.name, dir: project.dir, archive: project.archive, raw: project.raw, resources: project.resources } : null;
}
var needsOf = () => sceneNeeds(scene.objects.map((o) => o.resource), index.extra);
function setSolid(ids, on) {
  const meshes = ids.map((id) => scene.get(id)).filter((o) => o?.kind === "mesh");
  const none = new Set(state.noCollision);
  const change = meshes.filter((o) => on ? !o.solid && !none.has(collisionKey(o.resource)) : o.solid);
  if (!change.length) return publish();
  step();
  for (const o of change) {
    if (on) o.solid = true;
    else delete o.solid;
  }
  scene.save();
  lookAtBakes();
  say(`${change.length === 1 ? change[0].id : `${change.length} meshes`}: ${on ? "solid" : "not solid"} once baked.`, "ok");
}
function setSeenFrom(ids, metres) {
  const next = streamingFor(metres);
  const objects = ids.map((id) => scene.get(id)).filter((o) => !!o && o.kind !== "npc");
  const change = objects.filter((o) => JSON.stringify(o.streaming ?? null) !== JSON.stringify(next ?? null));
  if (!change.length) return publish();
  step();
  for (const o of change) {
    if (next) o.streaming = { ...next };
    else delete o.streaming;
  }
  scene.save();
  lookAtBakes();
  const what = change.length === 1 ? change[0].id : `${change.length} objects`;
  say(next ? `${what}: seen from ${next.primary} m once baked.` : `${what}: seen from a distance by size once baked.`, "ok");
}
var collisionAsked = "";
var collisionBusy = false;
async function lookAtCollision() {
  const b = bridge;
  if (!b?.running || state.bridge.status !== "ready" || collisionBusy) return;
  const paths = [...new Set(scene.objects.filter((o) => o.kind === "mesh" && o.resource).map((o) => o.resource))];
  const asked = paths.map(collisionKey).sort().join("|");
  if (asked === collisionAsked) return;
  collisionBusy = true;
  try {
    const none = [];
    for (const p of paths) {
      const info = await assetInfo(b, p).catch(() => void 0);
      if (info?.hasCollision === false) none.push(collisionKey(p));
    }
    collisionAsked = asked;
    state.noCollision = none;
    lookAtBakes();
    publish();
  } finally {
    collisionBusy = false;
  }
}
function lookAtBakes() {
  const target = bakeProject();
  const slug = slugOf(scene.name);
  const list2 = bakesIn(target);
  const current = scene.file ? list2.find((b) => b.slug === slug) : void 0;
  inGameNow = deployedBakes(gameDir());
  lookAtLibraryBakes();
  for (const r of list2) {
    const lib = r.library && state.library.bakes.find((b) => b.id === r.library.id);
    if (lib && r.library && lib.version > r.library.version) r.library = { ...r.library, latest: lib.version, dir: lib.dir };
  }
  const fromElsewhere = current?.file && !sameFile(current.file, scene.file) ? current : void 0;
  state.bake = {
    ...state.bake,
    project: target ? { name: target.name, dir: target.dir } : null,
    checks: checkBake({
      file: scene.file,
      name: scene.name,
      objects: scene.objects,
      project: target,
      bridgeReady: !!bridge?.running && state.bridge.status === "ready",
      redcodeMissing: redcodeFailed,
      needs: needsOf(),
      sameNameFrom: fromElsewhere ? whereText(fromElsewhere.file) : void 0,
      noCollision: new Set(state.noCollision),
      bridgeVersion: state.bridge.version,
      worldEdits: scene.worldEdits,
      replacedSectors: target ? replacedSectors(target, scene.worldEdits) : []
    }),
    current,
    stale: !!current?.hash && !fromElsewhere && current.hash !== bakeHash(scene.objects, scene.worldEdits),
    inGame: scene.file ? inGameNow.get(slug) : void 0,
    list: list2
  };
}
var bakeSoon = debounced(() => {
  lookAtBakes();
  publish();
  void lookAtCollision();
});
async function noCollisionFor(b, objects) {
  const none = /* @__PURE__ */ new Set();
  for (const p of new Set(objects.filter((o) => o.kind === "mesh" && o.solid && o.resource).map((o) => o.resource))) {
    const info = await assetInfo(b, p).catch(() => void 0);
    if (info?.hasCollision === false) none.add(collisionKey(p));
  }
  return none;
}
function sceneToBake(file) {
  if (scene.file && sameFile(file, scene.file)) return { name: scene.name, id: scene.id, game: scene.game, groups: scene.groups, objects: scene.objects, worldEdits: scene.worldEdits };
  const d = readSceneFile(file);
  return { name: d.name, id: typeof d.id === "string" && d.id ? d.id : void 0, game: d.game, groups: d.groups ?? [], objects: d.objects, worldEdits: readableEdits(d.worldEdits) };
}
function bakeSceneFile(root, s) {
  const at = fromLibraryPath(root, s.path);
  if (fs11.existsSync(at)) return at;
  if (!s.id) return void 0;
  return state.library.shelves.filter((sh) => sh.place === "library").flatMap((sh) => sh.scenes).find((x) => x.id === s.id && fs11.existsSync(x.file))?.file;
}
async function bakeSceneInto(target, file, root) {
  const src = sceneToBake(file);
  const b = bridge;
  const { scene: input } = bakeInput(src.name, src.game, src.groups, solidForBake(src.objects, await noCollisionFor(b, src.objects)));
  const byPath = new Map(index.extra.map((e) => [e.path.toLowerCase(), e]));
  for (const o of input.objects) {
    if (o.bounds || !o.resource) continue;
    const entry = byPath.get(o.resource.replace(/\//g, "\\").toLowerCase());
    if (!entry?.source) continue;
    const info = await sources.lookAt(b, entry);
    if (info.bounds) o.bounds = info.bounds;
  }
  const lost = await placeEditsForBake(src.worldEdits);
  const { removals } = bakeRemovals(src.worldEdits.filter((e) => !lost.includes(e)));
  for (const e of lost) console.log(`Bake ${src.name}: ${e.id} is left out: ${LostText}`);
  if (lost.length && !removals.length && !input.objects.length) throw new Error(`${lost.length === 1 ? "its removal was" : `none of its ${lost.length} removals was`} found after a game update, so there is nothing to bake (the Scene tab marks ${lost.length === 1 ? "it" : "them"})`);
  let built;
  try {
    built = await b.sectorBuild({ project: target.dir, scene: input, ...root ? { root } : {}, ...removals.length ? { removals } : {} });
  } catch (err) {
    const signature = /param|argument|signature|method/i.test(err.message);
    if (removals.length && signature) throw new Error("baking removals needs REDbridge 0.16.0 or later: update it in EDGEdeck (Get REDbridge) or REDnode's Mod Manager");
    if (!root || !signature) throw err;
    built = await b.sectorBuild({ project: target.dir, scene: input });
  }
  if (!built.xl) throw new Error(`nothing was written${built.refused?.length ? `: ${built.refused.map((r) => r.why).join("; ")}` : ""}`);
  const xl = built.blockPath ? settleXl(built.xl, built.name, built.blockPath) : built.xl;
  for (const r of built.refused ?? []) console.log(`Bake ${src.name}: a removal was not written (${r.sector} entry ${r.index}): ${r.why}`);
  const record = {
    slug: built.name,
    name: src.name,
    file,
    hash: bakeHash(src.objects, src.worldEdits),
    objects: built.nodes,
    ...built.removed?.length ? { removals: built.removed.filter((r) => !r.proxyOf).length, standIns: built.removed.filter((r) => r.proxyOf).length } : {},
    date: (/* @__PURE__ */ new Date()).toISOString(),
    bridge: state.bridge.version,
    box: built.streamingBox ?? void 0,
    needs: sceneNeeds(src.objects.map((o) => o.resource), index.extra)
  };
  writeRecord(target, record);
  const removedText = built.removed?.length ? `, ${built.removed.filter((r) => !r.proxyOf).length} removals with ${built.removed.filter((r) => r.proxyOf).length} stand-ins` : "";
  console.log(`Baked ${src.name}: ${built.nodes} objects${removedText} into ${target.dir} (${built.sector ?? built.xl})${built.warnings.length ? `; ${built.warnings.length} warnings: ${built.warnings.join(" | ")}` : ""}`);
  return { built, xl, record, lost };
}
async function bakeOpenScene() {
  await lookAtCollision();
  lookAtBakes();
  const stop = state.bake.checks.find((c) => c.tone === "error");
  if (stop) {
    publish();
    return say(stop.text, "warn");
  }
  const target = bakeProject();
  let done;
  try {
    done = await bakeSceneInto(target, scene.file, target.archive);
  } catch (err) {
    console.log(`Bake ${scene.name}: ${err.message}`);
    state.bake.last = void 0;
    lookAtBakes();
    return say(`The bake did not go through: ${err.message}`, "error");
  }
  forgetInNote(target.dir, done.built.name);
  const refused = done.built.refused ?? [];
  state.bake.last = {
    slug: done.built.name,
    files: [done.built.sector, done.built.block, done.xl].filter((f) => !!f).map((f) => path13.relative(target.dir, f)),
    warnings: [
      ...done.built.warnings,
      ...refused.map((r) => `A removal was not written (${path13.win32.basename(r.sector)} entry ${r.index}): ${r.why}`),
      ...done.lost.map((e) => `${e.label} was left out: ${LostText}`)
    ]
  };
  lookAtBakes();
  const n = done.built.nodes;
  const gone2 = (done.built.removed ?? []).filter((r) => !r.proxyOf).length;
  const standIns = (done.built.removed ?? []).filter((r) => r.proxyOf).length;
  const notWritten = refused.length + done.lost.length;
  const what = [n ? `${n} object${n === 1 ? "" : "s"}` : "", gone2 ? `${gone2} removal${gone2 === 1 ? "" : "s"} of the game's own objects${standIns ? ` (and ${standIns} stand-in${standIns === 1 ? "" : "s"})` : ""}` : ""].filter(Boolean).join(" and ");
  say(`Baked ${scene.name}: ${what || "nothing"} into ${target.name}.${notWritten ? ` ${notWritten} removal${notWritten === 1 ? " was" : "s were"} not written (the Bake tab says why).` : ""} Pack and install the project, and start the game again.`, notWritten ? "warn" : "ok");
}
async function removeBake2(slug) {
  const target = bakeProject();
  if (!target) return say("No REDcode project is open.", "warn");
  try {
    removeBake(target, slug);
    forgetInNote(target.dir, slug);
  } catch (err) {
    return say(`${slug} could not be removed: ${err.message}`, "error");
  }
  if (state.bake.last?.slug === slug) state.bake.last = void 0;
  lookAtBakes();
  const stillIn = inGameNow.get(slug);
  say(`Took the bake ${slug} out of ${target.name}. Its scene is untouched.${stillIn ? ` It stays in the game (${stillIn}) until you pack and install the project again.` : ""}`, "ok");
}
var libraryBakeDirs = [];
var sceneHashes = /* @__PURE__ */ new Map();
function sceneNow(file) {
  if (scene.file && sameFile(file, scene.file)) return { name: scene.name, hash: bakeHash(scene.objects, scene.worldEdits) };
  let st;
  try {
    st = fs11.statSync(file);
  } catch {
    return void 0;
  }
  const known = sceneHashes.get(file);
  if (known && known.size === st.size && known.mtime === st.mtimeMs) return known;
  try {
    const d = readSceneFile(file);
    const now = { size: st.size, mtime: st.mtimeMs, name: d.name, hash: bakeHash(d.objects, readableEdits(d.worldEdits)) };
    sceneHashes.set(file, now);
    return now;
  } catch {
    return void 0;
  }
}
function lookAtLibraryBakes() {
  const root = libraryRoot ?? "";
  const versions = /* @__PURE__ */ new Map();
  if (project) for (const v2 of libraryBakesIn(project.dir).values()) versions.set(v2.id, v2.version);
  const out = [];
  for (const { dir, folder } of libraryBakeDirs) {
    let meta;
    try {
      meta = readBakeMeta(dir);
    } catch (err) {
      out.push({ dir, folder, name: path13.basename(dir), id: "", version: 0, scenes: [], inGame: false, collides: [], error: err.message });
      continue;
    }
    const scenes = meta.scenes.map((s) => {
      const file = bakeSceneFile(root, s) ?? fromLibraryPath(root, s.path);
      const now = sceneNow(file);
      return { name: s.name, slug: s.slug, file, ...now ? {} : { missing: true }, ...now && s.hash && now.hash !== s.hash ? { stale: true } : {} };
    });
    out.push({
      dir,
      folder,
      name: meta.name,
      id: meta.id,
      version: meta.version,
      date: meta.date,
      bridge: meta.bridge,
      scenes,
      inGame: scenes.some((s) => inGameNow.has(s.slug)),
      collides: [],
      ...versions.has(meta.id) ? { inProject: versions.get(meta.id) ?? 0 } : {}
    });
  }
  for (const a of out) a.collides = out.filter((b) => b !== a && b.scenes.some((s) => a.scenes.some((t) => t.slug === s.slug || sameFile(t.file, s.file)))).map((b) => b.name);
  state.library.bakes = out;
}
function libraryBakeDir(dir) {
  if (!libraryRoot) throw new Error("Set the Library folder first (Library tab or Settings).");
  const rel = path13.relative(path13.resolve(libraryRoot), path13.resolve(dir));
  if (rel.startsWith("..") || path13.isAbsolute(rel) || !dir.toLowerCase().endsWith(BakeFolderEnding)) throw new Error("That is not a bake in the Library.");
  return path13.resolve(dir);
}
async function changeLibraryBake(dir, meta, files, drop2 = []) {
  const root = libraryRoot;
  const target = bakeFolderProject(dir);
  if (files.length && (!bridge?.running || state.bridge.status !== "ready")) throw new Error("REDbridge is not ready, and it writes the bake. The pills at the top say why.");
  const plan = files.map((file) => ({ file, src: sceneToBake(file) }));
  for (const { file, src } of plan) {
    const slug = slugOf(src.name);
    const other = meta.scenes.find((s) => s.slug === slug && !(src.id && s.id === src.id) && !sameFile(fromLibraryPath(root, s.path), file)) ?? plan.find((p) => p.file !== file && slugOf(p.src.name) === slug);
    if (other) throw new Error(`Two scenes called ${src.name} can't be in one bake: a bake's files go by the scene's name. Rename one first.`);
    const stop = checkBake({ file, name: src.name, objects: src.objects, project: target, bridgeReady: true, needs: [], bridgeVersion: state.bridge.version, worldEdits: src.worldEdits }).find((c) => c.tone === "error");
    if (stop) throw new Error(`${src.name}: ${stop.text}`);
  }
  const warnings = [];
  const isNew = !fs11.existsSync(dir);
  fs11.mkdirSync(dir, { recursive: true });
  for (const { file, src } of plan) {
    let done;
    try {
      done = await bakeSceneInto(target, file, project?.archive);
    } catch (err) {
      if (isNew) fs11.rmSync(dir, { recursive: true, force: true });
      throw err;
    }
    const { record, built } = done;
    warnings.push(...built.warnings);
    const at = libraryPath(root, file);
    for (const s of meta.scenes) if (src.id && s.id === src.id && s.slug !== record.slug) removeBake(target, s.slug);
    meta.scenes = [
      ...meta.scenes.filter((s) => s.path !== at && s.slug !== record.slug && !(src.id && s.id === src.id)),
      { name: record.name, slug: record.slug, path: at, hash: record.hash, ...src.id ? { id: src.id } : {} }
    ];
  }
  for (const slug of drop2) {
    removeBake(target, slug);
    meta.scenes = meta.scenes.filter((s) => s.slug !== slug);
  }
  meta.version += 1;
  meta.date = (/* @__PURE__ */ new Date()).toISOString();
  meta.bridge = state.bridge.version;
  writeBakeMeta(dir, meta);
  scanLibrary();
  lookAtBakes();
  return warnings;
}
var warned = (w) => w.length ? ` REDbridge says: ${w.slice(0, 3).join(" ")}${w.length > 3 ? ` (and ${w.length - 3} more)` : ""}` : "";
async function newLibraryBake(file, name, folder) {
  try {
    if (!libraryRoot) throw new Error("Set the Library folder first (Library tab or Settings).");
    const src = sceneToBake(file);
    const bakeName = name.trim() || src.name;
    const dir = freeBakeDir(folderIn(libraryRoot, folder), bakeName);
    const meta = { format: 1, id: newBakeId(), name: bakeName, version: 0, scenes: [] };
    const w = await changeLibraryBake(dir, meta, [file]);
    say(`Baked ${src.name} into the Library as ${bakeName} (${libraryPath(libraryRoot, dir)}). Include it in a REDcode project to put it in the game.${warned(w)}`, "ok");
  } catch (err) {
    say(`The bake did not go through: ${err.message}`, "error");
  }
}
async function editLibraryBake(dir, what, arg) {
  try {
    dir = libraryBakeDir(dir);
    const meta = readBakeMeta(dir);
    const root = libraryRoot;
    if (what === "add") {
      const w2 = await changeLibraryBake(dir, meta, [arg]);
      return say(`${sceneToBake(arg).name} is baked into ${meta.name} (version ${meta.version}).${meta.version > 1 ? " Projects that include it can update it on their Bake tab." : ""}${warned(w2)}`, "ok");
    }
    if (what === "drop") {
      const gone2 = meta.scenes.find((s) => s.slug === arg);
      if (!gone2) return say(`${meta.name} has no scene ${arg}.`, "warn");
      await changeLibraryBake(dir, meta, [], [arg]);
      return say(`${gone2.name} is out of ${meta.name} (version ${meta.version}); the scene itself stays.${meta.scenes.length ? "" : " The bake is empty now: add a scene or delete it."}`, "ok");
    }
    const here = meta.scenes.map((s) => bakeSceneFile(root, s)).filter((f) => !!f);
    const missing = meta.scenes.filter((s) => !bakeSceneFile(root, s)).map((s) => s.name);
    if (!here.length) return say(`None of ${meta.name}'s scenes is where it was: ${missing.join(", ")}.`, "warn");
    const w = await changeLibraryBake(dir, meta, here);
    say(`Baked ${meta.name} again (version ${meta.version}).${missing.length ? ` Not found, so kept as baked before: ${missing.join(", ")}.` : ""}${warned(w)}`, missing.length ? "warn" : "ok");
  } catch (err) {
    lookAtBakes();
    say(`${what === "drop" ? "The scene could not be taken out" : "The bake did not go through"}: ${err.message}`, "error");
  }
}
async function includeLibraryBake(dir) {
  try {
    dir = libraryBakeDir(dir);
    const target = bakeProject();
    if (!target) throw new Error("No REDcode project is open. Open one in REDcode (VS Code), and include the bake there.");
    const meta = readBakeMeta(dir);
    if (!meta.scenes.length) throw new Error(`${meta.name} is empty: add a scene to it first.`);
    const clashes = includeClashes(target, meta);
    if (clashes.length) throw new Error(`${target.name} already has a bake of ${clashes.join(", ")} that is not from ${meta.name}. Take it out on the Bake tab first, or the two would overwrite each other.`);
    const before = libraryBakesIn(target.dir);
    const had = [...before.values()].find((v2) => v2.id === meta.id)?.version;
    includeBake(dir, meta, target, libraryRoot);
    lookAtBakes();
    const scenes = `${meta.scenes.length} scene${meta.scenes.length === 1 ? "" : "s"}`;
    const what = had === void 0 ? `Included ${meta.name} (version ${meta.version}, ${scenes}) in ${target.name}.` : had === meta.version ? `Copied ${meta.name} (version ${meta.version}) into ${target.name} again.` : `Updated ${meta.name} in ${target.name} from version ${had} to ${meta.version} (${scenes}).`;
    say(`${what} Pack and install the project, and start the game again.`, "ok");
  } catch (err) {
    say(`The bake was not included: ${err.message}`, "error");
  }
}
function deleteLibraryBake(dir) {
  try {
    dir = libraryBakeDir(dir);
    const name = (() => {
      try {
        return readBakeMeta(dir).name;
      } catch {
        return path13.basename(dir);
      }
    })();
    fs11.rmSync(dir, { recursive: true, force: true });
    scanLibrary();
    lookAtBakes();
    say(`Deleted the bake ${name} from the Library. Its scenes stay, and projects that included it keep their copies.`, "ok");
  } catch (err) {
    say(`The bake could not be deleted: ${err.message}`, "error");
  }
}
function scanModelPlaces() {
  const raw = project?.raw && fs11.existsSync(project.raw) ? project.raw : void 0;
  const desk = deskDir();
  state.library.models = [...scanModels("library", libraryRoot), ...scanModels("raw", raw), ...scanModels("desk", desk)];
  state.library.modelPlaces = [
    ...libraryRoot ? [{ place: "library", label: "Library", dir: libraryRoot }] : [],
    ...raw && project ? [{ place: "raw", label: `${project.name}: source\\raw`, dir: raw }] : [],
    { place: "desk", label: "EDGEfab's Desk", dir: desk }
  ];
}
async function importModel(m) {
  const checked = checkModelPath(m.file);
  if (!checked.ok) return say(checked.why, "warn");
  if (!project) return say("Import puts the model into the open REDcode project, and none is open. Open or make one in REDcode (VS Code); Refresh on the Bake tab asks again.", "warn");
  const b = bridge;
  if (!b?.running || state.bridge.status !== "ready") return say("REDbridge is not ready, and Import needs it. The pills at the top say why.", "warn");
  let fab;
  try {
    fab = loadFab(pkg.dir);
  } catch (err) {
    return say(`Import is not available: ${err.message}`, "error");
  }
  const target = project;
  const version = `EDGEbuilder ${"0.14.4"}`;
  const call = (method, params) => stopAsked ? Promise.reject(new Error(ImportStopped)) : b.call(method, params);
  const began = Date.now();
  const step2 = (text2) => {
    console.log(`Import: ${text2}`);
    if (!running) return;
    running.what = `Import: ${text2}`;
    delete running.done;
    delete running.total;
    showBusy();
  };
  const stopped = (after) => say(`Import stopped after ${after}.`, "info");
  try {
    let item = checked.file;
    let prepared;
    if (checked.kind === "glb") {
      step2(`preparing ${path13.basename(checked.file)} (size, facing, levels of detail, textures)`);
      const made = await fab.makeModel({ from: "file", file: checked.file, ...m.name ? { name: m.name } : {} }, { version });
      item = made.folder;
      prepared = made.prepared;
    } else prepared = fab.readItem(item).prepared;
    if (stopAsked) return stopped("preparing: the model waits on EDGEfab's Desk");
    if (m.height && m.height > 0) {
      step2(`setting its height to ${m.height} m`);
      prepared = await fab.setSize(item, m.height, { version });
    }
    const folders = fab.projectFolders(target.dir);
    if (!folders) throw new Error(`${target.dir} is not a project EDGEfab's core can read.`);
    let textures = 0;
    step2("adding the mesh to the project");
    const added = await fab.addToProject({
      item,
      project: folders,
      call,
      collision: m.collision,
      ...m.name ? { name: m.name } : {},
      log: (line) => {
        if (isTextureLine(line)) step2(`making textures: ${++textures} done (a large one takes about 10 s)`);
        else if (/making the materials/i.test(line)) step2("making the materials and their textures (the long part)");
      }
    });
    if (stopAsked) return stopped("adding it to the project: pack and swap it from REDcode, or Import again");
    step2("packing the project");
    const packed = await b.call("project.pack", { dir: folders.archive, outDir: path13.join(target.dir, "packed", "archive", "pc", "mod"), modName: target.modName || target.name });
    scanProject();
    step2("swapping it into the game");
    const why = await swapIn(packed.archive);
    const key = assetKey(added.entity);
    if (why) unswapped.set(key, packed.archive);
    else unswapped.delete(key);
    const tone = why ? "warn" : "ok";
    const swap = why ? ` It is not in the game yet: ${why}. Then press Drop: it tries the swap again.` : " It is in the game now.";
    state.imported = { path: added.entity, at: Date.now() };
    scanModelPlaces();
    const guess = prepared.sizeUnknown && !m.height ? ` Its file has no real size, so its height of ${prepared.size.height.toFixed(2)} m is a guess: type Height and Import again.` : "";
    const secs = Math.round((Date.now() - began) / 1e3);
    say(`Imported ${path13.basename(added.entity, ".ent")} into ${target.name} in ${secs} s${added.replaced ? ", replacing the earlier one" : ""}${textures ? ` (${textures} textures)` : ""}.${swap}${guess} It is picked on the Assets tab.`, guess ? "warn" : tone);
  } catch (err) {
    if (stopAsked) {
      return say("Import stopped while it added the model to the project, so the project holds part of it. Import it again to finish it, or delete its folder under the project's source\\archive.", "info");
    }
    say(`Import failed: ${err.message}`, "error");
  }
}
var ImportStopped = "Stopped.";
var unswapped = /* @__PURE__ */ new Map();
var assetKey = (p) => p.replace(/\//g, "\\").toLowerCase();
async function swapIn(archive) {
  if (state.world !== "ready" || !(await game.state()).world) return "the world is not loaded; load a save";
  try {
    const r = await archives.reload([archive]);
    recordCache.clear();
    return r.failed.length ? `the game did not take the archive (${r.failed.map((f) => f.why).join("; ")})` : void 0;
  } catch (err) {
    const message = err.message;
    if (/allow|permission/i.test(message)) return "EDGEbuilder may not swap archives yet. Allow Archives in REDnode's Mod Manager (EDGEbuilder, Permissions)";
    return message;
  }
}
var linked;
var overlayMode;
game.onState((s) => {
  if (s.overlay && s.overlay !== overlayMode) {
    overlayMode = s.overlay;
    void queued(() => s.overlay === "interactive" ? resumeBuilder() : pauseBuilder());
  }
  if (s.world && backWhenIn) {
    backWhenIn = false;
    previewsBackSoon();
  }
  if (s.connected === linked) return;
  linked = s.connected;
  if (!s.connected) {
    scene.forgetPreviews();
    state.selected = [];
  } else void startRegistry();
  void checkWorld();
});
game.on("PlayerPuppet.OnGameAttached", () => {
  stopTierWatch();
  builderOn = false;
  if (editorCam || readBuilderRecord()) {
    editorCam = void 0;
    state.camera = void 0;
    try {
      fs11.rmSync(builderFile, { force: true });
    } catch {
    }
  }
  attachedAt = Date.now();
  gone.clear();
  void setSolo(false);
  scene.forgetPreviews();
  state.selected = [];
  liveThings.clear();
  hovered = void 0;
  state.worldObjects.things = [];
  state.worldObjects.picked = void 0;
  void syncOutlines();
  publish();
  void checkWorld().then(() => {
    setTimeout(
      () => void startRegistry().then(() => applyEdits()).then(() => lookNear()).then(() => publish()),
      PreviewsBackDelay
    );
    void inTurn("Show scenes that are on", () => reloadOn());
    previewsBackSoon();
  });
});
var attachedAt = 0;
var LoadSettles = 9e4;
var gone = /* @__PURE__ */ new Map();
world2.on("Entity/Detach", (e) => {
  const o = scene.objects.find((x) => x.entityId === e.entityId);
  if (o) {
    if (e.entityId) gone.set(e.entityId, { id: o.id, selected: state.selected.includes(o.id) });
    delete o.entityId;
    state.selected = state.selected.filter((id) => id !== o.id);
    publish();
    if (Date.now() - attachedAt < LoadSettles) {
      console.log(`${o.id} left the world while the save was loading: it comes back in a moment`);
      previewsBackSoon();
    }
  }
});
if (typeof world2.onRespawn === "function") {
  world2.onRespawn((before, after) => {
    const was = gone.get(before.hash);
    gone.delete(before.hash);
    const o = scene.get(was?.id) ?? scene.objects.find((x) => x.entityId === before.hash);
    if (!o) return;
    o.entityId = after.hash;
    console.log(`${o.id} spawned again after an archive swap (${after.hash})`);
    void movePreview(o, o.transform.position, o.transform.rotation).catch((err) => console.log(`${o.id} not moved back after the swap: ${err.message}`)).then(() => was?.selected ? select([...state.selected, o.id]) : publish());
  });
}
if (typeof ui?.onSolo === "function") {
  ui.onSolo((on) => {
    soloOn = on;
    if (!on && builderOn) {
      console.log("Solo mode ended from the launcher; Edit stays on");
    }
  });
}
console.log(`EDGEbuilder ${"0.14.4"} starting; data folder ${pkg.dataDir}; ${scene.file ? `scene ${scene.name} (${scene.file}), ${scene.objects.length} objects` : "no scene open"}; ${onScenes.size} other scene${onScenes.size === 1 ? "" : "s"} on; Library ${libraryRoot ?? "not set"}`);
if (!fs11.existsSync(scene.file) && !scene.loadError) scene.save();
scanLibrary();
if (lastGone) {
  state.message = { text: `The scene open last time (${lastGone}) is no longer there; opened ${scene.name} instead.`, tone: "warn" };
  console.log(state.message.text);
}
writeSession();
if (scene.loadError) {
  state.message = { text: `The scene file could not be read (${scene.loadError}). ${scene.setAside ? `It was kept as ${path13.basename(scene.setAside)}; ` : ""}starting with an empty scene.`, tone: "warn" };
  console.log(state.message.text);
}
if (index.loadNewest()) {
  state.index = { status: "ready", count: index.entries.length, file: index.file, progress: "From the last time REDbridge read the game" };
  runSearch();
}
scanTools();
publish();
void startRegistry();
void checkWorld();
void startBridge();
watchMods();
void connectRedcode();
export {
  listScenes,
  sceneRefs,
  serviceFocus,
  servicePathSample,
  servicePaths,
  serviceScenesEditing,
  serviceSelect
};
