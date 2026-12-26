// Custom Stretch Flow icon generator (zero external dependencies).
// Calm sage canvas (#3c6252) with an anti-aliased cream (#f6f4ee) flowing stretch arc & head dot.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distToArc(px, py, cx, cy, r, a0, a1) {
  let ang = Math.atan2(py - cy, px - cx);
  // Normalize into [a0, a0 + 2pi)
  while (ang < a0) ang += Math.PI * 2;
  while (ang >= a0 + Math.PI * 2) ang -= Math.PI * 2;
  if (ang <= a1) {
    return Math.abs(Math.hypot(px - cx, py - cy) - r);
  }
  const d0 = Math.hypot(px - (cx + r * Math.cos(a0)), py - (cy + r * Math.sin(a0)));
  const d1 = Math.hypot(px - (cx + r * Math.cos(a1)), py - (cy + r * Math.sin(a1)));
  return Math.min(d0, d1);
}

function mix(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return Math.round(bg * (1 - a) + fg * a);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

mkdirSync('icons', { recursive: true });

// Background: #3c6252 (60, 98, 82), Accent ring: #7da08e (125, 160, 142), Ink: #f6f4ee (246, 244, 238)
const bg = [60, 98, 82];
const ring = [142, 174, 157];
const fg = [246, 244, 238];

for (const n of [180, 192, 512]) {
  const aa = Math.max(0.9, n * 0.008);
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    const rowOffset = y * (n * 3 + 1);
    data[rowOffset] = 0; // filter None
    const py = (y + 0.5) / n;
    for (let x = 0; x < n; x++) {
      const px = (x + 0.5) / n;
      // Soft ambient progress halo arc
      const haloDist = distToArc(px, py, 0.5, 0.51, 0.35, -Math.PI * 0.72, Math.PI * 0.38);
      const haloAlpha = clamp01((0.022 - haloDist) / (aa / n) + 0.5) * 0.55;

      // Flowing overhead side-bend spine arc (joined cleanly at hip 0.38, 0.60)
      const hipX = 0.38, hipY = 0.60;
      const spineDist = distToArc(px, py, 0.61, 0.57, 0.232, Math.PI * 0.96, Math.PI * 1.62);
      // Standing support legs connected right to hip
      const leg1 = distToSegment(px, py, hipX, hipY, 0.30, 0.80);
      const leg2 = distToSegment(px, py, hipX, hipY, 0.49, 0.80);
      // Overhead graceful reaching arm rising from upper shoulder
      const armDist = distToArc(px, py, 0.60, 0.52, 0.215, Math.PI * 1.24, Math.PI * 1.68);
      // Detached serene head circle nestled under the reach
      const headDist = Math.hypot(px - 0.55, py - 0.455) - 0.062;

      const bodyDist = Math.min(spineDist - 0.036, leg1 - 0.032, leg2 - 0.032, armDist - 0.024, headDist);
      const fgAlpha = clamp01(-bodyDist / (aa / n) + 0.5);

      let r = mix(bg[0], ring[0], haloAlpha);
      let g = mix(bg[1], ring[1], haloAlpha);
      let b = mix(bg[2], ring[2], haloAlpha);

      r = mix(r, fg[0], fgAlpha);
      g = mix(g, fg[1], fgAlpha);
      b = mix(b, fg[2], fgAlpha);

      const off = rowOffset + 1 + x * 3;
      data[off] = r;
      data[off + 1] = g;
      data[off + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated Stretch Flow icons (180, 192, 512)');
