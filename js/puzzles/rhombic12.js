import * as THREE from 'three';
import { centroid3, polygonSticker } from '../lib.js';
import { createTwistyController } from '../engine/twisty-controller.js';
import { APPLET_MODEL } from './data/rhombic12-applet.js';

export const PUZZLE = {
  id: 'rhombic12',
  name: '菱形十二面体魔方',
  category: '异形',
  description: '由原 Java Applet 的凸切割模型生成：74 个物理块、96 个贴片，支持外层、第二层及双层转动。',
};

const FACE_COLORS = [
  0x7400b3, 0xda94ff, 0x006eb3, 0x66e0ff,
  0x00b356, 0x94ffa0, 0xb30000, 0xff66b8,
  0x111111, 0x9e9e9e, 0xfff266, 0xfd8b21,
];

// Applet surface numbers use a rotated coordinate system. This table maps
// those surfaces back to the canonical rhombic-dodecahedron directions:
//   1=(-1,-1,0), 2=(-1,0,1),  3=(0,-1,1),  4=(-1,0,-1)
//   5=(0,-1,-1), 6=(1,-1,0),  7=(1,0,1),   8=(0,1,1)
//   9=(-1,1,0), 10=(0,1,-1), 11=(1,0,-1), 12=(1,1,0)
// The values are indexes into FACE_COLORS.
const FACE_COLOR_IDX = [1, 5, 10, 2, 8, 7, 3, 9, 6, 11, 4, 0];
const BODY_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0xf4f4f1,
  roughness: 0.42,
  metalness: 0.02,
  side: THREE.DoubleSide,
});
// The Applet paints stickers with their configured color rather than lighting
// them as plastic. MeshBasicMaterial also prevents steep edge stickers from
// becoming almost black while the model auto-rotates.
const STICKER_MATERIALS = FACE_COLORS.map((color) => new THREE.MeshBasicMaterial({
  color,
  side: THREE.DoubleSide,
  toneMapped: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
}));

function faceNormal(points, pieceCenter) {
  const a = new THREE.Vector3().subVectors(points[1], points[0]);
  const b = new THREE.Vector3().subVectors(points[2], points[0]);
  const normal = new THREE.Vector3().crossVectors(a, b).normalize();
  const center = centroid3(points);
  if (normal.dot(center.clone().sub(pieceCenter)) < 0) normal.negate();
  return normal;
}

function buildPiece(definition, index) {
  const allPoints = definition.faces.flatMap((face) => face.points.map((point) => new THREE.Vector3(...point)));
  const unique = [];
  for (const point of allPoints) {
    if (!unique.some((candidate) => candidate.distanceToSquared(point) < 1e-16)) unique.push(point);
  }
  const center = centroid3(unique);
  const positions = [];
  for (const face of definition.faces) {
    const points = face.points.map((point) => new THREE.Vector3(...point).sub(center));
    for (let triangle = 1; triangle < points.length - 1; triangle++) {
      for (const point of [points[0], points[triangle], points[triangle + 1]]) positions.push(point.x, point.y, point.z);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const object = new THREE.Group();
  object.add(new THREE.Mesh(geometry, BODY_MATERIAL));

  for (const face of definition.faces) {
    if (face.surface <= 0) continue;
    const points = face.points.map((point) => new THREE.Vector3(...point).sub(center));
    const normal = faceNormal(points, new THREE.Vector3());
    const faceIndex = (face.surface - 1) % 12;
    const colorIndex = FACE_COLOR_IDX[faceIndex];
    const sticker = polygonSticker(FACE_COLORS[colorIndex], points, normal, 0.88, STICKER_MATERIALS[colorIndex]);
    // polygonSticker already lifts by 0.006. The extra separation plus
    // polygonOffset avoids depth fighting against the physical piece surface.
    sticker.position.addScaledVector(normal, 0.006);
    sticker.renderOrder = 1;
    object.add(sticker);
  }
  return { id: `piece-${index}`, position: center.toArray(), object };
}

function projection(position, normal) {
  return position.reduce((sum, value, index) => sum + value * normal[index], 0);
}

export function build() {
  const pieces = APPLET_MODEL.pieces.map(buildPiece);
  const names = ['U', 'R', 'B', 'F', 'D', 'L'];
  const moves = [];

  for (let index = 0; index < 6; index++) {
    const inner = APPLET_MODEL.cuts[16 + index * 2];
    const outer = APPLET_MODEL.cuts[17 + index * 2];
    const base = {
      axis: outer.axis,
      angle: -Math.PI / 2,
    };
    moves.push({
      ...base,
      id: names[index],
      select: (position) => projection(position, outer.normal) > outer.offset,
    });
    moves.push({
      ...base,
      id: `2${names[index]}`,
      select: (position) => projection(position, inner.normal) > inner.offset
        && projection(position, outer.normal) < outer.offset,
    });
    moves.push({
      ...base,
      id: `12${names[index]}`,
      select: (position) => projection(position, inner.normal) > inner.offset,
    });
  }

  return createTwistyController({
    pieces,
    moves,
    spacing: 1,
    duration: 260,
    scrambleLength: 40,
  });
}
