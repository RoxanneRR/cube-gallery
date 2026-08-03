import * as THREE from 'three';
import { invertAlgorithm, parseAlgorithm, stringifyAlgorithm } from './notation.js';

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

function mulMat(a, b) {
  const out = new Array(9).fill(0);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    for (let k = 0; k < 3; k++) out[r * 3 + c] += a[r * 3 + k] * b[k * 3 + c];
  }
  return out;
}

function mulVec(m, v) {
  return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
}

function rotationMatrix(axis, radians) {
  const length = Math.hypot(...axis);
  const [x, y, z] = axis.map((value) => value / length);
  const c = Math.cos(radians), s = Math.sin(radians), t = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ].map((value) => Math.abs(value) < 1e-12 ? 0 : Math.abs(value - Math.round(value)) < 1e-12 ? Math.round(value) : value);
}

function applyState(piece, spacing) {
  const m = piece.orientation;
  new THREE.Matrix4().set(m[0], m[1], m[2], piece.position[0] * spacing, m[3], m[4], m[5], piece.position[1] * spacing, m[6], m[7], m[8], piece.position[2] * spacing, 0, 0, 0, 1)
    .decompose(piece.object.position, piece.object.quaternion, piece.object.scale);
  piece.object.updateMatrixWorld(true);
}

const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

export function createTwistyController({ pieces, moves, spacing = 1, duration = 220, scrambleLength = 24 }) {
  const object3D = new THREE.Group();
  const pivot = new THREE.Group();
  object3D.add(pivot);
  const moveMap = new Map(moves.map((move) => [move.id, move]));
  const queue = [], history = [], redoStack = [];
  const listeners = new Set();
  let active = null;
  let speed = 1;

  for (const piece of pieces) {
    piece.homePosition = [...piece.position];
    piece.homeOrientation = [...(piece.orientation || IDENTITY)];
    piece.orientation = [...piece.homeOrientation];
    object3D.add(piece.object);
    applyState(piece, spacing);
  }

  const getStatus = () => ({
    busy: Boolean(active || queue.length), queued: queue.length, historyLength: history.length,
    canUndo: !active && !queue.length && history.length > 0,
    canRedo: !active && !queue.length && redoStack.length > 0,
    solved: pieces.every((p) => same(p.position, p.homePosition) && same(p.orientation, p.homeOrientation)),
  });
  const emit = () => { const state = getStatus(); for (const listener of listeners) listener(state); };

  function normalize(move) {
    const value = typeof move === 'string' ? { id: move, amount: 1 } : move;
    const definition = moveMap.get(value.id);
    if (!definition) throw new Error(`Unknown move: ${value.id}`);
    return { id: value.id, amount: value.amount ?? 1, definition };
  }

  function enqueueMove(move, { record = true, clearRedo = record, onComplete = null } = {}) {
    queue.push({ ...normalize(move), record, clearRedo, onComplete });
    emit();
  }

  function enqueueSequence(sequence, options = {}) {
    sequence.forEach((move, i) => enqueueMove(move, { ...options, onComplete: i === sequence.length - 1 ? options.onComplete : null }));
  }

  function beginNext() {
    if (active || !queue.length) return;
    const item = queue.shift();
    const selected = pieces.filter((piece) => item.definition.select(piece.position));
    const radians = item.definition.angle * item.amount;
    const axis = new THREE.Vector3(...item.definition.axis).normalize();
    for (const piece of selected) pivot.attach(piece.object);
    active = { ...item, selected, radians, axis, elapsed: 0 };
  }

  function finishActive() {
    const item = active;
    const rotation = rotationMatrix(item.definition.axis, item.radians);
    pivot.quaternion.identity();
    pivot.updateMatrixWorld(true);
    for (const piece of item.selected) {
      object3D.attach(piece.object);
      piece.position = mulVec(rotation, piece.position).map((value) => Math.abs(value) < 1e-12 ? 0 : value);
      piece.orientation = mulMat(rotation, piece.orientation).map((value) => Math.abs(value) < 1e-12 ? 0 : value);
      applyState(piece, spacing);
    }
    if (item.record) {
      history.push({ id: item.id, amount: item.amount });
      if (item.clearRedo) redoStack.length = 0;
    }
    active = null;
    item.onComplete?.();
    emit();
  }

  function update(deltaSeconds) {
    beginNext();
    if (!active) return;
    active.elapsed += deltaSeconds * 1000 * speed;
    const t = Math.min(1, active.elapsed / duration);
    pivot.setRotationFromAxisAngle(active.axis, active.radians * (1 - Math.pow(1 - t, 3)));
    if (t >= 1) finishActive();
  }

  function undo() {
    if (active || queue.length || !history.length) return false;
    const move = history.pop(); redoStack.push(move);
    enqueueMove({ id: move.id, amount: -move.amount }, { record: false });
    return true;
  }

  function redo() {
    if (active || queue.length || !redoStack.length) return false;
    const move = redoStack.pop(); enqueueMove(move, { record: true, clearRedo: false });
    return true;
  }

  function scramble(length = scrambleLength) {
    if (active || queue.length) return false;
    const sequence = [];
    let previous = null;
    for (let i = 0; i < length; i++) {
      const choices = moves.filter((move) => move.id !== previous);
      const definition = choices[Math.floor(Math.random() * choices.length)];
      sequence.push({ id: definition.id, amount: Math.random() < 0.5 ? 1 : -1 });
      previous = definition.id;
    }
    enqueueSequence(sequence);
    return sequence;
  }

  function restoreByHistory() {
    if (active || queue.length || !history.length) return false;
    enqueueSequence(history.slice().reverse().map((m) => ({ id: m.id, amount: -m.amount })), { record: false, onComplete: () => { history.length = 0; redoStack.length = 0; emit(); } });
    return true;
  }

  function executeAlgorithm(source) {
    if (active || queue.length) return false;
    const sequence = Array.isArray(source) ? source : parseAlgorithm(source, moves.map((move) => move.id));
    enqueueSequence(sequence);
    return sequence;
  }

  function reset() {
    queue.length = 0; active = null; pivot.quaternion.identity();
    for (const piece of pieces) {
      object3D.attach(piece.object); piece.position = [...piece.homePosition]; piece.orientation = [...piece.homeOrientation]; applyState(piece, spacing);
    }
    history.length = 0; redoStack.length = 0; emit();
  }

  return {
    object3D, update, enqueueMove, executeAlgorithm, scramble, undo, redo, restoreByHistory, reset,
    getMoveIds: () => moves.map((move) => move.id),
    getHistory: () => history.map((move) => ({ ...move })),
    getHistoryText: () => stringifyAlgorithm(history),
    getInverseHistoryText: () => stringifyAlgorithm(invertAlgorithm(history)),
    isSolved: () => getStatus().solved, getStatus,
    onStatusChange(listener) { listeners.add(listener); listener(getStatus()); return () => listeners.delete(listener); },
    setSpeed(value) { speed = Math.max(0.1, Number(value) || 1); },
    dispose() { queue.length = 0; listeners.clear(); },
  };
}
