/**
 * Client-Side Background Removal & Background Color Replacement
 * - Smart Edge-Aware Flood-Fill + Feathering (instant, works 100% offline)
 * - Supports Transparent cutout (for Hero layers) or Solid BG Color (White, Blue, Custom)
 */
'use strict';

window.StudioBgRemover = (() => {
  /**
   * Remove background from an HTMLImageElement or Blob using border-seeded
   * color-distance flood fill + soft edge alpha feathering.
   * @param {Blob|HTMLImageElement|HTMLCanvasElement} input
   * @param {Object} opts - { tolerance: 32 (5..90), feather: 2 (0..6), bgColor: null | '#ffffff' }
   * @returns {Promise<{ canvas: HTMLCanvasElement, blob: Blob, dataUrl: string }>}
   */
  async function removeBackground(input, opts = {}) {
    const tolerance = opts.tolerance ?? 34;
    const feather = opts.feather ?? 2;
    const bgColor = opts.bgColor || null; // null = transparent

    const img = await toImage(input);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Sample border pixels to find dominant background colors (up to 3 clusters)
    const samples = [];
    const stepX = Math.max(1, Math.floor(w / 24));
    const stepY = Math.max(1, Math.floor(h / 24));
    for (let x = 0; x < w; x += stepX) {
      samples.push(getRgb(data, x, 0, w));
      samples.push(getRgb(data, x, h - 1, w));
    }
    for (let y = 0; y < h; y += stepY) {
      samples.push(getRgb(data, 0, y, w));
      samples.push(getRgb(data, w - 1, y, w));
    }

    const tolSq = tolerance * tolerance * 3;
    const softSq = (tolerance + 18) * (tolerance + 18) * 3;

    // Flood fill from all 4 borders
    const visited = new Uint8Array(w * h);
    const bgMask = new Uint8Array(w * h); // 255 = full bg, 1..254 = soft edge, 0 = fg
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;

    const enqueue = (x, y) => {
      const idx = y * w + x;
      if (visited[idx]) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    };

    for (let x = 0; x < w; x++) { enqueue(x, 0); enqueue(x, h - 1); }
    for (let y = 0; y < h; y++) { enqueue(0, y); enqueue(w - 1, y); }

    const isBgPixel = (idx) => {
      const p = idx * 4;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      let minDist = Infinity;
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const dr = r - s[0], dg = g - s[1], db = b - s[2];
        const d = dr * dr + dg * dg + db * db;
        if (d < minDist) minDist = d;
        if (minDist <= tolSq) return 255;
      }
      if (minDist <= softSq) {
        const ratio = 1 - (minDist - tolSq) / Math.max(1, softSq - tolSq);
        return Math.round(ratio * 220);
      }
      return 0;
    };

    while (head < tail) {
      const idx = queue[head++];
      const strength = isBgPixel(idx);
      if (strength > 0) {
        bgMask[idx] = strength;
        if (strength >= 140) {
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) enqueue(x - 1, y);
          if (x < w - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < h - 1) enqueue(x, y + 1);
        }
      }
    }

    // Apply alpha from bgMask
    for (let i = 0; i < w * h; i++) {
      const alpha = 255 - bgMask[i];
      data[i * 4 + 3] = Math.min(data[i * 4 + 3], alpha);
    }
    ctx.putImageData(imgData, 0, 0);

    // Optional edge feather blur on alpha + composite onto bgColor if requested
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const octx = outCanvas.getContext('2d');
    if (bgColor) {
      octx.fillStyle = bgColor;
      octx.fillRect(0, 0, w, h);
    }
    if (feather > 0) {
      octx.filter = `blur(${feather * 0.4}px)`;
    }
    octx.drawImage(canvas, 0, 0);
    octx.filter = 'none';

    const blob = await new Promise(res => outCanvas.toBlob(res, 'image/png'));
    const dataUrl = outCanvas.toDataURL('image/png');
    return { canvas: outCanvas, blob, dataUrl };
  }

  function getRgb(data, x, y, w) {
    const p = (y * w + x) * 4;
    return [data[p], data[p + 1], data[p + 2]];
  }

  function toImage(input) {
    if (input instanceof HTMLImageElement || input instanceof HTMLCanvasElement) {
      return Promise.resolve(input);
    }
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(input);
      const im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); res(im); };
      im.onerror = err => { URL.revokeObjectURL(url); rej(err); };
      im.src = url;
    });
  }

  return { removeBackground };
})();
