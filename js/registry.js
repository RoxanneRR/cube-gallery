// 集中注册所有魔方。新增魔方：import 对应文件并加入数组即可。
import * as p3x3 from './puzzles/3x3.js';
import * as p4x4 from './puzzles/4x4.js';
import * as pSkewb from './puzzles/skewb.js';
import * as pPyraminx from './puzzles/pyraminx.js';
import * as pMegaminx from './puzzles/megaminx.js';
import * as pMirror from './puzzles/mirror.js';
import * as pRhombic12 from './puzzles/rhombic12.js';

const entries = [
  p3x3,
  p4x4,
  pSkewb,
  pPyraminx,
  pMegaminx,
  pMirror,
  pRhombic12,
].map((mod) => ({ ...mod.PUZZLE, build: mod.build }));

const byId = new Map(entries.map((e) => [e.id, e]));

export function getPuzzle(id) {
  return byId.get(id) || null;
}

export function listPuzzles() {
  return entries;
}
