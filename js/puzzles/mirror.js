import * as THREE from 'three';
import { FACE, STANDARD, makeCubie } from '../lib.js';

export const PUZZLE = {
  id: 'mirror',
  name: '镜面魔方',
  category: '异形',
  description: '形状和结构同三阶，但每个小块的尺寸都不同，靠「凸凹层次」而非颜色来还原，贴纸为银色镜面。',
};

// 三阶镜面：每个 cubie 的尺寸由 (x,y,z) 在三个轴的位置决定
const LAYER = { '-1': 0.66, 0: 0.9, 1: 1.5 };

export function build() {
  const root = new THREE.Group();
  const coords = [-1, 0, 1];
  for (const x of coords) {
    for (const y of coords) {
      for (const z of coords) {
        const sx = LAYER[x] + 0.06;
        const sy = LAYER[y] + 0.06;
        const sz = LAYER[z] + 0.06;
        const cubie = makeCubie([sx, sy, sz], {
          [FACE.U]: STANDARD.silver,
          [FACE.D]: STANDARD.silver,
          [FACE.F]: STANDARD.silver,
          [FACE.B]: STANDARD.silver,
          [FACE.L]: STANDARD.silver,
          [FACE.R]: STANDARD.silver,
        });
        cubie.position.set(x * 1.2, y * 1.2, z * 1.2);
        root.add(cubie);
      }
    }
  }
  return root;
}
