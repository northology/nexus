import { describe, it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readImageMeta } from '../core/image-meta.ts';
import { tempDir } from './helpers.ts';

function makePng(width: number, height: number): Buffer {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'ascii');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

function makeJpeg(marker: number, width: number, height: number, extraPrefix: Buffer = Buffer.alloc(0)): Buffer {
  const soi = Buffer.from([0xff, 0xd8]);
  const sof = Buffer.alloc(11);
  sof[0] = 0xff;
  sof[1] = marker;
  sof.writeUInt16BE(9, 2); // length including 2 length bytes
  sof[4] = 8; // precision
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  sof[9] = 3; // components
  sof[10] = 1;
  const eoi = Buffer.from([0xff, 0xd9]);
  return Buffer.concat([soi, extraPrefix, sof, eoi]);
}

function makeWebpVp8(width: number, height: number, scaleBits = 0): Buffer {
  const buf = Buffer.alloc(30);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(22, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8 ', 12, 'ascii');
  buf.writeUInt32LE(10, 16);
  buf[23] = 0x9d;
  buf[24] = 0x01;
  buf[25] = 0x2a;
  buf.writeUInt16LE((width & 0x3fff) | ((scaleBits & 0x3) << 14), 26);
  buf.writeUInt16LE((height & 0x3fff) | ((scaleBits & 0x3) << 14), 28);
  return buf;
}

function makeWebpVp8L(width: number, height: number): Buffer {
  const buf = Buffer.alloc(25);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(17, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8L', 12, 'ascii');
  buf.writeUInt32LE(5, 16);
  buf[20] = 0x2f;
  const packed = ((width - 1) & 0x3fff) | (((height - 1) & 0x3fff) << 14);
  buf.writeUInt32LE(packed >>> 0, 21);
  return buf;
}

function makeWebpVp8X(width: number, height: number): Buffer {
  const buf = Buffer.alloc(30);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(22, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8X', 12, 'ascii');
  buf.writeUInt32LE(10, 16);
  const wMinus1 = width - 1;
  const hMinus1 = height - 1;
  buf[24] = wMinus1 & 0xff;
  buf[25] = (wMinus1 >> 8) & 0xff;
  buf[26] = (wMinus1 >> 16) & 0xff;
  buf[27] = hMinus1 & 0xff;
  buf[28] = (hMinus1 >> 8) & 0xff;
  buf[29] = (hMinus1 >> 16) & 0xff;
  return buf;
}

describe('readImageMeta', () => {
  it('reads PNG dimensions and byte size', () => {
    const dir = tempDir();
    const file = join(dir, 'hero.png');
    const data = makePng(1920, 1080);
    writeFileSync(file, data);
    expect(readImageMeta(file)).toEqual({ format: 'png', bytes: data.length, width: 1920, height: 1080 });
  });

  it('handles truncated, corrupt, or out-of-range PNGs without throwing', () => {
    const dir = tempDir();
    const trunc = join(dir, 'trunc.png');
    writeFileSync(trunc, makePng(100, 100).subarray(0, 16));
    expect(readImageMeta(trunc)).toEqual({ format: 'png', bytes: 16 });

    const badMagic = join(dir, 'bad.png');
    writeFileSync(badMagic, Buffer.from('not a real png file at all!!'));
    expect(readImageMeta(badMagic)).toEqual({ format: 'png', bytes: 28 });

    const zeroDim = join(dir, 'zero.png');
    const zeroBuf = makePng(0, 100);
    writeFileSync(zeroDim, zeroBuf);
    expect(readImageMeta(zeroDim)).toEqual({ format: 'png', bytes: zeroBuf.length });

    const hugeDim = join(dir, 'huge.png');
    const hugeBuf = makePng(40000, 100);
    writeFileSync(hugeDim, hugeBuf);
    expect(readImageMeta(hugeDim)).toEqual({ format: 'png', bytes: hugeBuf.length });
  });

  it('reads JPEG SOF0 and SOF2 across APP segments, padding 0xFF, and standalone markers', () => {
    const dir = tempDir();
    // APP0 (length 6) + standalone RST0 + padding 0xFF before SOF0
    const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x06, 0x4a, 0x46, 0x49, 0x46]);
    const rst0AndPad = Buffer.from([0xff, 0xd0, 0xff, 0xff]);
    const sof0 = makeJpeg(0xc0, 1440, 900, Buffer.concat([app0, rst0AndPad]));
    const f0 = join(dir, 'baseline.jpeg');
    writeFileSync(f0, sof0);
    expect(readImageMeta(f0)).toEqual({ format: 'jpeg', bytes: sof0.length, width: 1440, height: 900 });

    const sof2 = makeJpeg(0xc2, 800, 600);
    const f2 = join(dir, 'progressive.jpg');
    writeFileSync(f2, sof2);
    expect(readImageMeta(f2)).toEqual({ format: 'jpeg', bytes: sof2.length, width: 800, height: 600 });
  });

  it('rejects 0-length, 1-length, and truncated JPEG segments cleanly without looping', () => {
    const dir = tempDir();
    const zeroSeg = join(dir, 'zero-seg.jpg');
    const zBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x09, 0x08, 0x01, 0x00, 0x01, 0x00]);
    writeFileSync(zeroSeg, zBuf);
    expect(readImageMeta(zeroSeg)).toEqual({ format: 'jpeg', bytes: zBuf.length });

    const oneSeg = join(dir, 'one-seg.jpg');
    const oBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x01, 0xaa, 0xbb]);
    writeFileSync(oneSeg, oBuf);
    expect(readImageMeta(oneSeg)).toEqual({ format: 'jpeg', bytes: oBuf.length });

    const trunc = join(dir, 'trunc.jpg');
    const tBuf = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x09]);
    writeFileSync(trunc, tBuf);
    expect(readImageMeta(trunc)).toEqual({ format: 'jpeg', bytes: tBuf.length });
  });

  it('reads WebP VP8 (lossy), VP8L (lossless), and VP8X (extended) headers', () => {
    const dir = tempDir();
    const vp8 = makeWebpVp8(1280, 720, 2);
    const f1 = join(dir, 'lossy.webp');
    writeFileSync(f1, vp8);
    expect(readImageMeta(f1)).toEqual({ format: 'webp', bytes: vp8.length, width: 1280, height: 720 });

    const vp8l = makeWebpVp8L(512, 384);
    const f2 = join(dir, 'lossless.webp');
    writeFileSync(f2, vp8l);
    expect(readImageMeta(f2)).toEqual({ format: 'webp', bytes: vp8l.length, width: 512, height: 384 });

    const vp8x = makeWebpVp8X(2560, 1440);
    const f3 = join(dir, 'extended.webp');
    writeFileSync(f3, vp8x);
    expect(readImageMeta(f3)).toEqual({ format: 'webp', bytes: vp8x.length, width: 2560, height: 1440 });

    const badWebp = join(dir, 'corrupt.webp');
    const bad = Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8 \x04\x00\x00\x00bad!');
    writeFileSync(badWebp, bad);
    expect(readImageMeta(badWebp)).toEqual({ format: 'webp', bytes: bad.length });
  });

  it('reads SVG width/height with px suffix, falls back to viewBox on %/em/rem, and ignores comments', () => {
    const dir = tempDir();

    const explicit = join(dir, 'explicit.svg');
    const s1 = '<?xml version="1.0"?><!-- <svg width="999" height="999"> --><svg xmlns="http://www.w3.org/2000/svg" stroke-width="4" width="320.4px" height="180.6px"></svg>';
    writeFileSync(explicit, s1);
    expect(readImageMeta(explicit)).toEqual({ format: 'svg', bytes: Buffer.byteLength(s1), width: 320, height: 181 });

    const pctFallback = join(dir, 'pct.svg');
    const s2 = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="2rem" viewBox="0 0 640 480"></svg>';
    writeFileSync(pctFallback, s2);
    expect(readImageMeta(pctFallback)).toEqual({ format: 'svg', bytes: Buffer.byteLength(s2), width: 640, height: 480 });

    const commaVb = join(dir, 'comma.svg');
    const s3 = "<svg viewBox='-10, -20, 240.2, 120.8'></svg>";
    writeFileSync(commaVb, s3);
    expect(readImageMeta(commaVb)).toEqual({ format: 'svg', bytes: Buffer.byteLength(s3), width: 240, height: 121 });

    const noDims = join(dir, 'nodims.svg');
    const s4 = '<svg width="100%" height="100%"><rect/></svg>';
    writeFileSync(noDims, s4);
    expect(readImageMeta(noDims)).toEqual({ format: 'svg', bytes: Buffer.byteLength(s4) });
  });

  it('returns null for missing files, unsupported extensions, and directories', () => {
    const dir = tempDir();
    expect(readImageMeta(join(dir, 'missing.png'))).toBeNull();

    const html = join(dir, 'page.html');
    writeFileSync(html, '<h1>hi</h1>');
    expect(readImageMeta(html)).toBeNull();

    const fakeDir = join(dir, 'folder.png');
    mkdirSync(fakeDir);
    expect(readImageMeta(fakeDir)).toBeNull();
  });
});
