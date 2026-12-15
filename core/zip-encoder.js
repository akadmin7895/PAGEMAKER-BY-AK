/**
 * Pure-JS Compressed ZIP Archive Builder (DEFLATE via CompressionStream + STORE fallback)
 * Zero external dependencies. Works offline and on file://.
 */
'use strict';

window.StudioZipEncoder = (() => {
  // Precompute CRC32 table
  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[i] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  async function compressRaw(bytes) {
    if (typeof CompressionStream === 'undefined') {
      return { method: 0, data: bytes };
    }
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      const compressed = new Uint8Array(buf);
      // Only use compressed if actually smaller
      if (compressed.byteLength < bytes.byteLength) {
        return { method: 8, data: compressed };
      }
      return { method: 0, data: bytes };
    } catch (_) {
      return { method: 0, data: bytes };
    }
  }

  /**
   * Build a ZIP Blob from [{ name: string, data: Uint8Array|Blob }].
   */
  async function createZipBlob(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const now = new Date();
    const dosTime = ((now.getHours() & 0x1F) << 11) | ((now.getMinutes() & 0x3F) << 5) | ((now.getSeconds() >> 1) & 0x1F);
    const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7F) << 9) | (((now.getMonth() + 1) & 0x0F) << 5) | (now.getDate() & 0x1F);

    for (const entry of entries) {
      const rawBytes = entry.data instanceof Uint8Array
        ? entry.data
        : new Uint8Array(await entry.data.arrayBuffer());
      const nameBytes = encoder.encode(entry.name);
      const crc = crc32(rawBytes);
      const { method, data } = await compressRaw(rawBytes);

      // Local File Header (30 bytes + name)
      const localHdr = new ArrayBuffer(30 + nameBytes.length);
      const lv = new DataView(localHdr);
      lv.setUint32(0, 0x04034B50, true);
      lv.setUint16(4, 20, true);          // version needed
      lv.setUint16(6, 0x0800, true);      // UTF-8 filename flag
      lv.setUint16(8, method, true);      // 0 = store, 8 = deflate
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.byteLength, true);
      lv.setUint32(22, rawBytes.byteLength, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      new Uint8Array(localHdr, 30).set(nameBytes);

      localParts.push(localHdr, data);

      // Central Directory Header (46 bytes + name)
      const centHdr = new ArrayBuffer(46 + nameBytes.length);
      const cv = new DataView(centHdr);
      cv.setUint32(0, 0x02014B50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, method, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.byteLength, true);
      cv.setUint32(24, rawBytes.byteLength, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      new Uint8Array(centHdr, 46).set(nameBytes);

      centralParts.push(centHdr);
      offset += localHdr.byteLength + data.byteLength;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.byteLength, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
  }

  return { createZipBlob };
})();
