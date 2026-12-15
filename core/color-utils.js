/**
 * Color Conversion & Rasterization Helpers (RGB <-> CMYK, Canvas, DPI)
 */
'use strict';

window.StudioColorUtils = {
  /**
   * Convert RGBA ImageData (Uint8ClampedArray) to packed RGB (3 bytes/pixel).
   */
  rgbaToRgb(rgba) {
    const pixelCount = rgba.length / 4;
    const out = new Uint8Array(pixelCount * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      // Composite against white if alpha < 255
      const a = rgba[i + 3] / 255;
      if (a >= 0.999) {
        out[j]     = rgba[i];
        out[j + 1] = rgba[i + 1];
        out[j + 2] = rgba[i + 2];
      } else {
        const inv = 1 - a;
        out[j]     = Math.round(rgba[i] * a + 255 * inv);
        out[j + 1] = Math.round(rgba[i + 1] * a + 255 * inv);
        out[j + 2] = Math.round(rgba[i + 2] * a + 255 * inv);
      }
    }
    return out;
  },

  /**
   * Convert RGBA ImageData (Uint8ClampedArray) to packed CMYK (4 bytes/pixel, 0-255).
   * Uses standard UCR/GCR separation suitable for office/production RIPs (e.g. Sharp MX-3051).
   */
  rgbaToCmyk(rgba) {
    const pixelCount = rgba.length / 4;
    const out = new Uint8Array(pixelCount * 4);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 4) {
      const a = rgba[i + 3] / 255;
      const inv = 1 - a;
      const r = (rgba[i] * a + 255 * inv) / 255;
      const g = (rgba[i + 1] * a + 255 * inv) / 255;
      const b = (rgba[i + 2] * a + 255 * inv) / 255;

      const k = 1 - Math.max(r, g, b);
      if (k >= 0.9999) {
        out[j] = 0;
        out[j + 1] = 0;
        out[j + 2] = 0;
        out[j + 3] = 255;
      } else {
        const denom = 1 - k;
        out[j]     = Math.round(((1 - r - k) / denom) * 255);
        out[j + 1] = Math.round(((1 - g - k) / denom) * 255);
        out[j + 2] = Math.round(((1 - b - k) / denom) * 255);
        out[j + 3] = Math.round(k * 255);
      }
    }
    return out;
  },

  /**
   * Draw any HTMLImageElement or HTMLCanvasElement onto a white-backed canvas at target dimensions.
   */
  toWhiteBackedCanvas(source, targetW, targetH) {
    const w = targetW || source.width || source.naturalWidth;
    const h = targetH || source.height || source.naturalHeight;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(source, 0, 0, c.width, c.height);
    return c;
  }
};
