import * as THREE from 'three';
import { STANDARD, darkPlasticMaterial, makeSurfacePiece } from '../lib.js';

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
  const root = new THREE.Group();
  const darkPlastic = darkPlasticMaterial();
  root.add(new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.66, 1.66), darkPlastic));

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
    root.add(makeSurfacePiece(center, n, color, {
      gap: 0.965,
      depth: 0.205,
      stickerInset: 0.965,
      bodyMaterial: darkPlastic,
    }));

    // Each corner occupies the triangle between a cube corner and the two
    // adjacent edge midpoints. Together these five regions tile the full face.
    for (const [si, sj] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
      const tri = [pt(si * HALF, sj * HALF), pt(si * HALF, 0), pt(0, sj * HALF)];
      root.add(makeSurfacePiece(tri, n, color, {
        gap: 0.955,
        depth: 0.205,
        stickerInset: 0.955,
        bodyMaterial: darkPlastic,
      }));
    }
  });
  return root;
}
