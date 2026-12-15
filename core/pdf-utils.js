/**
 * Shared PDF & Export Utilities for PageMaker by AK Studio
 */
'use strict';

window.StudioPdfUtils = {
  IN_TO_PT: 72,

  /**
   * Ensure pdf.js worker is configured.
   */
  initPdfJsWorker() {
    if (typeof pdfjsLib !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
  },

  /**
   * Rasterize all pages of a PDF (Uint8Array) to ImageBuffers at the requested DPI.
   */
  async rasterizePdf(pdfBytes, dpi = 300, onProgress) {
    if (typeof pdfjsLib === 'undefined') {
      throw new Error('PDF.js is not loaded yet.');
    }
    this.initPdfJsWorker();

    const loadingTask = pdfjsLib.getDocument({ data: pdfBytes.slice() });
    const pdf = await loadingTask.promise;
    const total = pdf.numPages;
    const scale = dpi / 72;
    const results = [];

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      results.push({
        name: `page_${String(i).padStart(3, '0')}`,
        width: canvas.width,
        height: canvas.height,
        dpi,
        colorSpace: 'rgb',
        canvas,
        dataUrl: canvas.toDataURL('image/png')
      });

      if (onProgress) onProgress(i, total);
    }

    return results;
  },

  /**
   * Add SWOP v2 CMYK OutputIntent metadata to a pdf-lib PDFDocument.
   */
  addCmykOutputIntent(pdfDoc) {
    try {
      const { PDFName, PDFString } = PDFLib;
      const intentDict = pdfDoc.context.obj({
        Type: PDFName.of('OutputIntent'),
        S: PDFName.of('GTS_PDFX'),
        OutputConditionIdentifier: PDFString.of('CGATS TR 001 (SWOP)'),
        Info: PDFString.of('U.S. Web Coated (SWOP) v2')
      });
      const intentRef = pdfDoc.context.register(intentDict);
      pdfDoc.catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([intentRef]));
    } catch (e) {
      // Non-critical metadata
    }
  },

  /**
   * Convert a canvas to JPEG Uint8Array.
   */
  canvasToJpegBytes(canvas, quality = 0.94) {
    return new Promise(resolve => {
      canvas.toBlob(blob => {
        blob.arrayBuffer().then(buf => resolve(new Uint8Array(buf)));
      }, 'image/jpeg', quality);
    });
  },

  /**
   * Trigger universal file download (File System Access API with anchor fallback).
   */
  async saveFile({ bytes, blob, filename, mimeType, description }) {
    const fileBlob = blob || new Blob([bytes], { type: mimeType || 'application/octet-stream' });

    if (window.showSaveFilePicker) {
      try {
        const ext = '.' + filename.split('.').pop();
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: description || 'File',
            accept: { [mimeType || 'application/octet-stream']: [ext] }
          }]
        });
        const writable = await handle.createWritable();
        await writable.write(fileBlob);
        await writable.close();
        return { success: true, method: 'picker', blob: fileBlob };
      } catch (err) {
        if (err.name === 'AbortError') {
          return { success: false, cancelled: true, blob: fileBlob };
        }
      }
    }

    const url = URL.createObjectURL(fileBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) document.body.removeChild(a);
    }, 2000);
    return { success: true, method: 'anchor', blobUrl: url, blob: fileBlob };
  }
};
