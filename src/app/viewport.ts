// The viewport: a canvas over the whole game view. It follows the game's camera each frame, draws
// the gizmo at the middle of the selection, picks objects under the cursor (or in a box), and turns
// drags and keys into new transforms for every selected object. Previews move live through REDnode's
// world API; the mod keeps the result.

import { api, game, world, type GameRef } from "rednode";
import { applyChange, boxOf, centreOf, type Change } from "../arrange";
import { held } from "./held";
import { holdEscape } from "./escape";
import { movePreview } from "../move";
import {
  AXES,
  add,
  basisFromMatrix,
  calibrate,
  calibrationPoints,
  closestOnAxis,
  distToSegment,
  mul,
  norm,
  project,
  qAxisAngle,
  qMul,
  qNorm,
  qRotate,
  rayFrom,
  rayHitsBox,
  rayOnPlaneZ,
  sub,
  type Calibration,
  type Camera,
  type GameMatrix,
  type Look,
  type Q,
  type Ray,
  type V3,
  lookAt,
  lookAxes,
  lookOf,
  qLook,
} from "../math";
import type { PathChange, PathData, SceneObject, SceneTransform, Snapshot } from "../protocol";
import { pathInWorld, pointAt, samplePath, toPathSpace } from "../paths";

type Axis = "x" | "y" | "z";

/** B3e: a path's line and points on screen. */
const PathColour = "rgba(25,243,255,0.85)";
const PathPicked = "#fcee0a";
/** How near the cursor must be, in page pixels, to pick a path's point, or its line. */
const PointReach = 10;
const LineReach = 6;
type Handle = Axis | "ring";
type Mode = "move" | "rotate" | "scale";

const COLORS: Record<Handle, string> = { x: "#ff4d5e", y: "#5dffa1", z: "#4d9dff", ring: "#fcee0a" };
const HOT = "#ffffff";
const UNIT_BOX = { min: [-0.5, -0.5, 0] as V3, max: [0.5, 0.5, 1] as V3 };

export interface ViewportHooks {
  /**
   * A click on this object, or on nothing. `toggle`: Ctrl was held; `single`: Alt (one object, not its group).
   * On nothing, `ray` is the line through the click, for the game's own objects (D1).
   */
  pick(id: string | undefined, opts: { toggle: boolean; single: boolean }, ray?: { o: V3; d: V3 }): void;
  /** A box (Shift+drag) took these objects. `add`: Ctrl was held. */
  pickBox(ids: string[], opts: { add: boolean; single: boolean }): void;
  /** The objects' new transforms, one undo step; `merge`: the move that places a duplicate. */
  commit(items: { id: string; transform: SceneTransform }[], merge: boolean): void;
  remove(ids: string[]): void;
  floor(ids: string[]): void;
  /** Esc on a duplicate's move: the copies go. */
  undo(): void;
  log(text: string): void;
  status(text: string): void;
  /** Edit went on: switch to EDGEbuilder's camera at this pose. */
  builderStart(pose: { position: V3; rotation: Q; fov: number }): void;
  /** Edit went off. */
  builderStop(): void;
  /** Drop at click waits: where would a click through this line put the object? The answer comes to `setProbe`. */
  probe(seq: number, ray: { o: V3; d: V3 }): void;
  /** Pick under the cursor: the line through the cursor while it moves over the world with Edit on (null: over one of the scene's objects, or gone). */
  hoverWorld?(ray: { o: V3; d: V3 } | null): void;
  /** A quick tap of the right button with nothing waiting on it (no drop, drag or box): the page unpicks the world object. */
  rightTap?(): void;
  /** B3e: one change to a path, places in the world. */
  path(id: string, change: PathChange): void;
  /** B3e: the path point picked in the view changed (none: the whole path, or nothing). */
  pathPoint?(p: { id: string; index: number } | undefined): void;
}

/** What Drop at click draws while it waits: the object's own edges once the page has them, else its box, the size of its bounds when known. */
/** The picked world object's tooltip: the corners of its box in the world, a title and lines of details. */
export interface WorldTip {
  corners: V3[];
  title: string;
  lines: string[];
  /** The screen between the open drawers, left and right, which the tooltip keeps to. */
  area?: () => { left: number; right: number };
}

export interface DropOutline {
  bounds?: () => { min: number[]; max: number[] } | undefined;
  /** Line pairs in the object's space (game axes, x y z x y z per line), from Previews' `edges`. */
  edges?: () => Float32Array | undefined;
  /** What is being dropped, for the help line. */
  name?: string;
  /** A copy keeps its original's scale: the outline is drawn at it. */
  scale?: V3;
}

interface Drag {
  /** The objects being moved, and where each started. */
  ids: string[];
  starts: Map<string, SceneTransform>;
  mode: Mode;
  /** The handle being dragged, or the axis a key locked. */
  axis?: Axis;
  ring?: boolean;
  /** The middle of the selection when the drag started: what it turns and scales around. */
  pivot: V3;
  /** The change so far, the same for every object. */
  change: Change;
  /** A duplicate's move: Esc takes the copies back, and keeping it joins the duplicate's undo step. */
  copy: boolean;
  /** Where the drag started: on the axis (metres), on the floor plane, the angle, or the cursor distance. */
  s0?: number;
  p0?: V3;
  a0?: number;
  d0?: number;
  x0: number;
  y0: number;
  typed: string;
  /** Started by a key (G, R, S) rather than a handle: confirmed by a click or Enter. */
  modal: boolean;
  moves: number;
  started: number;
  /** B3e: the drag moves or turns one point of a path, not objects; `ids` then holds the point's key alone. */
  point?: { id: string; index: number; hadFacing: boolean };
}


type Busy = NonNullable<Snapshot["busy"]>;

/** The busy line: "Rebuild previews: 3 of 9 · 21 s · 2 more waiting". */
export function busyText(b: Busy): string {
  const step = b.total ? `: ${Math.min(b.total, (b.done ?? 0) + 1)} of ${b.total}` : "";
  const secs = Math.round((Date.now() - b.since) / 1000);
  return `${b.what}${step} · ${secs} s${b.waiting ? ` · ${b.waiting} more waiting` : ""}`;
}

/** Drop at click: a right-button press shorter than this, with less mouse travel than RightTapPx, is a tap that cancels; longer is a look. */
const RightTapMs = 250;
const RightTapPx = 6;

/**
 * Whether the focus is in a text field: the page's own, or one inside a shadow root (a UI kit element's,
 * or a tool's drawer, T0), so keys typed there are not taken as EDGEbuilder's shortcuts.
 */
export function fieldFocused(): boolean {
  let el = document.activeElement as HTMLElement | null;
  for (;;) {
    if (!el) return false;
    if (el.tagName === "INPUT" || el.tagName === "RN-INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable) return true;
    const inner = el.shadowRoot?.activeElement as HTMLElement | null | undefined;
    if (!inner) return false;
    el = inner;
  }
}

export class Viewport {
  private ctx: CanvasRenderingContext2D;
  private edit = false;
  private objects: SceneObject[] = [];
  private selected: string[] = [];
  /** A selection box being drawn with Shift held: where it started and where the cursor is. */
  private box: { x0: number; y0: number; x1: number; y1: number } | undefined;
  private cam: Camera | undefined;
  private calib: Calibration | undefined;
  private fov = 0;
  private fpp: GameRef | null = null;
  private camSys: GameRef | null = null;
  private frame = 0;
  private running = false;
  private hover: Handle | undefined;
  /** The mod is busy with a change: shown at the top of the view, so clicks that wait are not a surprise. */
  private busyWith: Busy | undefined;
  /** The cursor was last over the view, not over a window. */
  private overView = false;
  private drag: Drag | undefined;
  private mouse: [number, number] = [0, 0];
  /** The drag changed since the last frame: send the previews' new places. */
  private pending = false;
  private cameraError = "";
  // The editor camera (B2b): its entity, its component, and where the page wants it.
  private camEntity: string | undefined;
  private camComp: GameRef | null = null;
  private camPos: V3 | undefined;
  /** Where the camera was at the last frame, whichever camera it is (S1: Near the camera). */
  private lastPos: V3 | undefined;
  private look: Look | undefined;
  private flyAsk: { object: SceneObject; until: number } | undefined;
  /** Selected Node's Look At: the point to turn the camera to, once the editor camera is there. */
  private lookAsk: { point: V3; until: number } | undefined;
  private camDirty = false;
  private builderAsked = false;
  /** Builder mode paused: the overlay left interactive mode (F10), V has the view back; nothing moves or is drawn. */
  private paused = false;
  private rmb = false;
  private mmb = false;
  private last: [number, number] = [0, 0];
  private keys = new Set<string>();
  private speed = 6;
  private lastTick = 0;
  /** Drop at click: what to do with the line through the next left click. */
  private placing: ((ray: Ray) => void) | undefined;
  /** Drop at click's outline: the bounds to draw, the last line asked about, and the answer. */
  private outline: DropOutline | undefined;
  private probeSeq = 0;
  private probeAt = { x: NaN, y: NaN, t: 0 };
  private probed: { seq: number; position: V3; rotation: Q; hit: boolean } | undefined;
  /**
   * Drop at click and the right button: a tap (released within RightTapMs, the mouse moved less than RightTapPx)
   * cancels, a hold looks and flies as anywhere else. Set while the right button is down during Drop at click.
   */
  private rightTap: { at: number; moved: number } | undefined;
  /**
   * Drop at click started from a button (a drawer's Drop, Drop a copy): the cursor is still over the button and the
   * viewport knows only where it was last in the world. Nothing is drawn or asked until the mouse moves over the world.
   */
  private placeSeen = false;
  /** The tooltip beside the object picked in the world (the World tab's Show tooltip). */
  private worldTip: WorldTip | undefined;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly hooks: ViewportHooks,
  ) {
    this.ctx = canvas.getContext("2d")!;
    // The page covers the game view at any width ("fill": "screen", REDnode 0.50.0): 1080 high and
    // 2580 wide at 21:9. The canvas follows it, and a new shape means learning the screen again.
    const fit = () => {
      const w = Math.max(1, Math.round(window.innerWidth));
      const h = Math.max(1, Math.round(window.innerHeight));
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      this.calib = undefined;
    };
    fit();
    window.addEventListener("resize", fit);
    // Moves and releases are heard on the whole page: while looking, orbiting or dragging, the
    // cursor may cross the EDGEbuilder window, and the camera should keep following it (B2b test).
    window.addEventListener("pointermove", (e) => {
      this.overView = e.target === canvas;
      if (e.target === canvas || this.rmb || this.mmb || this.drag || this.box) this.onMove(e);
    });
    canvas.addEventListener("pointerdown", (e) => this.onDown(e));
    window.addEventListener("pointerup", (e) => this.onUp(e));
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.key.toLowerCase());
      this.onKey(e);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    document.addEventListener("pointerlockchange", () => {
      if (!this.locked && (this.rmb || this.mmb)) this.rmb = this.mmb = false;
    });
    canvas.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    // A page closing or reloading must not leave V looking through a camera nobody drives.
    window.addEventListener("beforeunload", () => {
      if (this.builderAsked) this.hooks.builderStop();
    });
    game.on("PlayerPuppet.OnGameAttached", () => this.forgetCamera());
    // A game menu (pause, Settings, inventory, map) hides the whole window ("hideWith": ["menu"]
    // in the manifest) and takes the mouse and keys: the page never hears the button come up, so
    // whatever was under way stops here. Not hidden with "scene": Edit raises the scene tier itself.
    game.onState((s) => {
      if (!s.menu) return;
      this.cancel();
      this.disarm();
      this.box = undefined;
      this.rmb = this.mmb = false;
      this.unlock();
      this.keys.clear();
    });
  }

  /** The line through the cursor, for a paste, when the cursor is over the world in Edit. */
  cursorRay(): Ray | undefined {
    return this.edit && this.cam && this.overView ? rayFrom(this.cam, this.mouse[0], this.mouse[1]) : undefined;
  }

  setBusy(b: Busy | undefined): void {
    this.busyWith = b;
  }

  /** The mod paused builder mode (the overlay is passive) or resumed it. */
  /** The camera's place at the last frame, if any frame was drawn. */
  cameraAt(): V3 | undefined {
    return this.lastPos;
  }

  setPaused(on: boolean): void {
    if (on === this.paused) return;
    this.paused = on;
    if (on) this.cancel();
    this.calib = undefined; // the view changes camera: learn the screen again
    this.kick();
  }

  setEdit(on: boolean): void {
    this.edit = on;
    this.canvas.classList.toggle("edit", on);
    if (!on) {
      this.cancel();
      this.disarm();
      this.flight = undefined;
      this.box = undefined;
      this.rmb = this.mmb = false;
      this.unlock();
      if (this.builderAsked) this.hooks.builderStop();
      this.builderAsked = false;
    }
    this.kick();
  }

  /** Settings' Remember camera position: Edit on again puts the editor camera back where it was when Edit went off. */
  private rememberCam = false;
  private savedCam: { pos: V3; look: Look } | undefined = (() => {
    try {
      const s = JSON.parse(localStorage.getItem("edgebuilder.cameraPose") ?? "null");
      return s && Array.isArray(s.pos) && s.pos.length === 3 && typeof s.look?.yaw === "number" && typeof s.look?.pitch === "number" ? s : undefined;
    } catch {
      return undefined;
    }
  })();

  setRememberCamera(on: boolean): void {
    this.rememberCam = on;
  }

  /** Where the editor camera was as its Edit session ended, kept whether the setting is on or not (it may be switched on later). */
  private keepCameraPose(): void {
    if (!this.camPos || !this.look) return;
    this.savedCam = { pos: [...this.camPos] as V3, look: { ...this.look } };
    try {
      localStorage.setItem("edgebuilder.cameraPose", JSON.stringify(this.savedCam));
    } catch {
      // No storage: for this session only.
    }
  }

  /** The editor camera's entity from the mod's state, or none (V's camera). */
  setCamera(entityId: string | undefined): void {
    if (entityId === this.camEntity) return;
    if (!entityId) {
      this.keepCameraPose();
      this.flight = undefined;
    }
    this.camEntity = entityId;
    this.camComp = null;
    this.calib = undefined; // another camera: learn the screen again
    if (!entityId) {
      this.camPos = undefined;
      this.look = undefined;
      // Builder mode ended without Edit going off (a save loaded, or the camera failed): ask again on the next frame.
      if (this.edit && this.builderAsked) this.builderAsked = false;
    }
  }

  /** EDGEbuilder is fetching what was clicked in the world: a turning disc at the top centre, from this time. */
  private workingSince: number | undefined;
  setWorking(since: number | undefined): void {
    this.workingSince = since;
    this.kick();
  }

  /** The tooltip beside the object picked in the world, or none. */
  setWorldTip(tip: WorldTip | undefined): void {
    this.worldTip = tip;
    this.kick();
  }

  /** Drop at click: the next left click in the world gives the line from the camera through it. */
  armDrop(then: (ray: Ray) => void, outline: DropOutline = {}): void {
    this.cancel();
    this.placing = then;
    this.outline = outline;
    this.probed = undefined;
    this.placeSeen = false;
    this.probeAt = { x: NaN, y: NaN, t: 0 };
    // REDnode's plugin draws the cursor in the game and a page cannot hide it, so the cursor stays the pointer;
    // the viewport draws only the outline where the object lands.
    this.kick();
  }

  private disarm(): void {
    this.placing = undefined;
    this.outline = undefined;
    this.probed = undefined;
    this.canvas.style.cursor = "";
  }

  /** The mod's answer to a probe: where a click would put the object. Older answers than the last one drawn are ignored. */
  setProbe(p: { seq: number; position: V3; rotation: Q; hit: boolean }): void {
    if (!this.placing || (this.probed && p.seq < this.probed.seq)) return;
    this.probed = p;
  }

  /** While Drop at click waits: the line under the cursor, about 15 times a second while it moves, and now and then while it stays (the camera may fly). */
  private probeIfMoved(): void {
    if (!this.placing || !this.cam || !this.overView || !this.placeSeen) return;
    const now = performance.now();
    const [x, y] = this.mouse;
    const moved = x !== this.probeAt.x || y !== this.probeAt.y;
    if (now - this.probeAt.t < (moved || this.rmb || this.keys.size ? 66 : 400)) return;
    this.probeAt = { x, y, t: now };
    const r = rayFrom(this.cam, x, y);
    this.hooks.probe(++this.probeSeq, { o: r.o, d: r.d });
  }

  private hoverAt = { x: NaN, y: NaN, t: 0, sent: false };

  /** Pick under the cursor: the line through it about seven times a second while the mouse moves over the world. */
  private hoverWorldIfMoved(): void {
    if (!this.hooks.hoverWorld) return;
    const busy = !this.edit || !this.cam || !this.overView || this.placing || this.drag || this.box || this.rmb;
    if (busy) {
      if (this.hoverAt.sent) {
        this.hoverAt = { x: NaN, y: NaN, t: 0, sent: false };
        this.hooks.hoverWorld(null);
      }
      return;
    }
    const now = performance.now();
    const [x, y] = this.mouse;
    if ((x === this.hoverAt.x && y === this.hoverAt.y) || now - this.hoverAt.t < 140) return;
    const ray = rayFrom(this.cam!, x, y);
    // Over one of the scene's own objects, a click selects that, so nothing of the world is outlined.
    const own = this.objects.some((o) => o.entityId && rayHitsBox(ray, o.bounds ? { min: o.bounds.min as V3, max: o.bounds.max as V3 } : UNIT_BOX, o.transform.position, o.transform.rotation as Q, o.transform.scale as V3) !== null);
    this.hoverAt = { x, y, t: now, sent: true };
    this.hooks.hoverWorld(own ? null : { o: ray.o, d: ray.d });
  }

  /** Drop at click's look: the object's box where a click would put it (white on a surface, amber 8 m along the line when nothing is there). The cursor is REDnode's own. */
  private drawPlacing(): void {
    // Not until the mouse has moved over the world: the place known before is where it was, not where it is.
    if (!this.placeSeen) return;
    const p = this.probed;
    if (p && this.cam && this.probeSeq - p.seq < 30) {
      const colour = p.hit ? "rgba(255,255,255,0.9)" : "rgba(255,204,77,0.9)";
      const lines = this.outline?.edges?.();
      const scale = this.outline?.scale ?? [1, 1, 1];
      if (lines) this.drawEdges(lines, p.position, p.rotation, colour, scale);
      else {
        const b = this.outline?.bounds?.();
        const o: SceneObject = { id: "drop-outline", kind: "mesh", transform: { position: p.position, rotation: p.rotation, scale }, bounds: b ? { min: b.min, max: b.max } : undefined } as SceneObject;
        this.drawBox(o, colour, 1.5);
      }
    }
  }

  setScene(objects: SceneObject[], selected: string[]): void {
    this.objects = objects;
    if (this.drag && selected.join("\n") !== this.selected.join("\n")) this.cancel();
    this.selected = selected;
    // The picked point goes when its path is no longer the one selection, or the point is gone.
    const pp = this.pathPoint;
    if (pp) {
      const o = objects.find((x) => x.id === pp.id);
      if (!o || o.kind !== "path" || selected.length !== 1 || selected[0] !== pp.id || pp.index >= (o.path?.points.length ?? 0)) this.setPathPoint(undefined);
    }
    this.kick();
  }

  // ---- paths (B3e) ----------------------------------------------------------------------------------

  /** The path point picked in the view: the gizmo then moves it, C and Delete act on it. */
  private pathPoint: { id: string; index: number } | undefined;

  /** Lets go of the picked path point: a row clicked in a list picks the whole path. */
  dropPathPoint(): void {
    this.setPathPoint(undefined);
  }

  private setPathPoint(p: { id: string; index: number } | undefined): void {
    if (p?.id === this.pathPoint?.id && p?.index === this.pathPoint?.index) return;
    this.pathPoint = p;
    this.hooks.pathPoint?.(p);
    this.kick();
  }

  /** The one selected object when it is a path. */
  private selectedPath(): SceneObject | undefined {
    if (this.selected.length !== 1) return undefined;
    const o = this.objects.find((x) => x.id === this.selected[0]);
    return o?.kind === "path" ? o : undefined;
  }

  /** A path in the world as the page shows it now: mid-drag of the whole path, or of one of its points. */
  private pathNow(o: SceneObject): PathData {
    const d = this.drag;
    const t = d && !d.point && d.starts.has(o.id) ? this.nowOf(d, o.id) : o.transform;
    const world = pathInWorld(o.path ?? { points: [] }, t);
    if (d?.point && d.point.id === o.id) {
      const now = this.nowOf(d, d.ids[0]);
      const p = world.points[d.point.index];
      if (p) world.points[d.point.index] = { ...p, position: now.position as V3, ...(d.point.hadFacing || d.mode === "rotate" ? { facing: now.rotation as Q } : {}) };
    }
    return world;
  }

  /** P: a point where the camera is (facing as it faces), or with Shift on the surface under the cursor. After the picked point, else at the end. */
  private addPoint(onSurface: boolean): void {
    const o = this.selectedPath();
    const cam = this.cam;
    if (!o || !cam) return this.hooks.status("Select a path first (New path on the Scene tab), then P adds a point where the camera is.");
    const after = this.pathPoint?.id === o.id ? this.pathPoint.index : undefined;
    const next = after !== undefined ? after + 1 : (o.path?.points.length ?? 0);
    if (onSurface) {
      const ray = rayFrom(cam, this.mouse[0], this.mouse[1]);
      this.hooks.path(o.id, { op: "addOnSurface", ray: { origin: ray.o, dir: ray.d }, ...(after !== undefined ? { after } : {}) });
    } else {
      const facing = qLook(this.look ?? lookOf(cam.fwd));
      this.hooks.path(o.id, { op: "add", at: [...(this.camPos ?? cam.pos)] as V3, facing, ...(after !== undefined ? { after } : {}) });
    }
    // The new point is picked once the mod's answer brings it (setScene keeps it only if it is there).
    this.pathPoint = { id: o.id, index: next };
    this.hooks.pathPoint?.(this.pathPoint);
  }

  /** B3e-2 Fly along: the editor camera moving along a path, its samples taken once at the start. */
  private flight: { id: string; speed: number; along: number; last: number; world: PathData; samples: ReturnType<typeof samplePath>; length: number } | undefined;

  /** Fly along: the editor camera along the path at `speed` m/s, facing as the points face (else along the path). Esc stops. */
  flyAlong(id: string, speed: number): void {
    const o = this.objects.find((x) => x.id === id && x.kind === "path");
    if (!this.edit || !this.camEntity || !this.camPos) return this.hooks.status("Fly along moves EDGEbuilder's own camera: turn Edit on (with the camera on in Settings) first.");
    if (!o?.path || o.path.points.length < 2) return this.hooks.status("A path needs two points or more to fly along.");
    const world = pathInWorld(o.path, o.transform);
    const samples = samplePath(world);
    const length = samples[samples.length - 1].along;
    this.cancel();
    this.flight = { id, speed: Math.max(0.1, speed), along: 0, last: performance.now(), world, samples, length };
    this.hooks.status(`Flying along ${o.name ?? o.id}: ${length.toFixed(1)} m at ${this.flight.speed} m/s, ${(length / this.flight.speed).toFixed(1)} s. Esc stops.`);
    this.kick();
  }

  get flying(): boolean {
    return !!this.flight;
  }

  stopFlight(why?: string): void {
    if (!this.flight) return;
    this.flight = undefined;
    if (why) this.hooks.status(why);
  }

  /** One frame of Fly along: the camera's place and look at the distance flown so far. */
  private advanceFlight(): void {
    const f = this.flight;
    if (!f) return;
    if (!this.camEntity || !this.camPos) return this.stopFlight();
    const now = performance.now();
    f.along = Math.min(f.length, f.along + (f.speed * (now - f.last)) / 1000);
    f.last = now;
    const p = pointAt(f.world, f.along, f.samples);
    if (p) {
      this.camPos = [...p.at] as V3;
      this.look = lookOf(p.facing ? qRotate(p.facing as Q, [0, 1, 0]) : p.tangent);
      this.camDirty = true;
    }
    if (f.along >= f.length) this.stopFlight("Fly along: at the end of the path.");
  }

  /** C, or the panel's button: the picked point smooth or a corner. */
  toggleJoin(): void {
    const pp = this.pathPoint;
    const o = pp && this.objects.find((x) => x.id === pp.id);
    const p = o?.path?.points[pp!.index];
    if (!pp || !p) return;
    this.hooks.path(pp.id, { op: "join", index: pp.index, join: (p.join ?? "smooth") === "corner" ? "smooth" : "corner" });
  }

  /** Delete with a point picked, or the panel's button: that point goes; the one before it is picked. */
  deletePoint(): void {
    const pp = this.pathPoint;
    if (!pp) return;
    this.hooks.path(pp.id, { op: "remove", index: pp.index });
    this.setPathPoint(pp.index > 0 ? { id: pp.id, index: pp.index - 1 } : undefined);
  }

  /** The path point, or path line, under a place on the page: the nearest point within reach first. */
  private pathUnder(p: [number, number]): { id: string; index?: number } | undefined {
    const cam = this.cam;
    if (!cam) return undefined;
    let best: { id: string; index?: number; gap: number } | undefined;
    for (const o of this.objects) {
      if (o.kind !== "path" || !o.path?.points.length) continue;
      const world = this.pathNow(o);
      world.points.forEach((pt, i) => {
        const s = project(cam, pt.position);
        if (!s) return;
        const gap = Math.hypot(s[0] - p[0], s[1] - p[1]);
        if (gap <= PointReach && (!best || best.index === undefined || gap < best.gap)) best = { id: o.id, index: i, gap };
      });
      if (best?.index !== undefined) continue;
      const samples = samplePath(world, 24);
      for (let i = 1; i < samples.length; i++) {
        const a = project(cam, samples[i - 1].at);
        const b = project(cam, samples[i].at);
        if (!a || !b) continue;
        const gap = distToSegment(p, a, b);
        if (gap <= LineReach && (!best || (best.index === undefined && gap < best.gap))) best = { id: o.id, gap };
      }
    }
    return best ? { id: best.id, ...(best.index !== undefined ? { index: best.index } : {}) } : undefined;
  }

  /** Every path: its line, its points (corners as diamonds), a tick for each point's facing; the selected one bright. */
  private drawPaths(): void {
    const cam = this.cam!;
    const ctx = this.ctx;
    for (const o of this.objects) {
      if (o.kind !== "path" || !o.path) continue;
      const picked = this.selected.includes(o.id);
      const world = this.pathNow(o);
      const samples = samplePath(world, 24);
      ctx.strokeStyle = picked ? PathPicked : PathColour;
      ctx.lineWidth = picked ? 3 : 2;
      ctx.beginPath();
      let pen = false;
      for (const s of samples) {
        const q = project(cam, s.at);
        if (!q) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(q[0], q[1]);
        else ctx.moveTo(q[0], q[1]);
        pen = true;
      }
      ctx.stroke();
      world.points.forEach((pt, i) => {
        const q = project(cam, pt.position);
        if (!q) return;
        const hot = this.pathPoint?.id === o.id && this.pathPoint.index === i;
        if (pt.facing) {
          const tip = project(cam, add(pt.position, mul(qRotate(pt.facing, [0, 1, 0]), 0.8)));
          if (tip) {
            ctx.strokeStyle = hot ? HOT : ctx.strokeStyle;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(q[0], q[1]);
            ctx.lineTo(tip[0], tip[1]);
            ctx.stroke();
          }
        }
        const r = hot ? 7 : 5;
        ctx.fillStyle = hot ? HOT : picked ? PathPicked : PathColour;
        ctx.beginPath();
        if (pt.join === "corner") {
          ctx.moveTo(q[0], q[1] - r);
          ctx.lineTo(q[0] + r, q[1]);
          ctx.lineTo(q[0], q[1] + r);
          ctx.lineTo(q[0] - r, q[1]);
          ctx.closePath();
        } else ctx.arc(q[0], q[1], r, 0, Math.PI * 2);
        ctx.fill();
        // The first point: a ring around it, so the path's start shows.
        if (i === 0) {
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(q[0], q[1], r + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    }
  }

  /** Edit is on and the camera is known: a drag can start. */
  get canDrag(): boolean {
    return this.edit && !!this.cam;
  }

  /** A drag, a box or Drop at click is under way: keys belong to it. */
  get busy(): boolean {
    return !!(this.drag || this.box || this.placing);
  }

  /** A duplicate's copies are selected: they follow the mouse until a click places them, Esc takes them back. */
  moveCopies(): void {
    if (!this.canDrag || this.drag) return;
    this.begin("move", true, undefined, false, true);
    this.kick();
  }

  /** The selected objects as the page shows them now, mid-drag included. */
  private chosen(): SceneObject[] {
    const d = this.drag;
    return this.objects
      .filter((o) => this.selected.includes(o.id))
      .map((o) => (d && d.starts.has(o.id) ? { ...o, transform: this.nowOf(d, o.id) } : o));
  }

  private nowOf(d: Drag, id: string): SceneTransform {
    return applyChange(d.starts.get(id)!, d.change, d.pivot);
  }

  /** Where the gizmo sits: the picked path point, else the middle of the selected previews and paths. */
  private gizmoAt(): V3 | undefined {
    const pp = this.pathPoint;
    const path = pp && this.objects.find((o) => o.id === pp.id);
    if (pp && path) return this.pathNow(path).points[pp.index]?.position;
    // A path counts by the middle of its points: its own place is where the camera was when it was made, and with no
    // point yet it has no gizmo (its ring stood at the camera, a line across the screen: EDGEweb, 2026-12-31).
    const places: V3[] = [];
    for (const o of this.chosen()) {
      if (o.kind === "path") {
        const pts = this.pathNow(o).points.map((p) => p.position as V3);
        if (pts.length) places.push([0, 1, 2].map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2) as V3);
      } else if (o.entityId) places.push(o.transform.position as V3);
    }
    if (!places.length) return undefined;
    return [0, 1, 2].map((i) => places.reduce((n, p) => n + p[i], 0) / places.length) as V3;
  }

  // ---- the camera ----------------------------------------------------------------------------

  private forgetCamera(): void {
    this.fpp = null;
    this.camSys = null;
    this.cam = undefined;
    this.calib = undefined;
  }

  /** One call a frame: the first-person camera's matrix. FOV and calibration only when they change. */
  private async updateCamera(): Promise<boolean> {
    try {
      if (!this.fpp || !this.camSys) {
        const player = await api.GetPlayer(game.instance);
        if (!player) throw new Error("no player: load a save");
        this.fpp = (await player.GetFPPCameraComponent()) as GameRef | null;
        this.camSys = (await api.GameInstance.GetCameraSystem(game.instance)) as GameRef | null;
        if (!this.fpp || !this.camSys) throw new Error("the camera is not available");
      }
      // With the editor camera on, read its component; else V's first-person camera.
      if (this.camEntity && !this.camComp) {
        const entity = (await world.entity(this.camEntity)) as GameRef | null;
        this.camComp = entity ? ((await entity.FindComponentByName("edgebuilder_camera")) as GameRef | null) : null;
      }
      const source = this.camEntity && this.camComp ? this.camComp : this.fpp;
      const b = basisFromMatrix((await source.GetLocalToWorld()) as GameMatrix);
      this.lastPos = b.pos;
      if (this.camEntity && this.camComp && !this.camPos) {
        // The editor camera starts at V's view, or, with Remember camera position on, where the last Edit session left it.
        const back = this.rememberCam ? this.savedCam : undefined;
        this.camPos = back ? ([...back.pos] as V3) : b.pos;
        this.look = back ? { ...back.look } : lookOf(b.fwd);
        if (back) {
          this.camDirty = true;
          this.hooks.log(`Camera back where the last Edit session left it (${back.pos.map((v) => v.toFixed(0)).join(", ")})`);
        }
      }
      if (this.frame % 30 === 0 || !this.calib) {
        const fov = (await this.camSys.GetActiveCameraFOV()) as number;
        if (!this.calib || Math.abs(fov - this.fov) > 0.01) {
          const pts = calibrationPoints(b);
          const projected = (await Promise.all(pts.map((p) => this.camSys!.ProjectPoint({ X: p[0], Y: p[1], Z: p[2], W: 1 })))) as { X: number; Y: number }[];
          this.calib = calibrate(projected);
          this.fov = fov;
          this.hooks.log(`Viewport calibrated: FOV ${fov.toFixed(1)}, kx ${this.calib.kx.toFixed(3)}, ky ${this.calib.ky.toFixed(3)}, centre ${this.calib.cx.toFixed(3)},${this.calib.cy.toFixed(3)}, span ${this.calib.spanX.toFixed(1)}x${this.calib.spanY.toFixed(1)}, y ${this.calib.yDown ? "down" : "up"}`);
          await this.checkCalibration(b);
        }
      }
      this.cam = { ...b, ...this.calib!, pageW: this.canvas.width, pageH: this.canvas.height };
      this.cameraError = "";
      return true;
    } catch (err) {
      const why = (err as Error).message;
      if (why !== this.cameraError) this.hooks.log(`Viewport camera: ${why}`);
      this.cameraError = why;
      this.forgetCamera();
      return false;
    }
  }

  /** Projects a fourth point both ways and logs the difference in page pixels, for the test. */
  private async checkCalibration(b: { pos: V3; right: V3; fwd: V3; up: V3 }): Promise<void> {
    const p = add(add(add(b.pos, mul(b.fwd, 8)), mul(b.right, -1.5)), mul(b.up, 0.8));
    const g = (await this.camSys!.ProjectPoint({ X: p[0], Y: p[1], Z: p[2], W: 1 })) as { X: number; Y: number };
    const cam: Camera = { ...b, ...this.calib!, pageW: this.canvas.width, pageH: this.canvas.height };
    const mine = project(cam, p);
    const c = this.calib!;
    const gx = cam.pageW / 2 + ((g.X - c.cx) / c.spanX) * cam.pageW;
    const gyOff = ((g.Y - c.cy) / c.spanY) * cam.pageH;
    const gy = cam.pageH / 2 + (c.yDown ? gyOff : -gyOff);
    if (mine) this.hooks.log(`Viewport check: a test point lands ${Math.hypot(mine[0] - gx, mine[1] - gy).toFixed(1)} px from where the game projects it`);
  }

  // ---- the frame loop ----------------------------------------------------------------------------

  /** The loop runs only in Edit: with Edit off nothing is drawn (the game's outline marks the selection) and the game is not asked for the camera. */
  private kick(): void {
    if (this.running || !this.edit) {
      if (!this.edit) this.clear();
      return;
    }
    this.running = true;
    const tick = async () => {
      if (!this.edit) {
        this.wantEscape(false);
        this.running = false;
        this.clear();
        return;
      }
      if (this.paused) {
        // V plays meanwhile: no camera moves, nothing drawn over the game, a look a few times a second.
        this.wantEscape(false);
        this.clear();
        setTimeout(() => requestAnimationFrame(() => void tick()), 250);
        return;
      }
      this.frame++;
      this.wantEscape(!!(this.drag || this.placing || this.box || this.flight));
      this.probeIfMoved();
      this.hoverWorldIfMoved();
      this.flushMove();
      this.flyWhenReady();
      this.advanceFlight();
      this.flyAndSend();
      const ok = await this.updateCamera();
      if (ok && this.edit && !this.builderAsked && this.cam) {
        // Edit just went on: start the editor camera exactly where V's camera is.
        this.builderAsked = true;
        this.hooks.builderStart({ position: this.cam.pos, rotation: qLook(lookOf(this.cam.fwd)), fov: this.fov });
      }
      this.draw(ok);
      // Without a camera, try again once a second rather than every frame.
      if (ok) requestAnimationFrame(() => void tick());
      else setTimeout(() => requestAnimationFrame(() => void tick()), 1000);
    };
    requestAnimationFrame(() => void tick());
  }

  private escapeHeld = false;

  /**
   * Esc for the page while a drag, a Drop at click, a box or a copy is in progress, else Esc leaves
   * interactive mode as usual. REDnode 0.52.0 gives Esc to a page that asks with the web's Keyboard
   * Lock (REDnode #34); before that, Esc never reaches the page and a right-click cancels.
   */
  private wantEscape(on: boolean): void {
    if (on === this.escapeHeld) return;
    this.escapeHeld = on;
    holdEscape("viewport", on);
  }

  private clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private handleEnds(origin: V3): { origin: V3; size: number; tips: Record<Axis, V3> } {
    const dist = this.cam ? Math.max(1, Math.hypot(...sub(origin, this.cam.pos))) : 5;
    const size = dist * 0.12; // the same size on screen at any distance
    return { origin, size, tips: { x: add(origin, mul(AXES.x, size)), y: add(origin, mul(AXES.y, size)), z: add(origin, mul(AXES.z, size)) } };
  }

  private ringPoints(origin: V3, radius: number): V3[] {
    const pts: V3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      pts.push(add(origin, [Math.cos(a) * radius, Math.sin(a) * radius, 0]));
    }
    return pts;
  }

  private draw(cameraOk: boolean): void {
    this.clear();
    const ctx = this.ctx;
    const cam = this.cam;
    const chosen = this.chosen();
    const at = this.gizmoAt();
    if (!cameraOk || !cam) {
      if (this.edit) this.label(`No camera yet: ${this.cameraError || "load a save"}`);
      return;
    }
    for (const o of chosen) if (o.entityId) this.drawBox(o);
    this.drawPaths();
    if (this.placing) this.drawPlacing();
    if (at) {
      const { origin, size, tips } = this.handleEnds(at);
      const c = project(cam, origin);
      // The turn ring, flat around the object.
      const ring = this.ringPoints(origin, size * 0.8).map((p) => project(cam, p));
      ctx.lineWidth = this.hover === "ring" || this.drag?.ring ? 4 : 2;
      ctx.strokeStyle = this.hover === "ring" || this.drag?.ring ? HOT : COLORS.ring;
      ctx.beginPath();
      let pen = false;
      for (const p of ring) {
        if (!p) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(p[0], p[1]);
        else ctx.moveTo(p[0], p[1]);
        pen = true;
      }
      ctx.stroke();
      if (c) {
        for (const ax of ["x", "y", "z"] as Axis[]) {
          const t = project(cam, tips[ax]);
          if (!t) continue;
          const hot = this.hover === ax || this.drag?.axis === ax;
          ctx.strokeStyle = hot ? HOT : COLORS[ax];
          ctx.fillStyle = ctx.strokeStyle;
          ctx.lineWidth = hot ? 5 : 3;
          ctx.beginPath();
          ctx.moveTo(c[0], c[1]);
          ctx.lineTo(t[0], t[1]);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(t[0], t[1], hot ? 8 : 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(c[0], c[1], 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (this.box) {
      const b = this.box;
      ctx.strokeStyle = COLORS.ring;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0));
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(252,238,10,0.06)";
      ctx.fillRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0));
    }
    if (this.worldTip && this.edit && !this.paused) this.drawWorldTip(this.worldTip);
    // Shown only after a moment, so a quick pick does not flicker; never for more than 15 s.
    if (this.workingSince !== undefined && performance.now() - this.workingSince > 15000) this.workingSince = undefined;
    if (this.workingSince !== undefined && performance.now() - this.workingSince > 150) this.drawWorking();
    else if (this.workingSince !== undefined) this.kick();
    if (this.drag) this.label(...this.dragText(this.drag).split("   "));
    else if (this.edit) {
      const camHelp = this.camEntity ? "Right mouse: look, fly with W A S D Q E (Shift faster).  Middle: orbit, Shift pan.  Wheel: closer.  F: frame." : "";
      const n = chosen.length;
      const path = this.selectedPath();
      const pathHelp = path
        ? this.pathPoint
          ? `Point ${this.pathPoint.index + 1} of ${path.name ?? path.id}: G move, R turn its facing, C smooth or corner, Delete. P: a new point after it, where the camera is (Shift+P: on the surface).`
          : `${path.name ?? path.id}: P adds a point where the camera is (Shift+P: on the surface under the cursor). Click a point to pick it; G and R move and turn the whole path.`
        : undefined;
      const help = this.placing
        ? `Drop at click: click where ${this.outline?.name ?? "it"} should go.  Esc or tap the right button: cancel.`
        : this.box
          ? "Release to select what is inside.  Ctrl: add to the selection."
          : pathHelp
            ? pathHelp
            : n
            ? `${n > 1 ? `${n} selected. ` : ""}Drag an arrow to move, the ring to turn. G move, R turn, S scale, Ctrl+E floor, Delete. Ctrl+D duplicate, Ctrl+C copy, Ctrl+X cut, Ctrl+V paste at the cursor, Ctrl+G group, Ctrl+Z undo.`
            : "Click an object to select it (Alt: one out of its group, Ctrl: add). Shift+drag: select in a box.";
      this.label(help, camHelp);
    }
    if (this.busyWith) this.banner(`EDGEbuilder is busy: ${busyText(this.busyWith)}. What you do now waits its turn.`);
  }

  /** A line at the top centre of the view, for the busy state. */
  private banner(text: string): void {
    const ctx = this.ctx;
    ctx.font = "16px 'JetBrains Mono', Consolas, monospace";
    const w = ctx.measureText(text).width + 24;
    const left = this.canvas.width / 2 - w / 2;
    ctx.fillStyle = "rgba(8,9,13,0.9)";
    ctx.fillRect(left, 24, w, 32);
    // A bar along the bottom edge: how far, or a sweep when the change cannot say.
    const b = this.busyWith!;
    const part = b.total ? Math.min(1, (b.done ?? 0) / b.total) : undefined;
    ctx.fillStyle = "#fcee0a";
    if (part !== undefined) ctx.fillRect(left, 52, w * part, 4);
    else {
      const t = (performance.now() / 1200) % 1;
      ctx.fillRect(left + (w - w / 4) * t, 52, w / 4, 4);
    }
    ctx.fillText(text, left + 12, 46);
  }

  /** Drop at click's outline: the object's own edges (line pairs in its space, game axes) placed at `at`, turned by `q`. */
  private drawEdges(lines: Float32Array, at: V3, q: Q, colour: string, s: V3 = [1, 1, 1]): void {
    const cam = this.cam!;
    // The rotation as a matrix once, rather than a quaternion per point.
    const [x, y, z, w] = q;
    const m = [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
    ];
    const place = (i: number): V3 => {
      const a = lines[i] * s[0];
      const b = lines[i + 1] * s[1];
      const c = lines[i + 2] * s[2];
      return [at[0] + m[0] * a + m[1] * b + m[2] * c, at[1] + m[3] * a + m[4] * b + m[5] * c, at[2] + m[6] * a + m[7] * b + m[8] * c];
    };
    const ctx = this.ctx;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i + 5 < lines.length; i += 6) {
      const p = project(cam, place(i));
      const r = project(cam, place(i + 3));
      if (!p || !r) continue;
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(r[0], r[1]);
    }
    ctx.stroke();
  }

  private drawBox(o: SceneObject, colour = "rgba(25,243,255,0.7)", width = 1): void {
    const cam = this.cam!;
    const b = o.bounds ? { min: o.bounds.min as V3, max: o.bounds.max as V3 } : UNIT_BOX;
    const t = o.transform;
    const corners: ([number, number] | null)[] = [];
    for (let i = 0; i < 8; i++) {
      const local: V3 = [(i & 1 ? b.max[0] : b.min[0]) * t.scale[0], (i & 2 ? b.max[1] : b.min[1]) * t.scale[1], (i & 4 ? b.max[2] : b.min[2]) * t.scale[2]];
      corners.push(project(cam, add(t.position, qRotate(t.rotation as Q, local))));
    }
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    this.ctx.strokeStyle = colour;
    this.ctx.lineWidth = width;
    this.ctx.beginPath();
    for (const [a, z] of edges) {
      const p = corners[a];
      const q = corners[z];
      if (!p || !q) continue;
      this.ctx.moveTo(p[0], p[1]);
      this.ctx.lineTo(q[0], q[1]);
    }
    this.ctx.stroke();
  }

  /**
   * The help lines, at the bottom centre of the screen (REDnode's launcher sits at the bottom left).
   * Each part starts a new line, and a part too wide to stay clear of the EDGEbuilder window wraps
   * at word breaks; lines stack upwards.
   */
  /**
   * The tooltip of what is under the cursor, following it: its bottom right corner hangs just off the
   * cursor's tip, so the arrow never covers it (the owner's choice on 2026-11-27, over a place beside the
   * object's box, for readability). Where that would leave the world between the open drawers, it goes to
   * the cursor's right, past the arrow, or below it.
   */
  private drawWorldTip(tip: WorldTip): void {
    if (!this.cam) return;
    const free = tip.area?.() ?? { left: 0, right: this.canvas.width - 24 - 624 };
    const L = free.left + 8;
    const W = free.right - 16;
    const H = this.canvas.height;
    const [mx, my] = this.mouse;
    if (mx < free.left || mx > free.right) return;
    const middle = tip.corners.reduce((a, c) => add(a, mul(c, 1 / tip.corners.length)), [0, 0, 0] as V3);
    const far = this.lastPos ? Math.hypot(...sub(middle, this.lastPos)) : undefined;
    const lines = [...tip.lines, ...(far !== undefined ? [`${far.toFixed(1)} m from the camera`] : [])];
    const ctx = this.ctx;
    ctx.font = "bold 13px 'JetBrains Mono', Consolas, monospace";
    const titleW = ctx.measureText(tip.title).width;
    ctx.font = "12px 'JetBrains Mono', Consolas, monospace";
    const w = Math.ceil(Math.max(titleW, ...lines.map((l) => ctx.measureText(l).width))) + 22;
    const h = 30 + lines.length * 17;
    // Just off the tip, up and to the left; the arrow (about 12 x 20 px) points down and right from it.
    const off = 4;
    const arrow = { w: 14, h: 22 };
    let x = mx - off - w;
    let y = my - off - h;
    if (x < L) x = mx + arrow.w; // No room to the left: to the right, past the arrow.
    if (y < 8) y = my + arrow.h; // No room above: below the arrow.
    x = Math.max(L, Math.min(W - w, x));
    y = Math.max(8, Math.min(H - h - 8, y));
    ctx.fillStyle = "rgba(8,9,13,0.9)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#fcee0a";
    ctx.fillRect(x, y, 2, h);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "bold 13px 'JetBrains Mono', Consolas, monospace";
    ctx.fillText(tip.title, x + 12, y + 8);
    ctx.font = "12px 'JetBrains Mono', Consolas, monospace";
    ctx.fillStyle = "#e8e8e8";
    lines.forEach((l, i) => ctx.fillText(l, x + 12, y + 28 + i * 17));
    ctx.textBaseline = "alphabetic";
  }

  /** A disc turning at the top centre, as the game's save spinner does, with what EDGEbuilder is doing. */
  private drawWorking(): void {
    const ctx = this.ctx;
    // The screen's centre: EDGEbuilder's window (at the right) does not reach it.
    const cx = this.canvas.width / 2;
    const cy = 44;
    const a = (performance.now() / 1000) * Math.PI * 2 * 1.2;
    ctx.save();
    ctx.translate(cx, cy);
    // The disc: a dark face, a bright ring, a hole, and two light sweeps that turn.
    ctx.fillStyle = "rgba(8,9,13,0.85)";
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(252,238,10,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(a);
    ctx.strokeStyle = "#fcee0a";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (const start of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(0, 0, 11, start, start + Math.PI * 0.55);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
    ctx.fillStyle = "#fcee0a";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.font = "12px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(8,9,13,0.85)";
    const text = "Picking...";
    const w = ctx.measureText(text).width + 12;
    ctx.fillRect(cx - w / 2, cy + 24, w, 18);
    ctx.fillStyle = "#fcee0a";
    ctx.fillText(text, cx, cy + 27);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    this.kick();
  }

  private label(...parts: string[]): void {
    const ctx = this.ctx;
    ctx.font = "16px 'JetBrains Mono', Consolas, monospace";
    const centre = this.canvas.width / 2;
    // EDGEbuilder's window: 624 px wide (seven tabs since D1a), 24 px from the right edge (index.html).
    const windowLeft = this.canvas.width - 24 - 624;
    const max = 2 * (windowLeft - 24 - centre) - 24;
    const lines: string[] = [];
    for (const part of parts.filter(Boolean)) {
      let line = "";
      for (const word of part.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > max) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      if (line) lines.push(line);
    }
    const lineH = 24;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 24;
    const top = this.canvas.height - 32 - lines.length * lineH - 8;
    const left = centre - w / 2;
    ctx.fillStyle = "rgba(8,9,13,0.85)";
    ctx.fillRect(left, top, w, lines.length * lineH + 8);
    ctx.fillStyle = "#fcee0a";
    lines.forEach((l, i) => ctx.fillText(l, left + 12, top + 22 + i * lineH));
  }

  private dragText(d: Drag): string {
    const typed = d.typed ? `  [${d.typed}]` : "";
    const lock = d.axis ? ` ${d.axis.toUpperCase()}` : "";
    const many = d.ids.length > 1 ? ` ${d.ids.length} objects` : "";
    const keep = d.copy ? "Enter or click: place the copy · Esc or right-click: no copy" : "Enter or click: keep · Esc or right-click: undo";
    if (d.mode === "move") {
      const dx = d.change.move ?? [0, 0, 0];
      return `Move${many}${lock}  ${dx.map((n) => n.toFixed(2)).join(", ")} m${typed}   ${keep}`;
    }
    if (d.mode === "rotate") return `Turn${many}${lock || " Z"}  ${this.turnedDegrees(d).toFixed(1)}°${typed}   ${keep}`;
    const f = d.change.scale ?? [1, 1, 1];
    const shown = d.ids.length === 1 ? this.nowOf(d, d.ids[0]).scale : f;
    return `Scale${many}${lock}  ${d.ids.length === 1 ? "" : "x "}${shown.map((n) => n.toFixed(2)).join(", ")}${typed}   ${keep}`;
  }

  private turnedDegrees(d: Drag): number {
    const q = d.change.turn ?? [0, 0, 0, 1];
    return (2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180) / Math.PI;
  }

  // ---- the mouse ---------------------------------------------------------------------------------

  private pageXY(e: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * this.canvas.width, ((e.clientY - r.top) / r.height) * this.canvas.height];
  }

  private handleAt(p: [number, number]): Handle | undefined {
    const at = this.gizmoAt();
    const cam = this.cam;
    if (!at || !cam) return undefined;
    const { origin, size, tips } = this.handleEnds(at);
    const c = project(cam, origin);
    if (!c) return undefined;
    let best: Handle | undefined;
    let bestD = 10;
    for (const ax of ["x", "y", "z"] as Axis[]) {
      const t = project(cam, tips[ax]);
      if (!t) continue;
      const d = distToSegment(p, c, t);
      if (d < bestD) {
        bestD = d;
        best = ax;
      }
    }
    if (best) return best;
    const ring = this.ringPoints(origin, size * 0.8).map((q) => project(cam, q));
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i];
      const b = ring[i + 1];
      if (a && b && distToSegment(p, a, b) < 8) return "ring";
    }
    return undefined;
  }

  /**
   * While looking, orbiting or panning, the cursor stays where it is, hidden, and the mouse's own
   * movement turns the view: the web's Pointer Lock, which REDnode 0.22 gives overlay pages (B2b test:
   * the cursor otherwise crossed the screen and stopped at its edge). Without it, cursor positions.
   */
  private lock(): void {
    try {
      const r = (this.canvas.requestPointerLock as () => Promise<void> | void)?.call(this.canvas);
      if (r instanceof Promise) r.catch(() => undefined);
    } catch {
      // No pointer lock here: cursor positions still work.
    }
  }

  private unlock(): void {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  private onMove(e: PointerEvent): void {
    const locked = this.locked;
    // Locked, the cursor is held still and the movement comes as movementX and movementY.
    if (!locked) this.mouse = this.pageXY(e);
    if (this.placing && e.target === this.canvas) this.placeSeen = true;
    if (!this.edit) return;
    const dx = locked ? e.movementX : this.mouse[0] - this.last[0];
    const dy = locked ? e.movementY : this.mouse[1] - this.last[1];
    this.last = this.mouse;
    if (this.rightTap) this.rightTap.moved += Math.abs(dx) + Math.abs(dy);
    if ((this.rmb || this.mmb) && this.camPos && this.look) {
      if (this.rmb) {
        this.look = { yaw: this.look.yaw - dx * 0.15, pitch: Math.max(-89, Math.min(89, this.look.pitch - dy * 0.15)) };
      } else if (held(e).shift) {
        const a = lookAxes(this.look);
        const k = this.pivotDistance() * 0.0015;
        this.camPos = add(this.camPos, add(mul(a.right, -dx * k), mul(a.up, dy * k)));
      } else {
        const pivot = this.pivot();
        const dist = Math.hypot(...sub(this.camPos, pivot));
        this.look = { yaw: this.look.yaw - dx * 0.25, pitch: Math.max(-89, Math.min(89, this.look.pitch - dy * 0.25)) };
        this.camPos = sub(pivot, mul(lookAxes(this.look).fwd, dist));
      }
      this.camDirty = true;
      return;
    }
    if (this.box) {
      this.box.x1 = this.mouse[0];
      this.box.y1 = this.mouse[1];
    } else if (this.drag) this.dragTo(this.mouse, held(e).ctrl);
    else this.hover = this.handleAt(this.mouse);
  }

  /** What the camera orbits and dollies towards: the middle of the selection, else a point 10 m ahead. */
  private pivot(): V3 {
    const at = this.gizmoAt();
    if (at) return at;
    const a = lookAxes(this.look!);
    return add(this.camPos!, mul(a.fwd, 10));
  }

  private pivotDistance(): number {
    return this.camPos ? Math.max(1, Math.hypot(...sub(this.camPos, this.pivot()))) : 10;
  }

  private onWheel(e: WheelEvent): void {
    if (!this.edit || !this.camPos || !this.look) return;
    e.preventDefault();
    if (this.rmb) {
      this.speed = Math.max(0.5, Math.min(80, this.speed * (e.deltaY < 0 ? 1.25 : 0.8)));
      this.hooks.status(`Fly speed ${this.speed.toFixed(1)} m/s`);
      return;
    }
    const step = Math.max(0.25, this.pivotDistance() * 0.15) * (e.deltaY < 0 ? 1 : -1);
    this.camPos = add(this.camPos, mul(lookAxes(this.look).fwd, step));
    this.camDirty = true;
  }

  /** Moves the editor camera by the held keys, and sends it to the game when it moved. */
  private flyAndSend(): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - (this.lastTick || now)) / 1000);
    this.lastTick = now;
    if (!this.camEntity || !this.camPos || !this.look) return;
    if (this.rmb && this.keys.size) {
      const a = lookAxes(this.look);
      let v: V3 = [0, 0, 0];
      if (this.keys.has("w")) v = add(v, a.fwd);
      if (this.keys.has("s")) v = sub(v, a.fwd);
      if (this.keys.has("d")) v = add(v, a.right);
      if (this.keys.has("a")) v = sub(v, a.right);
      if (this.keys.has("e")) v = add(v, [0, 0, 1]);
      if (this.keys.has("q")) v = sub(v, [0, 0, 1]);
      const fast = this.keys.has("shift") ? 4 : this.keys.has("control") ? 0.25 : 1;
      if (v[0] || v[1] || v[2]) {
        this.camPos = add(this.camPos, mul(norm(v), this.speed * fast * dt));
        this.camDirty = true;
      }
    }
    if (!this.camDirty) return;
    this.camDirty = false;
    const q = qLook(this.look);
    world.move(this.camEntity, { x: this.camPos[0], y: this.camPos[1], z: this.camPos[2] }, { i: q[0], j: q[1], k: q[2], r: q[3] }).catch((err: Error) => this.hooks.log(`Camera move failed: ${err.message}`));
  }

  /** Puts the selection in front of the camera, at a distance that fits it. */
  private frameSelected(): void {
    this.frameObjects(this.chosen());
  }

  private frameObjects(objects: SceneObject[]): void {
    const b = boxOf(objects);
    if (!b || !this.camPos || !this.look) return;
    const size = Math.max(...[0, 1, 2].map((i) => b.max[i] - b.min[i]));
    const centre = mul(add(b.min, b.max), 0.5);
    const fwd = lookAxes(this.look).fwd;
    this.camPos = sub(centre, mul(fwd, Math.max(2, size * 2.5)));
    this.camDirty = true;
  }

  /**
   * The Objects drawer: the camera in front of this object, keeping its heading and looking slightly
   * down. Waits for the camera, since Edit may just have gone on.
   */
  flyTo(object: SceneObject): void {
    this.flyAsk = { object, until: performance.now() + 8000 };
    this.kick();
  }

  /** Selected Node's Look At: the camera stays where it is and turns to face the point. Waits for the camera, since Edit may just have gone on. */
  lookToward(point: V3): void {
    this.lookAsk = { point, until: performance.now() + 8000 };
    this.kick();
  }

  private flyWhenReady(): void {
    if (this.lookAsk) {
      if (performance.now() > this.lookAsk.until) this.lookAsk = undefined;
      else if (this.camEntity && this.camPos && this.look) {
        const l = lookAt(this.camPos, this.lookAsk.point);
        this.look = { yaw: l.yaw, pitch: Math.max(-89, Math.min(89, l.pitch)) };
        this.camDirty = true;
        this.lookAsk = undefined;
      }
    }
    if (!this.flyAsk) return;
    if (performance.now() > this.flyAsk.until) this.flyAsk = undefined;
    else if (this.camEntity && this.camPos && this.look) {
      this.look = { yaw: this.look.yaw, pitch: Math.max(-35, Math.min(-5, this.look.pitch)) };
      this.frameObjects([this.flyAsk.object]);
      this.flyAsk = undefined;
    }
  }

  private onDown(e: PointerEvent): void {
    if (!this.edit || !this.cam) return;
    this.mouse = this.pageXY(e);
    this.last = this.mouse;
    if (this.placing) this.placeSeen = true;
    // Right-click cancels what is in progress, as Esc does: before REDnode 0.52.0 Esc never reaches the
    // page in the game (REDnode took it to leave interactive mode; B3-1 test).
    if (e.button === 2) {
      if (this.drag) this.cancel();
      else if (this.placing && this.camEntity) {
        // A tap cancels on release; a hold looks around (the outline follows what is under the cursor as the camera turns).
        this.rightTap = { at: performance.now(), moved: 0 };
        this.rmb = true;
        this.canvas.setPointerCapture(e.pointerId);
        this.lock();
      } else if (this.placing) {
        // V's own camera (the editor camera off in Settings): nothing to look with, so a right-click cancels.
        this.disarm();
        this.hooks.status("Drop at click cancelled.");
      } else if (this.box) this.box = undefined;
      else if (this.camEntity) {
        // A tap (judged on release) unpicks the world object; a hold looks around.
        this.rightTap = { at: performance.now(), moved: 0 };
        this.rmb = true;
        this.canvas.setPointerCapture(e.pointerId);
        this.lock();
      } else this.hooks.rightTap?.(); // V's own camera: nothing to look with, so a right-click is a tap at once.
      return;
    }
    if (e.button === 1) {
      if (this.camEntity && !this.drag) {
        e.preventDefault();
        this.mmb = true;
        this.canvas.setPointerCapture(e.pointerId);
        this.lock();
      }
      return;
    }
    if (e.button !== 0) return;
    if (this.placing) {
      const then = this.placing;
      this.disarm();
      return then(rayFrom(this.cam, this.mouse[0], this.mouse[1]));
    }
    if (this.drag?.modal) return this.confirm();
    const shift = held(e).shift;
    const h = shift ? undefined : this.handleAt(this.mouse);
    if (h) {
      this.canvas.setPointerCapture(e.pointerId);
      if (h === "ring") this.begin("rotate", false, undefined, true);
      else this.begin("move", false, h);
      return;
    }
    if (shift) {
      // Shift+drag: a box; what is inside is selected on release.
      this.canvas.setPointerCapture(e.pointerId);
      this.box = { x0: this.mouse[0], y0: this.mouse[1], x1: this.mouse[0], y1: this.mouse[1] };
      return;
    }
    this.pick(this.mouse, e);
  }

  private onUp(e: PointerEvent): void {
    if (e.button === 2 || e.button === 1) {
      if (e.button === 2) {
        this.rmb = false;
        const tap = this.rightTap;
        this.rightTap = undefined;
        const tapped = !!tap && performance.now() - tap.at < RightTapMs && tap.moved < RightTapPx;
        if (tapped && this.placing) {
          this.disarm();
          this.hooks.status("Drop at click cancelled.");
        } else if (tapped) this.hooks.rightTap?.();
      } else this.mmb = false;
      if (!this.rmb && !this.mmb) this.unlock();
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Not captured.
      }
      return;
    }
    if (this.box && e.button === 0) {
      this.canvas.releasePointerCapture(e.pointerId);
      this.endBox(e);
      return;
    }
    if (this.drag && !this.drag.modal && e.button === 0) {
      this.canvas.releasePointerCapture(e.pointerId);
      this.confirm();
    }
  }

  /** The objects whose middle is inside the box on screen. A box a few pixels wide is a click. */
  private endBox(e: PointerEvent): void {
    const b = this.box!;
    this.box = undefined;
    const cam = this.cam;
    if (!cam) return;
    if (Math.abs(b.x1 - b.x0) < 4 && Math.abs(b.y1 - b.y0) < 4) return this.pick([b.x1, b.y1], e);
    const [l, r] = [Math.min(b.x0, b.x1), Math.max(b.x0, b.x1)];
    const [t, d] = [Math.min(b.y0, b.y1), Math.max(b.y0, b.y1)];
    const inside = this.objects.filter((o) => {
      // A path: its first point inside the box.
      if (o.kind === "path") {
        const first = this.pathNow(o).points[0];
        const p = first && project(cam, first.position);
        return !!p && p[0] >= l && p[0] <= r && p[1] >= t && p[1] <= d;
      }
      if (!o.entityId) return false;
      const bb = o.bounds ? { min: o.bounds.min as V3, max: o.bounds.max as V3 } : UNIT_BOX;
      const middle = add(o.transform.position as V3, qRotate(o.transform.rotation as Q, mul(add(bb.min, bb.max).map((v, i) => v * o.transform.scale[i]) as V3, 0.5)));
      const p = project(cam, middle);
      return !!p && p[0] >= l && p[0] <= r && p[1] >= t && p[1] <= d;
    });
    this.hooks.pickBox(
      inside.map((o) => o.id),
      { add: held(e).ctrl, single: held(e).alt },
    );
  }

  /** Selects the nearest object under the cursor, or nothing. */
  private pick(p: [number, number], e: { ctrlKey: boolean; shiftKey: boolean; altKey: boolean }): void {
    const cam = this.cam!;
    // B3e: a path's points and line are drawn over everything, so they are picked first: a point picks the
    // path and that point (the gizmo moves it), the line the whole path.
    const onPath = this.pathUnder(p);
    if (onPath) {
      const mods = held(e);
      this.hooks.pick(onPath.id, { toggle: mods.ctrl, single: mods.alt || onPath.index !== undefined });
      this.setPathPoint(onPath.index !== undefined && !mods.ctrl ? { id: onPath.id, index: onPath.index } : undefined);
      return;
    }
    this.setPathPoint(undefined);
    const ray = rayFrom(cam, p[0], p[1]);
    let best: SceneObject | undefined;
    let bestT = Infinity;
    for (const o of this.objects) {
      if (!o.entityId) continue;
      const box = o.bounds ? { min: o.bounds.min as V3, max: o.bounds.max as V3 } : UNIT_BOX;
      const t = rayHitsBox(ray, box, o.transform.position, o.transform.rotation as Q, o.transform.scale as V3);
      if (t !== null && t < bestT) {
        bestT = t;
        best = o;
      }
    }
    const mods = held(e);
    this.hooks.pick(best?.id, { toggle: mods.ctrl, single: mods.alt }, best ? undefined : { o: ray.o, d: ray.d });
  }

  // ---- drags and keys ------------------------------------------------------------------------------

  /**
   * Starts a drag of the selected previews. They all get the same change: moved by the same amount,
   * turned and scaled around their middle. `copy`: a duplicate's move.
   */
  private begin(mode: Mode, modal: boolean, axis?: Axis, ring = false, copy = false): void {
    // B3e: a picked path point is moved (G) or its facing turned (R) on its own.
    const pp = this.pathPoint;
    const path = pp && !copy ? this.objects.find((o) => o.id === pp.id) : undefined;
    if (pp && path) {
      if (mode === "scale") return this.hooks.status("A point has no size: G moves it, R turns its facing.");
      const pt = this.pathNow(path).points[pp.index];
      if (!pt) return;
      const key = `${pp.id}#${pp.index}`;
      const start: SceneTransform = { position: [...pt.position], rotation: [...(pt.facing ?? [0, 0, 0, 1])], scale: [1, 1, 1] };
      this.drag = { ids: [key], starts: new Map([[key, start]]), mode, axis, ring, pivot: [...pt.position] as V3, change: {}, copy: false, x0: this.mouse[0], y0: this.mouse[1], typed: "", modal, moves: 0, started: performance.now(), point: { id: pp.id, index: pp.index, hadFacing: !!pt.facing } };
      this.anchor();
      return;
    }
    const shown = this.objects.filter((o) => this.selected.includes(o.id) && (o.entityId || o.kind === "path"));
    if (!shown.length) return;
    if (mode === "scale" && shown.some((o) => o.kind !== "mesh")) {
      this.hooks.status(shown.length === 1 ? "Only meshes scale; an entity keeps the size its template gives it." : "Only meshes scale, and the selection has an entity: an entity keeps the size its template gives it.");
      return;
    }
    const starts = new Map(shown.map((o) => [o.id, { position: [...o.transform.position], rotation: [...o.transform.rotation], scale: [...o.transform.scale] } as SceneTransform]));
    // Where the gizmo stands (a path by the middle of its points), so a turn goes round what is seen.
    const pivot = this.gizmoAt() ?? centreOf([...starts.values()]);
    this.drag = { ids: shown.map((o) => o.id), starts, mode, axis, ring, pivot, change: {}, copy, x0: this.mouse[0], y0: this.mouse[1], typed: "", modal, moves: 0, started: performance.now() };
    this.anchor();
  }

  /** Records where the drag starts, in the terms its constraint uses. */
  private anchor(): void {
    const d = this.drag!;
    const cam = this.cam!;
    const ray = rayFrom(cam, this.mouse[0], this.mouse[1]);
    const origin = d.pivot;
    d.x0 = this.mouse[0];
    d.y0 = this.mouse[1];
    if (d.mode === "move") {
      if (d.axis) d.s0 = closestOnAxis(ray, origin, AXES[d.axis]) ?? 0;
      else d.p0 = rayOnPlaneZ(ray, origin[2]) ?? origin;
    } else if (d.mode === "rotate") {
      const p = rayOnPlaneZ(ray, origin[2]);
      d.a0 = p ? Math.atan2(p[1] - origin[1], p[0] - origin[0]) : 0;
    } else {
      const c = project(cam, origin);
      d.d0 = c ? Math.max(8, Math.hypot(this.mouse[0] - c[0], this.mouse[1] - c[1])) : 100;
    }
  }

  private dragTo(p: [number, number], snap: boolean): void {
    const d = this.drag!;
    const cam = this.cam;
    if (!cam || d.typed) return;
    const ray = rayFrom(cam, p[0], p[1]);
    const o = d.pivot;
    if (d.mode === "move") {
      let delta: V3 = [0, 0, 0];
      if (d.axis) {
        const t = closestOnAxis(ray, o, AXES[d.axis]);
        if (t === null) return;
        delta = mul(AXES[d.axis], t - (d.s0 ?? 0));
      } else {
        const q = rayOnPlaneZ(ray, o[2]);
        if (!q) return;
        delta = sub(q, d.p0 ?? o);
      }
      if (snap) delta = delta.map((n) => Math.round(n / 0.25) * 0.25) as V3;
      this.apply({ move: delta });
    } else if (d.mode === "rotate") {
      let deg: number;
      if (!d.axis || d.axis === "z") {
        const q = rayOnPlaneZ(ray, o[2]);
        const a = q ? Math.atan2(q[1] - o[1], q[0] - o[0]) : (d.a0 ?? 0) + ((p[0] - d.x0) * Math.PI) / 360;
        deg = ((a - (d.a0 ?? 0)) * 180) / Math.PI;
      } else {
        deg = (p[0] - d.x0) * 0.5;
      }
      if (snap) deg = Math.round(deg / 15) * 15;
      this.apply({ turn: qAxisAngle(AXES[d.axis ?? "z"], deg) });
    } else {
      const c = project(cam, o);
      if (!c) return;
      let f = Math.max(0.01, Math.hypot(p[0] - c[0], p[1] - c[1]) / (d.d0 ?? 100));
      if (snap) f = Math.round(f / 0.25) * 0.25 || 0.25;
      this.apply({ scale: this.factor(f, d.axis) });
    }
  }

  private factor(f: number, axis?: Axis): V3 {
    if (!axis) return [f, f, f];
    const out: V3 = [1, 1, 1];
    out[axis === "x" ? 0 : axis === "y" ? 1 : 2] = f;
    return out;
  }

  /** A change from typed numbers: metres along the locked axis, degrees around it, or a factor. */
  private typedChange(d: Drag): Change | undefined {
    const n = Number(d.typed);
    if (!d.typed || Number.isNaN(n)) return undefined;
    if (d.mode === "move") return { move: mul(AXES[d.axis ?? "z"], n) };
    if (d.mode === "rotate") return { turn: qAxisAngle(AXES[d.axis ?? "z"], n) };
    return { scale: this.factor(n || 1, d.axis) };
  }

  /** Shows a change on the previews: the newest places are sent once a frame, by the frame loop. */
  private apply(c: Change): void {
    const d = this.drag!;
    d.change = c;
    if (d.mode === "scale" && d.ids.length === 1) return; // the box shows a new scale; the mod rebuilds the preview on keep
    this.pending = true;
  }

  /**
   * Sends the previews' newest places without waiting for the answers. REDnode runs every call that
   * is waiting when a game frame starts in that frame, so one move a page frame keeps the objects with
   * the cursor; waiting for each answer let them fall a frame or two behind (B2a test).
   */
  private flushMove(): void {
    const d = this.drag;
    if (!this.pending || !d) return;
    this.pending = false;
    for (const id of d.ids) {
      const o = this.objects.find((x) => x.id === id);
      if (!o?.entityId) continue;
      const p = this.nowOf(d, id);
      d.moves++;
      movePreview(o, p.position, p.rotation).catch((err: Error) => this.hooks.log(`Move failed: ${err.message}`));
    }
  }

  private confirm(): void {
    const d = this.drag;
    if (!d) return;
    if (d.typed) d.change = this.typedChange(d) ?? d.change;
    this.drag = undefined;
    this.hover = undefined;
    this.pending = false;
    // B3e: a point's new place (and facing, when it had one or was turned) goes to the mod in world space.
    if (d.point) {
      const now = this.nowOf(d, d.ids[0]);
      const keepFacing = d.point.hadFacing || d.mode === "rotate";
      const path = this.objects.find((o) => o.id === d.point!.id);
      // Keep the new place until the mod's answer comes, so the point does not jump back meanwhile.
      const pt = path?.path?.points[d.point.index];
      if (path && pt) {
        const local = toPathSpace(path.transform, now.position as V3, keepFacing ? (now.rotation as Q) : undefined);
        path.path!.points[d.point.index] = { ...pt, position: local.position, ...(local.facing ? { facing: local.facing } : {}) };
      }
      this.hooks.path(d.point.id, { op: "set", index: d.point.index, at: now.position as V3, ...(keepFacing ? { facing: now.rotation as Q } : {}) });
      return;
    }
    const secs = (performance.now() - d.started) / 1000;
    if (d.moves > 0) this.hooks.log(`Drag (${d.mode}${d.axis ? ` ${d.axis}` : ""}, ${d.ids.length} object${d.ids.length === 1 ? "" : "s"}): ${d.moves} moves in ${secs.toFixed(1)} s, ${(d.moves / Math.max(secs, 0.001)).toFixed(0)} a second`);
    const items = d.ids.map((id) => ({ id, transform: this.nowOf(d, id) }));
    // Keep the new places until the mod's answer comes, so the gizmo does not jump back meanwhile.
    for (const i of items) {
      const o = this.objects.find((x) => x.id === i.id);
      if (o) o.transform = i.transform;
    }
    this.hooks.commit(items, d.copy);
  }

  private cancel(): void {
    const d = this.drag;
    if (!d) return;
    this.drag = undefined;
    this.pending = false;
    // A duplicate's move: no copy after all (one undo takes the copies out).
    if (d.copy) return this.hooks.undo();
    for (const [id, t] of d.starts) {
      const o = this.objects.find((x) => x.id === id);
      if (o?.entityId) void movePreview(o, t.position, t.rotation).catch(() => undefined);
    }
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.edit) return;
    if (fieldFocused()) return;
    const key = e.key.toLowerCase();
    if (this.rmb && "wasdqe".includes(key)) return; // flying
    if (key === "escape" && this.flight) return this.stopFlight("Fly along stopped.");
    if (key === "escape" && this.placing) {
      this.disarm();
      return this.hooks.status("Drop at click cancelled.");
    }
    if (key === "escape" && this.box) {
      this.box = undefined;
      return;
    }
    if (key === "f" && !this.drag) return this.frameSelected();
    const d = this.drag;
    if (d) {
      if (e.ctrlKey && key.length === 1) return; // Ctrl snaps; Ctrl with a letter is not an axis
      if (key === "escape") return this.cancel();
      if (key === "enter") return this.confirm();
      if (key === "x" || key === "y" || key === "z") {
        d.axis = d.axis === key ? undefined : (key as Axis);
        this.anchor();
        this.apply({});
        return;
      }
      if (/^[0-9.\-]$/.test(e.key)) {
        d.typed += e.key;
        const c = this.typedChange(d);
        if (c) this.apply(c);
        return;
      }
      if (key === "backspace") {
        d.typed = d.typed.slice(0, -1);
        this.apply(this.typedChange(d) ?? {});
      }
      return;
    }
    if (!this.selected.length || !this.cam) return;
    // B3e: P adds a point to the selected path (Shift+P on the surface under the cursor); C and Delete act on the picked point.
    if (!e.ctrlKey && !e.altKey && !e.metaKey && this.selectedPath()) {
      if (key === "p") return this.addPoint(e.shiftKey);
      if (key === "c" && this.pathPoint) return this.toggleJoin();
      if (key === "delete" && this.pathPoint) return this.deletePoint();
    }
    // Ctrl with a letter is the page's (Ctrl+D, Ctrl+G, Ctrl+Z), except Ctrl+E.
    if (key === "e" && e.ctrlKey) {
      e.preventDefault();
      this.hooks.floor(this.selected);
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (key === "g") this.begin("move", true);
    else if (key === "r") this.begin("rotate", true);
    else if (key === "s") this.begin("scale", true);
    else if (key === "delete") this.hooks.remove(this.selected);
  }
}

/** The direction a drag along an axis moves in, for tests and the panel. */
export const axisVector = (a: Axis): V3 => norm(AXES[a]);
