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

let _darkPlastic = null;
export function darkPlasticMaterial() {
  if (!_darkPlastic) {
    _darkPlastic = new THREE.MeshStandardMaterial({
      color: 0x202226,
      roughness: 0.5,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
  }
  return _darkPlastic;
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

// Build a shallow solid from a convex surface polygon. This makes a cut line
// continue down the piece wall instead of existing only between flat stickers.
export function makeSurfacePiece(points, normal, color, {
  gap = 0.92,
  depth = 0.16,
  stickerInset = 0.88,
  bodyMaterial = plasticMaterial(),
} = {}) {
  const center = centroid3(points);
  const outer = points.map((p) => p.clone().lerp(center, 1 - gap));
  const inner = outer.map((p) => p.clone().addScaledVector(normal, -depth));
  const count = outer.length;
  const positions = [];
  for (const p of outer) positions.push(p.x, p.y, p.z);
  for (const p of inner) positions.push(p.x, p.y, p.z);

  const indices = [];
  for (let i = 1; i < count - 1; i++) {
    indices.push(0, i, i + 1);
    indices.push(count, count + i + 1, count + i);
  }
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    indices.push(i, next, count + next, i, count + next, count + i);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, bodyMaterial));
  group.add(polygonSticker(color, outer, normal, stickerInset));
  return group;
}

// 3D 凸多边形贴纸：pts 为共面的 THREE.Vector3（顺序任意，只要凸），shrink 为收缩比（<1 制造黑缝）
// 内部保证几何环绕与 normal 一致：同一平面内所有贴片法线同向，光照一致无色差
export function polygonSticker(color, pts, normal, shrink = 1) {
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
  const mesh = new THREE.Mesh(geo, stickerMaterial(color));
  mesh.position.addScaledVector(normal, 0.006);
  return mesh;
}
