import * as THREE from 'three';
import {
  STANDARD,
  centroid3,
  makeControllerPiece,
  makeSurfacePiece,
  resinPlasticMaterial,
  resinStickerMaterial,
} from '../lib.js';
import { createTwistyController } from '../engine/twisty-controller.js';

export const PUZZLE = {
  id: 'pyraminx',
  name: '金字塔魔方',
  category: '异形',
  description: '正四面体形状，每个面由 1 个中心三角与 3 个角三角组成，是最常见的四面体魔方。',
};

// 正四面体四个顶点（标准坐标，外接球半径 1，整体缩放 S）
const S = 1.6;
const A = new THREE.Vector3(0, S, 0);
const B = new THREE.Vector3(0, -S / 3, (2 * Math.SQRT2 / 3) * S);
const C = new THREE.Vector3((2 * Math.SQRT2 / 3) * S, -S / 3, -(Math.SQRT2 / 3) * S);
const D = new THREE.Vector3(-(2 * Math.SQRT2 / 3) * S, -S / 3, -(Math.SQRT2 / 3) * S);

const COLORS = [STANDARD.yellow, STANDARD.blue, STANDARD.green, STANDARD.red];
// 四个面（顶点顺序任意，法线朝外由顶点顺序决定）
const FACES = [
  [A, B, C],
  [A, C, D],
  [A, D, B],
  [B, D, C],
];

function triNormal(a, b, c) {
  return new THREE.Vector3()
    .crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a))
    .normalize();
}

// 把面内三角形顶点转成 3D（以面心 o 为原点，u/v 为面内正交基）
function to3d(o, u, v, x, y) {
  return new THREE.Vector3(o.x + u.x * x + v.x * y, o.y + u.y * x + v.y * y, o.z + u.z * x + v.z * y);
}

export function build() {
  const pieces = [];

  // 塑料实体（每个面一个三角形，flatShading 得到棱角分明的四面体）
  const bodyGeo = new THREE.BufferGeometry();
  const pos = [];
  for (const [v0, v1, v2] of FACES) {
    for (const point of [v0, v1, v2]) {
      pos.push(point.x * 0.86, point.y * 0.86, point.z * 0.86);
    }
  }
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const core = new THREE.Mesh(bodyGeo, resinPlasticMaterial());

  FACES.forEach(([v0, v1, v2], fi) => {
    const o = new THREE.Vector3().add(v0).add(v1).add(v2).divideScalar(3);
    const n = triNormal(v0, v1, v2);
    const u = new THREE.Vector3().subVectors(v1, v0).normalize();
    const v = new THREE.Vector3().crossVectors(n, u).normalize();
    // 面内坐标
    const p0 = [u.dot(v0) - u.dot(o), v.dot(v0) - v.dot(o)];
    const p1 = [u.dot(v1) - u.dot(o), v.dot(v1) - v.dot(o)];
    const p2 = [u.dot(v2) - u.dot(o), v.dot(v2) - v.dot(o)];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

    // 中心三角（三条边中点）
    const centerTri = [mid(p0, p1), mid(p1, p2), mid(p2, p0)];
    // 三个角三角
    const tipTris = [
      [p0, mid(p0, p1), mid(p2, p0)],
      [p1, mid(p0, p1), mid(p1, p2)],
      [p2, mid(p1, p2), mid(p2, p0)],
    ];

    const color = COLORS[fi];
    const centerPoints = centerTri.map(([x, y]) => to3d(o, u, v, x, y));
    pieces.push(makeControllerPiece(makeSurfacePiece(centerPoints, n, color, {
      gap: 0.86,
      depth: 0.11,
      stickerInset: 0.94,
      bevel: 0.08,
      bevelDepth: 0.025,
      bevelLift: 0.015,
      bodyMaterial: resinPlasticMaterial(),
      surfaceMaterial: resinStickerMaterial(color),
    }), centroid3(centerPoints), `face-${fi}-center`));
    tipTris.forEach((tri, tipIndex) => {
      const tipPoints = tri.map(([x, y]) => to3d(o, u, v, x, y));
      pieces.push(makeControllerPiece(makeSurfacePiece(tipPoints, n, color, {
        gap: 0.86,
        depth: 0.11,
        stickerInset: 0.94,
        bevel: 0.08,
        bevelDepth: 0.025,
        bevelLift: 0.015,
        bodyMaterial: resinPlasticMaterial(),
        surfaceMaterial: resinStickerMaterial(color),
        // Edges 0 and 2 lie on the tetrahedron's outer edges. Leaving them
        // open avoids a perpendicular end cap where the neighboring face meets.
        skipSideEdges: [0, 2],
      }), centroid3(tipPoints), `face-${fi}-tip-${tipIndex}`));
    });
  });

  const moves = [['U', A], ['F', B], ['R', C], ['L', D]].map(([id, vertex]) => {
    const axis = vertex.clone().normalize().toArray();
    return {
      id, axis, angle: -2 * Math.PI / 3,
      select: (position) => position.reduce((sum, value, i) => sum + value * axis[i], 0) > S / 3,
    };
  });
  const controller = createTwistyController({ pieces, moves, scrambleLength: 18 });
  controller.object3D.add(core);
  return controller;
}
