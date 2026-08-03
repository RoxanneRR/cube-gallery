import * as THREE from 'three';
import { STANDARD, flatPlasticMaterial, polygonSticker, centroid3, makeControllerPiece, makeSurfacePiece } from '../lib.js';
import { createTwistyController } from '../engine/twisty-controller.js';

export const PUZZLE = {
  id: 'megaminx',
  name: '五魔方',
  category: '异形',
  description: '正十二面体形状，每个五边形面由 1 个中心与 5 个角小五边形组成，共 12 个面。',
};

// 五魔方 12 面颜色
const MEGA_COLORS = [
  STANDARD.white, STANDARD.yellow, STANDARD.red, STANDARD.orange,
  STANDARD.blue, STANDARD.green, STANDARD.lightBlue, STANDARD.pink,
  STANDARD.purple, STANDARD.lime, STANDARD.grey, STANDARD.brown,
];

const RADIUS = 1.7;

function buildLegacy() {
  const root = new THREE.Group();

  // 塑料实体：正十二面体
  const bodyGeo = new THREE.DodecahedronGeometry(RADIUS, 0);
  root.add(new THREE.Mesh(bodyGeo, flatPlasticMaterial()));

  // 36 个三角形（每 3 个顶点一个三角，法线朝外）
  const pos = bodyGeo.attributes.position;
  const tris = [];
  for (let t = 0; t < pos.count / 3; t++) {
    const pts = [];
    for (let i = 0; i < 3; i++) {
      const idx = t * 3 + i;
      pts.push(new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)));
    }
    tris.push(pts);
  }

  // 按法线方向聚合成五边形面（每个五边形面 = 3 个三角形，共 12 面）
  const faces = [];
  const used = new Array(tris.length).fill(false);
  for (let i = 0; i < tris.length; i++) {
    if (used[i]) continue;
    const n = faceNormal(tris[i]);
    const group = [i];
    used[i] = true;
    for (let j = i + 1; j < tris.length; j++) {
      if (used[j]) continue;
      if (faceNormal(tris[j]).dot(n) > 0.99) {
        group.push(j);
        used[j] = true;
      }
    }
    // 五边形面 = 合并三角形顶点，去重
    const verts = [];
    for (const gi of group) {
      for (const p of tris[gi]) {
        if (!verts.some((v) => v.distanceToSquared(p) < 1e-8)) verts.push(p);
      }
    }
    faces.push(verts);
  }

  // 对每个面，确保顶点按角度排序（凸五边形）
  faces.forEach((face, fi) => {
    const c = centroid3(face);
    const n = faceNormalFace(face);
    // 面内正交基
    const u = face[0].clone().sub(c).normalize();
    const w = new THREE.Vector3().crossVectors(n, u);
    face.sort((a, b) => Math.atan2(w.dot(a.clone().sub(c)), u.dot(a.clone().sub(c))) - Math.atan2(w.dot(b.clone().sub(c)), u.dot(b.clone().sub(c))));

    const color = MEGA_COLORS[fi];

    // 中心小五边形（向形心收缩 55%）
    const centerPts = face.map((p) => p.clone().lerp(c, 0.55));

    // 5 个角贴纸：五边形 = [顶点方向, 中心五边形相邻两角, 两角之间的边内点]
    const corners = [];
    for (let i = 0; i < 5; i++) {
      const p = face[i];
      const prev = face[(i + 4) % 5];
      const next = face[(i + 1) % 5];
      const cp = centerPts[i];
      const cn = centerPts[(i + 1) % 5];
      corners.push([
        p.clone().lerp(c, 0.08),
        cn.clone().lerp(p, 0.28),
        next.clone().lerp(c, 0.80),
        prev.clone().lerp(c, 0.80),
        cp.clone().lerp(p, 0.28),
      ]);
    }

    root.add(polygonSticker(color, centerPts, n, 0.82));
    for (const quad of corners) root.add(polygonSticker(color, quad, n, 0.82));
  });

  return root;
}

function faceNormal(tri) {
  const a = tri[0], b = tri[1], c = tri[2];
  return new THREE.Vector3()
    .crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a))
    .normalize();
}


function dodecahedronFaces(geometry) {
  const position = geometry.attributes.position;
  const triangles = [];
  for (let offset = 0; offset < position.count; offset += 3) {
    const triangle = [];
    for (let i = 0; i < 3; i++) {
      const index = offset + i;
      triangle.push(new THREE.Vector3(
        position.getX(index),
        position.getY(index),
        position.getZ(index),
      ));
    }
    triangles.push(triangle);
  }

  const groups = [];
  for (const triangle of triangles) {
    const normal = faceNormal(triangle);
    let group = groups.find((entry) => entry.normal.dot(normal) > 0.999);
    if (!group) {
      group = { normal, triangles: [] };
      groups.push(group);
    }
    group.triangles.push(triangle);
  }

  return groups.map(({ normal, triangles: faceTriangles }) => {
    const vertices = [];
    for (const triangle of faceTriangles) {
      for (const point of triangle) {
        if (!vertices.some((vertex) => vertex.distanceToSquared(point) < 1e-8)) {
          vertices.push(point);
        }
      }
    }
    const center = centroid3(vertices);
    const u = vertices[0].clone().sub(center).normalize();
    const v = new THREE.Vector3().crossVectors(normal, u).normalize();
    vertices.sort((a, b) => {
      const da = a.clone().sub(center);
      const db = b.clone().sub(center);
      return Math.atan2(v.dot(da), u.dot(da)) - Math.atan2(v.dot(db), u.dot(db));
    });
    return { vertices, center, normal };
  });
}

export function build() {
  const pieces = [];
  const surfaceGeometry = new THREE.DodecahedronGeometry(RADIUS, 0);
  const coreGeometry = new THREE.DodecahedronGeometry(RADIUS - 0.2, 0);
  const core = new THREE.Mesh(coreGeometry, flatPlasticMaterial());
  const faces = dodecahedronFaces(surfaceGeometry);
  const addPiece = (points, normal, color, options, id) => {
    pieces.push(makeControllerPiece(
      makeSurfacePiece(points, normal, color, options),
      centroid3(points),
      id,
    ));
  };

  faces.forEach(({ vertices, center, normal }, faceIndex) => {
    const color = MEGA_COLORS[faceIndex];
    const inner = vertices.map((point) => point.clone().lerp(center, 0.58));
    const edgeCut = 0.34;

    addPiece(inner, normal, color, {
      gap: 0.94, depth: 0.2, stickerInset: 0.9,
    }, `face-${faceIndex}-center`);

    for (let i = 0; i < 5; i++) {
      const next = (i + 1) % 5;
      const previous = (i + 4) % 5;
      const edgeStart = vertices[i].clone().lerp(vertices[next], edgeCut);
      const edgeEnd = vertices[i].clone().lerp(vertices[next], 1 - edgeCut);
      const previousCut = vertices[previous].clone().lerp(vertices[i], 1 - edgeCut);

      const edgePiece = [edgeStart, edgeEnd, inner[next], inner[i]];
      const cornerPiece = [vertices[i], edgeStart, inner[i], previousCut];
      addPiece(edgePiece, normal, color, {
        gap: 0.92, depth: 0.2, stickerInset: 0.86,
      }, `face-${faceIndex}-edge-${i}`);
      addPiece(cornerPiece, normal, color, {
        gap: 0.9, depth: 0.2, stickerInset: 0.84,
      }, `face-${faceIndex}-corner-${i}`);
    }
  });

  surfaceGeometry.dispose();
  const moves = faces.map(({ normal }, faceIndex) => ({
    id: `M${faceIndex + 1}`,
    axis: normal.toArray(),
    angle: -2 * Math.PI / 5,
    select: (position) => position.reduce((sum, value, i) => sum + value * normal.getComponent(i), 0) > RADIUS * 0.48,
  }));
  const controller = createTwistyController({ pieces, moves, scrambleLength: 30 });
  controller.object3D.add(core);
  return controller;
}
function faceNormalFace(pts) {
  const n = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) n.add(new THREE.Vector3().crossVectors(pts[i], pts[(i + 1) % pts.length]));
  return n.normalize();
}
