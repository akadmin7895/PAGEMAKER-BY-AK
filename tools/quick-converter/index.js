/**
 * Quick File Converter
 * Standalone converter for PDF, JPEG, PNG, TIFF -> TIFF, PDF, PNG, JPEG
 * Includes a tick option to place/fit pages onto a white A4, A3, or Custom base sheet.
 */
(() => {
  'use strict';

  const BASE_SHEETS = {
    a4_p:   { name: 'A4 Portrait',  w: 8.27,  h: 11.69 },
    a4_l:   { name: 'A4 Landscape', w: 11.69, h: 8.27 },
    a3_p:   { name: 'A3 Portrait',  w: 11.69, h: 16.54 },
    a3_l:   { name: 'A3 Landscape', w: 16.54, h: 11.69 },
    '12x18':{ name: '12 × 18"',     w: 12.0,  h: 18.0 },
    '13x19':{ name: '13 × 19"',     w: 13.0,  h: 19.0 },
    custom: { name: 'Custom',       w: 8.27,  h: 11.69 }
  };

  const TEMPLATE = `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="card">
          <div class="card-title">1. Input File(s)</div>
          <div class="drop-zone" id="qc-drop-zone" onclick="document.getElementById('qc-file-input').click()">
            <span class="drop-icon">&#128193;</span>
            <div class="drop-title">Drop PDF, TIFF, PNG, or JPEG</div>
            <div class="drop-subtitle">Single or multiple files</div>
            <div class="drop-formats">
              <span class="format-chip">PDF</span>
              <span class="format-chip">TIFF</span>
              <span class="format-chip">PNG</span>
              <span class="format-chip">JPEG</span>
            </div>
          </div>
          <input type="file" id="qc-file-input" multiple accept=".pdf,.tif,.tiff,.png,.jpg,.jpeg,.webp,application/pdf,image/*" style="display:none">
          <div id="qc-source-info" class="info-box" style="margin-top:10px; display:none;">
            <span class="info-icon">&#10003;</span>
            <span id="qc-source-text">No file loaded</span>
          </div>
        </div>

        <div class="card">
          <div class="card-title">2. Convert To (Output Format)</div>
          <div class="form-group">
            <label class="form-label">Target Format</label>
            <select class="select" id="qc-output-format">
              <option value="tiff-multi">TIFF — Multi-Page (.tif)</option>
              <option value="tiff-single">TIFF — Single-Page (.tif / .zip)</option>
              <option value="pdf">PDF Document (.pdf)</option>
              <option value="png">PNG Image (.png / .zip)</option>
              <option value="jpeg">JPEG Image (.jpg / .zip)</option>
            </select>
          </div>
          <div class="form-row" style="margin-top:8px;">
            <div class="form-group">
              <label class="form-label">DPI</label>
              <select class="select" id="qc-dpi">
                <option value="150">150 DPI</option>
                <option value="300" selected>300 DPI</option>
                <option value="600">600 DPI</option>
              </select>
            </div>
            <div class="form-group" id="qc-color-wrap">
              <label class="form-label">TIFF Color</label>
              <select class="select" id="qc-color">
                <option value="rgb">RGB</option>
                <option value="cmyk" selected>CMYK</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">3. Base Sheet Requirement</div>
          <label class="qc-check-row">
            <input type="checkbox" id="qc-use-sheet">
            <span>Place on White Base Sheet</span>
          </label>
          <div id="qc-sheet-opts" class="qc-base-sheet-box" style="display:none;">
            <div class="form-group">
              <label class="form-label">Base Sheet Size</label>
              <select class="select" id="qc-sheet-size">
                <option value="a4_p">A4 Portrait (8.27 × 11.69")</option>
                <option value="a4_l">A4 Landscape (11.69 × 8.27")</option>
                <option value="a3_p">A3 Portrait (11.69 × 16.54")</option>
                <option value="a3_l">A3 Landscape (16.54 × 11.69")</option>
                <option value="12x18">12 × 18"</option>
                <option value="13x19">13 × 19"</option>
                <option value="custom">Custom W × H (in)</option>
              </select>
            </div>
            <div id="qc-custom-sheet" class="form-row" style="display:none;">
              <div class="form-group">
                <label class="form-label">Width (in)</label>
                <input type="number" class="input" id="qc-custom-w" value="8.27" min="1" max="48" step="0.1">
              </div>
              <div class="form-group">
                <label class="form-label">Height (in)</label>
                <input type="number" class="input" id="qc-custom-h" value="11.69" min="1" max="48" step="0.1">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Outer Margin (in)</label>
              <input type="number" class="input" id="qc-sheet-margin" value="0.25" min="0" max="3" step="0.05">
            </div>
          </div>
        </div>

        <button class="btn btn-primary btn-full" id="qc-convert-btn" disabled style="height:42px; font-size:13px;">
          &#9889; Convert &amp; Download
        </button>
      </aside>

      <main class="main-content">
        <div class="preview-toolbar">
          <div style="display:flex; align-items:center; gap:6px;">
            <button class="btn btn-secondary btn-sm" id="qc-prev">&#8249; Prev</button>
            <span class="sheet-nav-pill" id="qc-page-label">Page 0 of 0</span>
            <button class="btn btn-secondary btn-sm" id="qc-next">Next &#8250;</button>
          </div>
          <div style="margin-left:auto; font-size:11.5px; font-family:var(--mono); color:var(--text-muted);" id="qc-summary-badge">
            Ready
          </div>
        </div>
        <div class="canvas-wrap">
          <div id="qc-placeholder" class="preview-placeholder">
            <div class="placeholder-icon">&#128257;</div>
            <div class="placeholder-title">Quick File Converter</div>
            <div class="placeholder-sub">Convert PDF, TIFF, PNG, or JPEG to any format, optionally centered on a white A4, A3, or Custom base sheet.</div>
          </div>
          <canvas id="qc-preview-canvas" style="display:none; max-width:95%; max-height:95%; box-shadow:0 12px 36px rgba(0,0,0,0.55); background:#fff;"></canvas>
        </div>
        <div class="stats-bar">
          <div class="stat"><div class="stat-label">Pages</div><div class="stat-value" id="qc-stat-pages">0</div></div>
          <div class="stat"><div class="stat-label">Output</div><div class="stat-value" id="qc-stat-fmt">TIFF</div></div>
          <div class="stat"><div class="stat-label">Base Sheet</div><div class="stat-value" id="qc-stat-sheet">None</div></div>
          <div class="stat" style="margin-left:auto;"><div class="stat-label">Preview Size</div><div class="stat-value" id="qc-stat-dim">—</div></div>
        </div>
      </main>
    </div>
  `;

  const state = {
    sourceFiles: [],   // [{ type: 'pdf'|'tiff'|'image', name, bytes?, img? }]
    rawCanvases: [],   // preview canvases at ~150 DPI
    activeIdx: 0,
    baseName: 'converted',
    outputFormat: 'tiff-multi',
    dpi: 300,
    colorSpace: 'cmyk',
    useBaseSheet: false,
    sheetKey: 'a4_p',
    customW: 8.27,
    customH: 11.69,
    sheetMargin: 0.25
  };

  /**
   * Minimal Baseline TIFF Decoder (supports Uncompressed & PackBits, RGB / Grayscale / CMYK, multi-page)
   */
  function decodeTiffToCanvases(uint8) {
    const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
    const le = dv.getUint16(0, false) === 0x4949;
    if (!le && dv.getUint16(0, false) !== 0x4D4D) throw new Error('Invalid TIFF header');
    if (dv.getUint16(2, le) !== 42) throw new Error('Unsupported TIFF magic');

    const unpackBits = (src, expectedLen) => {
      const out = new Uint8Array(expectedLen);
      let si = 0, di = 0;
      while (si < src.length && di < expectedLen) {
        let n = src[si++];
        if (n > 127) n -= 256;
        if (n >= 0) {
          const count = n + 1;
          for (let k = 0; k < count && si < src.length && di < expectedLen; k++) out[di++] = src[si++];
        } else if (n !== -128) {
          const count = 1 - n;
          const val = src[si++];
          for (let k = 0; k < count && di < expectedLen; k++) out[di++] = val;
        }
      }
      return out;
    };

    const canvases = [];
    let ifdOffset = dv.getUint32(4, le);

    while (ifdOffset > 0 && ifdOffset < uint8.byteLength) {
      const count = dv.getUint16(ifdOffset, le);
      const tags = {};
      for (let i = 0; i < count; i++) {
        const off = ifdOffset + 2 + i * 12;
        const tag = dv.getUint16(off, le);
        const type = dv.getUint16(off + 2, le);
        const cnt = dv.getUint32(off + 4, le);
        const valOff = off + 8;
        const readVal = () => {
          if (type === 3 && cnt === 1) return dv.getUint16(valOff, le);
          if (type === 4 && cnt === 1) return dv.getUint32(valOff, le);
          const ptr = dv.getUint32(valOff, le);
          if (cnt === 1 && type === 3) return dv.getUint16(ptr, le);
          const arr = [];
          for (let k = 0; k < cnt; k++) {
            arr.push(type === 3 ? dv.getUint16(ptr + k * 2, le) : dv.getUint32(ptr + k * 4, le));
          }
          return arr;
        };
        tags[tag] = readVal();
      }

      const w = Array.isArray(tags[256]) ? tags[256][0] : tags[256];
      const h = Array.isArray(tags[257]) ? tags[257][0] : tags[257];
      const compression = tags[259] || 1;
      const photo = tags[262] ?? 2;
      const spp = tags[277] || (photo === 5 ? 4 : (photo <= 1 ? 1 : 3));
      const stripOffsets = Array.isArray(tags[273]) ? tags[273] : [tags[273]];
      const stripCounts = Array.isArray(tags[279]) ? tags[279] : [tags[279]];

      const rawLen = w * h * spp;
      let pixels;
      if (compression === 1) {
        pixels = new Uint8Array(rawLen);
        let p = 0;
        for (let s = 0; s < stripOffsets.length; s++) {
          const slice = uint8.subarray(stripOffsets[s], stripOffsets[s] + stripCounts[s]);
          pixels.set(slice.subarray(0, rawLen - p), p);
          p += slice.length;
        }
      } else if (compression === 32773) {
        const chunks = [];
        let total = 0;
        for (let s = 0; s < stripOffsets.length; s++) {
          const c = uint8.subarray(stripOffsets[s], stripOffsets[s] + stripCounts[s]);
          chunks.push(c);
          total += c.length;
        }
        const merged = new Uint8Array(total);
        let o = 0;
        for (const c of chunks) { merged.set(c, o); o += c.length; }
        pixels = unpackBits(merged, rawLen);
      } else {
        throw new Error(`Unsupported TIFF compression (${compression}). Use Uncompressed or PackBits TIFF.`);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.createImageData(w, h);
      const rgba = imgData.data;

      for (let i = 0, p = 0; i < w * h; i++, p += spp) {
        const di = i * 4;
        if (spp === 1) {
          const v = photo === 0 ? 255 - pixels[p] : pixels[p];
          rgba[di] = rgba[di + 1] = rgba[di + 2] = v;
          rgba[di + 3] = 255;
        } else if (photo === 5 && spp >= 4) {
          const c = pixels[p] / 255, m = pixels[p + 1] / 255, y = pixels[p + 2] / 255, k = pixels[p + 3] / 255;
          rgba[di]     = Math.round(255 * (1 - c) * (1 - k));
          rgba[di + 1] = Math.round(255 * (1 - m) * (1 - k));
          rgba[di + 2] = Math.round(255 * (1 - y) * (1 - k));
          rgba[di + 3] = 255;
        } else {
          rgba[di]     = pixels[p];
          rgba[di + 1] = pixels[p + 1];
          rgba[di + 2] = pixels[p + 2];
          rgba[di + 3] = 255;
        }
      }

      ctx.putImageData(imgData, 0, 0);
      canvases.push(canvas);
      ifdOffset = dv.getUint32(ifdOffset + 2 + count * 12, le);
    }
    return canvases;
  }

  function getSheetDimsIn() {
    if (state.sheetKey === 'custom') {
      return { w: state.customW, h: state.customH };
    }
    const p = BASE_SHEETS[state.sheetKey] || BASE_SHEETS.a4_p;
    return { w: p.w, h: p.h };
  }

  function placeOnWhiteSheet(srcCanvas, dpi) {
    if (!state.useBaseSheet) return srcCanvas;
    const { w, h } = getSheetDimsIn();
    const wPx = Math.max(1, Math.round(w * dpi));
    const hPx = Math.max(1, Math.round(h * dpi));
    const marginPx = Math.max(0, state.sheetMargin * dpi);

    const out = document.createElement('canvas');
    out.width = wPx;
    out.height = hPx;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, wPx, hPx);

    const avW = Math.max(1, wPx - marginPx * 2);
    const avH = Math.max(1, hPx - marginPx * 2);
    const scale = Math.min(avW / srcCanvas.width, avH / srcCanvas.height);
    const dw = srcCanvas.width * scale;
    const dh = srcCanvas.height * scale;
    ctx.drawImage(srcCanvas, (wPx - dw) / 2, (hPx - dh) / 2, dw, dh);
    return out;
  }

  function renderPreview() {
    const canvas = document.getElementById('qc-preview-canvas');
    const ph = document.getElementById('qc-placeholder');
    const lbl = document.getElementById('qc-page-label');
    const sPages = document.getElementById('qc-stat-pages');
    const sFmt = document.getElementById('qc-stat-fmt');
    const sSheet = document.getElementById('qc-stat-sheet');
    const sDim = document.getElementById('qc-stat-dim');
    const badge = document.getElementById('qc-summary-badge');

    if (sPages) sPages.textContent = state.rawCanvases.length;
    if (sFmt) sFmt.textContent = state.outputFormat.toUpperCase();
    const dims = getSheetDimsIn();
    if (sSheet) sSheet.textContent = state.useBaseSheet ? `${dims.w}" × ${dims.h}" White` : 'None';
    if (badge) badge.textContent = `${state.outputFormat.toUpperCase()} • ${state.dpi} DPI${state.useBaseSheet ? ` • White ${dims.w}×${dims.h}"` : ''}`;

    if (!canvas || !ph || !state.rawCanvases.length) {
      if (canvas) canvas.style.display = 'none';
      if (ph) ph.style.display = 'flex';
      if (lbl) lbl.textContent = 'Page 0 of 0';
      if (sDim) sDim.textContent = '—';
      return;
    }

    if (state.activeIdx >= state.rawCanvases.length) state.activeIdx = 0;
    const src = state.rawCanvases[state.activeIdx];
    const composed = placeOnWhiteSheet(src, 110);

    canvas.width = composed.width;
    canvas.height = composed.height;
    canvas.getContext('2d').drawImage(composed, 0, 0);
    canvas.style.display = 'block';
    ph.style.display = 'none';

    if (lbl) lbl.textContent = `Page ${state.activeIdx + 1} of ${state.rawCanvases.length}`;
    if (sDim) sDim.textContent = `${composed.width} × ${composed.height} px`;
  }

  async function loadFiles(files) {
    if (!files.length) return;
    state.sourceFiles = [];
    state.rawCanvases = [];
    state.baseName = files[0].name.replace(/\.[^/.]+$/, '') || 'converted';

    window.StudioShell.showProgress('Loading input files…', 20);
    try {
      for (const f of files) {
        const lower = f.name.toLowerCase();
        if (f.type === 'application/pdf' || lower.endsWith('.pdf')) {
          const bytes = new Uint8Array(await f.arrayBuffer());
          state.sourceFiles.push({ type: 'pdf', name: f.name, bytes });
          const pages = await window.StudioPdfUtils.rasterizePdf(bytes, 150);
          pages.forEach(p => state.rawCanvases.push(p.canvas));
        } else if (lower.endsWith('.tif') || lower.endsWith('.tiff') || f.type === 'image/tiff') {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const tiffCanvases = decodeTiffToCanvases(bytes);
          state.sourceFiles.push({ type: 'tiff', name: f.name, canvases: tiffCanvases });
          tiffCanvases.forEach(c => state.rawCanvases.push(c));
        } else if (f.type.startsWith('image/')) {
          const dataUrl = await new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = e => res(e.target.result);
            r.onerror = rej;
            r.readAsDataURL(f);
          });
          const img = await new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => res(im);
            im.onerror = rej;
            im.src = dataUrl;
          });
          const c = window.StudioColorUtils.toWhiteBackedCanvas(img);
          state.sourceFiles.push({ type: 'image', name: f.name, img });
          state.rawCanvases.push(c);
        }
      }
    } catch (err) {
      window.StudioShell.hideProgress();
      alert('Failed to load file: ' + err.message);
      return;
    }

    window.StudioShell.hideProgress();
    state.activeIdx = 0;

    const info = document.getElementById('qc-source-info');
    const txt = document.getElementById('qc-source-text');
    const btn = document.getElementById('qc-convert-btn');
    if (info && txt) {
      info.style.display = 'flex';
      txt.textContent = `${state.baseName} (${state.rawCanvases.length} page${state.rawCanvases.length !== 1 ? 's' : ''})`;
    }
    if (btn) btn.disabled = state.rawCanvases.length === 0;
    renderPreview();
  }

  async function buildHighResPages() {
    const dpi = state.dpi;
    const out = [];
    for (const src of state.sourceFiles) {
      if (src.type === 'pdf') {
        const pages = await window.StudioPdfUtils.rasterizePdf(src.bytes, dpi);
        pages.forEach(p => out.push(placeOnWhiteSheet(p.canvas, dpi)));
      } else if (src.type === 'tiff') {
        src.canvases.forEach(c => out.push(placeOnWhiteSheet(c, dpi)));
      } else if (src.type === 'image') {
        const scale = dpi / 96;
        const c = window.StudioColorUtils.toWhiteBackedCanvas(
          src.img,
          Math.round(src.img.width * scale),
          Math.round(src.img.height * scale)
        );
        out.push(placeOnWhiteSheet(c, dpi));
      }
    }
    return out;
  }

  async function executeConvert() {
    const fmt = state.outputFormat;
    const dpi = state.dpi;
    const color = state.colorSpace;
    const baseName = state.baseName;

    window.StudioShell.showProgress(`Converting ${state.rawCanvases.length} page(s) to ${fmt.toUpperCase()}…`, 25);
    const pages = await buildHighResPages();

    if (fmt === 'pdf') {
      const { PDFDocument } = PDFLib;
      const pdfDoc = await PDFDocument.create();
      for (let i = 0; i < pages.length; i++) {
        window.StudioShell.updateProgress(35 + Math.round((i / pages.length) * 55));
        const c = pages[i];
        const jpgBytes = await window.StudioPdfUtils.canvasToJpegBytes(c, 0.94);
        const img = await pdfDoc.embedJpg(jpgBytes);
        const wPt = (c.width / dpi) * 72;
        const hPt = (c.height / dpi) * 72;
        const pg = pdfDoc.addPage([wPt, hPt]);
        pg.drawImage(img, { x: 0, y: 0, width: wPt, height: hPt });
      }
      window.StudioPdfUtils.addCmykOutputIntent(pdfDoc);
      const pdfBytes = await pdfDoc.save();
      return window.StudioContracts.createPayload({
        kind: 'pdf',
        filename: `${baseName}_${dpi}dpi.pdf`,
        mimeType: 'application/pdf',
        pdfBytes
      });
    }

    if (fmt === 'tiff-multi') {
      const tiffBytes = window.StudioTiffEncoder.encode(pages.map(c => ({ canvas: c, dpi })), color, dpi, { compression: 'packbits' });
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_${dpi}dpi_${color}.tif`,
        mimeType: 'image/tiff',
        blob: new Blob([tiffBytes], { type: 'image/tiff' })
      });
    }

    if (fmt === 'tiff-single') {
      if (pages.length === 1) {
        const b = window.StudioTiffEncoder.encode([{ canvas: pages[0], dpi }], color, dpi, { compression: 'packbits' });
        return window.StudioContracts.createPayload({
          kind: 'blob',
          filename: `${baseName}_${dpi}dpi_${color}.tif`,
          mimeType: 'image/tiff',
          blob: new Blob([b], { type: 'image/tiff' })
        });
      }
      const entries = pages.map((c, i) => ({
        name: `${baseName}/${i + 1}.tif`,
        data: window.StudioTiffEncoder.encode([{ canvas: c, dpi }], color, dpi, { compression: 'packbits' })
      }));
      const zipBlob = await window.StudioZipEncoder.createZipBlob(entries);
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_${dpi}dpi_${color}_tiff.zip`,
        mimeType: 'application/zip',
        blob: zipBlob
      });
    }

    // PNG or JPEG
    const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
    const ext = fmt === 'png' ? 'png' : 'jpg';
    if (pages.length === 1) {
      const blob = await new Promise(res => pages[0].toBlob(res, mime, 0.94));
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_${dpi}dpi.${ext}`,
        mimeType: mime,
        blob
      });
    }
    const entries = [];
    for (let i = 0; i < pages.length; i++) {
      const b = await new Promise(res => pages[i].toBlob(res, mime, 0.94));
      entries.push({ name: `${baseName}/${i + 1}.${ext}`, data: b });
    }
    const zipBlob = await window.StudioZipEncoder.createZipBlob(entries);
    return window.StudioContracts.createPayload({
      kind: 'blob',
      filename: `${baseName}_${dpi}dpi_${ext}.zip`,
      mimeType: 'application/zip',
      blob: zipBlob
    });
  }

  function bindEvents() {
    const fileInput = document.getElementById('qc-file-input');
    const dropZone = document.getElementById('qc-drop-zone');
    if (fileInput) fileInput.onchange = e => loadFiles(Array.from(e.target.files || []));
    if (dropZone) {
      dropZone.ondragover = e => { e.preventDefault(); dropZone.classList.add('drag-active'); };
      dropZone.ondragleave = () => dropZone.classList.remove('drag-active');
      dropZone.ondrop = e => {
        e.preventDefault();
        dropZone.classList.remove('drag-active');
        loadFiles(Array.from(e.dataTransfer?.files || []));
      };
    }

    const fmtEl = document.getElementById('qc-output-format');
    const dpiEl = document.getElementById('qc-dpi');
    const colEl = document.getElementById('qc-color');
    const colWrap = document.getElementById('qc-color-wrap');
    if (fmtEl) {
      fmtEl.onchange = () => {
        state.outputFormat = fmtEl.value;
        if (colWrap) colWrap.style.display = state.outputFormat.startsWith('tiff') ? 'block' : 'none';
        renderPreview();
      };
    }
    if (dpiEl) dpiEl.onchange = () => { state.dpi = parseInt(dpiEl.value, 10) || 300; renderPreview(); };
    if (colEl) colEl.onchange = () => { state.colorSpace = colEl.value; renderPreview(); };

    const useSheetEl = document.getElementById('qc-use-sheet');
    const sheetOpts = document.getElementById('qc-sheet-opts');
    const sheetSizeEl = document.getElementById('qc-sheet-size');
    const customBox = document.getElementById('qc-custom-sheet');
    const cwEl = document.getElementById('qc-custom-w');
    const chEl = document.getElementById('qc-custom-h');
    const marEl = document.getElementById('qc-sheet-margin');

    if (useSheetEl) {
      useSheetEl.onchange = () => {
        state.useBaseSheet = useSheetEl.checked;
        if (sheetOpts) sheetOpts.style.display = state.useBaseSheet ? 'flex' : 'none';
        renderPreview();
      };
    }
    if (sheetSizeEl) {
      sheetSizeEl.onchange = () => {
        state.sheetKey = sheetSizeEl.value;
        if (customBox) customBox.style.display = state.sheetKey === 'custom' ? 'grid' : 'none';
        renderPreview();
      };
    }
    if (cwEl) cwEl.onchange = () => { state.customW = Math.max(1, parseFloat(cwEl.value) || 8.27); renderPreview(); };
    if (chEl) chEl.onchange = () => { state.customH = Math.max(1, parseFloat(chEl.value) || 11.69); renderPreview(); };
    if (marEl) marEl.onchange = () => { state.sheetMargin = Math.max(0, parseFloat(marEl.value) || 0); renderPreview(); };

    const prev = document.getElementById('qc-prev');
    const next = document.getElementById('qc-next');
    if (prev) prev.onclick = () => { if (state.activeIdx > 0) { state.activeIdx--; renderPreview(); } };
    if (next) next.onclick = () => { if (state.activeIdx < state.rawCanvases.length - 1) { state.activeIdx++; renderPreview(); } };

    const convBtn = document.getElementById('qc-convert-btn');
    if (convBtn) {
      convBtn.onclick = async () => {
        try {
          const payload = await executeConvert();
          window.StudioShell.hideProgress();
          window.StudioShell.showExportModal(payload, `${state.dpi} DPI${state.useBaseSheet ? ' • White Base Sheet' : ''}`);
        } catch (err) {
          window.StudioShell.hideProgress();
          alert('Conversion failed: ' + err.message);
        }
      };
    }
  }

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'quick-converter',
      name: 'Quick File Converter',
      icon: '🔁',
      shortDesc: 'PDF/TIFF/PNG/JPEG',
      description: 'Convert PDF, TIFF, PNG, or JPEG to TIFF, PDF, PNG, or JPEG with optional white A4/A3/Custom base sheet.',
      order: 3.5,
      accepts: ['pdf', 'images'],
      produces: ['pdf', 'blob'],
      async mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        bindEvents();
        if (incomingPayload && incomingPayload.pdfBytes) {
          state.sourceFiles = [{ type: 'pdf', name: incomingPayload.filename || 'input.pdf', bytes: incomingPayload.pdfBytes }];
          state.baseName = (incomingPayload.filename || 'input').replace(/\.[^/.]+$/, '');
          window.StudioShell.showProgress('Loading PDF from Studio memory…', 30);
          const pages = await window.StudioPdfUtils.rasterizePdf(incomingPayload.pdfBytes, 150);
          state.rawCanvases = pages.map(p => p.canvas);
          window.StudioShell.hideProgress();
          const info = document.getElementById('qc-source-info');
          const txt = document.getElementById('qc-source-text');
          const btn = document.getElementById('qc-convert-btn');
          if (info && txt) { info.style.display = 'flex'; txt.textContent = `${state.baseName} (${state.rawCanvases.length} pages)`; }
          if (btn) btn.disabled = false;
        }
        renderPreview();
      },
      unmount() {},
      async run(inputPayload, config = {}) {
        if (config.outputFormat) state.outputFormat = config.outputFormat;
        if (config.dpi) state.dpi = config.dpi;
        if (config.colorSpace) state.colorSpace = config.colorSpace;
        if (typeof config.useBaseSheet === 'boolean') state.useBaseSheet = config.useBaseSheet;
        if (config.sheetKey) state.sheetKey = config.sheetKey;
        if (inputPayload?.pdfBytes) {
          state.sourceFiles = [{ type: 'pdf', name: inputPayload.filename || 'input.pdf', bytes: inputPayload.pdfBytes }];
          state.baseName = (inputPayload.filename || 'input').replace(/\.[^/.]+$/, '');
        }
        return executeConvert();
      }
    });
  }
})();
