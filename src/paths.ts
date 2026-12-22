// Paths (B3e, docs/paths.md): a row of points in the world, joined smooth or at corners, for EDGEdirector's
// camera and other tools. REDnode-free, so the smoke test, the page and the command line run the same curve.
//
// The curve: between two corners a straight line; any segment with a smooth end is a cubic Bézier whose handle
// at a smooth point follows the centripetal Catmull-Rom tangent through its neighbours (α = 0.5), so the curve
// passes through every point without loops or overshoot. At a corner the handle is the point itself. An open
// path's missing neighbour at either end is the next point mirrored through the end point.

import { add, len, mul, qMul, qNorm, qRotate, sub, type Q, type V3 } from "./math";
import type { PathData, PathPoint, SceneTransform } from "./protocol";

export type { Join, PathData, PathPoint } from "./protocol";

/** A segment as a cubic Bézier: its start, the start's handle, the end's handle, its end. */
export interface Segment {
  from: number;
  to: number;
  p: [V3, V3, V3, V3];
}

const Alpha = 0.5;
const Tiny = 1e-6;

/** The segments of a path: one per pair of points in order, and the last back to the first when closed. */
export function segmentsOf(path: PathData): Segment[] {
  const pts = path.points;
  const n = pts.length;
  if (n < 2) return [];
  const closed = !!path.closed && n > 2;
  const count = closed ? n : n - 1;
  const at = (i: number) => pts[((i % n) + n) % n].position;
  const out: Segment[] = [];
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % n;
    const p1 = at(i);
    const p2 = at(j);
    // The neighbours: the points either side, or at an open end the far point mirrored through the end.
    const p0 = closed || i > 0 ? at(i - 1) : sub(mul(p1, 2), p2);
    const p3 = closed || j < n - 1 ? at(j + 1) : sub(mul(p2, 2), p1);
    const smooth1 = (pts[i].join ?? "smooth") === "smooth";
    const smooth2 = (pts[j].join ?? "smooth") === "smooth";
    const d1 = Math.pow(len(sub(p1, p0)), Alpha);
    const d2 = Math.pow(len(sub(p2, p1)), Alpha);
    const d3 = Math.pow(len(sub(p3, p2)), Alpha);
    let b1: V3 = p1;
    let b2: V3 = p2;
    if (d2 > Tiny) {
      if (smooth1) b1 = d1 > Tiny ? mul(add(add(mul(p2, d1 * d1), mul(p0, -d2 * d2)), mul(p1, 2 * d1 * d1 + 3 * d1 * d2 + d2 * d2)), 1 / (3 * d1 * (d1 + d2))) : add(p1, mul(sub(p2, p1), 1 / 3));
      if (smooth2) b2 = d3 > Tiny ? mul(add(add(mul(p1, d3 * d3), mul(p3, -d2 * d2)), mul(p2, 2 * d3 * d3 + 3 * d3 * d2 + d2 * d2)), 1 / (3 * d3 * (d3 + d2))) : add(p2, mul(sub(p1, p2), 1 / 3));
    }
    out.push({ from: i, to: j, p: [p1, b1, b2, p2] });
  }
  return out;
}

/** A place on a segment, u from 0 to 1. */
export function bezier(s: Segment, u: number): V3 {
  const [a, b, c, d] = s.p;
  const v = 1 - u;
  return add(add(mul(a, v * v * v), mul(b, 3 * v * v * u)), add(mul(c, 3 * v * u * u), mul(d, u * u * u)));
}

/** One place along the path, as the samples keep it. */
export interface PathSample {
  at: V3;
  /** Metres from the path's start. */
  along: number;
  /** The segment, and how far through it (0 to 1). */
  segment: number;
  u: number;
}

/** Places along the path, `perSegment` to a segment (the first point included), with the distance to each. */
export function samplePath(path: PathData, perSegment = 32): PathSample[] {
  const segs = segmentsOf(path);
  if (!segs.length) return path.points.length ? [{ at: path.points[0].position, along: 0, segment: 0, u: 0 }] : [];
  const out: PathSample[] = [{ at: segs[0].p[0], along: 0, segment: 0, u: 0 }];
  segs.forEach((s, k) => {
    const straight = (path.points[s.from].join ?? "smooth") === "corner" && (path.points[s.to].join ?? "smooth") === "corner";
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

/** The path's length in metres (along its samples). */
export function pathLength(path: PathData): number {
  const s = samplePath(path);
  return s.length ? s[s.length - 1].along : 0;
}

/** Spherical blend between two rotations. */
export function slerp(a: Q, b: Q, t: number): Q {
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

/** The facing on a segment: the two points' facings blended, the one that has one, or none. */
function facingOn(path: PathData, s: Segment, u: number): Q | undefined {
  const a = path.points[s.from].facing;
  const b = path.points[s.to].facing;
  if (a && b) return slerp(a, b, u);
  return a ?? b;
}

/** A place a distance along the path, with its facing (when the points have one) and the way the path goes there. */
export function pointAt(path: PathData, distance: number, samples = samplePath(path)): { at: V3; facing?: Q; tangent: V3 } | undefined {
  if (!samples.length) return undefined;
  const segs = segmentsOf(path);
  const d = Math.max(0, Math.min(distance, samples[samples.length - 1].along));
  let i = 1;
  while (i < samples.length - 1 && samples[i].along < d) i++;
  const a = samples[Math.max(0, i - 1)];
  const b = samples[Math.min(samples.length - 1, i)];
  const span = b.along - a.along;
  const f = span > Tiny ? (d - a.along) / span : 0;
  const at = add(a.at, mul(sub(b.at, a.at), f));
  const tangent = span > Tiny ? mul(sub(b.at, a.at), 1 / span) : ([0, 1, 0] as V3);
  if (!segs.length) return { at, facing: path.points[0]?.facing, tangent };
  const seg = segs[b.segment];
  const u = b.segment === a.segment ? a.u + (b.u - a.u) * f : b.u * f;
  return { at, facing: facingOn(path, seg, u), tangent };
}

/** Places and facings every `step` metres from the start, the end included: what a tool plays. */
export function resample(path: PathData, step: number): { at: V3; facing?: Q; along: number }[] {
  const samples = samplePath(path);
  const total = samples.length ? samples[samples.length - 1].along : 0;
  const out: { at: V3; facing?: Q; along: number }[] = [];
  const s = Math.max(0.05, step);
  for (let d = 0; d < total; d += s) {
    const p = pointAt(path, d, samples)!;
    out.push({ at: p.at, ...(p.facing ? { facing: p.facing } : {}), along: d });
  }
  const end = pointAt(path, total, samples);
  if (end) out.push({ at: end.at, ...(end.facing ? { facing: end.facing } : {}), along: total });
  return out;
}

/** The path in world space: each point placed by the object's transform (scale, then turn, then move). */
export function pathInWorld(path: PathData, t: SceneTransform): PathData {
  const rot = t.rotation as Q;
  const s = t.scale as V3;
  return {
    closed: path.closed,
    points: path.points.map((p) => ({
      position: add(t.position as V3, qRotate(rot, [p.position[0] * s[0], p.position[1] * s[1], p.position[2] * s[2]])),
      ...(p.join ? { join: p.join } : {}),
      ...(p.facing ? { facing: qNorm(qMul(rot, p.facing)) } : {}),
    })),
  };
}

/** The inverse: a world place and facing into the path's own space. */
export function toPathSpace(t: SceneTransform, world: V3, facing?: Q): { position: V3; facing?: Q } {
  const r = t.rotation as Q;
  const inv: Q = [-r[0], -r[1], -r[2], r[3]];
  const local = qRotate(inv, sub(world, t.position as V3));
  const s = t.scale as V3;
  const position: V3 = [local[0] / (s[0] || 1), local[1] / (s[1] || 1), local[2] / (s[2] || 1)];
  return { position, ...(facing ? { facing: qNorm(qMul(inv, facing)) } : {}) };
}

/** A path read from a scene file, or none: points with three numbers each, joins and facings only when well formed. */
export function readPath(data: unknown): PathData | undefined {
  if (!data || typeof data !== "object") return undefined;
  const d = data as { closed?: unknown; points?: unknown };
  if (!Array.isArray(d.points)) return undefined;
  const nums = (a: unknown, n: number) => Array.isArray(a) && a.length === n && a.every((v) => typeof v === "number" && Number.isFinite(v));
  const points: PathPoint[] = [];
  for (const p of d.points as unknown[]) {
    const q = p as { position?: unknown; join?: unknown; facing?: unknown };
    if (!q || !nums(q.position, 3)) continue;
    points.push({
      position: [...(q.position as number[])] as V3,
      ...(q.join === "corner" || q.join === "smooth" ? { join: q.join } : {}),
      ...(nums(q.facing, 4) ? { facing: [...(q.facing as number[])] as Q } : {}),
    });
  }
  return { ...(d.closed === true ? { closed: true } : {}), points };
}
