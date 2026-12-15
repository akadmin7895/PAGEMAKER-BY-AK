/**
 * Universal File & Color Converter
 * Converts PDF / Images to TIFF (single & multi-page), PNG, JPEG, or SVG
 * with 150 / 300 / 600 DPI and RGB / CMYK color profile options.
 */
(() => {
  'use strict';

  const TEMPLATE = `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="card">
          <div class="card-title">1. Input File (PDF or Images)</div>
          <div class="drop-zone" id="fcc-drop-zone" onclick="document.getElementById('fcc-file-input').click()">
            <span class="drop-icon">&#128260;</span>
            <div class="drop-title">Drop PDF or Images Here</div>
            <div class="drop-subtitle">Optimized for Sharp MX-3051 USB &amp; RIP print</div>
            <div class="drop-formats">
              <span class="format-chip">PDF</span>
              <span class="format-chip">PNG</span>
              <span class="format-chip">JPG</span>
              <span class="format-chip">WEBP</span>
            </div>
          </div>
          <input type="file" id="fcc-file-input" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*" style="display:none">
          <div id="fcc-source-info" class="info-box" style="margin-top:10px; display:none;">
            <span class="info-icon">&#10003;</span>
            <span id="fcc-source-text">No file loaded</span>
          </div>
        </div>

        <div class="card">
          <div class="card-title">2. Output Format</div>
          <div class="fcc-format-grid" id="fcc-format-grid">
            <button class="fcc-pill-btn active" data-fmt="tiff-multi">Multi-Page TIFF</button>
            <button class="fcc-pill-btn" data-fmt="tiff-single">Single-Page TIFF</button>
            <button class="fcc-pill-btn" data-fmt="png">PNG (Lossless)</button>
            <button class="fcc-pill-btn" data-fmt="jpeg">JPEG (94%)</button>
            <button class="fcc-pill-btn" data-fmt="svg" style="grid-column: span 2;">SVG (Print Wrapper)</button>
          </div>
        </div>

        <div class="card">
          <div class="card-title">3. Resolution &amp; Color Profile</div>
          <div class="form-group">
            <label class="form-label">Output DPI</label>
            <div class="fcc-format-grid" style="grid-template-columns: repeat(3, 1fr);" id="fcc-dpi-grid">
              <button class="fcc-pill-btn" data-dpi="150">150 DPI</button>
              <button class="fcc-pill-btn active" data-dpi="300">300 DPI</button>
              <button class="fcc-pill-btn" data-dpi="600">600 DPI</button>
            </div>
          </div>
          <div class="form-group" style="margin-top:10px;">
            <label class="form-label">Color Profile</label>
            <div class="fcc-format-grid" id="fcc-color-grid">
              <button class="fcc-pill-btn" data-color="rgb">RGB (Screen)</button>
              <button class="fcc-pill-btn active" data-color="cmyk">CMYK (Press/USB)</button>
            </div>
          </div>
          <div class="info-box" style="margin-top:10px;">
            <span class="info-icon">&#8505;</span>
            <span>CMYK TIFF writes Baseline TIFF 6.0 with <code>Photometric=5</code>, <code>InkSet=CMYK</code>, and exact DPI tags for direct USB printing.</span>
          </div>
        </div>

        <button class="btn btn-primary btn-full" id="fcc-convert-btn" disabled style="height:42px; font-size:13px;">
          &#9889; Convert &amp; Export
        </button>
      </aside>

      <main class="main-content">
        <div class="preview-toolbar">
          <div style="display:flex; align-items:center; gap:8px;">
            <button class="btn btn-secondary btn-sm" id="fcc-prev-page">&#8249; Prev</button>
            <span class="sheet-nav-pill" id="fcc-page-label">Page 0 of 0</span>
            <button class="btn btn-secondary btn-sm" id="fcc-next-page">Next &#8250;</button>
          </div>
          <div style="margin-left:auto; display:flex; align-items:center; gap:8px;">
            <span class="fcc-cmyk-badge" id="fcc-mode-badge">MULTI-TIFF &bull; 300 DPI &bull; CMYK</span>
          </div>
        </div>
        <div class="canvas-wrap" id="fcc-canvas-wrap">
          <div id="fcc-placeholder" class="preview-placeholder">
            <div class="placeholder-icon">&#128260;</div>
            <div class="placeholder-title">Universal File &amp; Color Converter</div>
            <div class="placeholder-sub">Upload a PDF or images, or chain from another Studio tool.</div>
          </div>
          <canvas id="fcc-preview-canvas" style="display:none; max-width:95%; max-height:95%; box-shadow:0 12px 40px rgba(0,0,0,0.6); background:#fff;"></canvas>
        </div>
        <div class="stats-bar">
          <div class="stat"><div class="stat-label">Pages</div><div class="stat-value" id="fcc-stat-pages">0</div></div>
          <div class="stat"><div class="stat-label">Format</div><div class="stat-value" id="fcc-stat-fmt">TIFF (Multi)</div></div>
          <div class="stat"><div class="stat-label">DPI</div><div class="stat-value" id="fcc-stat-dpi">300</div></div>
          <div class="stat"><div class="stat-label">Color</div><div class="stat-value" id="fcc-stat-color">CMYK</div></div>
          <div class="stat" style="margin-left:auto;"><div class="stat-label">Dimensions</div><div class="stat-value" id="fcc-stat-dim">—</div></div>
        </div>
      </main>
    </div>
  `;

  const state = {
    sourceType: null, // 'pdf' | 'images'
    pdfBytes: null,
    rawImages: [],    // [{ name, img, dataUrl }]
    previewPages: [], // rasterized canvases for preview
    activeIdx: 0,
    baseName: 'converted',
    format: 'tiff-multi',
    dpi: 300,
    colorSpace: 'cmyk'
  };

  function updateUI() {
    const hasData = state.sourceType === 'pdf' ? !!state.pdfBytes : state.rawImages.length > 0;
    const btn = document.getElementById('fcc-convert-btn');
    if (btn) btn.disabled = !hasData;

    const badge = document.getElementById('fcc-mode-badge');
    if (badge) badge.textContent = `${state.format.toUpperCase()} • ${state.dpi} DPI • ${state.colorSpace.toUpperCase()}`;

    const sFmt = document.getElementById('fcc-stat-fmt');
    const sDpi = document.getElementById('fcc-stat-dpi');
    const sCol = document.getElementById('fcc-stat-color');
    const sPgs = document.getElementById('fcc-stat-pages');
    if (sFmt) sFmt.textContent = state.format;
    if (sDpi) sDpi.textContent = state.dpi;
    if (sCol) sCol.textContent = state.colorSpace.toUpperCase();
    if (sPgs) sPgs.textContent = state.previewPages.length;

    renderPreviewPage();
  }

  function renderPreviewPage() {
    const canvas = document.getElementById('fcc-preview-canvas');
    const ph = document.getElementById('fcc-placeholder');
    const lbl = document.getElementById('fcc-page-label');
    const dim = document.getElementById('fcc-stat-dim');
    if (!canvas || !ph) return;

    if (!state.previewPages.length) {
      canvas.style.display = 'none';
      ph.style.display = 'flex';
      if (lbl) lbl.textContent = 'Page 0 of 0';
      if (dim) dim.textContent = '—';
      return;
    }

    const pg = state.previewPages[state.activeIdx];
    canvas.width = pg.width;
    canvas.height = pg.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(pg.canvas, 0, 0);
    canvas.style.display = 'block';
    ph.style.display = 'none';

    if (lbl) lbl.textContent = `Page ${state.activeIdx + 1} of ${state.previewPages.length}`;
    if (dim) dim.textContent = `${pg.width} × ${pg.height} px`;
  }

  async function loadFiles(files) {
    if (!files.length) return;
    const first = files[0];
    state.baseName = first.name.replace(/\.[^/.]+$/, '') || 'converted';

    if (first.type === 'application/pdf' || first.name.toLowerCase().endsWith('.pdf')) {
      window.StudioShell.showProgress('Reading PDF pages…', 25);
      const buf = await first.arrayBuffer();
      state.sourceType = 'pdf';
      state.pdfBytes = new Uint8Array(buf);
      state.rawImages = [];
      state.previewPages = await window.StudioPdfUtils.rasterizePdf(state.pdfBytes, 150);
      state.activeIdx = 0;
      window.StudioShell.hideProgress();
    } else {
      window.StudioShell.showProgress('Loading images…', 25);
      state.sourceType = 'images';
      state.pdfBytes = null;
      state.rawImages = [];
      state.previewPages = [];
      for (const f of files) {
        if (!f.type.startsWith('image/')) continue;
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
        state.rawImages.push({ name: f.name.replace(/\.[^/.]+$/, ''), img, dataUrl });
        state.previewPages.push({ name: f.name, width: c.width, height: c.height, canvas: c });
      }
      state.activeIdx = 0;
      window.StudioShell.hideProgress();
    }

    const info = document.getElementById('fcc-source-info');
    const txt = document.getElementById('fcc-source-text');
    if (info && txt) {
      info.style.display = 'flex';
      txt.textContent = `${state.baseName} (${state.previewPages.length} page${state.previewPages.length !== 1 ? 's' : ''})`;
    }
    updateUI();
  }

  async function executeConversion(inputPayload, config = {}) {
    const fmt = config.format || state.format;
    const dpi = config.dpi || state.dpi;
    const colorSpace = config.colorSpace || state.colorSpace;

    let pages = [];
    let baseName = config.baseName || state.baseName || 'converted';

    if (inputPayload && inputPayload.pdfBytes) {
      baseName = (inputPayload.filename || 'document').replace(/\.[^/.]+$/, '');
      pages = await window.StudioPdfUtils.rasterizePdf(inputPayload.pdfBytes, dpi);
    } else if (inputPayload && inputPayload.images && inputPayload.images.length) {
      pages = inputPayload.images.map((im, i) => ({
        name: im.name || `page_${i + 1}`,
        canvas: im.canvas || window.StudioColorUtils.toWhiteBackedCanvas(im.img),
        dpi
      }));
    } else if (state.sourceType === 'pdf' && state.pdfBytes) {
      pages = await window.StudioPdfUtils.rasterizePdf(state.pdfBytes, dpi);
    } else if (state.rawImages.length) {
      pages = state.rawImages.map(im => {
        const scale = dpi / 96;
        const c = window.StudioColorUtils.toWhiteBackedCanvas(
          im.img,
          Math.round(im.img.width * scale),
          Math.round(im.img.height * scale)
        );
        return { name: im.name, canvas: c, dpi };
      });
    } else {
      throw new Error('No PDF or image input available for File & Color Converter.');
    }

    if (fmt === 'tiff-multi') {
      const tiffBytes = window.StudioTiffEncoder.encode(pages, colorSpace, dpi);
      const filename = `${baseName}_${dpi}dpi_${colorSpace}.tif`;
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename,
        mimeType: 'image/tiff',
        blob: new Blob([tiffBytes], { type: 'image/tiff' }),
        meta: { pages: pages.length, dpi, colorSpace }
      });
    }

    if (fmt === 'tiff-single') {
      if (pages.length === 1) {
        const tiffBytes = window.StudioTiffEncoder.encode([pages[0]], colorSpace, dpi);
        return window.StudioContracts.createPayload({
          kind: 'blob',
          filename: `${baseName}_${dpi}dpi_${colorSpace}.tif`,
          mimeType: 'image/tiff',
          blob: new Blob([tiffBytes], { type: 'image/tiff' }),
          meta: { pages: 1, dpi, colorSpace }
        });
      }
      const entries = pages.map((pg, i) => ({
        name: `${baseName}/${i + 1}.tif`,
        data: window.StudioTiffEncoder.encode([pg], colorSpace, dpi)
      }));
      const zipBlob = await window.StudioZipEncoder.createZipBlob(entries);
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_${dpi}dpi_${colorSpace}_tiff.zip`,
        mimeType: 'application/zip',
        blob: zipBlob,
        meta: { pages: pages.length, dpi, colorSpace, compressed: true }
      });
    }

    if (fmt === 'png' || fmt === 'jpeg') {
      const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
      const ext = fmt === 'png' ? 'png' : 'jpg';
      if (pages.length === 1) {
        const blob = await new Promise(res => pages[0].canvas.toBlob(res, mime, 0.94));
        return window.StudioContracts.createPayload({
          kind: 'blob',
          filename: `${baseName}_${dpi}dpi.${ext}`,
          mimeType: mime,
          blob,
          meta: { pages: 1, dpi, colorSpace }
        });
      }
      const entries = [];
      for (let i = 0; i < pages.length; i++) {
        const b = await new Promise(res => pages[i].canvas.toBlob(res, mime, 0.94));
        entries.push({ name: `${baseName}/${i + 1}.${ext}`, data: b });
      }
      const zipBlob = await window.StudioZipEncoder.createZipBlob(entries);
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_${dpi}dpi_${ext}.zip`,
        mimeType: 'application/zip',
        blob: zipBlob,
        meta: { pages: pages.length, dpi, colorSpace, compressed: true }
      });
    }

    if (fmt === 'svg') {
      const encoder = new TextEncoder();
      const makeSvgBytes = pg => {
        const pngUrl = pg.canvas.toDataURL('image/png');
        const wIn = (pg.canvas.width / dpi).toFixed(3);
        const hIn = (pg.canvas.height / dpi).toFixed(3);
        const svgText = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${wIn}in" height="${hIn}in" viewBox="0 0 ${pg.canvas.width} ${pg.canvas.height}">\n  <image href="${pngUrl}" width="${pg.canvas.width}" height="${pg.canvas.height}"/>\n</svg>`;
        return encoder.encode(svgText);
      };
      if (pages.length === 1) {
        return window.StudioContracts.createPayload({
          kind: 'blob',
          filename: `${baseName}_${dpi}dpi.svg`,
          mimeType: 'image/svg+xml',
          blob: new Blob([makeSvgBytes(pages[0])], { type: 'image/svg+xml' }),
          meta: { pages: 1, dpi, colorSpace }
        });
      }
      const entries = pages.map((pg, i) => ({
        name: `${baseName}/${i + 1}.svg`,
        data: makeSvgBytes(pg)
      }));
      const zipBlob = await window.StudioZipEncoder.createZipBlob(entries);
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_${dpi}dpi_svg.zip`,
        mimeType: 'application/zip',
        blob: zipBlob,
        meta: { pages: pages.length, dpi, colorSpace, compressed: true }
      });
    }

    throw new Error('Unsupported format: ' + fmt);
  }

  function bindEvents() {
    const fileInput = document.getElementById('fcc-file-input');
    const dropZone = document.getElementById('fcc-drop-zone');
    if (fileInput) {
      fileInput.onchange = e => loadFiles(Array.from(e.target.files || []));
    }
    if (dropZone) {
      dropZone.ondragover = e => { e.preventDefault(); dropZone.classList.add('drag-active'); };
      dropZone.ondragleave = () => dropZone.classList.remove('drag-active');
      dropZone.ondrop = e => {
        e.preventDefault();
        dropZone.classList.remove('drag-active');
        loadFiles(Array.from(e.dataTransfer?.files || []));
      };
    }

    document.querySelectorAll('#fcc-format-grid .fcc-pill-btn').forEach(b => {
      b.onclick = () => {
        state.format = b.getAttribute('data-fmt');
        document.querySelectorAll('#fcc-format-grid .fcc-pill-btn').forEach(x => x.classList.toggle('active', x === b));
        updateUI();
      };
    });

    document.querySelectorAll('#fcc-dpi-grid .fcc-pill-btn').forEach(b => {
      b.onclick = () => {
        state.dpi = parseInt(b.getAttribute('data-dpi'), 10);
        document.querySelectorAll('#fcc-dpi-grid .fcc-pill-btn').forEach(x => x.classList.toggle('active', x === b));
        updateUI();
      };
    });

    document.querySelectorAll('#fcc-color-grid .fcc-pill-btn').forEach(b => {
      b.onclick = () => {
        state.colorSpace = b.getAttribute('data-color');
        document.querySelectorAll('#fcc-color-grid .fcc-pill-btn').forEach(x => x.classList.toggle('active', x === b));
        updateUI();
      };
    });

    const prev = document.getElementById('fcc-prev-page');
    const next = document.getElementById('fcc-next-page');
    if (prev) prev.onclick = () => { if (state.activeIdx > 0) { state.activeIdx--; renderPreviewPage(); } };
    if (next) next.onclick = () => { if (state.activeIdx < state.previewPages.length - 1) { state.activeIdx++; renderPreviewPage(); } };

    const convBtn = document.getElementById('fcc-convert-btn');
    if (convBtn) {
      convBtn.onclick = async () => {
        try {
          window.StudioShell.showProgress(`Converting to ${state.format.toUpperCase()} (${state.dpi} DPI ${state.colorSpace.toUpperCase()})…`, 35);
          const payload = await executeConversion(null, { headless: false });
          window.StudioShell.hideProgress();
          window.StudioShell.showExportModal(payload, `${state.dpi} DPI • ${state.colorSpace.toUpperCase()}`);
        } catch (err) {
          window.StudioShell.hideProgress();
          alert('Conversion failed: ' + err.message);
        }
      };
    }
  }

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'file-color-converter',
      name: 'File & Color Converter',
      icon: '🎨',
      shortDesc: 'TIFF, PNG, JPG, CMYK',
      description: 'Convert PDF or images to Multi-Page/Single TIFF, PNG, JPEG, or SVG at 150/300/600 DPI in RGB or CMYK.',
      order: 4,
      accepts: ['pdf', 'images'],
      produces: ['blob'],
      async mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        bindEvents();

        const params = new URLSearchParams(window.location.search);
        const contextFmt = params.get('contextFormat');

        if (incomingPayload && incomingPayload.pdfBytes) {
          state.sourceType = 'pdf';
          state.pdfBytes = incomingPayload.pdfBytes;
          state.baseName = (incomingPayload.filename || 'studio_output').replace(/\.[^/.]+$/, '');
          window.StudioShell.showProgress('Loading PDF from Studio memory…', 30);
          state.previewPages = await window.StudioPdfUtils.rasterizePdf(state.pdfBytes, 150);
          state.activeIdx = 0;
          window.StudioShell.hideProgress();
          const info = document.getElementById('fcc-source-info');
          const txt = document.getElementById('fcc-source-text');
          if (info && txt) {
            info.style.display = 'flex';
            txt.textContent = `${incomingPayload.filename} (${state.previewPages.length} pages)`;
          }
        } else if (contextFmt) {
          state.format = contextFmt;
          state.dpi = 300;
          state.colorSpace = contextFmt === 'tiff-multi' ? 'cmyk' : 'rgb';
          document.querySelectorAll('#fcc-format-grid .fcc-pill-btn').forEach(x => x.classList.toggle('active', x.getAttribute('data-fmt') === state.format));
          document.querySelectorAll('#fcc-color-grid .fcc-pill-btn').forEach(x => x.classList.toggle('active', x.getAttribute('data-color') === state.colorSpace));

          try {
            window.StudioShell.showProgress(`Converting right-clicked PDF to ${state.format.toUpperCase()}…`, 25);
            const resp = await fetch('/__context_pdf');
            const rawName = decodeURIComponent(resp.headers.get('X-Context-Filename') || 'document.pdf');
            state.sourceType = 'pdf';
            state.pdfBytes = new Uint8Array(await resp.arrayBuffer());
            state.baseName = rawName.replace(/\.[^/.]+$/, '');
            state.previewPages = await window.StudioPdfUtils.rasterizePdf(state.pdfBytes, 150);
            state.activeIdx = 0;
            const info = document.getElementById('fcc-source-info');
            const txt = document.getElementById('fcc-source-text');
            if (info && txt) {
              info.style.display = 'flex';
              txt.textContent = `${rawName} (${state.previewPages.length} pages)`;
            }
            updateUI();

            const payload = await executeConversion(null, { headless: false });
            await fetch(`/__context_save?filename=${encodeURIComponent(payload.filename)}`, {
              method: 'POST',
              body: payload.blob
            });
            window.StudioShell.hideProgress();
            window.StudioShell.showExportModal(payload, `Saved next to ${rawName}`);
            return;
          } catch (err) {
            window.StudioShell.hideProgress();
            alert('Context menu conversion failed: ' + err.message);
          }
        }
        updateUI();
      },
      unmount() {},
      async run(inputPayload, config = {}) {
        return executeConversion(inputPayload, { ...config, headless: true });
      }
    });
  }
})();
