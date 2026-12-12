import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT_DIR = new URL('../public/icons/', import.meta.url);
mkdirSync(OUT_DIR, { recursive: true });

const BG = [13, 27, 62, 255];
const CIRCLE = [29, 78, 216, 255];
const INK = [244, 248, 255, 255];
const STAFF = [244, 248, 255, 90];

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

function fillCircle(buffer, width, cx, cy, radius, color) {
  const minX = Math.floor(cx - radius);
  const maxX = Math.ceil(cx + radius);
  const minY = Math.floor(cy - radius);
  const maxY = Math.ceil(cy + radius);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const distance = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const coverage = Math.min(1, Math.max(0, radius + 0.5 - distance));
      if (coverage > 0) blendPixel(buffer, width, x, y, color, coverage);
    }
  }
}

function fillEllipse(buffer, width, cx, cy, rx, ry, angle, color) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const radius = Math.max(rx, ry) + 1;
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const value = (localX * localX) / (rx * rx) + (localY * localY) / (ry * ry);
      if (value <= 1) {
        blendPixel(buffer, width, x, y, color, Math.min(1, (1 - value) * 8 + 0.5));
      }
    }
  }
}

function fillPolygon(buffer, width, points, color) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minY = Math.min(minY, point[1]);
    maxY = Math.max(maxY, point[1]);
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y += 1) {
    const scanY = y + 0.5;
    const crossings = [];
    for (let index = 0; index < points.length; index += 1) {
      const [x1, y1] = points[index];
      const [x2, y2] = points[(index + 1) % points.length];
      if (y1 <= scanY && y2 > scanY) {
        crossings.push(x1 + ((scanY - y1) / (y2 - y1)) * (x2 - x1));
      } else if (y2 <= scanY && y1 > scanY) {
        crossings.push(x2 + ((scanY - y2) / (y1 - y2)) * (x1 - x2));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      fillRect(buffer, width, crossings[index], y, crossings[index + 1], y + 1, color);
    }
  }
}

function buildIcon(size, maskable) {
  const scale = 4;
  const width = size * scale;
  const buffer = Buffer.alloc(width * width * 4);

  fillRect(buffer, width, 0, 0, width, width, BG);
  fillCircle(buffer, width, width / 2, width / 2, width * (maskable ? 0.5 : 0.47), CIRCLE);

  const contentScale = maskable ? 0.78 : 1;
  const mapX = (value) => width * (0.5 + (value / 1000 - 0.5) * contentScale);
  const mapY = (value) => width * (0.5 + (value / 1000 - 0.5) * contentScale);
  const unit = width / 1000;

  // Five staff lines.
  for (let line = 0; line < 5; line += 1) {
    const y = 380 + line * 60;
    fillRect(
      buffer,
      width,
      mapX(240),
      mapY(y) - Math.max(1, unit * 5),
      mapX(760),
      mapY(y) + Math.max(1, unit * 5),
      STAFF,
    );
  }

  // Notehead (slightly rotated ellipse) sitting on the fourth staff line.
  fillEllipse(
    buffer,
    width,
    mapX(447),
    mapY(560),
    unit * 62,
    unit * 46,
    -0.35,
    INK,
  );

  // Stem.
  fillRect(
    buffer,
    width,
    mapX(492),
    mapY(290),
    mapX(518),
    mapY(560),
    INK,
  );

  // Flag.
  const flagPoints = [
    [mapX(510), mapY(290)],
    [mapX(640), mapY(330)],
    [mapX(645), mapY(365)],
    [mapX(600), mapY(380)],
    [mapX(560), mapY(420)],
    [mapX(520), mapY(430)],
    [mapX(520), mapY(360)],
  ];
  fillPolygon(buffer, width, flagPoints, INK);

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
