// 四阶菱形十二面体魔方（仅展示还原态）
// 外形：解析菱十二面体外壳（八面体顶点距离 1 + 立方体顶点距离 0.5）
// 贴片：每个菱面按「中」字分割——长对角线方向 3 条线（1 条即长对角线 + 2 条平行侧线）、
//       短对角线方向 2 条线（平行于短对角线），共 5 条线，每面切成 8 个贴片
import * as THREE from 'three';
import { makeSurfacePiece } from '../lib.js';

export const PUZZLE = {
  id: 'rhombic12',
  name: '菱形十二面体魔方',
  category: '异形',
  description: '菱形十二面体形状，12 个菱形面各按「中」字形切成 8 个贴片，四阶结构，只作展示。',
};

// 12 个菱面方向（立方体 12 条棱中点方向，两个非零分量）
const FACE_DIRS = [
  [1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0],
  [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1],
  [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1],
];

// 12 个菱面的颜色（由角块规律/沿菱面规律联立确定的面→颜色映射，见下 FACE_COLORS 注释）
// 0 深紫 1 浅紫 2 深蓝 3 浅蓝 4 深绿 5 浅绿 6 正红 7 桃红 8 纯黑 9 浅灰 10 鹅黄 11 亮橙
const FACE_COLORS = [
  0x7400b3, // 深紫
  0xda94ff, // 浅紫
  0x006eb3, // 深蓝
  0x66e0ff, // 浅蓝
  0x00b356, // 深绿
  0x94ffa0, // 浅绿
  0xb30000, // 正红
  0xff66b8, // 桃红
  0x000000, // 纯黑
  0x9e9e9e, // 浅灰
  0xfff266, // 鹅黄
  0xfd8b21, // 亮橙
];

// 面→颜色 映射（面索引 0-11 对应 FACE_DIRS 顺序）。
// 由角块规律（6 组四度顶点交色，全命中）与沿菱面规律（8/12 命中）联立解得：
//   0(1,1,0)深紫  1(1,-1,0)桃红  2(-1,1,0)正红  3(-1,-1,0)浅紫
//   4(1,0,1)浅蓝  5(1,0,-1)深绿  6(-1,0,1)浅绿  7(-1,0,-1)深蓝
//   8(0,1,1)浅灰  9(0,1,-1)亮橙  10(0,-1,1)鹅黄  11(0,-1,-1)纯黑
const FACE_COLOR_IDX = [0, 7, 6, 1, 3, 4, 5, 2, 9, 11, 10, 8];

// 该魔方采用指定的展示色，顶面不参与场景光照，避免斜面被压成灰黑色。
// 切割线、侧壁和底层同样使用不受光照影响的纯白材质。
const WHITE_BASE_MATERIAL = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  side: THREE.DoubleSide,
  toneMapped: false,
});

const FACE_MATERIALS = FACE_COLORS.map((color) => new THREE.MeshBasicMaterial({
  color,
  side: THREE.DoubleSide,
  toneMapped: false,
}));

// 八面体顶点（度 4），距离 1
const OCT = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
];

// 一个菱面的 4 个角点（2 个八面体顶点 + 2 个立方体顶点），CCW（朝外）
function faceCorners(dir) {
  const zeroAxis = dir.findIndex((v) => v === 0);
  const oct = [];
  for (let k = 0; k < 3; k++) {
    if (dir[k] !== 0) {
      const v = [0, 0, 0];
      v[k] = dir[k];
      oct.push(v);
    }
  }
  const cub = [];
  for (const s of [-1, 1]) {
    const v = [0.5 * dir[0], 0.5 * dir[1], 0.5 * dir[2]];
    v[zeroAxis] = 0.5 * s;
    cub.push(v);
  }
  // 4 个角点：c0=oct0, c1=cube0, c2=oct1, c3=cube1
  const pts = [
    new THREE.Vector3(...oct[0]),
    new THREE.Vector3(...cub[0]),
    new THREE.Vector3(...oct[1]),
    new THREE.Vector3(...cub[1]),
  ];
  return orderFace(pts, new THREE.Vector3(...dir).normalize());
}

// 把凸面顶点按绕法线的角度排序（保证一致绕序）
function orderFace(verts, n) {
  const c = centroid(verts);
  const u = verts[0].clone().sub(c).normalize();
  const w = new THREE.Vector3().crossVectors(n, u);
  return verts
    .map((p) => ({ p, a: Math.atan2(w.dot(p.clone().sub(c)), u.dot(p.clone().sub(c))) }))
    .sort((x, y) => x.a - y.a)
    .map((o) => o.p);
}

function centroid(pts) {
  const c = new THREE.Vector3();
  for (const p of pts) c.add(p);
  c.divideScalar(pts.length);
  return c;
}

// 把菱面按「中」字分割成 8 个贴片（均凸，保持 CCW）。
// 面内仿射坐标 (ξ,η)：长轴端点 A(ξ=-1)、C(ξ=+1)，短轴端点 B(η=-1)、D(η=+1)，菱形为 |ξ|+|η|≤1。
// 5 条分割线：长对角线方向 3 条（η=0 脊柱、η=±0.5），短对角线方向 2 条（ξ=±0.5）。
// 划分出 8 块：A 端上下 2 小三角、C 端上下 2 小三角、B 端整三角、D 端整三角、「口」上下 2 矩形。
const ZHONG_CELLS = [
  // A 端（长轴下端），被脊柱 η=0 分上下
  [[-1, 0], [-0.5, 0], [-0.5, 0.5]],
  [[-1, 0], [-0.5, -0.5], [-0.5, 0]],
  // C 端（长轴上端）
  [[1, 0], [0.5, 0.5], [0.5, 0]],
  [[1, 0], [0.5, 0], [0.5, -0.5]],
  // B 端（短轴下端）
  [[0, -1], [0.5, -0.5], [-0.5, -0.5]],
  // D 端（短轴上端）
  [[-0.5, 0.5], [0.5, 0.5], [0, 1]],
  // 「口」上半（脊柱上方）
  [[-0.5, 0], [-0.5, 0.5], [0.5, 0.5], [0.5, 0]],
  // 「口」下半（脊柱下方）
  [[-0.5, 0], [0.5, 0], [0.5, -0.5], [-0.5, -0.5]],
];

function subdivideZhong(faceVerts) {
  // 识别长轴（最长对）与短轴端点
  let a = null, c = null, b = null, d = null;
  let maxLen = -1;
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const len = faceVerts[i].distanceToSquared(faceVerts[j]);
      if (len > maxLen) { maxLen = len; a = faceVerts[i]; c = faceVerts[j]; }
    }
  }
  const rest = faceVerts.filter((p) => p !== a && p !== c);
  b = rest[0]; d = rest[1];

  const O = a.clone().add(c).multiplyScalar(0.5);
  const u = c.clone().sub(a).multiplyScalar(0.5); // 长轴半向量（O→C）
  const v = d.clone().sub(b).multiplyScalar(0.5); // 短轴半向量（O→D）

  return ZHONG_CELLS.map((cell) =>
    cell.map(([xi, eta]) => O.clone().addScaledVector(u, xi).addScaledVector(v, eta))
  );
}

export function build() {
  const root = new THREE.Group();

  const faces = FACE_DIRS.map((dir) => faceCorners(dir));

  // 塑料实体：整个菱十二面体外壳（12 个菱面，每面 2 三角形）
  const pos = [];
  for (const fv of faces) {
    const [a, b, c, d] = fv;
    for (const tri of [[a, b, c], [a, c, d]]) {
      for (const v of tri) pos.push(v.x * 0.84, v.y * 0.84, v.z * 0.84);
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  root.add(new THREE.Mesh(bodyGeo, WHITE_BASE_MATERIAL));

  // 贴纸：每面按「中」字切 8 片（shrink 出黑缝即那 5 条分割线）
  for (let fi = 0; fi < faces.length; fi++) {
    const n = new THREE.Vector3(...FACE_DIRS[fi]).normalize();
    const colorIndex = FACE_COLOR_IDX[fi];
    const color = FACE_COLORS[colorIndex];
    for (const cell of subdivideZhong(faces[fi])) {
      root.add(makeSurfacePiece(cell, n, color, {
        gap: 0.92, depth: 0.17, stickerInset: 0.87,
        bodyMaterial: WHITE_BASE_MATERIAL,
        surfaceMaterial: FACE_MATERIALS[colorIndex],
      }));
    }
  }

  return root;
}
