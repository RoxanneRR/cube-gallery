const EPSILON = 1e-8;

const add = (a, b) => a.map((value, index) => value + b[index]);
const sub = (a, b) => a.map((value, index) => value - b[index]);
const scale = (v, factor) => v.map((value) => value * factor);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (v) => Math.hypot(...v);
const normalize = (v) => scale(v, 1 / length(v));

function samePoint(a, b) {
  return Math.abs(a[0] - b[0]) < EPSILON && Math.abs(a[1] - b[1]) < EPSILON && Math.abs(a[2] - b[2]) < EPSILON;
}

function uniquePoints(points) {
  const result = [];
  for (const point of points) if (!result.some((candidate) => samePoint(point, candidate))) result.push(point);
  return result;
}

function clipPolygon(points, normal, offset, keepPositive, intersections) {
  const output = [];
  const inside = (distance) => keepPositive ? distance >= -EPSILON : distance <= EPSILON;
  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const dc = dot(normal, current) - offset;
    const dn = dot(normal, next) - offset;
    const currentInside = inside(dc), nextInside = inside(dn);
    if (currentInside) output.push([...current]);
    if (currentInside !== nextInside) {
      const t = dc / (dc - dn);
      const point = add(current, scale(sub(next, current), t));
      output.push(point);
      intersections.push(point);
    }
  }
  return uniquePoints(output);
}

function orderCap(points, normal, keepPositive) {
  const center = scale(points.reduce(add, [0, 0, 0]), 1 / points.length);
  const helper = Math.abs(normal[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  const u = normalize(cross(normal, helper));
  const v = cross(normal, u);
  const ordered = [...points].sort((a, b) => {
    const da = sub(a, center), db = sub(b, center);
    return Math.atan2(dot(da, v), dot(da, u)) - Math.atan2(dot(db, v), dot(db, u));
  });
  // Positive half-space has an outward cap normal opposite to plane normal.
  if (keepPositive) ordered.reverse();
  return ordered;
}

export function classifyPolyhedron(polyhedron, plane) {
  let positive = false, negative = false;
  for (const face of polyhedron.faces) for (const point of face.points) {
    const distance = dot(plane.normal, point) - plane.offset;
    if (distance > EPSILON) positive = true;
    if (distance < -EPSILON) negative = true;
  }
  return positive && negative ? 0 : positive ? 1 : negative ? -1 : 0;
}

export function clipPolyhedron(polyhedron, plane, keepPositive) {
  const intersections = [];
  const faces = [];
  for (const face of polyhedron.faces) {
    const points = clipPolygon(face.points, plane.normal, plane.offset, keepPositive, intersections);
    if (points.length >= 3) faces.push({ ...face, points });
  }
  const cap = uniquePoints(intersections);
  if (cap.length >= 3) faces.push({ points: orderCap(cap, plane.normal, keepPositive), surfaceId: null, color: null });
  return { faces };
}

export function cutPolyhedra(polyhedra, planes) {
  let pieces = polyhedra;
  for (const plane of planes) {
    const next = [];
    for (const piece of pieces) {
      const classification = classifyPolyhedron(piece, plane);
      if (classification === 0) {
        const positive = clipPolyhedron(piece, plane, true);
        const negative = clipPolyhedron(piece, plane, false);
        if (positive.faces.length) next.push(positive);
        if (negative.faces.length) next.push(negative);
      } else {
        next.push(piece);
      }
    }
    pieces = next;
  }
  return pieces;
}

export function polyhedronCentroid(polyhedron) {
  const points = uniquePoints(polyhedron.faces.flatMap((face) => face.points));
  return scale(points.reduce(add, [0, 0, 0]), 1 / points.length);
}

export function normalizePlane(normal, offset) {
  const magnitude = length(normal);
  return { normal: scale(normal, 1 / magnitude), offset: offset / magnitude };
}
