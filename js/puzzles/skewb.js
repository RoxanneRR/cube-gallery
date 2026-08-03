import * as THREE from 'three';
import { STANDARD, plasticMaterial, makeSurfacePiece, centroid3, makeControllerPiece } from '../lib.js';
import { createTwistyController } from '../engine/twisty-controller.js';

export const PUZZLE = {
  id: 'skewb',
  name: '斜转魔方',
  category: '异形',
  description: '沿 4 条体对角线切割的立方体，转动方式与三阶完全不同，是入门级异形魔方。',
};

// 六个面的朝向与面内两条轴
const FACES = [
  { axis: 2, sign: 1, i: 0, j: 1 }, // +z 前
  { axis: 2, sign: -1, i: 0, j: 1 }, // -z 后
  { axis: 0, sign: 1, i: 1, j: 2 }, // +x 右
  { axis: 0, sign: -1, i: 1, j: 2 }, // -x 左
  { axis: 1, sign: 1, i: 0, j: 2 }, // +y 上
  { axis: 1, sign: -1, i: 0, j: 2 }, // -y 下
];
// Match the familiar display orientation: blue front, red right, yellow top.
const COLORS = [STANDARD.blue, STANDARD.green, STANDARD.red, STANDARD.orange, STANDARD.yellow, STANDARD.white];

const HALF = 1.0;
const STICK = 1.03; // 贴纸顶点位置（大于塑料体 HALF，使其在表面之上）

export function build() {
  const resinPlastic = plasticMaterial();
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.66, 1.66), resinPlastic);
  const pieces = [];
  const addPiece = (points, normal, color, options, id) => {
    const surface = makeSurfacePiece(points, normal, color, options);
    pieces.push(makeControllerPiece(surface, centroid3(points), id));
  };

  FACES.forEach(({ axis, sign, i, j }, fi) => {
    const color = COLORS[fi];
    const n = new THREE.Vector3().setComponent(axis, sign);
    const pt = (vi, vj) => {
      const v = new THREE.Vector3();
      v.setComponent(axis, sign * STICK);
      v.setComponent(i, vi);
      v.setComponent(j, vj);
      return v;
    };
    // A Skewb center is a diamond whose vertices lie on the four edge midpoints.
    const center = [pt(0, HALF), pt(HALF, 0), pt(0, -HALF), pt(-HALF, 0)];
    addPiece(center, n, color, {
      gap: 0.965,
      depth: 0.205,
      stickerInset: 0.965,
      bodyMaterial: resinPlastic,
    }, `face-${fi}-center`);

    // Each corner occupies the triangle between a cube corner and the two
    // adjacent edge midpoints. Together these five regions tile the full face.
    for (const [si, sj] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
      const tri = [pt(si * HALF, sj * HALF), pt(si * HALF, 0), pt(0, sj * HALF)];
      addPiece(tri, n, color, {
        gap: 0.955,
        depth: 0.205,
        stickerInset: 0.955,
        bodyMaterial: resinPlastic,
      }, `face-${fi}-${si}-${sj}`);
    }
  });
  const axes = [
    ['A', [1, 1, 1]], ['B', [-1, 1, 1]],
    ['C', [-1, -1, 1]], ['D', [1, -1, 1]],
    ['E', [-1, -1, -1]], ['F', [1, -1, -1]],
    ['G', [1, 1, -1]], ['H', [-1, 1, -1]],
  ];
  const moves = axes.map(([id, axis]) => ({
    id, axis, angle: -2 * Math.PI / 3,
    select: (position) => position.reduce((sum, value, i) => sum + value * axis[i], 0) > 0.45,
  }));
  const controller = createTwistyController({ pieces, moves, scrambleLength: 20 });
  controller.object3D.add(core);
  return controller;
}
