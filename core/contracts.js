/**
 * Standardized I/O Contract for PageMaker by AK Studio
 * All tools accept and emit StudioPayload objects so any tool can chain into another.
 */
'use strict';

window.StudioContracts = {
  /**
   * Create a normalized StudioPayload.
   * @param {Object} opts
   * @param {'pdf'|'images'|'blob'} opts.kind
   * @param {string} opts.filename
   * @param {string} opts.mimeType
   * @param {Blob} [opts.blob]
   * @param {Uint8Array} [opts.pdfBytes]
   * @param {Array<Object>} [opts.images] - [{ name, width, height, dpi, colorSpace, canvas, dataUrl }]
   * @param {Object} [opts.sheetConfig] - { widthIn, heightIn, dpi, orientation, bleedIn, gutterIn }
   * @param {Object} [opts.meta]
   */
  createPayload(opts) {
    const blob = opts.blob || (opts.pdfBytes ? new Blob([opts.pdfBytes], { type: opts.mimeType || 'application/pdf' }) : null);
    return {
      kind: opts.kind || (opts.pdfBytes ? 'pdf' : (opts.images ? 'images' : 'blob')),
      filename: opts.filename || 'output.pdf',
      mimeType: opts.mimeType || (opts.pdfBytes ? 'application/pdf' : 'application/octet-stream'),
      blob,
      pdfBytes: opts.pdfBytes || null,
      images: Array.isArray(opts.images) ? opts.images : [],
      sheetConfig: opts.sheetConfig || null,
      meta: opts.meta || {}
    };
  },

  /**
   * Ensure payload has pdfBytes if it is a PDF payload.
   */
  async ensurePdfBytes(payload) {
    if (!payload) return null;
    if (payload.pdfBytes instanceof Uint8Array) return payload.pdfBytes;
    if (payload.blob) {
      const buf = await payload.blob.arrayBuffer();
      payload.pdfBytes = new Uint8Array(buf);
      return payload.pdfBytes;
    }
    return null;
  }
};
