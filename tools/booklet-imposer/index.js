/**
 * Booklet & Duplex Sheet Imposer
 * - Scale/fit any input PDF onto A4, A3, 12x18, 13x19, or Custom WxH
 * - Saddle-Stitch Booklet Mode: auto-reorders into [Last, 1] / [2, Last-1] signature spreads
 * - Center/spine gutter, Short-Edge vs Long-Edge duplex flip, Front-Only / Back-Only export
 */
(() => {
  'use strict';

  const SHEET_SIZES = {
    a4:      { name: 'A4', w: 8.27, h: 11.69 },
    a3:      { name: 'A3', w: 11.69, h: 16.54 },
    '12x18': { name: '12 × 18"', w: 12.0, h: 18.0 },
    '13x19': { name: '13 × 19"', w: 13.0, h: 19.0 },
    custom:  { name: 'Custom', w: 8.27, h: 11.69 }
  };

  const TEMPLATE = `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="card">
          <div class="card-title">1. Input PDF</div>
          <div class="drop-zone" id="bk-drop-zone" onclick="document.getElementById('bk-file-input').click()">
            <span class="drop-icon">&#128214;</span>
            <div class="drop-title">Drop PDF Here</div>
            <div class="drop-subtitle">Any page size — auto-scaled to target sheet</div>
            <div class="drop-formats"><span class="format-chip">PDF</span></div>
          </div>
          <input type="file" id="bk-file-input" accept=".pdf,application/pdf" style="display:none">
          <div id="bk-source-info" class="info-box" style="margin-top:10px; display:none;">
            <span class="info-icon">&#10003;</span>
            <span id="bk-source-text">No PDF loaded</span>
          </div>
        </div>

        <div class="card">
          <div class="card-title">2. Target Sheet Size</div>
          <div class="bk-sheet-grid" id="bk-sheet-grid">
            <button class="bk-pill active" data-sheet="a4">A4 (8.3 × 11.7")</button>
            <button class="bk-pill" data-sheet="a3">A3 (11.7 × 16.5")</button>
            <button class="bk-pill" data-sheet="12x18">12 × 18"</button>
            <button class="bk-pill" data-sheet="13x19">13 × 19"</button>
            <button class="bk-pill" data-sheet="custom" style="grid-column: span 2;">&#9881; Custom W × H (in)</button>
          </div>
          <div id="bk-custom-box" style="display:none; margin-top:10px; padding-top:8px; border-top:1px solid var(--border);">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Width (in)</label>
                <input type="number" class="input" id="bk-custom-w" value="8.27" min="3" max="48" step="0.1">
              </div>
              <div class="form-group">
                <label class="form-label">Height (in)</label>
                <input type="number" class="input" id="bk-custom-h" value="11.69" min="3" max="48" step="0.1">
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">3. Imposition Mode</div>
          <div class="form-group">
            <label class="form-label">Layout Mode</label>
            <select class="select" id="bk-mode">
              <option value="booklet" selected>Booklet (Saddle-Stitch 4-up)</option>
              <option value="fit">Scale / Fit 1-up to Sheet</option>
            </select>
          </div>
          <div id="bk-booklet-opts">
            <div class="form-row" style="margin-top:8px;">
              <div class="form-group">
                <label class="form-label">Spine Gutter (in)</label>
                <input type="number" class="input" id="bk-gutter" value="0.125" min="0" max="1" step="0.0625">
              </div>
              <div class="form-group">
                <label class="form-label">Outer Margin (in)</label>
                <input type="number" class="input" id="bk-margin" value="0.25" min="0" max="1" step="0.0625">
              </div>
            </div>
            <div class="form-row" style="margin-top:8px;">
              <div class="form-group">
                <label class="form-label">Duplex Flip</label>
                <select class="select" id="bk-duplex-flip">
                  <option value="short" selected>Short-Edge Flip</option>
                  <option value="long">Long-Edge Flip (180° Back)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Export Sides</label>
                <select class="select" id="bk-side-filter">
                  <option value="interleaved" selected>All (Front + Back)</option>
                  <option value="fronts_backs">Fronts → Backs</option>
                  <option value="front_only">Front-Only (Pass 1)</option>
                  <option value="back_only">Back-Only (Pass 2)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <button class="btn btn-primary btn-full" id="bk-export-btn" disabled style="height:42px; font-size:13px;">
          &#128196; Impose &amp; Export PDF
        </button>
      </aside>

      <main class="main-content">
        <div class="preview-toolbar">
          <div style="display:flex; align-items:center; gap:6px;">
            <button class="btn btn-secondary btn-sm" id="bk-prev-sheet">&#8249; Prev</button>
            <span class="sheet-nav-pill" id="bk-sheet-label">Sheet 0 of 0</span>
            <button class="btn btn-secondary btn-sm" id="bk-next-sheet">Next &#8250;</button>
          </div>
          <div style="margin-left:auto; font-size:11.5px; font-family:var(--mono); color:var(--text-muted);" id="bk-spread-info">
            Load a PDF to preview spreads
          </div>
        </div>
        <div class="canvas-wrap">
          <div id="bk-placeholder" class="preview-placeholder">
            <div class="placeholder-icon">&#128214;</div>
            <div class="placeholder-title">Booklet &amp; Duplex Sheet Imposer</div>
            <div class="placeholder-sub">Drop any PDF to auto-order saddle-stitch spreads [Last, 1] / [2, Last-1] on A4, A3, or Custom sheets.</div>
          </div>
          <canvas id="bk-preview-canvas" style="display:none; max-width:95%; max-height:95%; box-shadow:0 12px 40px rgba(0,0,0,0.6); background:#fff;"></canvas>
        </div>
        <div class="stats-bar">
          <div class="stat"><div class="stat-label">Input Pages</div><div class="stat-value" id="bk-stat-in">0</div></div>
          <div class="stat"><div class="stat-label">Padded</div><div class="stat-value" id="bk-stat-pad">0</div></div>
          <div class="stat"><div class="stat-label">Sheets</div><div class="stat-value" id="bk-stat-sheets">0</div></div>
          <div class="stat"><div class="stat-label">Target Sheet</div><div class="stat-value" id="bk-stat-target">A4</div></div>
        </div>
      </main>
    </div>
  `;

  const state = {
    pdfBytes: null,
    filename: 'booklet.pdf',
    pageThumbs: [], // rasterized previews of input pages
    sheetKey: 'a4',
    customW: 8.27,
    customH: 11.69,
    mode: 'booklet',
    gutterIn: 0.125,
    marginIn: 0.25,
    duplexFlip: 'short',
    sideFilter: 'interleaved',
    sides: [], // [{ sheetNum, side: 'FRONT'|'BACK', leftPage, rightPage }]
    activeSideIdx: 0
  };

  function getTargetSheetIn() {
    if (state.sheetKey === 'custom') {
      return { w: state.customW, h: state.customH };
    }
    const p = SHEET_SIZES[state.sheetKey] || SHEET_SIZES.a4;
    return { w: p.w, h: p.h };
  }

  function computeSpreads(totalPages) {
    if (!totalPages) return [];
    if (state.mode === 'fit') {
      return Array.from({ length: totalPages }, (_, i) => ({
        sheetNum: i + 1,
        side: 'PAGE',
        leftPage: i + 1,
        rightPage: null
      }));
    }

    const padded = Math.ceil(totalPages / 4) * 4;
    const sheetCount = padded / 4;
    const list = [];
    for (let s = 0; s < sheetCount; s++) {
      const fLeft = padded - 2 * s;
      const fRight = 2 * s + 1;
      const bLeft = 2 * s + 2;
      const bRight = padded - 2 * s - 1;
      list.push({ sheetNum: s + 1, side: 'FRONT', leftPage: fLeft <= totalPages ? fLeft : null, rightPage: fRight <= totalPages ? fRight : null });
      list.push({ sheetNum: s + 1, side: 'BACK',  leftPage: bLeft <= totalPages ? bLeft : null, rightPage: bRight <= totalPages ? bRight : null });
    }
    return list;
  }

  function renderPreview() {
    const canvas = document.getElementById('bk-preview-canvas');
    const ph = document.getElementById('bk-placeholder');
    const lbl = document.getElementById('bk-sheet-label');
    const info = document.getElementById('bk-spread-info');
    if (!canvas || !ph) return;

    const totalPages = state.pageThumbs.length;
    state.sides = computeSpreads(totalPages);

    const sIn = document.getElementById('bk-stat-in');
    const sPad = document.getElementById('bk-stat-pad');
    const sSht = document.getElementById('bk-stat-sheets');
    const sTgt = document.getElementById('bk-stat-target');
    const baseSheet = getTargetSheetIn();
    if (sIn) sIn.textContent = totalPages;
    if (sPad) sPad.textContent = state.mode === 'booklet' ? Math.ceil(totalPages / 4) * 4 : totalPages;
    if (sSht) sSht.textContent = state.mode === 'booklet' ? Math.ceil(totalPages / 4) : totalPages;
    if (sTgt) sTgt.textContent = `${baseSheet.w}" × ${baseSheet.h}"`;

    if (!state.sides.length) {
      canvas.style.display = 'none';
      ph.style.display = 'flex';
      if (lbl) lbl.textContent = 'Sheet 0 of 0';
      return;
    }

    if (state.activeSideIdx >= state.sides.length) state.activeSideIdx = 0;
    const item = state.sides[state.activeSideIdx];

    // Booklet uses landscape sheet
    const sheetW = state.mode === 'booklet' ? Math.max(baseSheet.w, baseSheet.h) : baseSheet.w;
    const sheetH = state.mode === 'booklet' ? Math.min(baseSheet.w, baseSheet.h) : baseSheet.h;

    const pxPerIn = 72;
    canvas.width = Math.round(sheetW * pxPerIn);
    canvas.height = Math.round(sheetH * pxPerIn);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const marginPx = state.marginIn * pxPerIn;
    const gutterPx = state.gutterIn * pxPerIn;

    if (state.mode === 'fit') {
      const th = state.pageThumbs[item.leftPage - 1];
      if (th) {
        const avW = canvas.width - marginPx * 2;
        const avH = canvas.height - marginPx * 2;
        const sc = Math.min(avW / th.width, avH / th.height);
        const dw = th.width * sc;
        const dh = th.height * sc;
        ctx.drawImage(th.canvas, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      }
    } else {
      const halfW = (canvas.width - marginPx * 2 - gutterPx) / 2;
      const avH = canvas.height - marginPx * 2;

      const drawSlot = (pageNum, slotX) => {
        if (!pageNum) return;
        const th = state.pageThumbs[pageNum - 1];
        if (!th) return;
        const sc = Math.min(halfW / th.width, avH / th.height);
        const dw = th.width * sc;
        const dh = th.height * sc;
        ctx.drawImage(th.canvas, slotX + (halfW - dw) / 2, marginPx + (avH - dh) / 2, dw, dh);
      };

      drawSlot(item.leftPage, marginPx);
      drawSlot(item.rightPage, marginPx + halfW + gutterPx);

      // Center fold dashed line
      ctx.strokeStyle = 'rgba(232, 112, 64, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    canvas.style.display = 'block';
    ph.style.display = 'none';
    if (lbl) lbl.textContent = `${item.side} ${item.sheetNum} (${state.activeSideIdx + 1}/${state.sides.length})`;
    if (info) {
      info.textContent = state.mode === 'booklet'
        ? `Spread: [ ${item.leftPage || 'Blank'} | ${item.rightPage || 'Blank'} ] • ${sheetW}" × ${sheetH}"`
        : `Page ${item.leftPage} • ${sheetW}" × ${sheetH}"`;
    }
  }

  async function executeImposition(pdfBytes, config = {}) {
    const { PDFDocument, degrees } = PDFLib;
    const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const srcPages = srcDoc.getPages();
    const totalPages = srcPages.length;
    const outDoc = await PDFDocument.create();

    const mode = config.mode || state.mode;
    const gutterIn = config.gutterIn ?? state.gutterIn;
    const marginIn = config.marginIn ?? state.marginIn;
    const duplexFlip = config.duplexFlip || state.duplexFlip;
    const sideFilter = config.sideFilter || state.sideFilter;
    const baseSheet = config.sheetKey
      ? (SHEET_SIZES[config.sheetKey] || getTargetSheetIn())
      : getTargetSheetIn();

    // Embed pages individually so blank pages (missing /Contents) never crash embedPages()
    const embeddedPages = [];
    for (const srcPage of srcPages) {
      try {
        if (!srcPage.node.Contents()) {
          embeddedPages.push(null);
        } else {
          embeddedPages.push(await outDoc.embedPage(srcPage));
        }
      } catch (_) {
        embeddedPages.push(null);
      }
    }

    if (mode === 'fit') {
      const sheetWpt = baseSheet.w * 72;
      const sheetHpt = baseSheet.h * 72;
      const marginPt = marginIn * 72;
      for (const ep of embeddedPages) {
        const page = outDoc.addPage([sheetWpt, sheetHpt]);
        if (!ep) continue;
        const avW = sheetWpt - marginPt * 2;
        const avH = sheetHpt - marginPt * 2;
        const sc = Math.min(avW / ep.width, avH / ep.height);
        const dw = ep.width * sc;
        const dh = ep.height * sc;
        page.drawPage(ep, {
          x: (sheetWpt - dw) / 2,
          y: (sheetHpt - dh) / 2,
          width: dw,
          height: dh
        });
      }
    } else {
      const sheetWpt = Math.max(baseSheet.w, baseSheet.h) * 72;
      const sheetHpt = Math.min(baseSheet.w, baseSheet.h) * 72;
      const marginPt = marginIn * 72;
      const gutterPt = gutterIn * 72;
      const halfW = (sheetWpt - marginPt * 2 - gutterPt) / 2;
      const avH = sheetHpt - marginPt * 2;

      const padded = Math.ceil(totalPages / 4) * 4;
      const sheetCount = padded / 4;
      const fronts = [];
      const backs = [];

      for (let s = 0; s < sheetCount; s++) {
        fronts.push([padded - 2 * s, 2 * s + 1]);
        backs.push([2 * s + 2, padded - 2 * s - 1]);
      }

      const drawSpread = (leftNum, rightNum, rotate180) => {
        const page = outDoc.addPage([sheetWpt, sheetHpt]);
        const place = (pNum, slotX) => {
          if (!pNum || pNum > totalPages) return;
          const ep = embeddedPages[pNum - 1];
          if (!ep) return;
          const sc = Math.min(halfW / ep.width, avH / ep.height);
          const dw = ep.width * sc;
          const dh = ep.height * sc;
          const x = slotX + (halfW - dw) / 2;
          const y = marginPt + (avH - dh) / 2;
          if (rotate180) {
            page.drawPage(ep, {
              x: sheetWpt - x,
              y: sheetHpt - y,
              width: dw,
              height: dh,
              rotate: degrees(180)
            });
          } else {
            page.drawPage(ep, { x, y, width: dw, height: dh });
          }
        };
        place(leftNum, marginPt);
        place(rightNum, marginPt + halfW + gutterPt);
      };

      if (sideFilter === 'interleaved') {
        for (let s = 0; s < sheetCount; s++) {
          drawSpread(fronts[s][0], fronts[s][1], false);
          drawSpread(backs[s][0], backs[s][1], duplexFlip === 'long');
        }
      } else if (sideFilter === 'fronts_backs') {
        fronts.forEach(f => drawSpread(f[0], f[1], false));
        backs.forEach(b => drawSpread(b[0], b[1], duplexFlip === 'long'));
      } else if (sideFilter === 'front_only') {
        fronts.forEach(f => drawSpread(f[0], f[1], false));
      } else if (sideFilter === 'back_only') {
        backs.forEach(b => drawSpread(b[0], b[1], duplexFlip === 'long'));
      }
    }

    window.StudioPdfUtils.addCmykOutputIntent(outDoc);
    const outBytes = await outDoc.save();
    const baseName = (config.filename || state.filename || 'booklet').replace(/\.[^/.]+$/, '');
    return window.StudioContracts.createPayload({
      kind: 'pdf',
      filename: `${baseName}_${mode}_${state.sheetKey}.pdf`,
      mimeType: 'application/pdf',
      pdfBytes: outBytes
    });
  }

  async function loadPdfBytes(bytes, name) {
    state.pdfBytes = bytes;
    state.filename = name || 'input.pdf';
    window.StudioShell.showProgress('Rendering PDF spread previews…', 30);
    state.pageThumbs = await window.StudioPdfUtils.rasterizePdf(bytes, 110);
    state.activeSideIdx = 0;
    window.StudioShell.hideProgress();

    const info = document.getElementById('bk-source-info');
    const txt = document.getElementById('bk-source-text');
    if (info && txt) {
      info.style.display = 'flex';
      txt.textContent = `${state.filename} (${state.pageThumbs.length} pages)`;
    }
    const expBtn = document.getElementById('bk-export-btn');
    if (expBtn) expBtn.disabled = false;

    renderPreview();
  }

  function bindEvents() {
    const fileInput = document.getElementById('bk-file-input');
    const dropZone = document.getElementById('bk-drop-zone');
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

    document.querySelectorAll('#bk-sheet-grid .bk-pill').forEach(b => {
      b.onclick = () => {
        state.sheetKey = b.getAttribute('data-sheet');
        document.querySelectorAll('#bk-sheet-grid .bk-pill').forEach(x => x.classList.toggle('active', x === b));
        const cbox = document.getElementById('bk-custom-box');
        if (cbox) cbox.style.display = state.sheetKey === 'custom' ? 'block' : 'none';
        renderPreview();
      };
    });

    const cw = document.getElementById('bk-custom-w');
    const ch = document.getElementById('bk-custom-h');
    if (cw) cw.onchange = () => { state.customW = Math.max(3, parseFloat(cw.value) || 8.27); renderPreview(); };
    if (ch) ch.onchange = () => { state.customH = Math.max(3, parseFloat(ch.value) || 11.69); renderPreview(); };

    const modeEl = document.getElementById('bk-mode');
    if (modeEl) {
      modeEl.onchange = () => {
        state.mode = modeEl.value;
        const bOpts = document.getElementById('bk-booklet-opts');
        if (bOpts) bOpts.style.display = state.mode === 'booklet' ? 'block' : 'none';
        renderPreview();
      };
    }

    const gutEl = document.getElementById('bk-gutter');
    const marEl = document.getElementById('bk-margin');
    const flpEl = document.getElementById('bk-duplex-flip');
    const sidEl = document.getElementById('bk-side-filter');
    if (gutEl) gutEl.onchange = () => { state.gutterIn = Math.max(0, parseFloat(gutEl.value) || 0); renderPreview(); };
    if (marEl) marEl.onchange = () => { state.marginIn = Math.max(0, parseFloat(marEl.value) || 0); renderPreview(); };
    if (flpEl) flpEl.onchange = () => { state.duplexFlip = flpEl.value; };
    if (sidEl) sidEl.onchange = () => { state.sideFilter = sidEl.value; };

    const prev = document.getElementById('bk-prev-sheet');
    const next = document.getElementById('bk-next-sheet');
    if (prev) prev.onclick = () => { if (state.activeSideIdx > 0) { state.activeSideIdx--; renderPreview(); } };
    if (next) next.onclick = () => { if (state.activeSideIdx < state.sides.length - 1) { state.activeSideIdx++; renderPreview(); } };

    const expBtn = document.getElementById('bk-export-btn');
    if (expBtn) {
      expBtn.onclick = async () => {
        try {
          window.StudioShell.showProgress('Imposing Booklet PDF…', 40);
          const payload = await executeImposition(state.pdfBytes);
          window.StudioShell.hideProgress();
          window.StudioShell.showExportModal(payload, `${state.mode.toUpperCase()} • ${state.sheetKey.toUpperCase()}`);
        } catch (err) {
          window.StudioShell.hideProgress();
          alert('Imposition failed: ' + err.message);
        }
      };
    }
  }

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'booklet-imposer',
      name: 'Booklet & Duplex Imposer',
      icon: '📖',
      shortDesc: 'Saddle-stitch & fit',
      description: 'Scale PDFs onto A4/A3/Custom sheets or auto-impose Saddle-Stitch Booklet spreads with spine gutter & duplex options.',
      order: 5,
      accepts: ['pdf'],
      produces: ['pdf'],
      async mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        bindEvents();
        if (incomingPayload && incomingPayload.pdfBytes) {
          await loadPdfBytes(incomingPayload.pdfBytes, incomingPayload.filename);
        } else {
          renderPreview();
        }
      },
      unmount() {},
      async run(inputPayload, config = {}) {
        const bytes = await window.StudioContracts.ensurePdfBytes(inputPayload) || state.pdfBytes;
        if (!bytes) throw new Error('Booklet Imposer requires a PDF input.');
        return executeImposition(bytes, { ...config, filename: inputPayload?.filename });
      }
    });
  }
})();
