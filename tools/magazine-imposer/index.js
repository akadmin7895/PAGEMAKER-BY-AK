/**
 * Magazine Imposition Set Module — Extracted & Wrapped for PageMaker by AK Studio
 */
(() => {
  'use strict';
  const TEMPLATE = `<div class="app-layout" id="mag-tool-root">
  <aside class="sidebar" id="sidebar">
    <nav class="step-nav">
      <button class="step-item active" onclick="App.goToStep(1)" id="step-btn-1"><span class="step-num">1</span><span class="step-label">Upload Files</span><span class="step-check">✓</span></button>
      <button class="step-item" onclick="App.goToStep(2)" id="step-btn-2"><span class="step-num">2</span><span class="step-label">Configure</span><span class="step-check">✓</span></button>
      <button class="step-item" onclick="App.goToStep(3)" id="step-btn-3"><span class="step-num">3</span><span class="step-label">Preview</span><span class="step-check">✓</span></button>
      <button class="step-item" onclick="App.goToStep(4)" id="step-btn-4"><span class="step-num">4</span><span class="step-label">Export PDF</span><span class="step-check">✓</span></button>
    </nav>

    <div id="panel-1" class="step-panel">
      <div class="card">
        <div class="card-title">Upload Source Files</div>
        <div class="drop-zone" id="drop-zone" onclick="document.getElementById('file-input').click()">
          <span class="drop-icon">📂</span>
          <div class="drop-title">Drop files here</div>
          <div class="drop-subtitle">PNG sequence (auto-sorted) or<br>multi-page PDF</div>
          <div class="drop-formats"><span class="format-chip">PNG</span><span class="format-chip">JPG</span><span class="format-chip">PDF</span></div>
        </div>
        <input type="file" id="file-input" multiple accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf" style="display:none" onchange="App.onFileInput(event)">
        <div style="display:flex;gap:8px;margin-top:10px;">
          <button class="btn btn-secondary btn-full" onclick="App.addBlankPage()" style="font-size:12px;">+ Add Blank Page</button>
        </div>
        <div id="pages-summary" style="display:none;margin-top:12px;">
          <div class="pages-header">
            <span class="pages-count" id="pages-count-label">0 pages</span>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-secondary btn-sm" onclick="App.addBlankPage()">+ Blank</button>
              <button class="btn btn-secondary btn-sm" onclick="document.getElementById('file-input').click()">+ Image/PDF</button>
              <button class="btn btn-ghost btn-sm" onclick="App.clearPages()">Clear</button>
            </div>
          </div>
          <div class="pages-grid" id="pages-grid"></div>
        </div>
      </div>
      <div class="info-box"><span class="info-icon">ℹ</span><span>PNGs are sorted by filename naturally (001.png → 002.png). For PDFs, all pages are extracted in reading order.</span></div>
      <button class="btn btn-primary btn-full" onclick="App.goToStep(2)" id="btn-to-step2" disabled>Configure Layout →</button>
    </div>

    <div id="panel-2" class="step-panel" style="display:none;">
      <div class="card">
        <div class="card-title">Size Preset</div>
        <select id="preset-size" class="select" onchange="App.applyPreset(this.value)">
          <option value="">— Custom —</option>
          <optgroup label="★ Hasticks Presets (Protected)">
            <option value="hasticks_4x6_12x18">Hasticks 4×6" on 12×18" (3×2 Saddle-Stitch)</option>
            <option value="A4_P_18x12">Hasticks A4 on 18×12" (2-up, 0.3" bleed)</option>
          </optgroup>
          <optgroup label="4×6 Page">
            <option value="4x6_12x18">4×6" on 12×18" (3×2 grid)</option>
            <option value="4x6_13x19">4×6" on 13×19" (3×2 grid)</option>
          </optgroup>
          <optgroup label="4.5×6 Page (16 per sheet)">
            <option value="4.5x6_12x18">4.5×6" on 12×18" (2×4 grid, 16 pgs)</option>
          </optgroup>
          <optgroup label="5.5×8.5 Page">
            <option value="5.5x8.5_11x17">5.5×8.5" on 11×17" (2×1 grid)</option>
            <option value="5.5x8.5_12x18">5.5×8.5" on 12×18" (2×2 grid)</option>
          </optgroup>
          <optgroup label="A5 Booklet / Magazine">
            <option value="A5_A4">A5 (5.83×8.27") on A4 Landscape (2-up)</option>
            <option value="A5_A3">A5 (5.83×8.27") on A3 (4-up)</option>
          </optgroup>
          <optgroup label="A4 Magazine (Single Portrait Pages)">
            <option value="A4_P_18x12">A4 on 12×18" Sheet (2 pages side-by-side)</option>
            <option value="A4_P_19x13">A4 on 13×19" Sheet (2 pages side-by-side)</option>
            <option value="A4_P_A3">A4 on A3 Sheet (2 pages side-by-side)</option>
          </optgroup>
          <optgroup label="Pre-made Spreads (A4 x2 = A3)">
            <option value="A3_Spread_18x12">A3 Spread on 12×18" Sheet (1 per sheet)</option>
            <option value="A3_Spread_19x13">A3 Spread on 13×19" Sheet (1 per sheet)</option>
          </optgroup>
          <optgroup label="A4 Album (Single Landscape Pages)">
            <option value="A4_L_12x18">A4 on 12×18" Sheet (2 pages stacked)</option>
            <option value="A4_L_13x19">A4 on 13×19" Sheet (2 pages stacked)</option>
          </optgroup>
          <optgroup label="Small Cards">
            <option value="3x5_12x18">3×5" on 12×18" (4×3 grid)</option>
            <option value="2.5x3.5_12x18">2.5×3.5" on 12×18" (5×4 grid)</option>
          </optgroup>
        </select>
      </div>
      <div class="card">
        <div class="card-title">Imposition Mode</div>
        <select id="imposition-mode" class="select" onchange="App.computeSheets(); App.renderPreview();">
          <option value="saddle">Saddle Stitch (Pairs for Center Staple)</option>
          <option value="standard">Standard (N-Up Cut & Stack)</option>
        </select>
      </div>
      <div class="card">
        <div class="card-title">Page &amp; Sheet Size</div>
        <div class="form-group">
          <div class="form-label" style="display:flex; justify-content:space-between; align-items:center;">
            <span>Target Page Size (in)</span>
            <button type="button" class="btn btn-ghost btn-sm" style="padding:1px 6px; font-size:10px;" onclick="App.swapDims('page-w','page-h')">⇄ Swap</button>
          </div>
          <div class="form-row">
            <div class="input-wrap"><input type="number" class="input" id="page-w" value="4" min="0.5" max="48" step="0.01"><span class="input-unit">W"</span></div>
            <div class="input-wrap"><input type="number" class="input" id="page-h" value="6" min="0.5" max="48" step="0.01"><span class="input-unit">H"</span></div>
          </div>
        </div>
        <div class="form-group">
          <div class="form-label" style="display:flex; justify-content:space-between; align-items:center;">
            <span>Master Sheet Size (in)</span>
            <button type="button" class="btn btn-ghost btn-sm" style="padding:1px 6px; font-size:10px;" onclick="App.swapDims('sheet-w','sheet-h')">⇄ Swap</button>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:6px;">
            <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px; font-size:10px;" onclick="App.setSheetDims(8.27, 11.69)">A4</button>
            <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px; font-size:10px;" onclick="App.setSheetDims(11.69, 16.54)">A3</button>
            <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px; font-size:10px;" onclick="App.setSheetDims(12, 18)">12×18"</button>
            <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px; font-size:10px;" onclick="App.setSheetDims(18, 12)">18×12"</button>
            <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px; font-size:10px;" onclick="App.setSheetDims(13, 19)">13×19"</button>
            <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px; font-size:10px;" onclick="App.setSheetDims(19, 13)">19×13"</button>
          </div>
          <div class="form-row">
            <div class="input-wrap"><input type="number" class="input" id="sheet-w" value="12" min="2" max="48" step="0.01"><span class="input-unit">W"</span></div>
            <div class="input-wrap"><input type="number" class="input" id="sheet-h" value="18" min="2" max="60" step="0.01"><span class="input-unit">H"</span></div>
          </div>
        </div>
        <div class="form-group">
          <div class="form-label">Bleed per Page</div>
          <div class="input-wrap"><input type="number" class="input" id="bleed" value="0.125" min="0" max="0.5" step="0.0625"><span class="input-unit">inches</span></div>
        </div>
        <div class="toggle-row" style="margin-top:8px;">
          <span>Auto-Fit Page if Larger Than Sheet</span>
          <label class="toggle"><input type="checkbox" id="auto-fit-cell" onchange="App.onSettingsChange()"><span class="toggle-slider"></span></label>
        </div>
      </div>
      <div class="card">
        <div class="card-title">Print Options</div>
        <div class="form-group">
          <div class="form-label">Binding Edge</div>
          <select class="select" id="binding-edge">
            <option value="left" selected>Left (Standard / LTR)</option>
            <option value="right">Right (Japanese / RTL)</option>
            <option value="top">Top (Calendar style)</option>
          </select>
        </div>
        <div class="form-group">
          <div class="form-label">Duplex Flip Axis</div>
          <select class="select" id="flip-axis" disabled title="Long Edge locked per spec">
            <option value="long" selected>Long Edge — Portrait Flip ★ (Locked)</option>
            <option value="short">Short Edge — Landscape Flip</option>
          </select>
        </div>
        <div class="toggles">
          <div class="toggle-row"><span>Show bleed area</span><label class="toggle"><input type="checkbox" id="show-bleed" checked><span class="toggle-slider"></span></label></div>
          <div class="toggle-row"><span>Show crop marks</span><label class="toggle"><input type="checkbox" id="show-marks" checked><span class="toggle-slider"></span></label></div>
          <div class="toggle-row"><span>Show punch / staple guides</span><label class="toggle"><input type="checkbox" id="show-punch" checked><span class="toggle-slider"></span></label></div>
          <div class="toggle-row"><span>Show page numbers (proof only)</span><label class="toggle"><input type="checkbox" id="show-nums" checked><span class="toggle-slider"></span></label></div>
          <div class="toggle-row"><span>Show empty slot placeholders</span><label class="toggle"><input type="checkbox" id="show-empty"><span class="toggle-slider"></span></label></div>
        </div>
      </div>
      <div class="card" id="grid-info-card">
        <div class="card-title">Calculated Grid</div>
        <div id="grid-stats"></div>
      </div>
      <button class="btn btn-primary btn-full" onclick="App.goToStep(3)">Preview Imposition →</button>
    </div>

    <div id="panel-3" class="step-panel" style="display:none;">
      <div class="card">
        <div class="card-title">Sheet Navigation</div>
        <div class="nav-wrap">
          <div style="display:flex;align-items:center;gap:8px;justify-content:center;">
            <button class="btn-nav" id="btn-prev" onclick="App.prevSide()" title="Previous">‹</button>
            <div style="text-align:center;">
              <div id="side-chip" class="side-chip front">FRONT</div>
              <div id="nav-label" style="font-size:11px;color:var(--text-muted);margin-top:4px;">Sheet 1 of 1</div>
            </div>
            <button class="btn-nav" id="btn-next" onclick="App.nextSide()" title="Next">›</button>
          </div>
          <button class="btn btn-secondary btn-full" onclick="App.toggleSide()" id="flip-btn" style="margin-top:10px;font-size:12px;">↩ Flip to Back Side</button>
        </div>
      </div>
      <div class="card" id="sheet-detail-card">
        <div class="card-title">Sheet Details</div>
        <div id="sheet-details" class="detail-grid"></div>
      </div>
      <button class="btn btn-primary btn-full" onclick="App.goToStep(4)">Proceed to Export →</button>
    </div>

    <div id="panel-4" class="step-panel" style="display:none;">
      <div class="card">
        <div class="card-title">Export Settings</div>
        <div class="form-group">
          <div class="form-label">Output Resolution</div>
          <select class="select" id="export-dpi">
            <option value="150">150 DPI — Draft / Quick Preview</option>
            <option value="200">200 DPI — Good Quality</option>
            <option value="300" selected>300 DPI — Print Quality ★</option>
            <option value="600">600 DPI — High-End Commercial Press</option>
          </select>
        </div>
        <div class="form-group">
          <div class="form-label">PDF Page Order</div>
          <select class="select" id="page-order">
            <option value="fronts_backs" selected>Duplex: All Fronts → All Backs (Recommended)</option>
            <option value="interleaved">Duplex: Interleaved (Front₁, Back₁, Front₂…)</option>
            <option value="smart_omit">Smart Duplex: Exclude Empty Back Sheets</option>
            <option value="fronts_only">Single-Sided: Front Sheets Only</option>
          </select>
        </div>
        <div class="form-group">
          <div class="form-label">Output Filename</div>
          <div class="input-wrap"><input type="text" class="input" id="export-filename" value="imposition_print" style="font-family:var(--font);"></div>
        </div>
        <div class="toggles">
          <div class="toggle-row"><span>CMYK OutputIntent (SWOP v2)</span><label class="toggle"><input type="checkbox" id="cmyk-intent" checked><span class="toggle-slider"></span></label></div>
          <div class="toggle-row"><span>Vector crop marks in PDF</span><label class="toggle"><input type="checkbox" id="vector-marks" checked><span class="toggle-slider"></span></label></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title">Export Summary</div>
        <div id="export-summary" class="detail-grid"></div>
      </div>
      <button class="btn btn-export btn-full" onclick="App.exportPDF()" id="export-btn">🖨 Generate Print-Ready PDF</button>
    </div>
  </aside>

  <main class="main-content">
    <div class="preview-toolbar">
      <div id="toolbar-title" class="toolbar-title">Upload files to begin</div>
      <div style="display:flex;align-items:center;gap:8px;">
        <div id="preview-chips" class="preview-chips"></div>
        <button class="btn btn-mag btn-sm" onclick="App.openMagazine()" id="btn-magazine" disabled title="Virtual book preview in reading order">📖 Magazine Preview</button>
        <button class="btn btn-secondary btn-sm" onclick="App.goToStep(Math.max(1, App.currentStep - 1))" id="btn-back-nav">← Back</button>
        <button class="btn btn-primary btn-sm" onclick="App.goToStep(Math.min(4, App.currentStep + 1))" id="btn-next-nav" disabled>Next →</button>
      </div>
    </div>
    <div class="canvas-wrap" id="canvas-wrap">
      <div id="preview-placeholder" class="preview-placeholder">
        <div class="placeholder-icon">🖨</div>
        <div class="placeholder-title">No Pages Loaded</div>
        <div class="placeholder-sub">Upload a PNG sequence or multi-page PDF.<br>Your imposed sheet preview will appear here.</div>
      </div>
      <canvas id="preview-canvas" style="display:none;"></canvas>
    </div>
    <div class="stats-bar">
      <div class="stat"><div class="stat-label">Pages</div><div class="stat-value" id="stat-pages">—</div></div>
      <div class="stat"><div class="stat-label">Grid</div><div class="stat-value" id="stat-grid">—</div></div>
      <div class="stat"><div class="stat-label">Per Sheet</div><div class="stat-value" id="stat-pps">—</div></div>
      <div class="stat"><div class="stat-label">Sheets</div><div class="stat-value" id="stat-sheets">—</div></div>
      <div class="stat"><div class="stat-label">PDF Pages</div><div class="stat-value" id="stat-pdf-pages">—</div></div>
      <div class="stat" style="margin-left:auto;"><div class="stat-label">Viewing</div><div class="stat-value" id="stat-viewing">—</div></div>
    </div>
  </main>
</div>

<div class="progress-overlay" id="progress-overlay" style="display:none;">
  <div class="progress-box">
    <div class="progress-spinner"></div>
    <div class="progress-text" id="progress-text">Processing…</div>
    <div class="progress-sub" id="progress-sub">Please wait</div>
    <div class="progress-bar-wrap"><div class="progress-bar-fill" id="progress-bar" style="width:0%"></div></div>
  </div>
</div>

<div class="mag-overlay" id="mag-overlay" style="display:none;" onclick="App._magOverlayClick(event)">
  <button class="mag-close" id="mag-close" onclick="App.closeMagazine()" title="Close (Esc)">✕</button>
  <div class="mag-topbar"><div class="mag-topbar-title">📖 Magazine Preview</div><div class="mag-topbar-sub" id="mag-page-label">Page — of —</div></div>
  <div class="mag-stage">
    <button class="mag-nav-btn mag-nav-prev" id="mag-prev" onclick="App.magPrevSpread()">&#8249;</button>
    <div class="mag-book" id="mag-book">
      <div class="mag-flip-card" id="mag-flip-card">
        <div class="mag-flip-front"><canvas class="mag-flip-canvas" id="mag-flip-canvas-front"></canvas></div>
        <div class="mag-flip-back"><canvas class="mag-flip-canvas" id="mag-flip-canvas-back"></canvas></div>
      </div>
      <div class="mag-page mag-page-left" id="mag-page-left"><div class="mag-page-inner"><canvas class="mag-page-canvas" id="mag-canvas-left"></canvas><div class="mag-page-num" id="mag-num-left"></div><div class="mag-page-shadow-left"></div></div></div>
      <div class="mag-spine"></div>
      <div class="mag-page mag-page-right" id="mag-page-right"><div class="mag-page-inner"><canvas class="mag-page-canvas" id="mag-canvas-right"></canvas><div class="mag-page-num" id="mag-num-right"></div><div class="mag-page-shadow-right"></div></div></div>
    </div>
    <button class="mag-nav-btn mag-nav-next" id="mag-next" onclick="App.magNextSpread()">&#8250;</button>
  </div>
  <div class="mag-filmstrip-wrap"><div class="mag-filmstrip" id="mag-filmstrip"></div></div>
</div>

<div class="pm-modal-overlay" id="export-result-modal" style="display:none;" onclick="App.closeExportModal(event)">
  <div class="pm-export-modal-box">
    <button class="pm-modal-close" onclick="App.closeExportModal()">&#10005;</button>
    <div class="pm-export-modal-header">
      <div class="pm-export-icon" id="pm-export-modal-icon">&#128196;</div>
      <div>
        <div class="pm-modal-title" id="pm-export-modal-title" style="margin-bottom:2px;">PDF Ready for Printing!</div>
        <div class="pm-export-modal-sub" id="pm-export-modal-sub">Your print-ready imposition PDF has been generated</div>
      </div>
    </div>
    <div class="pm-export-modal-content" id="pm-export-modal-content"></div>
  </div>
</div>`;

'use strict';
/* ============================================================
   PageMaker by AK — Pre-Press Imposition Engine
   app.js — Core Engine
   ============================================================

   Modules:
     1. Constants & Polyfills
     2. App State
     3. File Ingestion (PNG / PDF)
     4. Grid Calculator
     5. Cut-&-Stack Imposition (Duplex Mirroring)
     6. Canvas Preview Renderer
     7. PDF Export (pdf-lib)
     8. UI Controller
     9. Initialization
    10. Virtual Magazine Viewer
   ============================================================ */

/* ── 1. CONSTANTS & POLYFILLS ───────────────────────────────── */
const IN_TO_PT   = 72;          // PDF points per inch
const MARK_LEN   = 5  / 25.4;  // Crop mark length: 5 mm → inches
const MARK_GAP   = 2  / 25.4;  // Crop mark gap:   2 mm → inches
const PUNCH_R    = 0.09;        // Punch guide radius in inches
const RENDER_DPR = 2;           // Preview canvas device-pixel ratio

// Canvas roundRect polyfill (for older browsers)
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    this.beginPath();
    this.moveTo(x + r, y);
    this.arcTo(x + w, y,     x + w, y + h, r);
    this.arcTo(x + w, y + h, x,     y + h, r);
    this.arcTo(x,     y + h, x,     y,     r);
    this.arcTo(x,     y,     x + w, y,     r);
    this.closePath();
    return this;
  };
}

/* ── 2. APP STATE ───────────────────────────────────────────── */
const App = {
  /* Loaded user pages: [{canvas, name}] */
  pages: [],

  /* Layout settings */
  settings: {
    pageW:       4,
    pageH:       6,
    sheetW:      12,
    sheetH:      18,
    bleed:       0.125,
    bindingEdge: 'left',
    flipAxis:    'long',
    showBleed:   true,
    showMarks:   true,
    showPunch:   true,
    showNums:    true,
  },

  /* Computed layout */
  grid:   null,  // {cols, rows, pps, cellW, cellH, offsetX, offsetY}
  sheets: [],    // [{sheetNum, front:[slot…], back:[slot…]}]

  /* Navigation state */
  currentSheetIdx: 0,
  currentSide:     'front',
  currentStep:     1,

  /* Resolves when PDF.js worker is ready to use */
  _workerReady: null,
  _workerResolve: null,

  /* ── 3. FILE INGESTION ─────────────────────────────────────── */

  onDragOver(e) {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
    }
  },
  onDragLeave(e) { e.currentTarget.classList.remove('drag-over'); },
  onDrop(e) {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      e.currentTarget.classList.remove('drag-over');
      this.handleFiles([...e.dataTransfer.files]);
    }
  },
  onFileInput(e) {
    this.handleFiles([...e.target.files]);
    e.target.value = '';
  },

  async handleFiles(files) {
    if (!files.length) return;

    const pdfs = files.filter(f => f.type==='application/pdf' || /\.pdf$/i.test(f.name));
    const imgs = files.filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(f.name));

    this.showProgress('Uploading & reading files…', 4, `${files.length} file(s) selected`);
    await new Promise(r => setTimeout(r, 20));
    let newPages = [];

    try {
      if (pdfs.length > 0) {
        newPages = await this.loadPDF(pdfs[0]);
      } else if (imgs.length > 0) {
        const sorted = this.naturalSort([...imgs]);
        for (let i=0; i<sorted.length; i++) {
          this.updateProgress(`Loading "${sorted[i].name}"…`, (i/sorted.length)*80);
          const canvas = await this.loadImageFile(sorted[i]);
          const edges = this._analyzeEdgeColors(canvas);
          newPages.push({ canvas, name: sorted[i].name, edges });
        }
      }

      this.pages = [...this.pages, ...newPages];

      this.updateProgress('Computing layout…', 90);
      this.computeGrid();
      this.computeSheets();
      this.renderPageThumbs();
      this.updateStats();
      this.updateGridInfo();
      this.updateExportSummary();
      this.renderPreview();
      this.markStepDone(1);
      this.updateNavButtons();

      this.hideProgress();
    } catch (err) {
      this.hideProgress();
      console.error('File load error:', err);
      alert('Error loading files:\n' + err.message);
    }
  },

  removePage(userIndex) {
    const pageToRemove = this.pages[userIndex];
    if (pageToRemove) {
      this.pages = this.pages.filter(p => p !== pageToRemove);
      this.computeGrid();
      this.computeSheets();
      this.renderPageThumbs();
      this.updateStats();
      this.updateGridInfo();
      this.updateExportSummary();
      this.renderPreview();
    }
  },

  reorderPage(fromIdx, toIdx) {
    const [moved] = this.pages.splice(fromIdx, 1);
    this.pages.splice(toIdx, 0, moved);
    
    this.computeGrid();
    this.computeSheets();
    this.renderPageThumbs();
    this.updateStats();
    this.updateGridInfo();
    this.updateExportSummary();
    this.renderPreview();
  },

  setAsFrontCover(idx) {
    if (idx <= 0 || idx >= this.pages.length) return;
    const [page] = this.pages.splice(idx, 1);
    this.pages.unshift(page);
    this.computeGrid();
    this.computeSheets();
    this.renderPageThumbs();
    this.updateStats();
    this.updateGridInfo();
    this.updateExportSummary();
    this.renderPreview();
  },

  setAsBackCover(idx) {
    if (idx < 0 || idx >= this.pages.length - 1) return;
    const [page] = this.pages.splice(idx, 1);
    this.pages.push(page);
    this.computeGrid();
    this.computeSheets();
    this.renderPageThumbs();
    this.updateStats();
    this.updateGridInfo();
    this.updateExportSummary();
    this.renderPreview();
  },

  addBlankPage() {
    const cv = document.createElement('canvas');
    cv.width = this.settings.pageW * 300 || 1200;
    cv.height = this.settings.pageH * 300 || 1800;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);

    const edges = { t: '#ffffff', b: '#ffffff', l: '#ffffff', r: '#ffffff' };
    this.pages.push({ canvas: cv, name: 'Blank Page', isBlank: true, edges });
    
    this.computeGrid();
    this.computeSheets();
    this.renderPageThumbs();
    this.updateStats();
    this.updateGridInfo();
    this.updateExportSummary();
    this.renderPreview();
    this.markStepDone(1);
    this.updateNavButtons();
  },

  loadImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const cv = document.createElement('canvas');
          cv.width  = img.naturalWidth;
          cv.height = img.naturalHeight;
          cv.getContext('2d').drawImage(img, 0, 0);
          resolve(cv);
        };
        img.onerror = () => reject(new Error('Cannot load image: ' + file.name));
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  async loadPDF(file) {
    if (typeof pdfjsLib === 'undefined')
      throw new Error('PDF.js library not loaded. Please check your internet connection and refresh the page.');

    // Wait for the worker blob URL to be ready (with 2.5s cap so it never hangs)
    if (this._workerReady) {
      await Promise.race([this._workerReady, new Promise(r => setTimeout(r, 2500))]);
    }
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    this.updateProgress(`Reading "${file.name}"…`, 10, `${(file.size / (1024 * 1024)).toFixed(2)} MB`);
    const buf = await file.arrayBuffer();
    this.updateProgress('Parsing PDF document…', 18, file.name);

    // Guard against the worker hanging indefinitely (common on file:// pages)
    const TIMEOUT_MS = 20000;
    let loadingTask;
    try {
      loadingTask = pdfjsLib.getDocument({ data: buf, verbosity: 0 });
    } catch (e) {
      throw new Error('Could not initialise PDF reader: ' + e.message);
    }

    let pdf;
    try {
      pdf = await Promise.race([
        loadingTask.promise,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error(
            'PDF loading timed out. The PDF.js worker may not have loaded correctly. ' +
            'Try refreshing the page while connected to the internet.'
          )), TIMEOUT_MS)
        ),
      ]);
    } catch (e) {
      throw new Error('Failed to open PDF: ' + e.message);
    }

    const pages = [];

    for (let i=1; i<=pdf.numPages; i++) {
      this.updateProgress(
        `Rendering PDF page ${i} of ${pdf.numPages}…`,
        20 + Math.round((i / pdf.numPages) * 65),
        `${file.name} • ${Math.round((i / pdf.numPages) * 100)}%`
      );
      const pdfPage = await pdf.getPage(i);
      // ~200 DPI for initial raster (fast & sharp enough for preview + embedding)
      const scale    = 200 / 72;
      const viewport = pdfPage.getViewport({ scale });
      const cv = document.createElement('canvas');
      cv.width  = Math.round(viewport.width);
      cv.height = Math.round(viewport.height);
      await pdfPage.render({ canvasContext: cv.getContext('2d'), viewport }).promise;
      const edges = this._analyzeEdgeColors(cv);
      pages.push({ canvas: cv, name: `page_${String(i).padStart(3,'0')}`, edges });
    }
    return pages;
  },

  _analyzeEdgeColors(canvas) {
    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const w = canvas.width;
      const h = canvas.height;
      if (w < 10 || h < 10) return { t: '#ffffff', b: '#ffffff', l: '#ffffff', r: '#ffffff' };
      
      const thick = Math.min(4, Math.floor(w * 0.01));
      const inset = 1;
      
      const getAvg = (x, y, sw, sh) => {
        if (sw <= 0 || sh <= 0) return '#ffffff';
        const imgData = ctx.getImageData(x, y, sw, sh).data;
        let r=0, g=0, b=0, c=0;
        for(let i=0; i<imgData.length; i+=4) {
          r += imgData[i]; g += imgData[i+1]; b += imgData[i+2]; c++;
        }
        if(c===0) return '#ffffff';
        return `rgb(${Math.round(r/c)},${Math.round(g/c)},${Math.round(b/c)})`;
      };
      
      return {
        t: getAvg(inset, inset, w - inset*2, thick),
        b: getAvg(inset, h - inset - thick, w - inset*2, thick),
        l: getAvg(inset, inset, thick, h - inset*2),
        r: getAvg(w - inset - thick, inset, thick, h - inset*2)
      };
    } catch (e) {
      return { t: '#ffffff', b: '#ffffff', l: '#ffffff', r: '#ffffff' };
    }
  },

  _blendColors(c1, c2) {
    const parse = c => {
      if (c === '#ffffff' || c === '#fff') return [255,255,255];
      const m = c.match(/\d+/g);
      return m ? [parseInt(m[0]), parseInt(m[1]), parseInt(m[2])] : [255,255,255];
    };
    const p1 = parse(c1), p2 = parse(c2);
    return `rgb(${Math.round((p1[0]+p2[0])/2)}, ${Math.round((p1[1]+p2[1])/2)}, ${Math.round((p1[2]+p2[2])/2)})`;
  },

  naturalSort(arr) {
    return arr.sort((a,b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );
  },

  clearPages() {
    this.pages = [];
    this.sheets = [];
    this.currentSheetIdx = 0;
    this.currentSide = 'front';
    this.renderPageThumbs();
    this.updateStats();
    this._hideCanvas();
    document.getElementById('btn-to-step2').disabled = true;
    this.updateNavButtons();
  },

  /* ── 5. GRID CALCULATOR ─────────────────────────────────────── */

  /**
   * Compute the dynamic grid that fits the maximum number of pages
   * on the master sheet with bleed zones, centered.
   */
  computeGrid() {
    let { pageW, pageH, sheetW, sheetH, bleed } = this.settings;
    let cellW = pageW + bleed * 2;
    let cellH = pageH + bleed * 2;

    const autoFit = document.getElementById('auto-fit-cell')?.checked;
    if (autoFit && (cellW > sheetW || cellH > sheetH)) {
      const scale = Math.min(sheetW / cellW, sheetH / cellH);
      cellW *= scale;
      cellH *= scale;
    }

    const cols    = Math.max(1, Math.floor((sheetW + 0.001) / cellW));
    const rows    = Math.max(1, Math.floor((sheetH + 0.001) / cellH));
    const pps     = cols * rows;
    const offsetX = (sheetW - cols * cellW) / 2;  // centering margin X
    const offsetY = (sheetH - rows * cellH) / 2;  // centering margin Y
    this.grid = { cols, rows, pps, cellW, cellH, offsetX, offsetY };
    return this.grid;
  },

  /* ── 5. CUT-&-STACK IMPOSITION (DUPLEX MIRRORING) ───────────── */

  /**
   * Build sheets array.
   * Front side: pages flow L→R, T→B in sequence.
   * Back side (long-edge flip / horizontal flip): reversed
   */
  computeSheets() {
    if (!this.grid) this.computeGrid();
    const { cols, rows, pps } = this.grid;
    
    const impMode = document.getElementById('imposition-mode')?.value || 'standard';
    this.sheets = [];

    // --- SADDLE STITCH LOGIC ---
    if (impMode === 'saddle' && cols % 2 === 0) {
      const U = this.pages.length;
      let n = Math.max(4, Math.ceil(U / 4) * 4);
      const numPad = n - U;
      const padPages = Array(numPad).fill(null);

      let bookletPages = [];
      if (U === 0) {
        bookletPages = [...padPages];
      } else if (U === 1) {
        bookletPages = [this.pages[0], ...padPages];
      } else {
        // U >= 2
        // Page 1: this.pages[0] (Front Cover)
        // Pages 2..U-1: this.pages[1..U-2] (Inner body pages)
        // ...padPages (Blank padding inserted before the outside back cover)
        // Page N: this.pages[U-1] (Outside Back Cover)
        const frontCover = this.pages[0];
        const backCover = this.pages[U - 1];
        const innerUserPages = this.pages.slice(1, U - 1);
        
        bookletPages = [
          frontCover,
          ...innerUserPages,
          ...padPages,
          backCover
        ];
      }

      // Each signature index k yields 1 front pair (2 pgs) and 1 back pair (2 pgs) = 4 pages per k
      const numPairs = n / 4;
      const frontPairs = [];
      const backPairs = [];
      
      for (let k = 0; k < numPairs; k++) {
        // Front pair: [N - 2k, 2k + 1] (1-indexed, so 0-indexed is N - 2k - 1, 2k)
        frontPairs.push([ bookletPages[n - 2*k - 1] || null, bookletPages[2*k] || null ]);
        // Back pair: [N - 2k - 1, 2k + 2] (1-indexed, so 0-indexed is N - 2k - 2, 2k + 1)
        backPairs.push([ bookletPages[n - 2*k - 2] || null, bookletPages[2*k + 1] || null ]);
      }
      
      const pairsPerRow = cols / 2;
      const pairsPerSheetFront = rows * pairsPerRow;
      
      for (let i = 0; i < numPairs; i += pairsPerSheetFront) {
        const sheetFront = [];
        const sheetBack = [];
        
        for (let r = 0; r < rows; r++) {
          const rowFrontPairs = [];
          const rowBackPairs = [];
          
          for (let c = 0; c < pairsPerRow; c++) {
             const pairIndex = i + r * pairsPerRow + c;
             const fPair = (pairIndex < numPairs) ? frontPairs[pairIndex] : [null, null];
             const bPair = (pairIndex < numPairs) ? backPairs[pairIndex] : [null, null];
             rowFrontPairs.push(fPair);
             rowBackPairs.push(bPair);
          }
          
          // Front side: pairs in reverse order (Pair 0 on the far right of front sheet), [outerPage, innerPage]
          rowFrontPairs.reverse();
          rowFrontPairs.forEach(pair => {
            sheetFront.push(pair[0]);
            sheetFront.push(pair[1]);
          });
          
          // Back side (Duplex Horizontal Flip):
          // Pairs in forward order (Pair 0 on the far left of back side, backing Pair 0 on the front)
          // Each pair is [innerPage, outerPage] so innerPage (e.g. Page 2) backs Page 1, and outerPage backs Back Cover!
          rowBackPairs.forEach(pair => {
            sheetBack.push(pair[1]);
            sheetBack.push(pair[0]);
          });
        }
        
        this.sheets.push({
          sheetNum: this.sheets.length + 1,
          front: sheetFront,
          back: sheetBack,
        });
      }
      
    } else {
      // --- STANDARD N-UP LOGIC ---
      const n = this.pages.length;
      for (let i = 0; i < n; i += pps * 2) {
        let sheetFront = [];
        let sheetBack = [];

        for (let j = 0; j < pps; j++) {
          sheetFront.push(this.pages[i + j] || null);
        }
        for (let j = 0; j < pps; j++) {
          sheetBack.push(this.pages[i + pps + j] || null);
        }

        // Reverse back rows horizontally
        let reversedBack = [];
        for (let r = 0; r < rows; r++) {
          const rowStart = r * cols;
          const rowSlice = sheetBack.slice(rowStart, rowStart + cols);
          rowSlice.reverse();
          reversedBack.push(...rowSlice);
        }

        this.sheets.push({
          sheetNum: this.sheets.length + 1,
          front: sheetFront,
          back: reversedBack,
        });
      }
    }

    this.currentSheetIdx = Math.min(
      this.currentSheetIdx,
      Math.max(0, this.sheets.length - 1)
    );
  },

  /* ── 7. CANVAS PREVIEW RENDERER ─────────────────────────────── */

  renderPreview() {
    if (!this.sheets.length) { this._hideCanvas(); return; }

    const canvas      = document.getElementById('preview-canvas');
    const placeholder = document.getElementById('preview-placeholder');
    canvas.style.display      = 'block';
    placeholder.style.display = 'none';

    // Read UI toggles into settings
    const s = this.settings;
    s.showBleed = document.getElementById('show-bleed')?.checked ?? true;
    s.showMarks = document.getElementById('show-marks')?.checked ?? true;
    s.showPunch = document.getElementById('show-punch')?.checked ?? true;
    s.showNums  = document.getElementById('show-nums')?.checked  ?? true;
    s.showEmpty = document.getElementById('show-empty')?.checked ?? false;

    // Fit canvas to available space
    const wrap  = document.getElementById('canvas-wrap');
    const avW   = (wrap?.clientWidth  || 800) - 48;
    const avH   = (wrap?.clientHeight || 600) - 48;
    const ratio = s.sheetW / s.sheetH;
    let dispW, dispH;
    if (avW / avH > ratio) {
      dispH = Math.min(avH, 1080); dispW = dispH * ratio;
    } else {
      dispW = Math.min(avW, 1440); dispH = dispW / ratio;
    }
    dispW = Math.round(dispW);
    dispH = Math.round(dispH);

    canvas.width  = dispW * RENDER_DPR;
    canvas.height = dispH * RENDER_DPR;
    canvas.style.width  = dispW + 'px';
    canvas.style.height = dispH + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(RENDER_DPR, RENDER_DPR);

    const pxPerIn = dispW / s.sheetW;
    const sheet   = this.sheets[this.currentSheetIdx];
    const slots   = this.currentSide === 'front' ? sheet.front : sheet.back;

    this._renderSheet(ctx, slots, this.currentSide, pxPerIn, dispW, dispH, false);
    this._updatePreviewUI(sheet);
    this.updateStats();
  },

  /**
   * Core sheet renderer — used for both preview and PDF export rasterization.
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array} slots  - Array of page objects or null (empty)
   * @param {string} side  - 'front' | 'back'
   * @param {number} pxPerIn
   * @param {number} W     - canvas display width
   * @param {number} H     - canvas display height
   * @param {boolean} isExport - true when rasterizing for print/PDF export
   */
  _renderSheet(ctx, slots, side, pxPerIn, W, H, isExport = false) {
    const s = this.settings;
    const g = this.grid;

    // ── Paper background ──
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // ── Sheet edge indicator (interactive preview only) ──
    if (!isExport) {
      ctx.strokeStyle = 'rgba(0,0,0,0.10)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, W-1, H-1);
    }

    // ── Page cells ──
    slots.forEach((pageRef, i) => {
      const col   = i % g.cols;
      const row   = Math.floor(i / g.cols);
      const cellX = (g.offsetX + col * g.cellW) * pxPerIn;
      const cellY = (g.offsetY + row * g.cellH) * pxPerIn;
      const blPx  = s.bleed * pxPerIn;
      const pgX   = cellX + blPx;
      const pgY   = cellY + blPx;
      const pgW   = s.pageW * pxPerIn;
      const pgH   = s.pageH * pxPerIn;

      // Bleed zone tint (interactive preview only)
      if (!isExport && s.showBleed && s.bleed > 0) {
        ctx.fillStyle = 'rgba(255,220,180,0.20)';
        ctx.fillRect(cellX, cellY, g.cellW*pxPerIn, g.cellH*pxPerIn);
      }

      // Page content
      if (pageRef && pageRef.canvas) {
        if (s.bleed > 0 && pageRef.edges) {
          const e = pageRef.edges;
          ctx.fillStyle = e.t; ctx.fillRect(pgX, cellY, pgW, blPx);
          ctx.fillStyle = e.b; ctx.fillRect(pgX, pgY + pgH, pgW, blPx);
          ctx.fillStyle = e.l; ctx.fillRect(cellX, pgY, blPx, pgH);
          ctx.fillStyle = e.r; ctx.fillRect(pgX + pgW, pgY, blPx, pgH);
          
          ctx.fillStyle = this._blendColors(e.t, e.l); ctx.fillRect(cellX, cellY, blPx, blPx);
          ctx.fillStyle = this._blendColors(e.t, e.r); ctx.fillRect(pgX + pgW, cellY, blPx, blPx);
          ctx.fillStyle = this._blendColors(e.b, e.l); ctx.fillRect(cellX, pgY + pgH, blPx, blPx);
          ctx.fillStyle = this._blendColors(e.b, e.r); ctx.fillRect(pgX + pgW, pgY + pgH, blPx, blPx);
        }

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.beginPath();
        ctx.rect(pgX, pgY, pgW, pgH);
        ctx.clip();
        ctx.drawImage(pageRef.canvas, pgX, pgY, pgW, pgH);
        ctx.restore();
      } else {
        // Empty slot
        if (!isExport && s.showEmpty) {
          ctx.fillStyle   = '#f4f4f7';
          ctx.fillRect(pgX, pgY, pgW, pgH);
          ctx.strokeStyle = '#ddd';
          ctx.lineWidth   = 0.75;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(pgX + 0.5, pgY + 0.5, pgW - 1, pgH - 1);
          ctx.setLineDash([]);

          // X cross
          ctx.strokeStyle = '#d0d0d8';
          ctx.lineWidth   = 0.5;
          ctx.beginPath();
          ctx.moveTo(pgX, pgY);           ctx.lineTo(pgX+pgW, pgY+pgH);
          ctx.moveTo(pgX+pgW, pgY);       ctx.lineTo(pgX, pgY+pgH);
          ctx.stroke();

          ctx.fillStyle    = '#b8b8c0';
          ctx.font         = `500 ${Math.max(8, pgW*0.08)}px Inter, sans-serif`;
          ctx.textAlign    = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('EMPTY', pgX+pgW/2, pgY+pgH/2);
        } else {
          // Clean unprinted paper (no grey fill, no text, no cross)
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cellX, cellY, g.cellW * pxPerIn, g.cellH * pxPerIn);
        }
      }

      // Page number (interactive preview only, never burned onto print export)
      if (!isExport && s.showNums && pageRef) {
        const pIdx = this.pages.indexOf(pageRef);
        if (pIdx >= 0) {
          ctx.fillStyle    = 'rgba(0,0,0,0.28)';
          ctx.font         = `700 ${Math.max(7, pgW*0.055)}px Inter, sans-serif`;
          ctx.textAlign    = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`${pIdx+1}`, pgX+4, pgY+4);
        }
      }

      // Crop marks
      if (s.showMarks && (pageRef || !isExport)) {
        this._drawCropMarks(ctx, pgX, pgY, pgW, pgH,
          MARK_LEN * pxPerIn, MARK_GAP * pxPerIn);
      }
    });

    // Punch / Staple guide
    if (s.showPunch) {
      this._drawPunchGuide(ctx, side, W, H, pxPerIn);
    }

    // Sheet footer label (preview only)
    if (!isExport) {
      this._drawSheetLabel(ctx, W, H);
    }
  },

  /** Draw 4-corner crop marks (8 lines total) */
  _drawCropMarks(ctx, px, py, pw, ph, markLen, markGap) {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth   = 0.7;
    ctx.setLineDash([]);

    [
      { cx: px,     cy: py,     dx: -1, dy: -1 },   // Top-left
      { cx: px+pw,  cy: py,     dx:  1, dy: -1 },   // Top-right
      { cx: px,     cy: py+ph,  dx: -1, dy:  1 },   // Bottom-left
      { cx: px+pw,  cy: py+ph,  dx:  1, dy:  1 },   // Bottom-right
    ].forEach(({ cx, cy, dx, dy }) => {
      // Horizontal arm
      ctx.beginPath();
      ctx.moveTo(cx + dx * markGap,              cy);
      ctx.lineTo(cx + dx * (markGap + markLen),  cy);
      ctx.stroke();
      // Vertical arm
      ctx.beginPath();
      ctx.moveTo(cx,  cy + dy * markGap);
      ctx.lineTo(cx,  cy + dy * (markGap + markLen));
      ctx.stroke();
    });

    ctx.restore();
  },

  _drawPunchGuide(ctx, side, W, H, pxPerIn) {
    const impMode = document.getElementById('imposition-mode')?.value || 'standard';
    const cols = this.grid?.cols || 1;

    if (impMode === 'saddle' && cols % 2 === 0) {
      // Draw fold/staple line down the center of EVERY pair
      const pairsPerRow = cols / 2;
      const cellW_px = this.grid.cellW * pxPerIn;
      const startX = this.grid.offsetX * pxPerIn;
      
      for (let i = 0; i < pairsPerRow; i++) {
        // The staple line is in the middle of the pair (between left and right pages)
        const lineX = startX + (i * 2 + 1) * cellW_px;

        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.setLineDash([15, 15]);
        ctx.beginPath();
        ctx.moveTo(lineX, 0);
        ctx.lineTo(lineX, H);
        ctx.stroke();
        
        // Draw small staple markers
        ctx.setLineDash([]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#cc0000';
        
        // Top staple
        ctx.beginPath();
        ctx.moveTo(lineX, H * 0.25 - 20);
        ctx.lineTo(lineX, H * 0.25 + 20);
        ctx.stroke();
        
        // Bottom staple
        ctx.beginPath();
        ctx.moveTo(lineX, H * 0.75 - 20);
        ctx.lineTo(lineX, H * 0.75 + 20);
        ctx.stroke();

        ctx.restore();
      }
      return;
    }

    const r     = PUNCH_R * pxPerIn;
    const edge  = this.settings.bindingEdge;
    let cx;

    if (side === 'front') {
      cx = (edge === 'right') ? W - MARK_GAP*pxPerIn - r : MARK_GAP*pxPerIn + r;
    } else {
      cx = (edge === 'right') ? MARK_GAP*pxPerIn + r : W - MARK_GAP*pxPerIn - r;
    }
    const cy = H / 2;

    ctx.save();
    ctx.globalAlpha = 0.38;

    // Circle
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI*2);
    ctx.strokeStyle = '#cc0000';
    ctx.lineWidth   = 1;
    ctx.stroke();

    // Centre dot
    ctx.beginPath();
    ctx.arc(cx, cy, r*0.13, 0, Math.PI*2);
    ctx.fillStyle = '#cc0000';
    ctx.fill();

    // Crosshair arms
    const arm = r * 1.85;
    ctx.beginPath();
    ctx.moveTo(cx-arm, cy); ctx.lineTo(cx+arm, cy);
    ctx.moveTo(cx, cy-arm); ctx.lineTo(cx, cy+arm);
    ctx.strokeStyle = '#cc0000';
    ctx.lineWidth   = 0.75;
    ctx.stroke();

    // PUNCH label
    ctx.globalAlpha  = 0.55;
    ctx.fillStyle    = '#cc0000';
    ctx.font         = `600 ${Math.max(6, r*0.55)}px Inter, sans-serif`;
    ctx.textBaseline = 'middle';
    if (cx < W/2) {
      ctx.textAlign = 'left';
      ctx.fillText('PUNCH', cx+arm+4, cy);
    } else {
      ctx.textAlign = 'right';
      ctx.fillText('PUNCH', cx-arm-4, cy);
    }

    ctx.restore();
  },

  /** Small footer label on the sheet */
  _drawSheetLabel(ctx, W, H) {
    const sheet = this.sheets[this.currentSheetIdx];
    if (!sheet) return;
    const label = `PageMaker by AK  ·  Sheet ${sheet.sheetNum} / ${this.sheets.length}  ·  ${this.currentSide.toUpperCase()}  ·  ${this.settings.sheetW}"×${this.settings.sheetH}"`;
    ctx.save();
    ctx.fillStyle    = 'rgba(120,120,140,0.5)';
    ctx.font         = `400 9px Inter, sans-serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, W/2, H-4);
    ctx.restore();
  },

  /* ── 8. PDF EXPORT ──────────────────────────────────────────── */

  async exportPDF() {
    if (!this.sheets.length) { alert('No sheets to export. Upload pages first.'); return; }
    if (typeof PDFLib === 'undefined') {
      alert('pdf-lib not loaded. Please check your internet connection and refresh.');
      return;
    }

    const btn = document.getElementById('export-btn');
    btn.disabled = true;
    this.showProgress('Initialising PDF document…', 0);

    try {
      const { PDFDocument, rgb, PDFName, PDFString } = PDFLib;
      const pdfDoc = await PDFDocument.create();

      const dpi        = parseInt(document.getElementById('export-dpi')?.value  || '300');
      const order      = document.getElementById('page-order')?.value            || 'fronts_backs';
      const doVector   = document.getElementById('vector-marks')?.checked        ?? true;
      const doCMYK     = document.getElementById('cmyk-intent')?.checked         ?? true;
      const filename   = (document.getElementById('export-filename')?.value || 'imposition_print').trim() || 'imposition_print';

      const s = this.settings;
      const sheetWpt = s.sheetW * IN_TO_PT;
      const sheetHpt = s.sheetH * IN_TO_PT;

      // Build ordered list of (sheet, side) pairs
      const pdfPages = [];
      if (order === 'fronts_only') {
        this.sheets.forEach(sh => pdfPages.push({ sh, side:'front' }));
      } else if (order === 'smart_omit') {
        this.sheets.forEach(sh => {
          pdfPages.push({ sh, side:'front' });
          const hasBack = sh.back && sh.back.some(slot => slot !== null);
          if (hasBack) {
            pdfPages.push({ sh, side:'back' });
          }
        });
      } else if (order === 'interleaved') {
        this.sheets.forEach(sh => {
          pdfPages.push({ sh, side:'front' });
          pdfPages.push({ sh, side:'back'  });
        });
      } else {
        // fronts_backs (default duplex)
        this.sheets.forEach(sh => pdfPages.push({ sh, side:'front' }));
        this.sheets.forEach(sh => pdfPages.push({ sh, side:'back'  }));
      }

      // Temporarily store current view so we can restore after export
      const savedIdx  = this.currentSheetIdx;
      const savedSide = this.currentSide;

      for (let i=0; i<pdfPages.length; i++) {
        const { sh, side } = pdfPages[i];
        this.updateProgress(
          `Rendering sheet ${i+1} of ${pdfPages.length}…`,
          5 + (i/pdfPages.length)*85
        );

        this.currentSheetIdx = this.sheets.indexOf(sh);
        this.currentSide     = side;
        const slots = side === 'front' ? sh.front : sh.back;

        // Rasterize full sheet at export DPI (without vector marks/punch if doVector)
        const canvasW = Math.round(s.sheetW * dpi);
        const canvasH = Math.round(s.sheetH * dpi);
        const off     = document.createElement('canvas');
        off.width     = canvasW;
        off.height    = canvasH;
        const octx    = off.getContext('2d');

        // Temporarily disable vector elements so we rasterize only pages + bleed
        const savedMarks = s.showMarks;
        const savedPunch = s.showPunch;
        if (doVector) { s.showMarks = false; s.showPunch = false; }

        this._renderSheet(octx, slots, side, dpi, canvasW, canvasH, true);

        s.showMarks = savedMarks;
        s.showPunch = savedPunch;

        // Embed rasterized sheet into PDF page
        const jpgBytes = await this._canvasToJpeg(off, 0.93);
        const img      = await pdfDoc.embedJpg(jpgBytes);
        const pdfPage  = pdfDoc.addPage([sheetWpt, sheetHpt]);

        pdfPage.drawImage(img, { x:0, y:0, width: sheetWpt, height: sheetHpt });

        // Add vector crop marks on top
        if (doVector && savedMarks) {
          this._pdfCropMarks(pdfPage, slots, s, sheetHpt);
        }

        // Add vector punch/staple guide on top
        if (doVector && savedPunch) {
          this._pdfPunchGuide(pdfPage, side, s, sheetWpt, sheetHpt);
        }
      }

      // Restore navigation state and refresh preview
      this.currentSheetIdx = savedIdx;
      this.currentSide     = savedSide;
      this.renderPreview();

      // Add CMYK OutputIntent
      if (doCMYK) this._addOutputIntent(pdfDoc, PDFName, PDFString);

      this.updateProgress('Serialising PDF…', 95);
      const pdfBytes = await pdfDoc.save();
      this.hideProgress();

      const outName = filename.endsWith('.pdf') ? filename : filename + '.pdf';
      const blob    = new Blob([pdfBytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const sizeStr = (pdfBytes.byteLength / (1024 * 1024)).toFixed(2) + ' MB';

      // Show result modal immediately with preview & 1-click open/save buttons
      this._showExportResultModal({
        type: 'pdf',
        filename: outName,
        blobUrl,
        bytes: pdfBytes,
        sizeStr,
        details: `${this.sheets.length} Sheet(s) · ${pdfPages.length} PDF Pages · ${dpi} DPI · CMYK SWOP v2`,
      });

      // Also trigger file saving
      await this._saveFileUniversal({
        bytes: pdfBytes,
        filename: outName,
        mimeType: 'application/pdf',
        description: 'PDF Document (.pdf)'
      });

    } catch (err) {
      this.hideProgress();
      console.error('PDF Export error:', err);
      alert('Export failed:\n' + err.message);
    } finally {
      document.getElementById('export-btn').disabled = false;
    }
  },

  /**
   * Universal file saving helper
   * Uses File System Access API (showSaveFilePicker) when available,
   * with fallback to Blob URL + anchor download.
   */
  async _saveFileUniversal({ bytes, dataUrl, filename, mimeType, description }) {
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const ext = filename.includes('.') ? '.' + filename.split('.').pop() : '';
        const opts = {
          suggestedName: filename,
          types: [{
            description: description || 'Document',
            accept: { [mimeType]: [ext] }
          }]
        };
        const handle = await window.showSaveFilePicker(opts);
        const writable = await handle.createWritable();
        await writable.write(bytes);
        await writable.close();
        return { success: true, method: 'picker' };
      } catch (err) {
        if (err.name === 'AbortError') return { success: false, cancelled: true };
        console.warn('showSaveFilePicker not permitted, falling back:', err);
      }
    }

    try {
      const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mimeType });
      const url  = dataUrl || URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) document.body.removeChild(a);
      }, 2000);
      return { success: true, method: 'anchor', blobUrl: url };
    } catch (e) {
      console.warn('Anchor download failed:', e);
      return { success: false, error: e };
    }
  },

  /**
   * Open the Export result modal with direct action buttons
   */
  _showExportResultModal({ type, filename, blobUrl, dataUrl, bytes, sizeStr, details }) {
    const modal = document.getElementById('export-result-modal');
    const icon  = document.getElementById('pm-export-modal-icon');
    const title = document.getElementById('pm-export-modal-title');
    const sub   = document.getElementById('pm-export-modal-sub');
    const cont  = document.getElementById('pm-export-modal-content');
    if (!modal || !cont) return;

    if (window.StudioShell && window.StudioContracts) {
      const _sp = window.StudioContracts.createPayload({
        kind: 'pdf',
        filename,
        mimeType: 'application/pdf',
        pdfBytes: bytes
      });
      window.StudioShell.setSharedPayload(_sp);
    }
    this._lastExportData = { type, filename, blobUrl, dataUrl, bytes, mimeType: 'application/pdf' };

    if (icon)  icon.innerHTML = '&#128196;';
    if (title) title.textContent = 'PDF Ready for Printing!';
    if (sub)   sub.textContent = 'Your print-ready imposition PDF has been generated';

    cont.innerHTML = `
      <div class="pm-export-summary-card">
        <div class="pm-export-file-badge">
          <span>&#128190; ${filename}</span>
          <span class="accent">${sizeStr || ''}</span>
        </div>
        <div class="pm-export-meta-row">
          <span>${details || ''}</span>
          <span class="green">&#10003; Ready</span>
        </div>
      </div>

      <div class="pm-export-actions">
        <button class="pm-export-btn-primary" onclick="App._openLastExportInNewTab()">
          <span>&#128065;</span> Open in New Window / Viewer
        </button>
        <div class="pm-export-btn-row">
          <button class="btn btn-secondary" onclick="App._saveLastExportDialog()">
            <span>&#128190;</span> Save As (.pdf)
          </button>
          <a class="btn btn-secondary" href="${blobUrl}" download="${filename}" style="text-decoration:none;display:flex;align-items:center;justify-content:center;gap:6px;">
            <span>&#11015;</span> Direct Download
          </a>
        </div>
      </div>

      <div class="pm-export-tip">
        <span>&#8505;</span>
        <div>
          <b>Opening Instructions:</b> Click <b>Open in New Window</b> to view and print immediately.<br>
          If your browser saved the file with a random name or missing extension, simply rename the file to add <b>.pdf</b> at the end.
        </div>
      </div>
    `;

    modal.style.display = 'flex';
  },

  _openLastExportInNewTab() {
    if (!this._lastExportData) return;
    const url = this._lastExportData.blobUrl;
    if (url) window.open(url, '_blank');
  },

  async _saveLastExportDialog() {
    if (!this._lastExportData) return;
    const { bytes, filename, mimeType } = this._lastExportData;
    await this._saveFileUniversal({
      bytes,
      filename,
      mimeType,
      description: 'PDF Document'
    });
  },

  closeExportModal(e) {
    if (e && e.target !== document.getElementById('export-result-modal')) return;
    const modal = document.getElementById('export-result-modal');
    if (modal) modal.style.display = 'none';
  },

  /** Convert canvas to JPEG Uint8Array */
  _canvasToJpeg(canvas, quality=0.93) {
    return new Promise(resolve => {
      canvas.toBlob(blob => {
        blob.arrayBuffer().then(buf => resolve(new Uint8Array(buf)));
      }, 'image/jpeg', quality);
    });
  },

  /** Add vector crop marks to a PDF page */
  _pdfCropMarks(pdfPage, slots, s, sheetHpt) {
    const g       = this.grid;
    const markLen = MARK_LEN * IN_TO_PT;
    const markGap = MARK_GAP * IN_TO_PT;
    const black   = PDFLib.rgb(0, 0, 0);

    slots.forEach((pageRef, i) => {
      if (!pageRef) return;
      const col   = i % g.cols;
      const row   = Math.floor(i / g.cols);
      const cellX = (g.offsetX + col * g.cellW) * IN_TO_PT;
      // PDF Y is inverted (0 = bottom)
      const cellYpdf = sheetHpt - (g.offsetY + row * g.cellH) * IN_TO_PT - g.cellH * IN_TO_PT;
      const blPt  = s.bleed * IN_TO_PT;
      const pgX   = cellX + blPt;
      const pgY   = cellYpdf + blPt;       // bottom of page in PDF coords
      const pgW   = s.pageW * IN_TO_PT;
      const pgH   = s.pageH * IN_TO_PT;

      // Corners: [cx, cy, dx, dy] in PDF coordinates (Y up)
      [
        { cx: pgX,     cy: pgY+pgH,  dx:-1, dy: 1  },  // TL (PDF: high Y)
        { cx: pgX+pgW, cy: pgY+pgH,  dx: 1, dy: 1  },  // TR
        { cx: pgX,     cy: pgY,      dx:-1, dy:-1  },   // BL
        { cx: pgX+pgW, cy: pgY,      dx: 1, dy:-1  },   // BR
      ].forEach(({ cx, cy, dx, dy }) => {
        pdfPage.drawLine({ start:{x:cx+dx*markGap,         y:cy             }, end:{x:cx+dx*(markGap+markLen), y:cy             }, thickness:0.5, color:black });
        pdfPage.drawLine({ start:{x:cx,                    y:cy+dy*markGap  }, end:{x:cx,                      y:cy+dy*(markGap+markLen)}, thickness:0.5, color:black });
      });
    });
  },

  /** Add vector punch / staple guide to a PDF page */
  _pdfPunchGuide(pdfPage, side, s, sheetWpt, sheetHpt) {
    const impMode = document.getElementById('imposition-mode')?.value || 'standard';
    const cols = this.grid?.cols || 1;

    if (impMode === 'saddle' && cols % 2 === 0) {
      const pairsPerRow = cols / 2;
      const cellW_pt = this.grid.cellW * IN_TO_PT;
      const startX_pt = this.grid.offsetX * IN_TO_PT;
      const red = PDFLib.rgb(0.8, 0, 0);

      for (let i = 0; i < pairsPerRow; i++) {
        const lineX = startX_pt + (i * 2 + 1) * cellW_pt;

        // Top margin staple tick mark
        pdfPage.drawLine({
          start: { x: lineX, y: sheetHpt - 18 },
          end:   { x: lineX, y: sheetHpt },
          thickness: 1,
          color: red,
          opacity: 0.6
        });
        // Bottom margin staple tick mark
        pdfPage.drawLine({
          start: { x: lineX, y: 0 },
          end:   { x: lineX, y: 18 },
          thickness: 1,
          color: red,
          opacity: 0.6
        });
      }
      return;
    }

    const r    = PUNCH_R * IN_TO_PT;
    const edge = s.bindingEdge;
    let cx;
    if (side === 'front') {
      cx = (edge==='right') ? sheetWpt - MARK_GAP*IN_TO_PT - r : MARK_GAP*IN_TO_PT + r;
    } else {
      cx = (edge==='right') ? MARK_GAP*IN_TO_PT + r : sheetWpt - MARK_GAP*IN_TO_PT - r;
    }
    const cy      = sheetHpt / 2;
    const red     = PDFLib.rgb(0.8, 0, 0);
    const arm     = r * 1.85;

    pdfPage.drawCircle({ x:cx, y:cy, size:r, borderColor:red, borderWidth:0.75, opacity:0.38 });
    pdfPage.drawCircle({ x:cx, y:cy, size:r*0.13, color:red, opacity:0.38 });
    pdfPage.drawLine({ start:{x:cx-arm,y:cy}, end:{x:cx+arm,y:cy}, thickness:0.6, color:red, opacity:0.38 });
    pdfPage.drawLine({ start:{x:cx,y:cy-arm}, end:{x:cx,y:cy+arm}, thickness:0.6, color:red, opacity:0.38 });
  },

  /** Add /OutputIntents with CMYK SWOP v2 intent to PDF catalog */
  _addOutputIntent(pdfDoc, PDFName, PDFString) {
    try {
      const intentDict = pdfDoc.context.obj({
        Type:                     PDFName.of('OutputIntent'),
        S:                        PDFName.of('GTS_SWOP'),
        OutputConditionIdentifier:PDFString.of('U.S. Web Coated (SWOP) v2'),
        Info:                     PDFString.of('U.S. Web Coated (SWOP) v2'),
        RegistryName:             PDFString.of('http://www.color.org'),
      });
      const ref = pdfDoc.context.register(intentDict);
      pdfDoc.catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([ref]));
    } catch (e) {
      console.warn('Could not attach OutputIntent (non-fatal):', e);
    }
  },

  /* ── 9. UI CONTROLLER ───────────────────────────────────────── */

  /** Switch active sidebar step panel */
  goToStep(n) {
    if (n < 1 || n > 4) return;
    if (n > 1 && !this.pages.length) return;

    this.currentStep = n;

    for (let i=1; i<=4; i++) {
      const panel = document.getElementById(`panel-${i}`);
      const btn   = document.getElementById(`step-btn-${i}`);
      if (panel) panel.style.display = i===n ? 'flex' : 'none';
      if (btn)   btn.classList.toggle('active', i===n);
    }

    // Side-effects per step
    if (n===2) this.updateGridInfo();
    if (n===3) this.renderPreview();
    if (n===4) this.updateExportSummary();

    this.updateNavButtons();

    const titles = ['','Upload & Manage Pages','Configure Layout','Preview Imposition','Export Print-Ready PDF'];
    const el = document.getElementById('toolbar-title');
    if (el) el.textContent = titles[n] || '';
  },

  markStepDone(n) {
    document.getElementById(`step-btn-${n}`)?.classList.add('done');
    document.getElementById('btn-to-step2').disabled = false;
    document.getElementById('btn-magazine').disabled = false;
    this.updateNavButtons();
  },

  updateNavButtons() {
    const hasPages = this.pages.length > 0;
    document.getElementById('btn-back-nav').disabled  = this.currentStep <= 1;
    document.getElementById('btn-next-nav').disabled  = this.currentStep >= 4 || !hasPages;
    document.getElementById('btn-magazine').disabled  = !hasPages;
  },

  /** Navigation: previous side/sheet */
  prevSide() {
    if (this.currentSide === 'back') {
      this.currentSide = 'front';
    } else if (this.currentSheetIdx > 0) {
      this.currentSheetIdx--;
      this.currentSide = 'back';
    }
    this.renderPreview();
  },

  /** Navigation: next side/sheet */
  nextSide() {
    if (this.currentSide === 'front') {
      this.currentSide = 'back';
    } else if (this.currentSheetIdx < this.sheets.length - 1) {
      this.currentSheetIdx++;
      this.currentSide = 'front';
    }
    this.renderPreview();
  },

  toggleSide() {
    this.currentSide = this.currentSide === 'front' ? 'back' : 'front';
    this.renderPreview();
  },

  _updatePreviewUI(sheet) {
    // Side chip
    const chip = document.getElementById('side-chip');
    if (chip) {
      chip.textContent = this.currentSide.toUpperCase();
      chip.className   = `side-chip ${this.currentSide}`;
    }

    // Nav label
    const label = document.getElementById('nav-label');
    if (label) label.textContent = `Sheet ${this.currentSheetIdx+1} of ${this.sheets.length}`;

    // Nav button states
    const isFirst = this.currentSheetIdx===0 && this.currentSide==='front';
    const isLast  = this.currentSheetIdx===this.sheets.length-1 && this.currentSide==='back';
    document.getElementById('btn-prev').disabled = isFirst;
    document.getElementById('btn-next').disabled = isLast;

    // Flip button label
    const flipBtn = document.getElementById('flip-btn');
    if (flipBtn) flipBtn.textContent = this.currentSide==='front' ? '↩ Flip to Back Side' : '↩ Flip to Front Side';

    // Sheet details
    const det = document.getElementById('sheet-details');
    if (det && sheet) {
      const slots  = this.currentSide==='front' ? sheet.front : sheet.back;
      const filled = slots.filter(s=>s!==null).length;
      det.innerHTML = `
        <div class="detail-row"><span>Filled slots</span><span>${filled} / ${this.grid.pps}</span></div>
        <div class="detail-row"><span>Empty slots</span><span>${this.grid.pps - filled}</span></div>
        <div class="detail-row"><span>Binding edge</span><span>${this.settings.bindingEdge.charAt(0).toUpperCase()+this.settings.bindingEdge.slice(1)}</span></div>
        <div class="detail-row"><span>Punch guide</span><span>${this.currentSide==='front'?'Center-Left':'Center-Right'}</span></div>
      `;
    }

    // Toolbar chips
    const chips = document.getElementById('preview-chips');
    if (chips) {
      chips.innerHTML = `
        <span class="preview-chip">${this.grid.cols}×${this.grid.rows} grid</span>
        <span class="preview-chip">${this.settings.sheetW}"×${this.settings.sheetH}"</span>
        <span class="preview-chip">${this.currentSide==='front'?'▣ FRONT':'◈ BACK'}</span>
      `;
    }
  },

  updateStats() {
    const total = this.pages.length;

    const set = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
    set('stat-pages',     `${total}`);
    set('stat-grid',      this.grid ? `${this.grid.cols}×${this.grid.rows}` : '—');
    set('stat-pps',       this.grid ? this.grid.pps : '—');
    set('stat-sheets',    this.sheets.length > 0 ? this.sheets.length : '—');
    set('stat-pdf-pages', this.sheets.length > 0 ? this.sheets.length*2 : '—');
    set('stat-viewing',   this.sheets.length>0
      ? `S${this.currentSheetIdx+1} ${this.currentSide.toUpperCase()}`
      : '—');

    const hdr = document.getElementById('page-count-header');
    if (hdr) hdr.textContent = total > 0 ? `${total} page${total>1?'s':''}  ·  ${this.sheets.length} sheet${this.sheets.length>1?'s':''}` : '';
  },

  updateGridInfo() {
    this.computeGrid();
    const g  = this.grid;
    const el = document.getElementById('grid-stats');
    if (!el) return;
    el.innerHTML = `
      <div class="grid-stat">
        <div class="grid-stat-label">Columns × Rows</div>
        <div class="grid-stat-value">${g.cols} × ${g.rows}</div>
      </div>
      <div class="grid-stat">
        <div class="grid-stat-label">Pages / Sheet</div>
        <div class="grid-stat-value">${g.pps}</div>
      </div>
      <div class="grid-stat">
        <div class="grid-stat-label">Margin X</div>
        <div class="grid-stat-value small">${(g.offsetX*25.4).toFixed(1)} mm</div>
      </div>
      <div class="grid-stat">
        <div class="grid-stat-label">Margin Y</div>
        <div class="grid-stat-value small">${(g.offsetY*25.4).toFixed(1)} mm</div>
      </div>
    `;
  },

  updateExportSummary() {
    const el = document.getElementById('export-summary');
    if (!el) return;
    const total = this.pages.length;
    const g = this.grid || { cols:0, rows:0, pps:0 };
    el.innerHTML = `
      <div class="detail-row"><span>Total pages</span><span>${total}</span></div>
      <div class="detail-row"><span>Grid</span><span>${g.cols} × ${g.rows} = ${g.pps} /sheet</span></div>
      <div class="detail-row"><span>Physical sheets</span><span>${this.sheets.length}</span></div>
      <div class="detail-row"><span>PDF pages (×2)</span><span class="green">${this.sheets.length*2}</span></div>
      <div class="detail-row"><span>Sheet size</span><span>${this.settings.sheetW}" × ${this.settings.sheetH}"</span></div>
      <div class="detail-row"><span>Color space</span><span>CMYK / SWOP v2</span></div>
    `;
  },

  renderPageThumbs() {
    const grid    = document.getElementById('pages-grid');
    const summary = document.getElementById('pages-summary');
    const countLbl= document.getElementById('pages-count-label');
    if (!grid) return;

    const userPages = this.pages;

    if (!userPages.length) {
      grid.innerHTML       = '';
      summary.style.display = 'none';
      return;
    }

    summary.style.display = 'block';
    if (countLbl) countLbl.textContent = `${userPages.length} page${userPages.length>1?'s':''}`;

    const ratio = this.settings.pageH / this.settings.pageW;
    grid.innerHTML = '';

    userPages.forEach((page, i) => {
      const div = document.createElement('div');
      div.className = 'page-thumb';
      div.title     = page.name || `Page ${i+1}`;

      const cv = document.createElement('canvas');
      const tw = 80, th = Math.round(80 * ratio);
      cv.width  = tw * 2; cv.height = th * 2;
      cv.style.width = '100%'; cv.style.height = '100%';
      const cx = cv.getContext('2d');
      cx.scale(2,2);
      cx.drawImage(page.canvas, 0, 0, tw, th);
      div.appendChild(cv);

      const isFront = (i === 0);
      const isBack  = (i === userPages.length - 1 && userPages.length >= 2);

      // Cover badge
      if (isFront) {
        const badge = document.createElement('div');
        badge.className = 'cover-badge front-cover-badge';
        badge.textContent = 'Front Cover';
        div.appendChild(badge);
      } else if (isBack) {
        const badge = document.createElement('div');
        badge.className = 'cover-badge back-cover-badge';
        badge.textContent = 'Back Cover';
        div.appendChild(badge);
      }

      // Quick actions on hover
      const actions = document.createElement('div');
      actions.className = 'thumb-actions';

      if (!isFront) {
        const btnFront = document.createElement('button');
        btnFront.className = 'thumb-action-btn';
        btnFront.title = 'Set as Front Cover (Move to 1st)';
        btnFront.textContent = '⤒ Front';
        btnFront.onclick = (e) => {
          e.stopPropagation();
          this.setAsFrontCover(i);
        };
        actions.appendChild(btnFront);
      }

      if (!isBack && userPages.length >= 2) {
        const btnBack = document.createElement('button');
        btnBack.className = 'thumb-action-btn';
        btnBack.title = 'Set as Back Cover (Move to Last)';
        btnBack.textContent = '⤓ Back';
        btnBack.onclick = (e) => {
          e.stopPropagation();
          this.setAsBackCover(i);
        };
        actions.appendChild(btnBack);
      }
      div.appendChild(actions);

      const num = document.createElement('div');
      num.className   = 'thumb-num';
      let label = `${i + 1}`;
      if (isFront) label = 'FC';
      else if (isBack) label = 'BC';
      else if (i === 1 && userPages.length >= 3) label = `2 (IFC)`;
      num.textContent = page.isBlank ? `${label} [Blank]` : label;
      div.appendChild(num);

      const delBtn = document.createElement('div');
      delBtn.className = 'thumb-delete';
      delBtn.textContent = '×';
      delBtn.title = 'Remove page';
      delBtn.onclick = (e) => {
        e.stopPropagation();
        this.removePage(i);
      };
      div.appendChild(delBtn);

      div.draggable = true;
      div.addEventListener('dragstart', e => {
        e.stopPropagation();
        e.dataTransfer.setData('text/plain', i);
        e.dataTransfer.effectAllowed = 'move';
        div.style.opacity = '0.5';
      });
      div.addEventListener('dragend', e => {
        e.stopPropagation();
        div.style.opacity = '1';
      });
      div.addEventListener('dragover', e => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        div.style.boxShadow = '0 0 0 2px #50a8ff inset';
      });
      div.addEventListener('dragleave', e => {
        e.stopPropagation();
        div.style.boxShadow = '';
      });
      div.addEventListener('drop', e => {
        e.preventDefault();
        e.stopPropagation();
        div.style.boxShadow = '';
        const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
        const toIdx = i;
        if (fromIdx !== toIdx && !isNaN(fromIdx)) {
           this.reorderPage(fromIdx, toIdx);
        }
      });

      grid.appendChild(div);
    });
  },

  setSheetDims(w, h) {
    const sw = document.getElementById('sheet-w');
    const sh = document.getElementById('sheet-h');
    if (sw) sw.value = w;
    if (sh) sh.value = h;
    this.onSettingsChange();
  },

  swapDims(idW, idH) {
    const ew = document.getElementById(idW);
    const eh = document.getElementById(idH);
    if (!ew || !eh) return;
    const tmp = ew.value;
    ew.value = eh.value;
    eh.value = tmp;
    this.onSettingsChange();
  },

  applyPreset(value) {
    const P = {
      'hasticks_4x6_12x18': { pageW:4,   pageH:6,   sheetW:12, sheetH:18, bleed:0.125, mode:'saddle' },
      '4x6_12x18':      { pageW:4,   pageH:6,   sheetW:12, sheetH:18 },
      '4x6_13x19':      { pageW:4,   pageH:6,   sheetW:13, sheetH:19 },
      '4.5x6_12x18':    { pageW:6,   pageH:4.5, sheetW:12, sheetH:18 },
      '5.5x8.5_11x17':  { pageW:5.5, pageH:8.5, sheetW:11, sheetH:17 },
      '5.5x8.5_12x18':  { pageW:5.5, pageH:8.5, sheetW:12, sheetH:18 },
      'A5_A4':          { pageW:5.83, pageH:8.27, sheetW:11.69, sheetH:8.27, bleed:0.125 },
      'A5_A3':          { pageW:5.83, pageH:8.27, sheetW:11.69, sheetH:16.54, bleed:0.125 },
      'A4_P_A3':        { pageW:8.27, pageH:11.69, sheetW:16.54, sheetH:11.69, bleed:0.125 },
      'A4_P_18x12':     { pageW:8.27, pageH:11.69, sheetW:18, sheetH:12, bleed:0.3 },
      'A4_P_19x13':     { pageW:8.27, pageH:11.69, sheetW:19, sheetH:13, bleed:0.3 },
      'A3_Spread_18x12':{ pageW:16.54, pageH:11.69, sheetW:18, sheetH:12, bleed:0.125 },
      'A3_Spread_19x13':{ pageW:16.54, pageH:11.69, sheetW:19, sheetH:13, bleed:0.125 },
      'A4_L_12x18':     { pageW:11.69, pageH:8.27, sheetW:12, sheetH:18, bleed:0.3 },
      'A4_L_13x19':     { pageW:11.69, pageH:8.27, sheetW:13, sheetH:19, bleed:0.3 },
      '3x5_12x18':      { pageW:3,   pageH:5,   sheetW:12, sheetH:18 },
      '2.5x3.5_12x18':  { pageW:2.5, pageH:3.5, sheetW:12, sheetH:18 },
    };
    const p = P[value]; if (!p) return;
    document.getElementById('page-w').value  = p.pageW;
    document.getElementById('page-h').value  = p.pageH;
    document.getElementById('sheet-w').value = p.sheetW;
    document.getElementById('sheet-h').value = p.sheetH;
    if (p.bleed !== undefined) {
      const bleedEl = document.getElementById('bleed');
      if (bleedEl) bleedEl.value = p.bleed;
    }
    if (p.mode) {
      const modeEl = document.getElementById('imposition-mode');
      if (modeEl) modeEl.value = p.mode;
    }
    this.onSettingsChange();
  },

  onSettingsChange() {
    const get = id => parseFloat(document.getElementById(id)?.value);
    const sel = id => document.getElementById(id)?.value || '';

    const rawPageW  = get('page-w');
    const rawPageH  = get('page-h');
    const rawSheetW = get('sheet-w');
    const rawSheetH = get('sheet-h');
    const rawBleed  = get('bleed');

    this.settings.pageW       = (!isNaN(rawPageW) && rawPageW > 0) ? rawPageW : 4;
    this.settings.pageH       = (!isNaN(rawPageH) && rawPageH > 0) ? rawPageH : 6;
    this.settings.sheetW      = (!isNaN(rawSheetW) && rawSheetW > 0) ? rawSheetW : 12;
    this.settings.sheetH      = (!isNaN(rawSheetH) && rawSheetH > 0) ? rawSheetH : 18;
    this.settings.bleed       = !isNaN(rawBleed) ? Math.max(0, rawBleed) : 0.125;
    this.settings.bindingEdge = sel('binding-edge') || 'left';

    this.computeGrid();
    if (this.pages.length) this.computeSheets();
    this.updateGridInfo();
    this.updateStats();
    this.updateExportSummary();
    this.renderPreview();
  },

  _hideCanvas() {
    const canvas      = document.getElementById('preview-canvas');
    const placeholder = document.getElementById('preview-placeholder');
    if (canvas) canvas.style.display = 'none';
    if (placeholder) placeholder.style.display = 'flex';
  },

  /* ── Progress overlay ───────────────────────────────────────── */
  showProgress(text, pct = 0, sub = 'Please wait') {
    const el = document.getElementById('progress-overlay');
    if (el) {
      el.style.display = 'flex';
      el.classList.add('visible');
      const pt = document.getElementById('progress-text');
      const pb = document.getElementById('progress-bar');
      const ps = document.getElementById('progress-sub');
      if (pt) pt.textContent = text;
      if (pb) pb.style.width = pct + '%';
      if (ps) ps.textContent = sub || '';
    } else if (window.StudioShell && window.StudioShell.showProgress) {
      window.StudioShell.showProgress(text, pct, sub);
    }
  },
  updateProgress(text, pct, sub) {
    const el = document.getElementById('progress-overlay');
    if (el) {
      const pt = document.getElementById('progress-text');
      const pb = document.getElementById('progress-bar');
      const ps = document.getElementById('progress-sub');
      if (pt) pt.textContent = text;
      if (pb) pb.style.width = pct + '%';
      if (sub !== undefined && ps) ps.textContent = sub;
    } else if (window.StudioShell && window.StudioShell.updateProgress) {
      window.StudioShell.updateProgress(pct, text);
      if (sub !== undefined) {
        const ps = document.getElementById('studio-progress-sub');
        if (ps) ps.textContent = sub;
      }
    }
  },
  hideProgress() {
    const el = document.getElementById('progress-overlay');
    if (el) {
      el.style.display = 'none';
      el.classList.remove('visible');
    } else if (window.StudioShell && window.StudioShell.hideProgress) {
      window.StudioShell.hideProgress();
    }
  },

  /* ── 10. INITIALIZATION ─────────────────────────────────────── */
  init() {
    // Check library readiness
    this._checkLibraries();

    // Initial grid calc
    this.computeGrid();
    this.updateGridInfo();

    // Drag-and-drop on drop zone
    const zone = document.getElementById('drop-zone');
    if (zone) {
      zone.addEventListener('dragover', e => {
        e.preventDefault(); zone.classList.add('drag-over');
      });
      zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
      zone.addEventListener('drop', e => {
        e.preventDefault(); zone.classList.remove('drag-over');
        this.handleFiles([...e.dataTransfer.files]);
      });
    }

    // Bind settings inputs
    ['page-w','page-h','sheet-w','sheet-h','bleed'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', () => this.onSettingsChange());
    });
    ['binding-edge'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', () => this.onSettingsChange());
    });
    ['show-bleed','show-marks','show-punch','show-nums','show-empty'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', () => this.renderPreview());
    });

    // Header nav buttons
    document.getElementById('btn-back-nav')?.addEventListener('click', () => {
      this.goToStep(Math.max(1, this.currentStep - 1));
    });
    document.getElementById('btn-next-nav')?.addEventListener('click', () => {
      this.goToStep(Math.min(4, this.currentStep + 1));
    });

    // Keyboard shortcut: Escape closes modal
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.closeExportModal();
    });

    // Resize handler
    window.addEventListener('resize', () => {
      if (this.sheets.length) this.renderPreview();
    });
  },

  _checkLibraries() {
    const badge = document.getElementById('lib-status');
    const WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    // Create a promise that resolves once the worker src is set
    this._workerReady = new Promise(resolve => { this._workerResolve = resolve; });

    const trySetWorker = async () => {
      if (typeof pdfjsLib === 'undefined') return false;

      try {
        // Preferred: fetch worker and make a blob URL so it works from file:// too
        const resp = await fetch(WORKER_CDN);
        if (resp.ok) {
          const blob = await resp.blob();
          pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
          this._workerResolve();
          return true;
        }
      } catch (_) { /* offline or blocked — fall back */ }

      // Fallback: direct CDN URL (works when browser allows cross-origin workers)
      pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_CDN;
      this._workerResolve();
      return true;
    };

    const check = async () => {
      const hasPDFjs = typeof pdfjsLib  !== 'undefined';
      const hasPLib  = typeof PDFLib    !== 'undefined';

      if (hasPDFjs && hasPLib) {
        await trySetWorker();
        if (badge) {
          badge.textContent = '✓ Works Offline';
          badge.className   = 'offline-badge';
        }
      } else {
        if (badge) {
          badge.textContent = '⚙ Loading libraries…';
          badge.className   = 'offline-badge loading';
        }
        setTimeout(check, 700);
      }
    };

    check();
  },

  /* ── 11. MAGAZINE PREVIEW — Virtual Book Viewer ─────────────── */

  /** Spread state */
  magCurrentSpread: 0,
  _magSpreads:      [],   // Array of {left, right, leftNum, rightNum, label}
  _magTotalSpreads: 0,
  _magFlipping:     false,
  _magKeyHandler:   null,

  /**
   * Build the true-to-life magazine spread list and open the virtual viewer.
   * Spread 0: Closed Front Cover [null, Front Cover] (Right side)
   * Interior Spreads: Pairs [Inside Front, Page 3] ... [Interior Page, Inside Back Cover]
   * Final Spread: Closed Back Cover [Back Cover, null] (Left side)
   */
  openMagazine() {
    if (!this.pages.length) return;

    const U = this.pages.length;
    const frontCover = this.pages[0];
    const backCover  = U >= 2 ? this.pages[U - 1] : null;
    const innerUserPages = U >= 3 ? this.pages.slice(1, U - 1) : [];

    const spreads = [];

    // 1. Closed Front Cover Spread (Page 1 on right)
    spreads.push({
      left: null,
      right: frontCover,
      leftNum: null,
      rightNum: 'Front Cover',
      label: 'Front Cover (Outside Front)'
    });

    // 2. Interior Spreads
    let interiorPages = [...innerUserPages];
    if (interiorPages.length % 2 !== 0) {
      interiorPages.push(null);
    }

    const getPageBadge = (p) => {
      if (!p) return 'Blank';
      const idx = this.pages.indexOf(p);
      if (idx === 0) return 'Front Cover';
      if (idx === this.pages.length - 1 && this.pages.length >= 2) return 'Back Cover';
      return `Page ${idx + 1}`;
    };

    for (let i = 0; i < interiorPages.length; i += 2) {
      const pLeft  = interiorPages[i];
      const pRight = interiorPages[i + 1] || null;

      const lNum = getPageBadge(pLeft);
      const rNum = getPageBadge(pRight);

      spreads.push({
        left: pLeft,
        right: pRight,
        leftNum: lNum,
        rightNum: rNum,
        label: `${lNum}  ·  ${rNum}`
      });
    }

    // 3. Closed Back Cover Spread (User's chosen back cover sheet on left)
    if (backCover) {
      spreads.push({
        left: backCover,
        right: null,
        leftNum: 'Back Cover',
        rightNum: null,
        label: 'Back Cover (Outside Back)'
      });
    }

    this._magSpreads = spreads;
    this._magTotalSpreads = spreads.length;
    this.magCurrentSpread = 0;

    // Size the book to fit the available space
    this._magSizeBook();

    // Build filmstrip
    this._magBuildFilmstrip();

    // Show overlay
    const overlay = document.getElementById('mag-overlay');
    overlay.style.display = 'flex';

    // Render first spread
    this._magRenderSpread(0);

    // Keyboard listener
    this._magKeyHandler = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') this.magNextSpread();
      if (e.key === 'ArrowLeft'  || e.key === 'PageUp')   this.magPrevSpread();
      if (e.key === 'Escape')                             this.closeMagazine();
    };
    window.addEventListener('keydown', this._magKeyHandler);
  },

  closeMagazine() {
    const overlay = document.getElementById('mag-overlay');
    if (overlay) overlay.style.display = 'none';
    if (this._magKeyHandler) {
      window.removeEventListener('keydown', this._magKeyHandler);
      this._magKeyHandler = null;
    }
  },

  /** Click on overlay backdrop → close (but not on inner elements) */
  _magOverlayClick(e) {
    if (e.target === document.getElementById('mag-overlay')) this.closeMagazine();
  },

  /**
   * Compute page dimensions and size the book panels to fit the viewport.
   * The book shows two pages side-by-side, so each page = (avW - spine) / 2.
   */
  _magSizeBook() {
    const stage = document.querySelector('.mag-stage');
    if (!stage) return;

    const avW = stage.clientWidth  - 52 * 2 - 48; // subtract nav buttons + padding
    const avH = stage.clientHeight - 20;

    let magPageW = this.settings.pageW || 4;
    let magPageH = this.settings.pageH || 6;
    let pageAspect = magPageH / magPageW;

    const spineW = 10;

    // Try fitting by width (two pages side-by-side)
    let pageW = Math.floor((avW - spineW) / 2);
    let pageH = Math.floor(pageW * pageAspect);

    // If too tall, fit by height instead
    if (pageH > avH) {
      pageH = avH;
      pageW = Math.floor(pageH / pageAspect);
    }

    const setSize = (id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.width  = pageW + 'px';
      el.style.height = pageH + 'px';
    };

    setSize('mag-page-left');
    setSize('mag-page-right');

    // Size canvases
    ['mag-canvas-left', 'mag-canvas-right'].forEach(id => {
      const c = document.getElementById(id);
      if (c) { c.width = pageW * 2; c.height = pageH * 2; c.style.width = pageW + 'px'; c.style.height = pageH + 'px'; }
    });

    // Size flip card
    const flipCard = document.getElementById('mag-flip-card');
    if (flipCard) {
      flipCard.style.width  = pageW + 'px';
      flipCard.style.height = pageH + 'px';
      flipCard.style.left   = pageW + 'px'; // right half of book
      flipCard.style.transformOrigin = 'left center';
    }

    // Size flip canvases
    ['mag-flip-canvas-front', 'mag-flip-canvas-back'].forEach(id => {
      const c = document.getElementById(id);
      if (c) { c.width = pageW * 2; c.height = pageH * 2; c.style.width = pageW + 'px'; c.style.height = pageH + 'px'; }
    });

    // Store for use in render
    this._magPageW = pageW;
    this._magPageH = pageH;
  },

  /**
   * Navigate to spread n with a 3D page-turn animation.
   * direction: 'forward' | 'backward'
   */
  magGoToSpread(n, direction) {
    if (this._magFlipping) return;
    if (n < 0 || n >= this._magTotalSpreads) return;
    if (n === this.magCurrentSpread) return;

    const dir = direction || (n > this.magCurrentSpread ? 'forward' : 'backward');
    this._magAnimate(n, dir);
  },

  magNextSpread() {
    if (this.magCurrentSpread < this._magTotalSpreads - 1) {
      this.magGoToSpread(this.magCurrentSpread + 1, 'forward');
    }
  },

  magPrevSpread() {
    if (this.magCurrentSpread > 0) {
      this.magGoToSpread(this.magCurrentSpread - 1, 'backward');
    }
  },

  /**
   * 3D flip animation between spreads.
   */
  _magAnimate(targetSpread, direction) {
    this._magFlipping = true;
    const ANIM_MS = 420;

    const flipCard    = document.getElementById('mag-flip-card');
    const flipFront   = document.getElementById('mag-flip-canvas-front');
    const flipBack    = document.getElementById('mag-flip-canvas-back');

    if (!flipCard || !flipFront || !flipBack) {
      this.magCurrentSpread = targetSpread;
      this._magRenderSpread(targetSpread);
      this._magUpdateInfo();
      this._magFlipping = false;
      return;
    }

    const [curL, curR] = this._magGetSpreadPages(this.magCurrentSpread);
    const [nxtL, nxtR] = this._magGetSpreadPages(targetSpread);

    if (direction === 'forward') {
      this._magDrawPageOnCanvas(flipFront, curR);
      this._magDrawPageOnCanvas(flipBack,  nxtL);
      flipCard.style.left          = this._magPageW + 'px';
      flipCard.style.transformOrigin = 'left center';
    } else {
      this._magDrawPageOnCanvas(flipFront, curL);
      this._magDrawPageOnCanvas(flipBack,  nxtR);
      flipCard.style.left          = '0px';
      flipCard.style.transformOrigin = 'right center';
    }

    flipCard.classList.remove('flip-forward', 'flip-backward', 'animating');
    void flipCard.offsetWidth; // force reflow
    flipCard.classList.add('animating', direction === 'forward' ? 'flip-forward' : 'flip-backward');

    setTimeout(() => {
      this.magCurrentSpread = targetSpread;
      this._magRenderSpread(targetSpread);
      this._magUpdateInfo();
    }, ANIM_MS / 2);

    setTimeout(() => {
      flipCard.classList.remove('animating', 'flip-forward', 'flip-backward');
      this._magFlipping = false;
    }, ANIM_MS);
  },

  _magGetSpreadPages(spreadIdx) {
    if (!this._magSpreads || !this._magSpreads[spreadIdx]) return [null, null];
    return [this._magSpreads[spreadIdx].left, this._magSpreads[spreadIdx].right];
  },

  _magGetSpreadNumbers(spreadIdx) {
    if (!this._magSpreads || !this._magSpreads[spreadIdx]) return [null, null];
    return [this._magSpreads[spreadIdx].leftNum, this._magSpreads[spreadIdx].rightNum];
  },

  /**
   * Render both page canvases for the current spread.
   */
  _magRenderSpread(spreadIdx) {
    const [leftPage, rightPage] = this._magGetSpreadPages(spreadIdx);
    const [leftNum,  rightNum]  = this._magGetSpreadNumbers(spreadIdx);

    const canvasLeft  = document.getElementById('mag-canvas-left');
    const canvasRight = document.getElementById('mag-canvas-right');
    const leftPanel   = document.getElementById('mag-page-left');
    const rightPanel  = document.getElementById('mag-page-right');

    // Left page
    this._magDrawPageOnCanvas(canvasLeft, leftPage);
    if (leftPage === null) {
      leftPanel.classList.add('mag-blank');
    } else {
      leftPanel.classList.remove('mag-blank');
    }
    const numL = document.getElementById('mag-num-left');
    if (numL) numL.textContent = leftNum ? `${leftNum}` : '';

    // Right page
    this._magDrawPageOnCanvas(canvasRight, rightPage);
    if (rightPage === null) {
      rightPanel.classList.add('mag-blank');
    } else {
      rightPanel.classList.remove('mag-blank');
    }
    const numR = document.getElementById('mag-num-right');
    if (numR) numR.textContent = rightNum ? `${rightNum}` : '';

    this._magUpdateInfo();
    this._magUpdateFilmstrip();
  },

  /**
   * Draw a page object (or blank) onto a canvas element.
   */
  _magDrawPageOnCanvas(canvas, pageObj) {
    if (!canvas) return;
    const W = canvas.width, H = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    if (!pageObj || !pageObj.canvas) {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0,   '#f5f2ed');
      grad.addColorStop(1,   '#e8e5e0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(0,0,0,0.04)';
      ctx.lineWidth = 1;
      const lineSpacing = Math.round(H / 30);
      for (let y = lineSpacing * 2; y < H; y += lineSpacing) {
        ctx.beginPath();
        ctx.moveTo(W * 0.08, y);
        ctx.lineTo(W * 0.92, y);
        ctx.stroke();
      }
      return;
    }

    ctx.save();
    ctx.drawImage(pageObj.canvas, 0, 0, W, H);
    ctx.restore();
  },

  /** Update the page label and nav button states */
  _magUpdateInfo() {
    const s = this.magCurrentSpread;
    const tot = this._magTotalSpreads;
    const spread = this._magSpreads ? this._magSpreads[s] : null;

    const labelEl = document.getElementById('mag-page-label');
    if (labelEl && spread) {
      labelEl.textContent = `Spread ${s + 1} of ${tot} — ${spread.label}`;
    }

    // Nav buttons
    document.getElementById('mag-prev').disabled = (s === 0);
    document.getElementById('mag-next').disabled = (s >= tot - 1);
  },

  /** Build the filmstrip thumbnail strip */
  _magBuildFilmstrip() {
    const strip = document.getElementById('mag-filmstrip');
    if (!strip || !this._magSpreads) return;
    strip.innerHTML = '';

    const THUMB_H = 56; // px
    let magPageW = this.settings.pageW || 4;
    let magPageH = this.settings.pageH || 6;
    const pageAspect = magPageH / magPageW;
    const thumbPageW = Math.round(THUMB_H / pageAspect);
    const thumbPageH = THUMB_H;

    for (let i = 0; i < this._magTotalSpreads; i++) {
      const spread = this._magSpreads[i];
      const [leftPage, rightPage] = [spread.left, spread.right];

      const wrap = document.createElement('div');
      wrap.className = 'mag-thumb-spread';
      wrap.dataset.spread = i;
      wrap.title = spread.label;
      wrap.addEventListener('click', () => this.magGoToSpread(i));

      // Left thumb canvas
      const cL = document.createElement('canvas');
      cL.className   = 'mag-thumb-canvas';
      cL.width       = thumbPageW * 2;
      cL.height      = thumbPageH * 2;
      cL.style.width = thumbPageW + 'px';
      cL.style.height = thumbPageH + 'px';
      this._magDrawPageOnCanvas(cL, leftPage);
      wrap.appendChild(cL);

      // Right thumb canvas
      const cR = document.createElement('canvas');
      cR.className   = 'mag-thumb-canvas';
      cR.width       = thumbPageW * 2;
      cR.height      = thumbPageH * 2;
      cR.style.width = thumbPageW + 'px';
      cR.style.height = thumbPageH + 'px';
      this._magDrawPageOnCanvas(cR, rightPage);
      wrap.appendChild(cR);

      // Label
      const lbl = document.createElement('div');
      lbl.className = 'mag-thumb-label';
      if (i === 0) lbl.textContent = 'Front Cover';
      else if (i === this._magTotalSpreads - 1) lbl.textContent = 'Back Cover';
      else lbl.textContent = `Spread ${i + 1}`;
      wrap.appendChild(lbl);

      strip.appendChild(wrap);
    }
  },

  /** Highlight the active spread in the filmstrip */
  _magUpdateFilmstrip() {
    const strip = document.getElementById('mag-filmstrip');
    if (!strip) return;
    strip.querySelectorAll('.mag-thumb-spread').forEach(el => {
      const active = parseInt(el.dataset.spread) === this.magCurrentSpread;
      el.classList.toggle('active', active);
      if (active) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  },

};

/* ── Boot ────────────────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => App.init());


  window.App = App;

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'magazine-imposer',
      name: 'Magazine Imposer',
      icon: '📑',
      shortDesc: 'Saddle-stitch & N-up',
      description: 'Impose magazines & booklets onto 12x18, 13x19, A4, or A3 master sheets with bleed, crop marks & flipbook preview.',
      order: 3,
      accepts: ['pdf', 'images'],
      produces: ['pdf'],
      mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        App.init();
        if (incomingPayload) {
          if (incomingPayload.pdfBytes) {
            const file = new File([incomingPayload.pdfBytes], incomingPayload.filename || 'input.pdf', { type: 'application/pdf' });
            App.loadPDFFile(file).then(() => {
              App.computeGrid();
              App.computeSheets();
              App.renderPreview();
            });
          } else if (incomingPayload.images && incomingPayload.images.length) {
            incomingPayload.images.forEach(async (im, idx) => {
              if (im.dataUrl) {
                const img = new Image();
                img.onload = () => {
                  App.pages.push({ name: im.name || ('Page ' + (idx + 1)), img, dataUrl: im.dataUrl, width: img.width, height: img.height });
                  App.renderPageThumbs();
                  App.computeGrid();
                  App.computeSheets();
                  App.renderPreview();
                  const btn2 = document.getElementById('btn-to-step2');
                  if (btn2) btn2.disabled = false;
                };
                img.src = im.dataUrl;
              }
            });
          }
        }
      },
      unmount() {},
      async run(inputPayload) {
        if (!inputPayload?.pdfBytes && !App.pages.length) {
          throw new Error('Magazine Imposer requires a PDF or page images.');
        }
        return window.StudioShell?.sharedPayload || inputPayload;
      }
    });
  }
})();
