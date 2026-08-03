import * as THREE from 'three';
import { STANDARD, flatPlasticMaterial, makeSurfacePiece } from '../lib.js';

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
const COLORS = [STANDARD.green, STANDARD.blue, STANDARD.red, STANDARD.orange, STANDARD.white, STANDARD.yellow];

const HALF = 1.0;
const CENTER = 0.5; // 中心方块半宽
const STICK = 1.03; // 贴纸顶点位置（大于塑料体 HALF，使其在表面之上）

export function build() {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.64, 1.64), flatPlasticMaterial()));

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
    // 中心方块贴纸
    const sq = [pt(CENTER, CENTER), pt(CENTER, -CENTER), pt(-CENTER, -CENTER), pt(-CENTER, CENTER)];
    root.add(makeSurfacePiece(sq, n, color, { gap: 0.94, depth: 0.2, stickerInset: 0.86 }));
    // 四个角三角贴纸
    for (const [si, sj] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
      const tri = [pt(si, sj), pt(si, sj * CENTER), pt(si * CENTER, sj)];
      root.add(makeSurfacePiece(tri, n, color, { gap: 0.92, depth: 0.2, stickerInset: 0.82 }));
    }
  });
  return root;
}
