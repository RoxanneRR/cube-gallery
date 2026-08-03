import assert from 'node:assert/strict';
import { classifyPolyhedron, clipPolyhedron, cutPolyhedra, normalizePlane } from '../js/engine/convex-cut.js';
import { invertAlgorithm, parseAlgorithm, stringifyAlgorithm } from '../js/engine/notation.js';

const cube = {
  faces: [
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
    [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
    [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]],
    [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
    [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
    [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
  ].map((points, surfaceId) => ({ points, surfaceId, color: surfaceId })),
};

const xPlane = normalizePlane([1, 0, 0], 0);
assert.equal(classifyPolyhedron(cube, xPlane), 0);
const positive = clipPolyhedron(cube, xPlane, true);
const negative = clipPolyhedron(cube, xPlane, false);
assert.equal(positive.faces.length, 6);
assert.equal(negative.faces.length, 6);
assert.equal(positive.faces.filter((face) => face.surfaceId === null).length, 1);
assert.equal(negative.faces.filter((face) => face.surfaceId === null).length, 1);
assert.equal(cutPolyhedra([cube], [xPlane]).length, 2);

const parsed = parseAlgorithm("R U R' U' R2;", ['R', 'U']);
assert.deepEqual(parsed, [
  { id: 'R', amount: 1 }, { id: 'U', amount: 1 },
  { id: 'R', amount: -1 }, { id: 'U', amount: -1 }, { id: 'R', amount: 2 },
]);
assert.equal(stringifyAlgorithm(parsed), "R U R' U' R2");
assert.deepEqual(invertAlgorithm(parsed), [
  { id: 'R', amount: -2 }, { id: 'U', amount: 1 },
  { id: 'R', amount: 1 }, { id: 'U', amount: -1 }, { id: 'R', amount: -1 },
]);
assert.throws(() => parseAlgorithm('R X', ['R', 'U']), SyntaxError);

console.log('engine tests passed');
