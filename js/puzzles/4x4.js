import * as THREE from 'three';
import { FACE, STANDARD, makeCrystalCubie } from '../lib.js';
import { createTwistyController } from '../engine/twisty-controller.js';

export const PUZZLE = {
  id: '4x4',
  name: '四阶魔方',
  category: '正阶',
  description: '每面 4×4 共 16 个小块，比三阶更大、结构更复杂，是偶数阶魔方的代表。',
};

export function build() {
  const size = 1;
  const coords = [-1.5, -0.5, 0.5, 1.5];
  const pieces = [];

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
        pieces.push({ id: `${x},${y},${z}`, position: [x, y, z], object: cubie });
      }
    }
  }
  const moves = [
    { id: 'R', axis: [1, 0, 0], angle: -Math.PI / 2, select: ([x]) => x === 1.5 },
    { id: '2R', axis: [1, 0, 0], angle: -Math.PI / 2, select: ([x]) => x === 0.5 },
    { id: 'L', axis: [1, 0, 0], angle: Math.PI / 2, select: ([x]) => x === -1.5 },
    { id: '2L', axis: [1, 0, 0], angle: Math.PI / 2, select: ([x]) => x === -0.5 },
    { id: 'U', axis: [0, 1, 0], angle: -Math.PI / 2, select: ([, y]) => y === 1.5 },
    { id: '2U', axis: [0, 1, 0], angle: -Math.PI / 2, select: ([, y]) => y === 0.5 },
    { id: 'D', axis: [0, 1, 0], angle: Math.PI / 2, select: ([, y]) => y === -1.5 },
    { id: '2D', axis: [0, 1, 0], angle: Math.PI / 2, select: ([, y]) => y === -0.5 },
    { id: 'F', axis: [0, 0, 1], angle: -Math.PI / 2, select: ([, , z]) => z === 1.5 },
    { id: '2F', axis: [0, 0, 1], angle: -Math.PI / 2, select: ([, , z]) => z === 0.5 },
    { id: 'B', axis: [0, 0, 1], angle: Math.PI / 2, select: ([, , z]) => z === -1.5 },
    { id: '2B', axis: [0, 0, 1], angle: Math.PI / 2, select: ([, , z]) => z === -0.5 },
  ];
  return createTwistyController({ pieces, moves, spacing: size, scrambleLength: 35 });
}
