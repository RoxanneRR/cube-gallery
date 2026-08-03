export function parseAlgorithm(source, moveIds) {
  const ids = [...moveIds].sort((a, b) => b.length - a.length);
  const moves = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (/\s|;|,/.test(char)) { index++; continue; }
    const id = ids.find((candidate) => source.startsWith(candidate, index));
    if (!id) throw new SyntaxError(`无法识别第 ${index + 1} 个字符附近的动作`);
    index += id.length;
    let amount = 1;
    if (source[index] === '2') { amount = 2; index++; }
    if (source[index] === "'") { amount = -amount; index++; }
    moves.push({ id, amount });
  }
  return moves;
}

export function stringifyAlgorithm(moves) {
  return moves.map(({ id, amount = 1 }) => {
    const magnitude = Math.abs(amount);
    return `${id}${magnitude === 1 ? '' : magnitude}${amount < 0 ? "'" : ''}`;
  }).join(' ');
}

export function invertAlgorithm(moves) {
  return moves.slice().reverse().map(({ id, amount = 1 }) => ({ id, amount: -amount }));
}
