import * as THREE from 'three';
import { STANDARD, flatPlasticMaterial, polygonSticker, centroid3 } from '../lib.js';

export const PUZZLE = {
  id: 'megaminx',
  name: '五魔方',
  category: '异形',
  description: '正十二面体形状，每个五边形面由 1 个中心与 5 个角小五边形组成，共 12 个面。',
};

// 五魔方 12 面颜色
const MEGA_COLORS = [
  STANDARD.white, STANDARD.yellow, STANDARD.red, STANDARD.orange,
  STANDARD.blue, STANDARD.green, STANDARD.lightBlue, STANDARD.pink,
  STANDARD.purple, STANDARD.lime, STANDARD.grey, STANDARD.brown,
];

const RADIUS = 1.7;

export function build() {
  const root = new THREE.Group();

  // 塑料实体：正十二面体
  const bodyGeo = new THREE.DodecahedronGeometry(RADIUS, 0);
  root.add(new THREE.Mesh(bodyGeo, flatPlasticMaterial()));

  // 36 个三角形（每 3 个顶点一个三角，法线朝外）
  const pos = bodyGeo.attributes.position;
  const tris = [];
  for (let t = 0; t < pos.count / 3; t++) {
    const pts = [];
    for (let i = 0; i < 3; i++) {
      const idx = t * 3 + i;
      pts.push(new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)));
    }
    tris.push(pts);
  }

  // 按法线方向聚合成五边形面（每个五边形面 = 3 个三角形，共 12 面）
  const faces = [];
  const used = new Array(tris.length).fill(false);
  for (let i = 0; i < tris.length; i++) {
    if (used[i]) continue;
    const n = faceNormal(tris[i]);
    const group = [i];
    used[i] = true;
    for (let j = i + 1; j < tris.length; j++) {
      if (used[j]) continue;
      if (faceNormal(tris[j]).dot(n) > 0.99) {
        group.push(j);
        used[j] = true;
      }
    }
    // 五边形面 = 合并三角形顶点，去重
    const verts = [];
    for (const gi of group) {
      for (const p of tris[gi]) {
        if (!verts.some((v) => v.distanceToSquared(p) < 1e-8)) verts.push(p);
      }
    }
    faces.push(verts);
  }

  // 对每个面，确保顶点按角度排序（凸五边形）
  faces.forEach((face, fi) => {
    const c = centroid3(face);
    const n = faceNormalFace(face);
    // 面内正交基
    const u = face[0].clone().sub(c).normalize();
    const w = new THREE.Vector3().crossVectors(n, u);
    face.sort((a, b) => Math.atan2(w.dot(a.clone().sub(c)), u.dot(a.clone().sub(c))) - Math.atan2(w.dot(b.clone().sub(c)), u.dot(b.clone().sub(c))));

    const color = MEGA_COLORS[fi];

    // 中心小五边形（向形心收缩 55%）
    const centerPts = face.map((p) => p.clone().lerp(c, 0.55));

    // 5 个角贴纸：五边形 = [顶点方向, 中心五边形相邻两角, 两角之间的边内点]
    const corners = [];
    for (let i = 0; i < 5; i++) {
      const p = face[i];
      const prev = face[(i + 4) % 5];
      const next = face[(i + 1) % 5];
      const cp = centerPts[i];
      const cn = centerPts[(i + 1) % 5];
      corners.push([
        p.clone().lerp(c, 0.08),
        cn.clone().lerp(p, 0.28),
        next.clone().lerp(c, 0.80),
        prev.clone().lerp(c, 0.80),
        cp.clone().lerp(p, 0.28),
      ]);
    }

    root.add(polygonSticker(color, centerPts, n, 0.82));
    for (const quad of corners) root.add(polygonSticker(color, quad, n, 0.82));
  });

  return root;
}

function faceNormal(tri) {
  const a = tri[0], b = tri[1], c = tri[2];
  return new THREE.Vector3()
    .crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a))
    .normalize();
}

function faceNormalFace(pts) {
  const n = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) n.add(new THREE.Vector3().crossVectors(pts[i], pts[(i + 1) % pts.length]));
  return n.normalize();
}
