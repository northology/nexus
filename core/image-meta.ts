import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { extname } from 'node:path';

export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'svg';

export interface ImageMeta {
  format: ImageFormat;
  bytes: number;
  width?: number;
  height?: number;
}

const MAX_HEADER_BYTES = 65536;
const MIN_DIM = 1;
const MAX_DIM = 32768;

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function formatFromExt(filePath: string): ImageFormat | null {
  switch (extname(filePath).toLowerCase()) {
    case '.png':
      return 'png';
    case '.jpg':
    case '.jpeg':
      return 'jpeg';
    case '.webp':
      return 'webp';
    case '.svg':
      return 'svg';
    default:
      return null;
  }
}

function validPair(width: number, height: number): { width: number; height: number } | null {
  if (!Number.isInteger(width) || !Number.isInteger(height)) return null;
  if (width < MIN_DIM || width > MAX_DIM || height < MIN_DIM || height > MAX_DIM) return null;
  return { width, height };
}

function parsePng(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  if (!buf.subarray(0, 8).equals(PNG_MAGIC)) return null;
  if (buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  return validPair(buf.readUInt32BE(16), buf.readUInt32BE(20));
}

function parseJpeg(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let pos = 2;
  while (pos + 1 < buf.length) {
    if (buf[pos] !== 0xff) break;
    while (pos < buf.length && buf[pos] === 0xff) pos++;
    if (pos >= buf.length) break;
    const marker = buf[pos]!;
    pos++;
    if (marker === 0xd9 || marker === 0xda || marker === 0x00) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (pos + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(pos);
    if (segLen < 2) break;
    if (SOF_MARKERS.has(marker)) {
      if (segLen < 7 || pos + 7 > buf.length) break;
      const height = buf.readUInt16BE(pos + 3);
      const width = buf.readUInt16BE(pos + 5);
      return validPair(width, height);
    }
    if (pos + segLen > buf.length) break;
    pos += segLen;
  }
  return null;
}

function parseWebp(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 16) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    if (buf.length < 30) return null;
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return null;
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return validPair(width, height);
  }
  if (chunk === 'VP8L') {
    if (buf.length < 25 || buf[20] !== 0x2f) return null;
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return validPair(width, height);
  }
  if (chunk === 'VP8X') {
    if (buf.length < 30) return null;
    const width = 1 + (buf[24]! | (buf[25]! << 8) | (buf[26]! << 16));
    const height = 1 + (buf[27]! | (buf[28]! << 8) | (buf[29]! << 16));
    return validPair(width, height);
  }
  return null;
}

function svgAttr(attrs: string, name: string): string | null {
  const re = new RegExp(`(?:^|[\\s])${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = re.exec(attrs);
  if (!m) return null;
  return m[1] ?? m[2] ?? null;
}

function parseSvgLength(raw: string | null): number | null {
  if (raw === null) return null;
  const m = /^([+]?(?:\d+(?:\.\d+)?|\.\d+))\s*(?:px)?$/i.exec(raw.trim());
  if (!m || !m[1]) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function parseSvg(buf: Buffer): { width: number; height: number } | null {
  const text = buf.toString('utf8').replace(/<!--[\s\S]*?-->/g, '');
  const open = /<svg\b([^>]*)>/i.exec(text);
  if (!open) return null;
  const attrs = open[1] ?? '';
  const w = parseSvgLength(svgAttr(attrs, 'width'));
  const h = parseSvgLength(svgAttr(attrs, 'height'));
  if (w !== null && h !== null) {
    const pair = validPair(w, h);
    if (pair) return pair;
  }
  const vb = svgAttr(attrs, 'viewBox');
  if (vb !== null) {
    const parts = vb.trim().split(/[\s,]+/).filter(Boolean);
    if (parts.length === 4 && parts.every((p) => Number.isFinite(Number(p)))) {
      return validPair(Math.round(Number(parts[2])), Math.round(Number(parts[3])));
    }
  }
  return null;
}

/**
 * Reads image byte size and pixel dimensions from the first 64 KiB of a PNG, JPEG, WebP, or SVG file
 * using pure Node built-ins. Returns `null` on unsupported extensions or I/O errors; omits `width`/`height`
 * when a readable file has corrupt or out-of-range header dimensions.
 */
export function readImageMeta(filePath: string): ImageMeta | null {
  const format = formatFromExt(filePath);
  if (format === null) return null;
  let fd: number | null = null;
  try {
    fd = openSync(filePath, 'r');
    const st = fstatSync(fd);
    if (!st.isFile()) return null;
    const toRead = Math.min(st.size, MAX_HEADER_BYTES);
    const buf = Buffer.allocUnsafe(toRead);
    let offset = 0;
    while (offset < toRead) {
      const n = readSync(fd, buf, offset, toRead - offset, offset);
      if (n <= 0) break;
      offset += n;
    }
    const header = offset === toRead ? buf : buf.subarray(0, offset);
    let dims: { width: number; height: number } | null = null;
    switch (format) {
      case 'png':
        dims = parsePng(header);
        break;
      case 'jpeg':
        dims = parseJpeg(header);
        break;
      case 'webp':
        dims = parseWebp(header);
        break;
      case 'svg':
        dims = parseSvg(header);
        break;
    }
    return {
      format,
      bytes: st.size,
      ...(dims ? { width: dims.width, height: dims.height } : {}),
    };
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        closeSync(fd);
      } catch {
        /* ignore close errors */
      }
    }
  }
}
