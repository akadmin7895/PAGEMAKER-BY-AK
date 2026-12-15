/**
 * Pure-JS Baseline TIFF 6.0 Encoder (Single & Multi-Page, RGB & CMYK)
 * Supports Uncompressed (Compression=1) and PackBits (Compression=32773).
 * Zero external dependencies. Compatible with Sharp MX-3051 USB direct print.
 */
'use strict';

window.StudioTiffEncoder = {
  /**
   * PackBits-encode a single scanline (row of bytes).
   * Per TIFF 6.0 Section 9, runs do not cross scanline boundaries.
   */
  _packBitsRow(row) {
    const out = [];
    const len = row.length;
    let i = 0;

    while (i < len) {
      // Check for a run of identical bytes (at least 2, up to 128)
      let runLen = 1;
      while (i + runLen < len && runLen < 128 && row[i + runLen] === row[i]) {
        runLen++;
      }

      if (runLen >= 2) {
        // Repeat run: header = (1 - runLen) as uint8
        out.push((257 - runLen) & 0xFF, row[i]);
        i += runLen;
      } else {
        // Literal run: collect up to 128 bytes until a run of >= 3 identical bytes starts
        const litStart = i;
        let litLen = 0;
        while (i < len && litLen < 128) {
          if (i + 2 < len && row[i] === row[i + 1] && row[i] === row[i + 2]) {
            break;
          }
          i++;
          litLen++;
        }
        if (litLen > 0) {
          out.push((litLen - 1) & 0xFF);
          for (let k = 0; k < litLen; k++) {
            out.push(row[litStart + k]);
          }
        }
      }
    }

    return out;
  },

  /**
   * PackBits-encode an entire image buffer row by row.
   */
  _packBitsImage(pixels, width, height, samplesPerPixel) {
    const rowBytes = width * samplesPerPixel;
    const chunks = [];
    let totalLen = 0;

    for (let y = 0; y < height; y++) {
      const start = y * rowBytes;
      const row = pixels.subarray(start, start + rowBytes);
      const packed = this._packBitsRow(row);
      chunks.push(packed);
      totalLen += packed.length;
    }

    const out = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  },

  /**
   * Encode one or more canvases into a single or multi-page TIFF Uint8Array.
   * @param {Array<{canvas: HTMLCanvasElement, dpi?: number}>} pages
   * @param {'rgb'|'cmyk'} colorSpace
   * @param {number} defaultDpi
   * @param {Object} [options] - { compression: 'packbits' | 'none' }
   * @returns {Uint8Array}
   */
  encode(pages, colorSpace = 'rgb', defaultDpi = 300, options = {}) {
    if (!pages || !pages.length) {
      throw new Error('No pages provided for TIFF encoding.');
    }

    const usePackBits = (options.compression || 'packbits') === 'packbits';
    const compressionTag = usePackBits ? 32773 : 1;
    const isCmyk = colorSpace === 'cmyk';
    const samplesPerPixel = isCmyk ? 4 : 3;
    const photometric = isCmyk ? 5 : 2; // 5 = CMYK, 2 = RGB
    const tagCount = isCmyk ? 13 : 12;

    const prepared = pages.map(p => {
      const canvas = p.canvas;
      const w = canvas.width;
      const h = canvas.height;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.getImageData(0, 0, w, h).data;
      const rawPixels = isCmyk
        ? window.StudioColorUtils.rgbaToCmyk(imgData)
        : window.StudioColorUtils.rgbaToRgb(imgData);
      const pixels = usePackBits
        ? this._packBitsImage(rawPixels, w, h, samplesPerPixel)
        : rawPixels;
      const dpi = Math.round(p.dpi || defaultDpi || 300);
      return { w, h, pixels, dpi };
    });

    let totalSize = 8;
    const pageLayouts = prepared.map(pg => {
      const ifdOffset = totalSize;
      const ifdSize = 2 + tagCount * 12 + 4;
      const bpsOffset = ifdOffset + ifdSize;
      const bpsSize = samplesPerPixel * 2;
      const xResOffset = bpsOffset + bpsSize;
      const yResOffset = xResOffset + 8;
      const dataOffset = yResOffset + 8;
      const dataSize = pg.pixels.byteLength;
      totalSize = dataOffset + dataSize;
      if (totalSize % 2 !== 0) totalSize++;
      return { ...pg, ifdOffset, bpsOffset, xResOffset, yResOffset, dataOffset, dataSize };
    });

    const buffer = new ArrayBuffer(totalSize);
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);

    // TIFF Header (Little Endian 'II', magic 42)
    view.setUint8(0, 0x49);
    view.setUint8(1, 0x49);
    view.setUint16(2, 42, true);
    view.setUint32(4, pageLayouts[0].ifdOffset, true);

    pageLayouts.forEach((pg, idx) => {
      let pos = pg.ifdOffset;
      view.setUint16(pos, tagCount, true);
      pos += 2;

      const writeTag = (tag, type, count, value) => {
        view.setUint16(pos, tag, true);
        view.setUint16(pos + 2, type, true);
        view.setUint32(pos + 4, count, true);
        if (type === 3 && count === 1) {
          view.setUint16(pos + 8, value, true);
          view.setUint16(pos + 10, 0, true);
        } else {
          view.setUint32(pos + 8, value, true);
        }
        pos += 12;
      };

      writeTag(256, 4, 1, pg.w);                       // ImageWidth
      writeTag(257, 4, 1, pg.h);                       // ImageLength
      writeTag(258, 3, samplesPerPixel, pg.bpsOffset); // BitsPerSample
      writeTag(259, 3, 1, compressionTag);             // Compression (32773=PackBits, 1=None)
      writeTag(262, 3, 1, photometric);                // PhotometricInterpretation
      writeTag(273, 4, 1, pg.dataOffset);              // StripOffsets
      writeTag(277, 3, 1, samplesPerPixel);            // SamplesPerPixel
      writeTag(278, 4, 1, pg.h);                       // RowsPerStrip
      writeTag(279, 4, 1, pg.dataSize);                // StripByteCounts
      writeTag(282, 5, 1, pg.xResOffset);              // XResolution
      writeTag(283, 5, 1, pg.yResOffset);              // YResolution
      writeTag(296, 3, 1, 2);                          // ResolutionUnit: Inch
      if (isCmyk) {
        writeTag(332, 3, 1, 1);                        // InkSet: CMYK
      }

      const nextIfd = idx < pageLayouts.length - 1 ? pageLayouts[idx + 1].ifdOffset : 0;
      view.setUint32(pos, nextIfd, true);

      for (let s = 0; s < samplesPerPixel; s++) {
        view.setUint16(pg.bpsOffset + s * 2, 8, true);
      }

      view.setUint32(pg.xResOffset, pg.dpi, true);
      view.setUint32(pg.xResOffset + 4, 1, true);
      view.setUint32(pg.yResOffset, pg.dpi, true);
      view.setUint32(pg.yResOffset + 4, 1, true);

      bytes.set(pg.pixels, pg.dataOffset);
    });

    return bytes;
  }
};
