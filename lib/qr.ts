// Generador mínimo de códigos QR, sin librerías: texto en modo "byte", corrección de errores M
// (aguanta ~15% de daño) y versiones 1 a 10 (hasta 213 bytes), de sobra para el link de un negocio.

// Por versión: [bytes totales, bytes de corrección por bloque, bloques, posiciones de alineación]
const VERSIONS: [number, number, number, number[]][] = [
  [26, 10, 1, []], [44, 16, 1, [6, 18]], [70, 26, 1, [6, 22]], [100, 18, 2, [6, 26]], [134, 24, 2, [6, 30]],
  [172, 16, 4, [6, 34]], [196, 18, 4, [6, 22, 38]], [242, 22, 4, [6, 24, 42]], [292, 22, 5, [6, 26, 46]], [346, 26, 5, [6, 28, 50]],
];

const MASKS: ((row: number, col: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

// Multiplicación en el cuerpo GF(256) que usa QR.
function multiply(a: number, b: number) {
  let result = 0;
  for (let i = 7; i >= 0; i--) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((b >>> i) & 1) * a;
  }
  return result;
}

// Bytes de corrección Reed-Solomon de un bloque.
function errorCorrection(data: number[], length: number) {
  const divisor = new Array<number>(length).fill(0);
  divisor[length - 1] = 1;
  let root = 1;
  for (let i = 0; i < length; i++) {
    for (let j = 0; j < length; j++) {
      divisor[j] = multiply(divisor[j], root) ^ (j + 1 < length ? divisor[j + 1] : 0);
    }
    root = multiply(root, 2);
  }
  const remainder = new Array<number>(length).fill(0);
  for (const byte of data) {
    const factor = byte ^ remainder.shift()!;
    remainder.push(0);
    divisor.forEach((value, i) => (remainder[i] ^= multiply(value, factor)));
  }
  return remainder;
}

// Resto de una división en binario (para los bits de formato y de versión).
function bch(value: number, generator: number, bits: number) {
  let rest = value;
  for (let i = 0; i < bits; i++) rest = (rest << 1) ^ ((rest >>> (bits - 1)) * generator);
  return (value << bits) | rest;
}

function codewords(bytes: Uint8Array) {
  const index = VERSIONS.findIndex(([total, ec, blocks], i) => 4 + (i < 9 ? 8 : 16) + bytes.length * 8 <= (total - ec * blocks) * 8);
  if (index < 0) throw new Error("El texto es demasiado largo para el código QR");
  const version = index + 1;
  const [total, ecLength, blockCount] = VERSIONS[index];
  const capacity = total - ecLength * blockCount;

  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(4, 4); // modo byte
  push(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((byte) => push(byte, 8));
  push(0, Math.min(4, capacity * 8 - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  // Los datos se reparten en bloques (los últimos llevan un byte más) y se intercalan.
  const short = Math.floor(capacity / blockCount);
  const longFrom = blockCount - (capacity % blockCount);
  const blocks: number[][] = [];
  for (let i = 0, start = 0; i < blockCount; i++) {
    const length = short + (i >= longFrom ? 1 : 0);
    blocks.push(data.slice(start, start + length));
    start += length;
  }
  const corrections = blocks.map((block) => errorCorrection(block, ecLength));
  const out: number[] = [];
  for (let i = 0; i <= short; i++) blocks.forEach((block) => i < block.length && out.push(block[i]));
  for (let i = 0; i < ecLength; i++) corrections.forEach((block) => out.push(block[i]));
  return { version, out };
}

// Cuánto "molesta" un dibujo al lector: se elige la máscara con menos puntaje.
function penalty(grid: boolean[][]) {
  const size = grid.length;
  let score = 0;
  let dark = 0;
  const lines = [...grid, ...grid.map((_, c) => grid.map((row) => row[c]))];
  for (const line of lines) {
    const text = line.map((cell) => (cell ? "1" : "0")).join("");
    for (const run of text.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
    score += 40 * (text.match(/(?=10111010000|00001011101)/g)?.length ?? 0);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) dark++;
      if (r + 1 < size && c + 1 < size && grid[r][c] === grid[r][c + 1] && grid[r][c] === grid[r + 1][c] && grid[r][c] === grid[r + 1][c + 1]) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
}

/** La grilla del código: `true` es un cuadrado negro. Sin el margen blanco. */
export function qrMatrix(text: string): boolean[][] {
  const { version, out } = codewords(new TextEncoder().encode(text));
  const size = 17 + version * 4;
  const grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (row: number, col: number, dark: boolean) => {
    grid[row][col] = dark;
    fixed[row][col] = true;
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  // Los tres cuadrados grandes de las esquinas, con su borde blanco.
  for (const [row, col] of [[3, 3], [3, size - 4], [size - 4, 3]]) {
    for (let dr = -4; dr <= 4; dr++) {
      for (let dc = -4; dc <= 4; dc++) {
        const r = row + dr;
        const c = col + dc;
        const ring = Math.max(Math.abs(dr), Math.abs(dc));
        if (r >= 0 && r < size && c >= 0 && c < size) set(r, c, ring !== 2 && ring !== 4);
      }
    }
  }
  const align = VERSIONS[version - 1][3];
  const last = align.length - 1;
  align.forEach((row, i) => align.forEach((col, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) set(row + dr, col + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }
  }));

  // Bits de formato: nivel M (00) y número de máscara, escritos dos veces.
  const format = (mask: number) => {
    const bits = bch(mask, 0x537, 10) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i < 15; i++) {
      if (i < 6) set(i, 8, bit(i));
      else if (i < 8) set(i + 1, 8, bit(i));
      else if (i === 8) set(8, 7, bit(i));
      else set(8, 14 - i, bit(i));
      if (i < 8) set(8, size - 1 - i, bit(i));
      else set(size - 15 + i, 8, bit(i));
    }
    set(size - 8, 8, true);
  };
  format(0);
  if (version >= 7) {
    const bits = bch(version, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(b, a, dark);
      set(a, b, dark);
    }
  }

  // Los datos suben y bajan en zigzag, de a dos columnas, desde abajo a la derecha.
  let bit = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const row = ((right + 1) & 2) === 0 ? size - 1 - step : step;
      for (const col of [right, right - 1]) {
        if (fixed[row][col]) continue;
        grid[row][col] = bit < out.length * 8 && ((out[bit >>> 3] >>> (7 - (bit & 7))) & 1) === 1;
        bit++;
      }
    }
  }

  const applyMask = (mask: number) => {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!fixed[r][c] && MASKS[mask](r, c)) grid[r][c] = !grid[r][c];
      }
    }
    format(mask);
  };
  let best = 0;
  let bestScore = Infinity;
  for (let mask = 0; mask < MASKS.length; mask++) {
    applyMask(mask);
    const score = penalty(grid);
    if (score < bestScore) {
      best = mask;
      bestScore = score;
    }
    applyMask(mask); // aplicarla otra vez la deshace
  }
  applyMask(best);
  return grid;
}

/** El dibujo del código para un `<path>` SVG, con el margen blanco de 4 que piden los lectores. */
export function qrPath(text: string): { size: number; path: string } {
  const grid = qrMatrix(text);
  const path = grid
    .flatMap((row, r) => row.map((dark, c) => (dark ? `M${c + 4} ${r + 4}h1v1h-1z` : "")))
    .join("");
  return { size: grid.length + 8, path };
}
