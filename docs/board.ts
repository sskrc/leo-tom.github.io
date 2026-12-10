// Row-major bitboards, bit zero is the top-left square. The result buffer
// follows the eight packed input rows and holds one f64 per square.
export const buffer: usize = heap.alloc(16 + 64 * 8);
const left: u64 = 0x0101010101010101;
const right: u64 = 0x8080808080808080;

@inline
function step(bits: u64, direction: i32): u64 {
  switch (direction) {
    case 0: return (bits & ~left) >> 9;
    case 1: return bits >> 8;
    case 2: return (bits & ~right) >> 7;
    case 3: return (bits & ~left) >> 1;
    case 4: return (bits & ~right) << 1;
    case 5: return (bits & ~left) << 7;
    case 6: return bits << 8;
    default: return (bits & ~right) << 9;
  }
}

function moves(own: u64, other: u64): u64 {
  let result: u64 = 0;
  for (let d = 0; d < 8; d++) {
    let run = step(own, d) & other;
    while (run) {
      const next = step(run, d);
      result |= next;
      run = next & other;
    }
  }
  return result & ~(own | other);
}

function flips(square: u64, own: u64, other: u64): u64 {
  let result: u64 = 0;
  for (let d = 0; d < 8; d++) {
    let cursor = step(square, d);
    let run: u64 = 0;
    while (cursor & other) {
      run |= cursor;
      cursor = step(cursor, d);
    }
    if (cursor & own) result |= run;
  }
  return result;
}

function cornerLine(color: u64, corner: i32, along: i32, diagonal: i32): u64 {
  let result: u64 = 0;
  let base = u64(1) << corner;
  while (base & color) {
    let mark = base;
    while (mark & color) {
      result |= mark;
      mark = step(mark, diagonal);
    }
    base = step(base, along);
  }
  return result;
}

function edgeCount(color: u64): i32 {
  // Keep the eight original rays, including their asymmetric directions.
  return i32(popcnt(cornerLine(color, 0, 6, 2) | cornerLine(color, 0, 4, 5)
    | cornerLine(color, 7, 3, 7) | cornerLine(color, 7, 6, 0)
    | cornerLine(color, 63, 1, 5) | cornerLine(color, 63, 3, 7)
    | cornerLine(color, 56, 1, 2) | cornerLine(color, 56, 4, 5)));
}

function score(own: u64, other: u64): f64 {
  const a = moves(own, other), b = moves(other, own);
  if ((a | b) == 0) {
    const diff = i32(popcnt(own)) - i32(popcnt(other));
    return diff > 0 ? 64 : diff < 0 ? -64 : -1;
  }
  const mobility = i32(popcnt(a)) - i32(popcnt(b));
  const edges = edgeCount(own) - edgeCount(other);
  return (0.2 * f64(mobility) + 0.8 * f64(edges - (-edges))) / 2.0;
}

// Return the legal squares in row order. NaN marks a non-candidate.
export function evaluate(white: bool): void {
  let black: u64 = 0, light: u64 = 0;
  for (let r = 0; r < 8; r++) {
    const row = load<u16>(buffer + 2*r);
    black |= u64(row & 255) << (8*r);
    light |= u64(row >> 8) << (8*r);
  }
  const own = white ? light : black, other = white ? black : light;
  memory.fill(buffer + 16, 255, 512);
  let legal = moves(own, other);
  while (legal) {
    const index = i32(ctz(legal));
    const square = u64(1) << index;
    const taken = flips(square, own, other);
    store<f64>(buffer + 16 + 8*index, score(other & ~taken, own | taken | square));
    legal &= legal - 1;
  }
}

export function canMove(white: bool): bool {
  let black: u64 = 0, light: u64 = 0;
  for (let r = 0; r < 8; r++) {
    const row = load<u16>(buffer + 2*r);
    black |= u64(row & 255) << (8*r);
    light |= u64(row >> 8) << (8*r);
  }
  return white ? moves(light, black) != 0 : moves(black, light) != 0;
}
