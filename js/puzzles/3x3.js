import * as THREE from 'three';
import { FACE, STANDARD, makeCrystalCubie } from '../lib.js';

export const PUZZLE = {
  id: '3x3',
  name: '三阶魔方',
  category: '正阶',
  description: '最经典、最普及的魔方。每面 3×3 共 9 个小块，六个面分别是一种颜色。',
};

export function build() {
  const root = new THREE.Group();
  const size = 1;
  const coords = [-1, 0, 1];

  for (const x of coords) {
    for (const y of coords) {
      for (const z of coords) {
        const colors = {};
        if (y === 1) colors[FACE.U] = STANDARD.white;
        if (y === -1) colors[FACE.D] = STANDARD.yellow;
        if (z === 1) colors[FACE.F] = STANDARD.green;
        if (z === -1) colors[FACE.B] = STANDARD.blue;
        if (x === 1) colors[FACE.R] = STANDARD.red;
        if (x === -1) colors[FACE.L] = STANDARD.orange;
        const cubie = makeCrystalCubie(size, colors);
        cubie.position.set(x * size, y * size, z * size);
        root.add(cubie);
      }
    }
  }
  return root;
}
