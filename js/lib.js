// 共享几何工具：材质、贴纸、方块工厂
import * as THREE from 'three';

export const FACE = { U: 0, D: 1, F: 2, B: 3, L: 4, R: 5 };

export const STANDARD = {
  white: 0xffffff,
  yellow: 0xf9d948,
  red: 0xdf2b2b,
  orange: 0xf4782c,
  blue: 0x1d5bc9,
  green: 0x27a844,
  silver: 0xcdd3dc,
  lightBlue: 0x39b8d8,
  pink: 0xf279a6,
  purple: 0x8f4fd8,
  grey: 0x9aa0a8,
  lime: 0x7ec850,
  brown: 0x8a5a2b,
};

export function stickerMaterial(hex) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.55,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
}

const _resinStickers = new Map();
export function resinStickerMaterial(hex) {
  if (!_resinStickers.has(hex)) {
    _resinStickers.set(hex, new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    }));
  }
  return _resinStickers.get(hex);
}

let _plastic = null;
export function plasticMaterial() {
  if (!_plastic) {
    _plastic = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.05,
    });
  }
  return _plastic;
}

let _resinPlastic = null;
export function resinPlasticMaterial() {
  if (!_resinPlastic) {
    _resinPlastic = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    });
  }
  return _resinPlastic;
}

export function flatPlasticMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0.05,
    flatShading: true,
    side: THREE.DoubleSide,
  });
}

const FACE_CFG = {
  [FACE.U]: { p: [0, 1, 0], r: [-Math.PI / 2, 0, 0] },
  [FACE.D]: { p: [0, -1, 0], r: [Math.PI / 2, 0, 0] },
  [FACE.F]: { p: [0, 0, 1], r: [0, 0, 0] },
  [FACE.B]: { p: [0, 0, -1], r: [0, Math.PI, 0] },
  [FACE.L]: { p: [-1, 0, 0], r: [0, -Math.PI / 2, 0] },
  [FACE.R]: { p: [1, 0, 0], r: [0, Math.PI / 2, 0] },
};

// 把贴纸网格摆到立方体外表面：face 指定朝向，dist 为贴纸平面到中心的距离
export function orientSticker(mesh, face, dist = 0.51) {
  const cfg = FACE_CFG[face];
  const p = cfg.p.map((v) => v * dist);
  mesh.rotation.set(...cfg.r);
  mesh.position.set(p[0], p[1], p[2]);
  return mesh;
}

// 构造一个方块（或长方体）cubie：白色塑料 + 外表面贴纸
// size 可为数字或 [sx, sy, sz]；colors 键为 FACE 常量
export function makeCubie(size, colors = {}) {
  const [sx, sy, sz] = Array.isArray(size) ? size : [size, size, size];
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), plasticMaterial());
  group.add(body);

  const specs = [
    [FACE.U, sx, sz, sy / 2 + 0.01],
    [FACE.D, sx, sz, sy / 2 + 0.01],
    [FACE.F, sx, sy, sz / 2 + 0.01],
    [FACE.B, sx, sy, sz / 2 + 0.01],
    [FACE.L, sz, sy, sx / 2 + 0.01],
    [FACE.R, sz, sy, sx / 2 + 0.01],
  ];
  for (const [face, w, h, dist] of specs) {
    const c = colors[face];
    if (c == null) continue;
    const g = Math.min(w, h) * 0.08;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w - g, h - g), stickerMaterial(c));
    orientSticker(mesh, face, dist);
    group.add(mesh);
  }
  return group;
}

// Cubie variant used by the resin-like models: a recessed white core plus
// shallow, individually lit surface solids instead of completely flat stickers.
export function makeCrystalCubie(size, colors = {}) {
  const [sx, sy, sz] = Array.isArray(size) ? size : [size, size, size];
  const hx = sx / 2, hy = sy / 2, hz = sz / 2;
  const group = new THREE.Group();
  group.add(new THREE.Mesh(
    new THREE.BoxGeometry(
      Math.max(0.01, sx - 0.16),
      Math.max(0.01, sy - 0.16),
      Math.max(0.01, sz - 0.16),
    ),
    resinPlasticMaterial(),
  ));

  const faces = [
    [FACE.U, new THREE.Vector3(0, 1, 0), [
      [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz],
    ]],
    [FACE.D, new THREE.Vector3(0, -1, 0), [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz],
    ]],
    [FACE.F, new THREE.Vector3(0, 0, 1), [
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
    ]],
    [FACE.B, new THREE.Vector3(0, 0, -1), [
      [hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz],
    ]],
    [FACE.L, new THREE.Vector3(-1, 0, 0), [
      [-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz],
    ]],
    [FACE.R, new THREE.Vector3(1, 0, 0), [
      [hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz],
    ]],
  ];

  for (const [face, normal, coordinates] of faces) {
    if (colors[face] == null) continue;
    const points = coordinates.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    group.add(makeSurfacePiece(points, normal, colors[face], {
      gap: 0.91,
      depth: 0.17,
      stickerInset: 0.95,
      bevel: 0.11,
      bevelDepth: 0.055,
      bevelLift: 0.028,
      bodyMaterial: resinPlasticMaterial(),
      surfaceMaterial: resinStickerMaterial(colors[face]),
    }));
  }
  return group;
}

// 平面形状贴纸：points 为贴纸平面内的 [x, y] 坐标数组（CCW）
export function shapeSticker(color, points, face, dist = 0.51) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), stickerMaterial(color));
  orientSticker(mesh, face, dist);
  return mesh;
}

export function centroid3(pts) {
  const c = new THREE.Vector3();

  for (const p of pts) c.add(p);
  c.divideScalar(pts.length);
  return c;
}

// Surface-model puzzles are authored in world coordinates. Recenter one of
// those objects so the twist engine can rotate and translate it as a piece.
export function makeControllerPiece(object, position, id = '') {
  const center = position.isVector3 ? position.clone() : new THREE.Vector3(...position);
  const wrapper = new THREE.Group();
  object.position.sub(center);
  wrapper.add(object);
  return { id, position: center.toArray(), object: wrapper };
}

// Build a shallow solid from a convex surface polygon. This makes a cut line
// continue down the piece wall instead of existing only between flat stickers.
export function makeSurfacePiece(points, normal, color, {
  gap = 0.92,
  depth = 0.16,
  stickerInset = 0.88,
  bodyMaterial = plasticMaterial(),
  surfaceMaterial = null,
  bevel = 0,
  bevelDepth = 0.04,
  bevelLift = 0.02,
  skipSideEdges = [],
} = {}) {
  const center = centroid3(points);
  const outer = points.map((p) => p.clone().lerp(center, 1 - gap));
  const top = bevel > 0
    ? outer.map((p) => p.clone().lerp(center, bevel).addScaledVector(normal, bevelLift))
    : outer;
  const shoulder = bevel > 0
    ? outer.map((p) => p.clone().addScaledVector(normal, -bevelDepth))
    : null;
  const inner = outer.map((p) => p.clone().addScaledVector(normal, -depth));
  const count = outer.length;
  const rings = shoulder ? [top, shoulder, inner] : [top, inner];
  const positions = [];
  for (const ring of rings) {
    for (const p of ring) positions.push(p.x, p.y, p.z);
  }

  const indices = [];
  for (let i = 1; i < count - 1; i++) {
    indices.push(0, i, i + 1);
    const innerOffset = (rings.length - 1) * count;
    indices.push(innerOffset, innerOffset + i + 1, innerOffset + i);
  }
  for (let ring = 0; ring < rings.length - 1; ring++) {
    const currentOffset = ring * count;
    const nextOffset = (ring + 1) * count;
    for (let i = 0; i < count; i++) {
      if (skipSideEdges.includes(i)) continue;
      const next = (i + 1) % count;
      indices.push(
        currentOffset + i,
        currentOffset + next,
        nextOffset + next,
        currentOffset + i,
        nextOffset + next,
        nextOffset + i,
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, bodyMaterial));
  group.add(polygonSticker(color, top, normal, stickerInset, surfaceMaterial));
  return group;
}

// 3D 凸多边形贴纸：pts 为共面的 THREE.Vector3（顺序任意，只要凸），shrink 为收缩比（<1 制造黑缝）
// 内部保证几何环绕与 normal 一致：同一平面内所有贴片法线同向，光照一致无色差
export function polygonSticker(color, pts, normal, shrink = 1, material = null) {
  let poly = pts;
  if (shrink < 1) {
    const c = centroid3(poly);
    poly = poly.map((p) => p.clone().lerp(c, 1 - shrink));
  }
  // 计算几何法线（fan 前两三角叉积的平均方向），与传入 normal 比对，相反则反转顶点绕序
  const gn = new THREE.Vector3();
  for (let i = 1; i < poly.length - 1; i++) {
    const a = new THREE.Vector3().subVectors(poly[i], poly[0]);
    const b = new THREE.Vector3().subVectors(poly[i + 1], poly[0]);
    gn.add(new THREE.Vector3().crossVectors(a, b));
  }
  if (gn.lengthSq() > 1e-12 && gn.dot(normal) < 0) poly = [...poly].reverse();

  const geo = new THREE.BufferGeometry();
  const positions = [];
  for (const p of poly) positions.push(p.x, p.y, p.z);
  const indices = [];
  for (let i = 1; i < poly.length - 1; i++) indices.push(0, i, i + 1);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const nrm = [];
  for (let i = 0; i < poly.length; i++) nrm.push(normal.x, normal.y, normal.z);
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  const mesh = new THREE.Mesh(geo, material || stickerMaterial(color));
  mesh.position.addScaledVector(normal, 0.006);
  return mesh;
}
