/**
 * PDF to Duplex Magazine TIFF Module
 * Converts a sequential PDF into a single PackBits-compressed multi-page TIFF
 * pre-imposed in Saddle-Stitch Booklet order (4-up per duplex sheet)
 * for direct USB duplex printing on Sharp MX-3051.
 */
(() => {
  'use strict';

  const MM_TO_IN = 1 / 25.4;

  const SHEET_PRESETS = {
    a4:     { name: 'A4 Landscape', wMm: 297, hMm: 210 },
    a3:     { name: 'A3 Landscape', wMm: 420, hMm: 297 },
    custom: { name: 'Custom (mm)',  wMm: 297, hMm: 210 }
  };

  const TEMPLATE = `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="card">
          <div class="card-title">1. Input Sequential PDF</div>
          <div class="drop-zone" id="mt-drop-zone" onclick="document.getElementById('mt-file-input').click()">
            <span class="drop-icon">&#128240;</span>
            <div class="drop-title">Drop PDF Here</div>
            <div class="drop-subtitle">Auto-pads to multiple of 4 pages &amp; imposes saddle-stitch spreads</div>
            <div class="drop-formats"><span class="format-chip">PDF</span></div>
          </div>
          <input type="file" id="mt-file-input" accept=".pdf,application/pdf" style="display:none">
          <div id="mt-source-info" class="info-box" style="margin-top:10px; display:none;">
            <span class="info-icon">&#10003;</span>
            <span id="mt-source-text">No PDF loaded</span>
          </div>
        </div>

        <div class="card">
          <div class="card-title">2. Target Sheet &amp; Gutters</div>
          <div class="mt-pill-grid" id="mt-sheet-grid">
            <button class="mt-pill active" data-sheet="a4">A4 Landscape<br><span style="font-size:9.5px; color:var(--text-muted);">297 &times; 210 mm</span></button>
            <button class="mt-pill" data-sheet="a3">A3 Landscape<br><span style="font-size:9.5px; color:var(--text-muted);">420 &times; 297 mm</span></button>
            <button class="mt-pill" data-sheet="custom" style="grid-column: span 2;">&#9881; Custom Sheet (mm)</button>
          </div>
          <div id="mt-custom-box" style="display:none; margin-top:10px; padding-top:8px; border-top:1px solid var(--border);">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Width (mm)</label>
                <input type="number" class="input" id="mt-custom-w" value="297" min="100" max="1200" step="1">
              </div>
              <div class="form-group">
                <label class="form-label">Height (mm)</label>
                <input type="number" class="input" id="mt-custom-h" value="210" min="100" max="1200" step="1">
              </div>
            </div>
          </div>

          <div class="form-row" style="margin-top:10px;">
            <div class="form-group">
              <label class="form-label">Spine Gutter (mm)</label>
              <input type="number" class="input" id="mt-gutter-mm" value="4" min="0" max="40" step="0.5">
            </div>
            <div class="form-group">
              <label class="form-label">Outer Margin (mm)</label>
              <input type="number" class="input" id="mt-margin-mm" value="6" min="0" max="40" step="0.5">
            </div>
          </div>

          <div class="toggles" style="margin-top:10px;">
            <div class="toggle-row">
              <span>Flip Back Frames (Long-Edge Mode)</span>
              <label class="toggle">
                <input type="checkbox" id="mt-flip-back">
                <span class="toggle-slider"></span>
              </label>
            </div>
          </div>
          <div style="font-size:10.5px; color:var(--text-muted); margin-top:4px;">
            Default OFF = Short-Edge / Tablet (both sides upright).
          </div>
        </div>

        <div class="card">
          <div class="card-title">3. Multi-Page TIFF Export</div>
          <div class="form-group">
            <label class="form-label">Resolution (DPI)</label>
            <div class="mt-pill-grid" id="mt-dpi-grid">
              <button class="mt-pill active" data-dpi="300">300 DPI (Standard)</button>
              <button class="mt-pill" data-dpi="600">600 DPI (High-Res)</button>
            </div>
          </div>
          <div class="form-group" style="margin-top:8px;">
            <label class="form-label">Color Mode</label>
            <div class="mt-pill-grid" id="mt-color-grid">
              <button class="mt-pill" data-color="rgb">RGB</button>
              <button class="mt-pill active" data-color="cmyk">CMYK (Sharp USB)</button>
            </div>
          </div>
          <div class="info-box" style="margin-top:10px;">
            <span class="info-icon">&#8505;</span>
            <span>Uses <b>PackBits</b> compression (TIFF 6.0) for fast Sharp MX-3051 USB printing.</span>
          </div>
        </div>

        <button class="btn btn-primary btn-full" id="mt-export-btn" disabled style="height:42px; font-size:13px;">
          &#128424; Export Duplex Magazine TIFF
        </button>
      </aside>

      <main class="main-content">
        <div class="preview-toolbar">
          <div style="display:flex; align-items:center; gap:6px;">
            <button class="btn btn-secondary btn-sm" id="mt-prev-sheet">&#8249; Prev Sheet</button>
            <span class="sheet-nav-pill" id="mt-sheet-label">Sheet 0 of 0</span>
            <button class="btn btn-secondary btn-sm" id="mt-next-sheet">Next Sheet &#8250;</button>
          </div>
          <div style="margin-left:auto; font-size:11.5px; font-family:var(--mono); color:var(--text-muted);" id="mt-sequence-info">
            Load a PDF to preview Front &amp; Back spreads
          </div>
        </div>

        <div class="canvas-wrap" style="overflow-y:auto;">
          <div id="mt-placeholder" class="preview-placeholder">
            <div class="placeholder-icon">&#128240;</div>
            <div class="placeholder-title">PDF to Duplex Magazine TIFF</div>
            <div class="placeholder-sub">Upload a sequential PDF to preview Front [N, 1] &amp; Back [2, N-1] spreads and export a single PackBits multi-page .tif</div>
          </div>
          <div id="mt-spread-pair" class="mt-spread-pair" style="display:none;">
            <div class="mt-spread-card">
              <div class="mt-spread-label">
                <span class="mt-side-tag front" id="mt-front-tag">FRAME 1 &bull; FRONT</span>
                <span id="mt-front-pages">[ — | — ]</span>
              </div>
              <canvas class="mt-spread-canvas" id="mt-canvas-front"></canvas>
            </div>
            <div class="mt-spread-card">
              <div class="mt-spread-label">
                <span class="mt-side-tag back" id="mt-back-tag">FRAME 2 &bull; BACK</span>
                <span id="mt-back-pages">[ — | — ]</span>
              </div>
              <canvas class="mt-spread-canvas" id="mt-canvas-back"></canvas>
            </div>
          </div>
        </div>

        <div class="stats-bar">
          <div class="stat"><div class="stat-label">Input Pages</div><div class="stat-value" id="mt-stat-in">0</div></div>
          <div class="stat"><div class="stat-label">Padded (N%4=0)</div><div class="stat-value" id="mt-stat-pad">0</div></div>
          <div class="stat"><div class="stat-label">Duplex Sheets</div><div class="stat-value" id="mt-stat-sheets">0</div></div>
          <div class="stat"><div class="stat-label">TIFF Frames</div><div class="stat-value" id="mt-stat-frames">0</div></div>
          <div class="stat" style="margin-left:auto;"><div class="stat-label">Output Mode</div><div class="stat-value" id="mt-stat-mode">300 DPI CMYK</div></div>
        </div>
      </main>
    </div>
  `;

  const state = {
    pdfBytes: null,
    filename: 'magazine.pdf',
    inputCount: 0,
    previewThumbs: [], // 110 DPI canvases for fast UI preview
    sheetKey: 'a4',
    customWMm: 297,
    customHMm: 210,
    gutterMm: 4,
    marginMm: 6,
    flipBackLongEdge: false,
    dpi: 300,
    colorSpace: 'cmyk',
    activeSheetIdx: 0 // 0 .. (N/4 - 1)
  };

  /**
   * Compute saddle-stitch booklet sheet sequence for N_in input pages.
   * Pads N to multiple of 4.
   * For k = 1 .. N/4:
   *   Front (Frame 2k-1): [Left: N - 2k + 2, Right: 2k - 1]
   *   Back  (Frame 2k):   [Left: 2k,         Right: N - 2k + 1]
   */
  function computeBookletSequence(inputCount) {
    if (!inputCount) return { padded: 0, sheets: [] };
    const N = Math.ceil(inputCount / 4) * 4;
    const sheetCount = N / 4;
    const sheets = [];
    for (let k = 1; k <= sheetCount; k++) {
      const fLeft  = N - 2 * k + 2;
      const fRight = 2 * k - 1;
      const bLeft  = 2 * k;
      const bRight = N - 2 * k + 1;
      sheets.push({
        sheetNum: k,
        frontFrameNum: 2 * k - 1,
        backFrameNum: 2 * k,
        front: [fLeft <= inputCount ? fLeft : null, fRight <= inputCount ? fRight : null],
        back:  [bLeft <= inputCount ? bLeft : null, bRight <= inputCount ? bRight : null]
      });
    }
    return { padded: N, sheets };
  }

  function getSheetDimensionsIn(cfg = {}) {
    const key = cfg.sheetKey || state.sheetKey;
    if (key === 'custom') {
      return {
        wIn: (cfg.customWMm ?? state.customWMm) * MM_TO_IN,
        hIn: (cfg.customHMm ?? state.customHMm) * MM_TO_IN
      };
    }
    const p = SHEET_PRESETS[key] || SHEET_PRESETS.a4;
    return { wIn: p.wMm * MM_TO_IN, hIn: p.hMm * MM_TO_IN };
  }

  function renderFrameCanvas(canvas, pagePair, pageCanvases, opts) {
    const { wPx, hPx, marginPx, gutterPx, rotate180, overlayNumbers } = opts;
    canvas.width = wPx;
    canvas.height = hPx;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, wPx, hPx);

    ctx.save();
    if (rotate180) {
      ctx.translate(wPx, hPx);
      ctx.rotate(Math.PI);
    }

    const halfW = (wPx - marginPx * 2 - gutterPx) / 2;
    const avH = hPx - marginPx * 2;

    const drawSlot = (pageNum, slotX) => {
      if (pageNum && pageCanvases[pageNum - 1]) {
        const src = pageCanvases[pageNum - 1].canvas;
        const sc = Math.min(halfW / src.width, avH / src.height);
        const dw = src.width * sc;
        const dh = src.height * sc;
        const dx = slotX + (halfW - dw) / 2;
        const dy = marginPx + (avH - dh) / 2;
        ctx.drawImage(src, dx, dy, dw, dh);
      } else if (overlayNumbers) {
        ctx.fillStyle = '#f4f4f6';
        ctx.fillRect(slotX, marginPx, halfW, avH);
        ctx.strokeStyle = '#d0d0d8';
        ctx.strokeRect(slotX, marginPx, halfW, avH);
      }

      if (overlayNumbers) {
        const label = pageNum ? `Page ${pageNum}` : 'Blank (Pad)';
        ctx.save();
        ctx.fillStyle = pageNum ? 'rgba(232, 112, 64, 0.9)' : 'rgba(100, 100, 115, 0.85)';
        const bw = 74;
        const bh = 22;
        const bx = slotX + (halfW - bw) / 2;
        const by = marginPx + 8;
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + bw / 2, by + bh / 2);
        ctx.restore();
      }
    };

    drawSlot(pagePair[0], marginPx);
    drawSlot(pagePair[1], marginPx + halfW + gutterPx);

    if (overlayNumbers) {
      ctx.strokeStyle = 'rgba(232, 112, 64, 0.55)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(wPx / 2, 0);
      ctx.lineTo(wPx / 2, hPx);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function updatePreview() {
    const ph = document.getElementById('mt-placeholder');
    const pair = document.getElementById('mt-spread-pair');
    const lbl = document.getElementById('mt-sheet-label');
    const seqInfo = document.getElementById('mt-sequence-info');

    const { padded, sheets } = computeBookletSequence(state.inputCount);

    const sIn = document.getElementById('mt-stat-in');
    const sPad = document.getElementById('mt-stat-pad');
    const sSht = document.getElementById('mt-stat-sheets');
    const sFrm = document.getElementById('mt-stat-frames');
    const sMod = document.getElementById('mt-stat-mode');
    if (sIn) sIn.textContent = state.inputCount;
    if (sPad) sPad.textContent = padded;
    if (sSht) sSht.textContent = sheets.length;
    if (sFrm) sFrm.textContent = sheets.length * 2;
    if (sMod) sMod.textContent = `${state.dpi} DPI ${state.colorSpace.toUpperCase()}`;

    if (!sheets.length || !ph || !pair) {
      if (ph) ph.style.display = 'flex';
      if (pair) pair.style.display = 'none';
      if (lbl) lbl.textContent = 'Sheet 0 of 0';
      return;
    }

    if (state.activeSheetIdx >= sheets.length) state.activeSheetIdx = 0;
    const sheet = sheets[state.activeSheetIdx];

    ph.style.display = 'none';
    pair.style.display = 'grid';

    const { wIn, hIn } = getSheetDimensionsIn();
    const previewDpi = 72;
    const opts = {
      wPx: Math.round(wIn * previewDpi),
      hPx: Math.round(hIn * previewDpi),
      marginPx: state.marginMm * MM_TO_IN * previewDpi,
      gutterPx: state.gutterMm * MM_TO_IN * previewDpi,
      overlayNumbers: true
    };

    const fCanvas = document.getElementById('mt-canvas-front');
    const bCanvas = document.getElementById('mt-canvas-back');
    if (fCanvas) renderFrameCanvas(fCanvas, sheet.front, state.previewThumbs, { ...opts, rotate180: false });
    if (bCanvas) renderFrameCanvas(bCanvas, sheet.back, state.previewThumbs, { ...opts, rotate180: state.flipBackLongEdge });

    const fTag = document.getElementById('mt-front-tag');
    const bTag = document.getElementById('mt-back-tag');
    const fPgs = document.getElementById('mt-front-pages');
    const bPgs = document.getElementById('mt-back-pages');
    if (fTag) fTag.textContent = `FRAME ${sheet.frontFrameNum} • FRONT`;
    if (bTag) bTag.textContent = `FRAME ${sheet.backFrameNum} • BACK${state.flipBackLongEdge ? ' (180°)' : ''}`;
    if (fPgs) fPgs.textContent = `[ ${sheet.front[0] || 'Blank'} | ${sheet.front[1] || 'Blank'} ]`;
    if (bPgs) bPgs.textContent = `[ ${sheet.back[0] || 'Blank'} | ${sheet.back[1] || 'Blank'} ]`;

    if (lbl) lbl.textContent = `Sheet ${sheet.sheetNum} of ${sheets.length}`;
    if (seqInfo) {
      seqInfo.textContent = `Front [${sheet.front[0] || 'Pad'} | ${sheet.front[1] || 'Pad'}] • Back [${sheet.back[0] || 'Pad'} | ${sheet.back[1] || 'Pad'}]`;
    }
  }

  async function executeExport(pdfBytes, config = {}) {
    if (!pdfBytes) throw new Error('No input PDF provided.');

    const dpi = config.dpi || state.dpi;
    const colorSpace = config.colorSpace || state.colorSpace;
    const flipBack = config.flipBackLongEdge ?? state.flipBackLongEdge;
    const gutterMm = config.gutterMm ?? state.gutterMm;
    const marginMm = config.marginMm ?? state.marginMm;
    const { wIn, hIn } = getSheetDimensionsIn(config);

    window.StudioShell.showProgress(`Rasterizing PDF pages at ${dpi} DPI…`, 15);
    const rasterPages = await window.StudioPdfUtils.rasterizePdf(pdfBytes, dpi, (cur, tot) => {
      window.StudioShell.updateProgress(15 + Math.round((cur / tot) * 45), `Rasterizing page ${cur} of ${tot} (${dpi} DPI)…`);
    });

    const { sheets } = computeBookletSequence(rasterPages.length);
    const wPx = Math.round(wIn * dpi);
    const hPx = Math.round(hIn * dpi);
    const marginPx = marginMm * MM_TO_IN * dpi;
    const gutterPx = gutterMm * MM_TO_IN * dpi;

    const frames = [];
    for (let i = 0; i < sheets.length; i++) {
      const sh = sheets[i];
      window.StudioShell.updateProgress(60 + Math.round(((i + 1) / sheets.length) * 25), `Imposing Sheet ${sh.sheetNum} of ${sheets.length}…`);

      const frontCanvas = document.createElement('canvas');
      renderFrameCanvas(frontCanvas, sh.front, rasterPages, {
        wPx, hPx, marginPx, gutterPx, rotate180: false, overlayNumbers: false
      });
      frames.push({ canvas: frontCanvas, dpi });

      const backCanvas = document.createElement('canvas');
      renderFrameCanvas(backCanvas, sh.back, rasterPages, {
        wPx, hPx, marginPx, gutterPx, rotate180: flipBack, overlayNumbers: false
      });
      frames.push({ canvas: backCanvas, dpi });
    }

    window.StudioShell.updateProgress(88, `Encoding PackBits Multi-Page ${colorSpace.toUpperCase()} TIFF…`);
    const tiffBytes = window.StudioTiffEncoder.encode(frames, colorSpace, dpi, { compression: 'packbits' });
    const baseName = (config.filename || state.filename || 'magazine').replace(/\.[^/.]+$/, '');

    return window.StudioContracts.createPayload({
      kind: 'blob',
      filename: `${baseName}_duplex_booklet_${dpi}dpi_${colorSpace}.tif`,
      mimeType: 'image/tiff',
      blob: new Blob([tiffBytes], { type: 'image/tiff' }),
      meta: { sheets: sheets.length, frames: frames.length, dpi, colorSpace, compression: 'packbits' }
    });
  }

  async function loadPdfBytes(bytes, name) {
    state.pdfBytes = bytes;
    state.filename = name || 'magazine.pdf';
    window.StudioShell.showProgress('Loading PDF & generating spread preview…', 30);
    state.previewThumbs = await window.StudioPdfUtils.rasterizePdf(bytes, 100);
    state.inputCount = state.previewThumbs.length;
    state.activeSheetIdx = 0;
    window.StudioShell.hideProgress();

    const info = document.getElementById('mt-source-info');
    const txt = document.getElementById('mt-source-text');
    if (info && txt) {
      info.style.display = 'flex';
      txt.textContent = `${state.filename} (${state.inputCount} pages)`;
    }
    const expBtn = document.getElementById('mt-export-btn');
    if (expBtn) expBtn.disabled = false;

    updatePreview();
  }

  function bindEvents() {
    const fileInput = document.getElementById('mt-file-input');
    const dropZone = document.getElementById('mt-drop-zone');
    if (fileInput) {
      fileInput.onchange = async e => {
        const f = e.target.files?.[0];
        if (f) await loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name);
      };
    }
    if (dropZone) {
      dropZone.ondragover = e => { e.preventDefault(); dropZone.classList.add('drag-active'); };
      dropZone.ondragleave = () => dropZone.classList.remove('drag-active');
      dropZone.ondrop = async e => {
        e.preventDefault();
        dropZone.classList.remove('drag-active');
        const f = e.dataTransfer?.files?.[0];
        if (f) await loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name);
      };
    }

    document.querySelectorAll('#mt-sheet-grid .mt-pill').forEach(b => {
      b.onclick = () => {
        state.sheetKey = b.getAttribute('data-sheet');
        document.querySelectorAll('#mt-sheet-grid .mt-pill').forEach(x => x.classList.toggle('active', x === b));
        const cbox = document.getElementById('mt-custom-box');
        if (cbox) cbox.style.display = state.sheetKey === 'custom' ? 'block' : 'none';
        updatePreview();
      };
    });

    const cw = document.getElementById('mt-custom-w');
    const ch = document.getElementById('mt-custom-h');
    const gut = document.getElementById('mt-gutter-mm');
    const mar = document.getElementById('mt-margin-mm');
    const flp = document.getElementById('mt-flip-back');
    if (cw) cw.onchange = () => { state.customWMm = Math.max(100, parseFloat(cw.value) || 297); updatePreview(); };
    if (ch) ch.onchange = () => { state.customHMm = Math.max(100, parseFloat(ch.value) || 210); updatePreview(); };
    if (gut) gut.onchange = () => { state.gutterMm = Math.max(0, parseFloat(gut.value) || 0); updatePreview(); };
    if (mar) mar.onchange = () => { state.marginMm = Math.max(0, parseFloat(mar.value) || 0); updatePreview(); };
    if (flp) flp.onchange = () => { state.flipBackLongEdge = flp.checked; updatePreview(); };

    document.querySelectorAll('#mt-dpi-grid .mt-pill').forEach(b => {
      b.onclick = () => {
        state.dpi = parseInt(b.getAttribute('data-dpi'), 10);
        document.querySelectorAll('#mt-dpi-grid .mt-pill').forEach(x => x.classList.toggle('active', x === b));
        updatePreview();
      };
    });

    document.querySelectorAll('#mt-color-grid .mt-pill').forEach(b => {
      b.onclick = () => {
        state.colorSpace = b.getAttribute('data-color');
        document.querySelectorAll('#mt-color-grid .mt-pill').forEach(x => x.classList.toggle('active', x === b));
        updatePreview();
      };
    });

    const prev = document.getElementById('mt-prev-sheet');
    const next = document.getElementById('mt-next-sheet');
    if (prev) prev.onclick = () => { if (state.activeSheetIdx > 0) { state.activeSheetIdx--; updatePreview(); } };
    if (next) next.onclick = () => {
      const { sheets } = computeBookletSequence(state.inputCount);
      if (state.activeSheetIdx < sheets.length - 1) { state.activeSheetIdx++; updatePreview(); }
    };

    const expBtn = document.getElementById('mt-export-btn');
    if (expBtn) {
      expBtn.onclick = async () => {
        try {
          const payload = await executeExport(state.pdfBytes);
          window.StudioShell.hideProgress();
          window.StudioShell.showExportModal(payload, `${payload.meta.frames} Frames • PackBits ${state.dpi} DPI ${state.colorSpace.toUpperCase()}`);
        } catch (err) {
          window.StudioShell.hideProgress();
          alert('Export failed: ' + err.message);
        }
      };
    }
  }

  // Expose sequence helper for unit testing
  window.MagazineTiffHelper = { computeBookletSequence };

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'magazine-tiff',
      name: 'PDF to Duplex TIFF',
      icon: '🖨',
      shortDesc: 'Booklet → Multi-TIFF',
      description: 'Convert sequential PDF into a single PackBits-compressed multi-page TIFF in Saddle-Stitch order for Sharp MX-3051 USB duplex print.',
      order: 5.5,
      accepts: ['pdf'],
      produces: ['blob'],
      async mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        bindEvents();
        if (incomingPayload && incomingPayload.pdfBytes) {
          await loadPdfBytes(incomingPayload.pdfBytes, incomingPayload.filename);
        } else {
          updatePreview();
        }
      },
      unmount() {},
      async run(inputPayload, config = {}) {
        const bytes = await window.StudioContracts.ensurePdfBytes(inputPayload) || state.pdfBytes;
        if (!bytes) throw new Error('PDF to Duplex TIFF requires a PDF input.');
        return executeExport(bytes, { ...config, filename: inputPayload?.filename });
      }
    });
  }
})();
