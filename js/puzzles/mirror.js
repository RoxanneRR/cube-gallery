import * as THREE from 'three';
import { FACE, STANDARD, makeCubie } from '../lib.js';
import { createTwistyController } from '../engine/twisty-controller.js';

export const PUZZLE = {
  id: 'mirror',
  name: '镜面魔方',
  category: '异形',
  description: '形状和结构同三阶，但每个小块的尺寸都不同，靠「凸凹层次」而非颜色来还原，贴纸为银色镜面。',
};

// 三阶镜面：每个 cubie 的尺寸由 (x,y,z) 在三个轴的位置决定
const WIDTHS = [0.72, 1.02, 1.38];

function axisLayout(widths) {
  const total = widths.reduce((sum, width) => sum + width, 0);
  let cursor = -total / 2;
  return widths.map((width) => {
    const center = cursor + width / 2;
    cursor += width;
    return { width, center };
  });
}

export function build() {
  const axes = axisLayout(WIDTHS);
  const pieces = [];
  const gap = 0.035;
  for (let xi = 0; xi < 3; xi++) {
    for (let yi = 0; yi < 3; yi++) {
      for (let zi = 0; zi < 3; zi++) {
        const x = axes[xi];
        const y = axes[yi];
        const z = axes[zi];
        const colors = {};
        if (yi === 2) colors[FACE.U] = STANDARD.silver;
        if (yi === 0) colors[FACE.D] = STANDARD.silver;
        if (zi === 2) colors[FACE.F] = STANDARD.silver;
        if (zi === 0) colors[FACE.B] = STANDARD.silver;
        if (xi === 0) colors[FACE.L] = STANDARD.silver;
        if (xi === 2) colors[FACE.R] = STANDARD.silver;
        const cubie = makeCubie(
          [x.width - gap, y.width - gap, z.width - gap],
          colors,
        );
        pieces.push({ id: `${xi},${yi},${zi}`, position: [x.center, y.center, z.center], object: cubie });
      }
    }
  }
  const moves = [
    { id: 'R', axis: [1, 0, 0], angle: -Math.PI / 2, select: ([x]) => x > 0.5 },
    { id: 'L', axis: [1, 0, 0], angle: Math.PI / 2, select: ([x]) => x < -0.5 },
    { id: 'U', axis: [0, 1, 0], angle: -Math.PI / 2, select: ([, y]) => y > 0.5 },
    { id: 'D', axis: [0, 1, 0], angle: Math.PI / 2, select: ([, y]) => y < -0.5 },
    { id: 'F', axis: [0, 0, 1], angle: -Math.PI / 2, select: ([, , z]) => z > 0.5 },
    { id: 'B', axis: [0, 0, 1], angle: Math.PI / 2, select: ([, , z]) => z < -0.5 },
  ];
  return createTwistyController({ pieces, moves, spacing: 1, scrambleLength: 25 });
}
