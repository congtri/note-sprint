import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT_DIR = new URL('../public/icons/', import.meta.url);
mkdirSync(OUT_DIR, { recursive: true });

const BG = [22, 163, 74, 255];
const INK = [255, 255, 255, 255];
const STAFF = [255, 255, 255, 105];

// Outline of U+1D11E MUSICAL SYMBOL G CLEF (treble clef) from the Unicode
// chart, which is public-domain reference data. Quadratic curves only.
const CLEF_PATH = 'M57.9375 421.875 Q50.3438 421.875 44.7188 418.2188 Q39.0938 414.5625 36.2812 407.6719 Q33.4688 400.7812 33.4688 393.75 Q33.4688 387.2812 35.7188 381.7969 Q37.9688 376.3125 42.75 373.2188 Q47.5312 370.125 53.7188 370.125 Q59.625 370.4062 63.8438 372.5156 Q68.0625 374.625 70.7344 378.7031 Q73.4062 382.7812 73.4062 389.8125 Q73.4062 397.125 70.7344 401.2031 Q68.0625 405.2812 64.2656 407.3906 Q60.4688 409.5 54.8438 409.5 Q52.0312 409.5 50.0625 408.6562 Q48.0938 407.8125 45.8438 405.5625 Q46.9688 409.7812 50.2031 412.1719 Q53.4375 414.5625 57.9375 414.5625 Q65.3906 414.5625 71.0781 409.6406 Q76.7812 404.7188 80.3594 391.5 Q83.9531 378.2812 84.7969 360 L81 360 Q60.1875 360 46.4062 355.7812 Q32.625 351.5625 24.1875 339.4688 Q15.75 327.375 15.75 309.9375 Q15.75 296.4375 20.8125 279 Q27 264.375 36.2812 252 Q45.5625 239.625 59.625 226.6875 L67.9219 217.9688 L64.125 204.1875 Q57.9375 182.25 55.9688 172.9688 Q54 163.6875 54 157.5 Q54 149.625 56.5312 139.2188 Q59.0625 128.8125 66.9375 124.0312 Q74.8125 119.25 80.4375 119.25 Q87.1875 119.25 93.6562 125.1562 Q100.125 131.0625 103.2188 142.5938 Q106.3125 154.125 106.3125 165.375 Q106.3125 174.375 104.625 184.7812 Q102.9375 195.1875 98.0156 205.0312 Q93.0938 214.875 85.7812 223.3125 L83.5312 225.9844 Q86.0625 241.1719 88.875 258.75 L90.8438 272.9531 L95.0625 272.8125 Q105.1875 272.8125 113.3438 277.6719 Q121.5 282.5156 125.4375 292.0156 Q129.375 301.5 129.375 314.4375 Q129.375 327.9375 126.2812 336.5156 Q123.1875 345.0938 115.6562 351 Q108.1406 356.9062 96.0469 358.875 Q94.9219 378.8438 90.2812 394.1719 Q85.6406 409.5 77.4062 415.6875 Q69.1875 421.875 57.9375 421.875 ZM80.4375 344.8125 L84.9375 344.6719 L84.9375 336.0938 Q84.9375 327.2344 84.0156 316.3438 Q83.1094 305.4375 80.8594 288.8438 Q77.3438 290.25 74.25 293.4219 Q71.1562 296.5781 69.3281 300.5938 Q67.5 304.5938 67.5 307.9688 Q67.5 317.5312 69.6094 323.5781 Q71.7188 329.625 77.625 335.25 L73.125 336.9375 Q67.2188 333.8438 63.7031 330.0469 Q60.1875 326.25 58.5 320.7656 Q56.8125 315.2812 56.8125 306.5625 Q56.8125 300.0938 59.5469 293.625 Q62.2969 287.1562 66.9375 282.375 Q71.5781 277.5938 78.8906 275.2031 L77.0625 264.375 Q74.5312 249.0469 72.7031 239.4844 Q63.2812 251.0156 56.8125 260.1562 Q52.3125 267.1875 48.6562 275.625 Q45 284.0625 43.875 292.2188 Q42.75 300.375 42.75 308.8125 Q42.75 318.9375 46.9688 328.5 Q51.1875 338.0625 60.1875 341.4375 Q69.1875 344.8125 80.4375 344.8125 ZM96.1875 343.125 Q103.5 340.5938 106.875 336.2344 Q110.25 331.875 111.6562 326.4688 Q113.0625 321.0469 113.0625 314.4375 Q113.0625 307.125 111.0938 300.375 Q109.125 293.625 104.7656 290.25 Q100.4062 286.875 92.8125 286.875 L92.5312 286.875 Q94.5 302.4844 95.3438 313.9531 Q96.1875 325.4062 96.1875 334.6875 L96.1875 343.125 ZM79.4531 206.4375 Q86.9062 198.9844 90.7031 192.9375 Q94.5 186.8906 96.75 179.375 Q99 171.8438 99 165.375 Q99 157.5 97.5938 152.4375 Q96.1875 147.375 92.8125 143.1562 Q89.4375 138.9375 84.9375 138.9375 Q81.5625 139.2188 78.1875 141.6094 Q74.8125 144 73.2656 147.7969 Q71.7188 151.5938 71.7188 154.9688 Q71.7188 159.4688 72.5625 169.7344 Q73.4062 180 77.625 198.5625 L79.4531 206.4375 Z';
const CLEF_BOUNDS = { minX: 15.75, minY: 119.25, maxX: 129.375, maxY: 421.875 };
const CLEF_HEIGHT = 660;
const CLEF_SCALE = CLEF_HEIGHT / (CLEF_BOUNDS.maxY - CLEF_BOUNDS.minY);
const CLEF_CX = (CLEF_BOUNDS.minX + CLEF_BOUNDS.maxX) / 2;
const CLEF_CY = (CLEF_BOUNDS.minY + CLEF_BOUNDS.maxY) / 2;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(buffer, width, x, y, color, coverage = 1) {
  if (x < 0 || y < 0 || x >= width || y >= width) return;
  const index = (y * width + x) * 4;
  const alpha = (color[3] / 255) * coverage;
  if (alpha <= 0) return;
  const inverse = 1 - alpha;
  buffer[index] = Math.round(color[0] * alpha + buffer[index] * inverse);
  buffer[index + 1] = Math.round(color[1] * alpha + buffer[index + 1] * inverse);
  buffer[index + 2] = Math.round(color[2] * alpha + buffer[index + 2] * inverse);
  buffer[index + 3] = Math.round(color[3] * alpha + buffer[index + 3] * inverse);
}

function fillRect(buffer, width, x0, y0, x1, y1, color) {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(width, Math.ceil(y1)); y += 1) {
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(width, Math.ceil(x1)); x += 1) {
      blendPixel(buffer, width, x, y, color);
    }
  }
}

/** Flattens an SVG path made of M/L/Q/Z commands into polygons. */
function parsePath(path) {
  const tokens = path.match(/[MLQZ]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
  const polygons = [];
  let polygon = null;
  let x = 0;
  let y = 0;
  let index = 0;

  while (index < tokens.length) {
    const command = tokens[index];
    if (command === 'M') {
      x = Number(tokens[index + 1]);
      y = Number(tokens[index + 2]);
      polygon = [[x, y]];
      polygons.push(polygon);
      index += 3;
    } else if (command === 'L') {
      x = Number(tokens[index + 1]);
      y = Number(tokens[index + 2]);
      polygon.push([x, y]);
      index += 3;
    } else if (command === 'Q') {
      const controlX = Number(tokens[index + 1]);
      const controlY = Number(tokens[index + 2]);
      const endX = Number(tokens[index + 3]);
      const endY = Number(tokens[index + 4]);
      const steps = 24;
      for (let step = 1; step <= steps; step += 1) {
        const t = step / steps;
        const inverse = 1 - t;
        polygon.push([
          inverse * inverse * x + 2 * inverse * t * controlX + t * t * endX,
          inverse * inverse * y + 2 * inverse * t * controlY + t * t * endY,
        ]);
      }
      x = endX;
      y = endY;
      index += 5;
    } else {
      index += 1;
    }
  }

  return polygons.filter((points) => points.length > 2);
}

/** Even-odd scanline fill for a set of closed polygons (holes included). */
function fillPolygons(buffer, width, polygons, color) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const polygon of polygons) {
    for (const point of polygon) {
      minY = Math.min(minY, point[1]);
      maxY = Math.max(maxY, point[1]);
    }
  }

  for (let y = Math.max(0, Math.floor(minY)); y < Math.min(width, Math.ceil(maxY)); y += 1) {
    const scanY = y + 0.5;
    const crossings = [];
    for (const polygon of polygons) {
      for (let index = 0; index < polygon.length; index += 1) {
        const [x1, y1] = polygon[index];
        const [x2, y2] = polygon[(index + 1) % polygon.length];
        if (y1 <= scanY && y2 > scanY) {
          crossings.push(x1 + ((scanY - y1) / (y2 - y1)) * (x2 - x1));
        } else if (y2 <= scanY && y1 > scanY) {
          crossings.push(x2 + ((scanY - y2) / (y1 - y2)) * (x1 - x2));
        }
      }
    }
    crossings.sort((a, b) => a - b);
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      fillRect(buffer, width, crossings[index], y, crossings[index + 1], y + 1, color);
    }
  }
}

// Clef placed in the 1000x1000 design space, centred on the icon.
const CLEF_POLYGONS = parsePath(CLEF_PATH).map((polygon) =>
  polygon.map(([x, y]) => [
    500 + (x - CLEF_CX) * CLEF_SCALE,
    500 + (y - CLEF_CY) * CLEF_SCALE,
  ]),
);

function buildIcon(size, maskable) {
  const scale = 4;
  const width = size * scale;
  const buffer = Buffer.alloc(width * width * 4);

  fillRect(buffer, width, 0, 0, width, width, BG);

  const contentScale = maskable ? 0.78 : 1;
  const mapX = (value) => width * (0.5 + (value / 1000 - 0.5) * contentScale);
  const mapY = (value) => width * (0.5 + (value / 1000 - 0.5) * contentScale);
  const unit = width / 1000;

  // Five staff lines behind the clef.
  for (let line = -2; line <= 2; line += 1) {
    const y = 500 + line * 58;
    fillRect(
      buffer,
      width,
      mapX(215),
      mapY(y) - Math.max(1, unit * 4),
      mapX(785),
      mapY(y) + Math.max(1, unit * 4),
      STAFF,
    );
  }

  // Treble clef.
  fillPolygons(
    buffer,
    width,
    CLEF_POLYGONS.map((polygon) =>
      polygon.map(([x, y]) => [mapX(x), mapY(y)]),
    ),
    INK,
  );

  // Downsample with box averaging for smooth edges.
  const out = Buffer.alloc(size * size * 4);
  const samples = scale * scale;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const index = ((y * scale + sy) * width + (x * scale + sx)) * 4;
          r += buffer[index];
          g += buffer[index + 1];
          b += buffer[index + 2];
          a += buffer[index + 3];
        }
      }
      const outIndex = (y * size + x) * 4;
      out[outIndex] = Math.round(r / samples);
      out[outIndex + 1] = Math.round(g / samples);
      out[outIndex + 2] = Math.round(b / samples);
      out[outIndex + 3] = Math.round(a / samples);
    }
  }

  return encodePng(size, out);
}

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-512.png', 512, true],
];

for (const [name, size, maskable] of targets) {
  const png = buildIcon(size, maskable);
  writeFileSync(new URL(name, OUT_DIR), png);
  console.log(`wrote public/icons/${name} (${png.length} bytes)`);
}
