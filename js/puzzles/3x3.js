import { FACE, STANDARD, makeCrystalCubie } from '../lib.js';
import { createTwistyController } from '../engine/twisty-controller.js';

export const PUZZLE = {
  id: '3x3',
  name: '三阶魔方',
  category: '正阶',
  description: '最经典、最普及的魔方。每面 3×3 共 9 个小块，六个面分别是一种颜色。',
};

export function build() {
  const size = 1;
  const coords = [-1, 0, 1];
  const pieces = [];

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
        pieces.push({ id: `${x},${y},${z}`, position: [x, y, z], object: cubie });
      }
    }
  }
  const moves = [
    { id: 'R', axis: [1, 0, 0], angle: -Math.PI / 2, select: ([x]) => x === 1 },
    { id: 'L', axis: [1, 0, 0], angle: Math.PI / 2, select: ([x]) => x === -1 },
    { id: 'U', axis: [0, 1, 0], angle: -Math.PI / 2, select: ([, y]) => y === 1 },
    { id: 'D', axis: [0, 1, 0], angle: Math.PI / 2, select: ([, y]) => y === -1 },
    { id: 'F', axis: [0, 0, 1], angle: -Math.PI / 2, select: ([, , z]) => z === 1 },
    { id: 'B', axis: [0, 0, 1], angle: Math.PI / 2, select: ([, , z]) => z === -1 },
  ];
  return createTwistyController({ pieces, moves, spacing: size, scrambleLength: 25 });
}
