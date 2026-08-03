import * as THREE from 'three';
import { FACE, STANDARD, makeCrystalCubie } from '../lib.js';

export const PUZZLE = {
  id: '4x4',
  name: '四阶魔方',
  category: '正阶',
  description: '每面 4×4 共 16 个小块，比三阶更大、结构更复杂，是偶数阶魔方的代表。',
};

export function build() {
  const root = new THREE.Group();
  const size = 1;
  const coords = [-1.5, -0.5, 0.5, 1.5];

  for (const x of coords) {
    for (const y of coords) {
      for (const z of coords) {
        const colors = {};
        if (y === 1.5) colors[FACE.U] = STANDARD.white;
        if (y === -1.5) colors[FACE.D] = STANDARD.yellow;
        if (z === 1.5) colors[FACE.F] = STANDARD.green;
        if (z === -1.5) colors[FACE.B] = STANDARD.blue;
        if (x === 1.5) colors[FACE.R] = STANDARD.red;
        if (x === -1.5) colors[FACE.L] = STANDARD.orange;
        const cubie = makeCrystalCubie(size, colors);
        cubie.position.set(x * size, y * size, z * size);
        root.add(cubie);
      }
    }
  }
  return root;
}
