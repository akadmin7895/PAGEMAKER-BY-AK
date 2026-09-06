'use strict';
/* ============================================================
   PageMaker by AK — Pre-Press Imposition Engine
   app.js — Core Engine
   ============================================================

   Modules:
     1. Constants & Polyfills
     2. App State
     3. Hasticks Brand Page Generator
     4. File Ingestion (PNG / PDF)
     5. Grid Calculator
     6. Cut-&-Stack Imposition (Duplex Mirroring)
     7. Canvas Preview Renderer
     8. PDF Export (pdf-lib)
     9. UI Controller
    10. Initialization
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
  /* Loaded user pages: [{canvas, name, isHasticks}] */
  pages: [],

  /* Hasticks brand page state */
  hasticksCanvas:  null,   // Active canvas (generated or custom)
  hasticksCustom:  null,   // User-uploaded custom canvas (or null)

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

  /* ── 3. HASTICKS BRAND PAGE GENERATOR ──────────────────────── */

  /**
   * Draws the Hasticks marketing page onto an offscreen canvas.
   * Used as the locked inner-back-cover of every print job.
   * @param {number} W - canvas width in px
   * @param {number} H - canvas height in px
   * @returns {HTMLCanvasElement}
   */
  buildHasticksCanvas(W = 480, H = 720) {
    if (this.hasticksCustom) {
      this.hasticksCanvas = this.hasticksCustom;
      return this.hasticksCustom;
    }

    const cv  = document.createElement('canvas');
    cv.width  = W;
    cv.height = H;
    const ctx = cv.getContext('2d');

    /* — Background gradient — */
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0,   '#080814');
    bg.addColorStop(0.5, '#0e1828');
    bg.addColorStop(1,   '#1a0828');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* — Radial glow — */
    const glow = ctx.createRadialGradient(W/2, H*0.42, 0, W/2, H*0.42, W*0.48);
    glow.addColorStop(0, 'rgba(212,175,55,0.07)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    /* — Decorative sticker shapes — */
    this._hasticksDecor(ctx, W, H);

    /* — Gold outer border — */
    const bw = W * 0.022;
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth   = bw;
    ctx.strokeRect(bw/2, bw/2, W - bw, H - bw);

    /* — Inner hairline border — */
    ctx.strokeStyle = 'rgba(212,175,55,0.22)';
    ctx.lineWidth   = 1;
    const pad = bw * 2.4;
    ctx.strokeRect(pad, pad, W - pad*2, H - pad*2);

    /* — HASTICKS logotype — */
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';

    // Shadow / glow
    ctx.shadowColor  = '#d4af37';
    ctx.shadowBlur   = W * 0.10;

    const fs = W * 0.185;
    ctx.font = `900 ${fs}px Inter, Arial Black, sans-serif`;

    const tg = ctx.createLinearGradient(0, H*0.34, 0, H*0.50);
    tg.addColorStop(0,   '#fffce8');
    tg.addColorStop(0.28,'#ffd700');
    tg.addColorStop(0.65,'#d4af37');
    tg.addColorStop(1,   '#9a6e10');
    ctx.fillStyle = tg;
    ctx.fillText('HASTICKS', W/2, H * 0.415);
    ctx.shadowBlur = 0;
    ctx.restore();

    /* — Tagline — */
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.font         = `300 ${W * 0.060}px Inter, sans-serif`;
    ctx.fillStyle    = 'rgba(255,255,255,0.72)';
    ctx.fillText('CUSTOM STICKERS & LABELS', W/2, H * 0.525);
    ctx.restore();

    /* — Divider line — */
    const dy  = H * 0.605;
    const dw  = W * 0.58;
    const dlg = ctx.createLinearGradient(W/2-dw/2, 0, W/2+dw/2, 0);
    dlg.addColorStop(0,   'transparent');
    dlg.addColorStop(0.2, '#d4af37');
    dlg.addColorStop(0.8, '#d4af37');
    dlg.addColorStop(1,   'transparent');
    ctx.beginPath();
    ctx.moveTo(W/2-dw/2, dy);
    ctx.lineTo(W/2+dw/2, dy);
    ctx.strokeStyle = dlg;
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    /* — Est. flourish — */
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.font         = `italic 400 ${W*0.052}px Georgia, Times New Roman, serif`;
    ctx.fillStyle    = 'rgba(212,175,55,0.65)';
    ctx.fillText('Est. 2025', W/2, H * 0.660);
    ctx.restore();

    /* — @hasticks pill — */
    const pillH = H * 0.075;
    const pillW = W * 0.62;
    const pillX = W/2 - pillW/2;
    const pillY = H * 0.735;
    const pillR = pillH / 2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, pillR);
    ctx.fillStyle   = 'rgba(212,175,55,0.11)';
    ctx.strokeStyle = 'rgba(212,175,55,0.38)';
    ctx.lineWidth   = 1;
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.font         = `700 ${W*0.072}px Inter, sans-serif`;
    ctx.fillStyle    = '#d4af37';
    ctx.fillText('@hasticks', W/2, pillY + pillH/2 + 1);
    ctx.restore();

    /* — Bottom credit — */
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'bottom';
    ctx.font         = `400 ${W*0.040}px Inter, sans-serif`;
    ctx.fillStyle    = 'rgba(255,255,255,0.17)';
    ctx.fillText('Made with PageMaker by AK', W/2, H - bw*2);
    ctx.restore();

    this.hasticksCanvas = cv;
    return cv;
  },

  /** Draw decorative sticker shapes in the background */
  _hasticksDecor(ctx, W, H) {
    const shapes = [
      { x:0.10, y:0.09, r:0.065, t:'star',    c:'rgba(255,215,0,0.07)'   },
      { x:0.90, y:0.08, r:0.055, t:'circle',  c:'rgba(255,80,120,0.06)'  },
      { x:0.07, y:0.62, r:0.070, t:'hex',     c:'rgba(80,200,255,0.06)'  },
      { x:0.93, y:0.68, r:0.060, t:'star',    c:'rgba(160,80,255,0.07)'  },
      { x:0.13, y:0.90, r:0.042, t:'circle',  c:'rgba(255,200,50,0.06)'  },
      { x:0.87, y:0.88, r:0.050, t:'hex',     c:'rgba(50,210,150,0.06)'  },
      { x:0.50, y:0.07, r:0.038, t:'diamond', c:'rgba(212,175,55,0.07)'  },
      { x:0.22, y:0.28, r:0.028, t:'star',    c:'rgba(255,255,255,0.04)' },
      { x:0.78, y:0.30, r:0.030, t:'circle',  c:'rgba(255,255,255,0.04)' },
    ];
    shapes.forEach(s => {
      ctx.save();
      ctx.fillStyle   = s.c;
      ctx.strokeStyle = s.c;
      ctx.lineWidth   = 1;
      const cx = s.x*W, cy = s.y*H, r = s.r*W;
      switch (s.t) {
        case 'circle':
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill(); break;
        case 'star':
          this._star(ctx, cx, cy, r, 5, 0.42); ctx.fill(); break;
        case 'hex':
          this._hex(ctx, cx, cy, r); ctx.fill(); break;
        case 'diamond':
          ctx.beginPath();
          ctx.moveTo(cx, cy-r); ctx.lineTo(cx+r*0.65, cy);
          ctx.lineTo(cx, cy+r); ctx.lineTo(cx-r*0.65, cy);
          ctx.closePath(); ctx.fill(); break;
      }
      ctx.restore();
    });
  },

  _star(ctx, cx, cy, outerR, pts, ratio) {
    const innerR = outerR * ratio;
    ctx.beginPath();
    for (let i = 0; i < pts*2; i++) {
      const a = (i * Math.PI)/pts - Math.PI/2;
      const r = i%2===0 ? outerR : innerR;
      i===0 ? ctx.moveTo(cx+Math.cos(a)*r, cy+Math.sin(a)*r)
            : ctx.lineTo(cx+Math.cos(a)*r, cy+Math.sin(a)*r);
    }
    ctx.closePath();
  },

  _hex(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i=0; i<6; i++) {
      const a = (i*Math.PI)/3 - Math.PI/6;
      i===0 ? ctx.moveTo(cx+Math.cos(a)*r, cy+Math.sin(a)*r)
            : ctx.lineTo(cx+Math.cos(a)*r, cy+Math.sin(a)*r);
    }
    ctx.closePath();
  },

  /** Render the Hasticks thumbnail in the sidebar */
  renderHasticksThumb() {
    const thumb = document.getElementById('hasticks-thumb');
    if (!thumb || !this.hasticksCanvas) return;
    const src = this.hasticksCanvas;
    const ratio = src.height / src.width;
    const container = thumb.closest('.hasticks-preview-wrap');
    const w = container ? (container.clientWidth || 280) : 280;
    const h = Math.round(w * ratio);
    thumb.width  = w * 2;  // HiDPI
    thumb.height = h * 2;
    thumb.style.width  = w + 'px';
    thumb.style.height = h + 'px';
    const ctx = thumb.getContext('2d');
    ctx.scale(2, 2);
    ctx.drawImage(src, 0, 0, w, h);
  },

  /** Reset Hasticks page to generated default */
  resetHasticks() {
    this.hasticksCustom = null;
    this.buildHasticksCanvas();
    this.renderHasticksThumb();
    document.getElementById('hasticks-reset-btn').style.display = 'none';
    if (this.sheets.length) { this.computeSheets(); this.renderPreview(); }
  },

  /* ── 4. FILE INGESTION ─────────────────────────────────────── */

  onDragOver(e) { e.preventDefault(); },
  onDragLeave(e) { e.currentTarget.classList.remove('drag-over'); },
  onDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    this.handleFiles([...e.dataTransfer.files]);
  },
  onFileInput(e) {
    this.handleFiles([...e.target.files]);
    e.target.value = '';
  },

  onHasticksInput(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width  = img.naturalWidth;
        cv.height = img.naturalHeight;
        cv.getContext('2d').drawImage(img, 0, 0);
        this.hasticksCustom = cv;
        this.buildHasticksCanvas();
        this.renderHasticksThumb();
        document.getElementById('hasticks-reset-btn').style.display = 'block';
        if (this.sheets.length) { this.computeSheets(); this.renderPreview(); }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  },

  async handleFiles(files) {
    if (!files.length) return;

    const pdfs = files.filter(f => f.type==='application/pdf' || /\.pdf$/i.test(f.name));
    const imgs = files.filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(f.name));

    this.showProgress('Loading files…', 0);
    let newPages = [];

    try {
      if (pdfs.length > 0) {
        newPages = await this.loadPDF(pdfs[0]);
      } else if (imgs.length > 0) {
        const sorted = this.naturalSort([...imgs]);
        for (let i=0; i<sorted.length; i++) {
          this.updateProgress(`Loading "${sorted[i].name}"…`, (i/sorted.length)*80);
          const canvas = await this.loadImageFile(sorted[i]);
          newPages.push({ canvas, name: sorted[i].name, isHasticks: false });
        }
      }

      // Append to existing user pages (excluding the Hasticks entry)
      const existing = this.pages.filter(p => !p.isHasticks);
      this.pages = [...existing, ...newPages];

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

    // Wait for the worker blob URL to be ready (set up during init)
    if (this._workerReady) {
      await this._workerReady;
    }

    const buf = await file.arrayBuffer();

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
      this.updateProgress(`Rendering PDF page ${i} of ${pdf.numPages}…`, (i/pdf.numPages)*80);
      const pdfPage = await pdf.getPage(i);
      // ~200 DPI for initial raster (fast & sharp enough for preview + embedding)
      const scale    = 200 / 72;
      const viewport = pdfPage.getViewport({ scale });
      const cv = document.createElement('canvas');
      cv.width  = Math.round(viewport.width);
      cv.height = Math.round(viewport.height);
      await pdfPage.render({ canvasContext: cv.getContext('2d'), viewport }).promise;
      pages.push({ canvas: cv, name: `page_${String(i).padStart(3,'0')}`, isHasticks: false });
    }
    return pages;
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
    const { pageW, pageH, sheetW, sheetH, bleed } = this.settings;
    const cellW   = pageW + bleed * 2;
    const cellH   = pageH + bleed * 2;
    const cols    = Math.max(1, Math.floor(sheetW / cellW));
    const rows    = Math.max(1, Math.floor(sheetH / cellH));
    const pps     = cols * rows;
    const offsetX = (sheetW - cols * cellW) / 2;  // centering margin X
    const offsetY = (sheetH - rows * cellH) / 2;  // centering margin Y
    this.grid = { cols, rows, pps, cellW, cellH, offsetX, offsetY };
    return this.grid;
  },

  /* ── 6. CUT-&-STACK IMPOSITION (DUPLEX MIRRORING) ───────────── */

  /**
   * Build sheets array.
   *
   * Front side: pages flow L→R, T→B in sequence.
   *
   * Back side (long-edge flip / horizontal flip):
   *   When the printer flips on the long edge, the left and right
   *   columns swap. So for each row on the back, we reverse the
   *   column order. This ensures every cell on the back aligns
   *   perfectly behind its front counterpart after flipping.
   *
   *   Front row: [A] [B] [C]
   *   Back row:  [C'] [B'] [A']   ← reversed
   *   (where X' = page that backs X)
   *
   * The Hasticks marketing page is always the final entry, locking
   * it to the inner-back-cover position.
   */
  computeSheets() {
    if (!this.grid) this.computeGrid();
    const { cols, rows, pps } = this.grid;

    // Full page list: user pages + locked Hasticks at the end
    const allPages = [
      ...this.pages.filter(p => !p.isHasticks),
      { canvas: this.hasticksCanvas, name: 'HASTICKS_INNER_BACK', isHasticks: true },
    ];

    this.sheets = [];

    for (let start=0; start < allPages.length; start += pps) {
      const front = [];
      for (let i=0; i<pps; i++) {
        const idx = start + i;
        front.push(idx < allPages.length ? allPages[idx] : null);
      }

      // Mirror: reverse each row independently
      const back = [];
      for (let r=0; r<rows; r++) {
        const rowSlots = front.slice(r*cols, r*cols + cols);
        back.push(...rowSlots.slice().reverse());
      }

      this.sheets.push({
        sheetNum: this.sheets.length + 1,
        front,
        back,
      });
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

    this._renderSheet(ctx, slots, this.currentSide, pxPerIn, dispW, dispH);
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
   */
  _renderSheet(ctx, slots, side, pxPerIn, W, H) {
    const s = this.settings;
    const g = this.grid;

    // ── Paper background ──
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // ── Sheet edge indicator ──
    ctx.strokeStyle = 'rgba(0,0,0,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, W-1, H-1);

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

      // Bleed zone tint
      if (s.showBleed && s.bleed > 0) {
        ctx.fillStyle = 'rgba(255,220,180,0.20)';
        ctx.fillRect(cellX, cellY, g.cellW*pxPerIn, g.cellH*pxPerIn);
      }

      // Page content
      if (pageRef && pageRef.canvas) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(pgX, pgY, pgW, pgH);
        ctx.clip();
        ctx.drawImage(pageRef.canvas, pgX, pgY, pgW, pgH);
        ctx.restore();

        // Hasticks special overlay
        if (pageRef.isHasticks) {
          ctx.strokeStyle = 'rgba(212,175,55,0.65)';
          ctx.lineWidth   = 2;
          ctx.strokeRect(pgX + 1, pgY + 1, pgW - 2, pgH - 2);

          // Gold badge
          const badgeH = Math.max(14, pgH * 0.065);
          const badgeY = pgY;
          ctx.fillStyle = 'rgba(212,175,55,0.92)';
          ctx.fillRect(pgX, badgeY, pgW, badgeH);
          ctx.fillStyle = '#000';
          ctx.font = `700 ${badgeH * 0.55}px Inter, sans-serif`;
          ctx.textAlign    = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★ HASTICKS — Inner Back Cover', pgX + pgW/2, badgeY + badgeH/2);
        }
      } else {
        // Empty slot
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
      }

      // Page number
      if (s.showNums && pageRef && !pageRef.isHasticks) {
        const allUser = this.pages.filter(p => !p.isHasticks);
        const pIdx    = allUser.indexOf(pageRef);
        if (pIdx >= 0) {
          ctx.fillStyle    = 'rgba(0,0,0,0.28)';
          ctx.font         = `700 ${Math.max(7, pgW*0.055)}px Inter, sans-serif`;
          ctx.textAlign    = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`${pIdx+1}`, pgX+4, pgY+4);
        }
      }

      // Crop marks
      if (s.showMarks) {
        this._drawCropMarks(ctx, pgX, pgY, pgW, pgH,
          MARK_LEN * pxPerIn, MARK_GAP * pxPerIn);
      }
    });

    // Punch guide
    if (s.showPunch) {
      this._drawPunchGuide(ctx, side, W, H, pxPerIn);
    }

    // Sheet footer label
    this._drawSheetLabel(ctx, W, H);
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

  /**
   * Draw punch/drill guide crosshair on the binding edge.
   * Front → center-left  |  Back → center-right
   */
  _drawPunchGuide(ctx, side, W, H, pxPerIn) {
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
      if (order === 'fronts_backs') {
        this.sheets.forEach(sh => pdfPages.push({ sh, side:'front' }));
        this.sheets.forEach(sh => pdfPages.push({ sh, side:'back'  }));
      } else {
        this.sheets.forEach(sh => {
          pdfPages.push({ sh, side:'front' });
          pdfPages.push({ sh, side:'back'  });
        });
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

        this._renderSheet(octx, slots, side, dpi, canvasW, canvasH);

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

        // Add vector punch guide on top
        if (doVector && savedPunch) {
          this._pdfPunchGuide(pdfPage, side, s, sheetWpt, sheetHpt);
        }
      }

      // Restore navigation state
      this.currentSheetIdx = savedIdx;
      this.currentSide     = savedSide;

      // Add CMYK OutputIntent
      if (doCMYK) this._addOutputIntent(pdfDoc, PDFName, PDFString);

      this.updateProgress('Serialising PDF…', 95);
      const pdfBytes = await pdfDoc.save();
      this.hideProgress();

      // Trigger download
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = filename + '.pdf';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);

    } catch (err) {
      this.hideProgress();
      console.error('PDF Export error:', err);
      alert('Export failed:\n' + err.message);
    } finally {
      document.getElementById('export-btn').disabled = false;
    }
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
      if (pageRef === undefined) return;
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

  /** Add vector punch guide to a PDF page */
  _pdfPunchGuide(pdfPage, side, s, sheetWpt, sheetHpt) {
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
      const hasH   = slots.some(s=>s?.isHasticks);
      det.innerHTML = `
        <div class="detail-row"><span>Filled slots</span><span>${filled} / ${this.grid.pps}</span></div>
        <div class="detail-row"><span>Empty slots</span><span>${this.grid.pps - filled}</span></div>
        <div class="detail-row"><span>Hasticks page</span><span class="${hasH?'green':''}">
          ${hasH ? '★ Present (inner back cover)' : 'Not on this side'}
        </span></div>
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
    const userPg = this.pages.filter(p=>!p.isHasticks).length;
    const total  = userPg + 1; // +1 Hasticks

    const set = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
    set('stat-pages',     `${userPg} + ★`);
    set('stat-grid',      this.grid ? `${this.grid.cols}×${this.grid.rows}` : '—');
    set('stat-pps',       this.grid ? this.grid.pps : '—');
    set('stat-sheets',    this.sheets.length > 0 ? this.sheets.length : '—');
    set('stat-pdf-pages', this.sheets.length > 0 ? this.sheets.length*2 : '—');
    set('stat-viewing',   this.sheets.length>0
      ? `S${this.currentSheetIdx+1} ${this.currentSide.toUpperCase()}`
      : '—');

    const hdr = document.getElementById('page-count-header');
    if (hdr) hdr.textContent = total > 1 ? `${total} pages  ·  ${this.sheets.length} sheets` : '';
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
    const userPg = this.pages.filter(p=>!p.isHasticks).length;
    const g = this.grid || { cols:0, rows:0, pps:0 };
    el.innerHTML = `
      <div class="detail-row"><span>User pages</span><span>${userPg}</span></div>
      <div class="detail-row"><span>Hasticks page</span><span class="accent">1 ★ (locked)</span></div>
      <div class="detail-row"><span>Total pages</span><span>${userPg+1}</span></div>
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

    const userPages = this.pages.filter(p=>!p.isHasticks);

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

      const num = document.createElement('div');
      num.className   = 'thumb-num';
      num.textContent = i+1;
      div.appendChild(num);

      grid.appendChild(div);
    });
  },

  applyPreset(value) {
    const P = {
      '4x6_12x18':      { pageW:4,   pageH:6,   sheetW:12, sheetH:18 },
      '4x6_13x19':      { pageW:4,   pageH:6,   sheetW:13, sheetH:19 },
      '4.5x6_12x18':    { pageW:6,   pageH:4.5, sheetW:12, sheetH:18 },
      '5.5x8.5_11x17':  { pageW:5.5, pageH:8.5, sheetW:11, sheetH:17 },
      '5.5x8.5_12x18':  { pageW:5.5, pageH:8.5, sheetW:12, sheetH:18 },
      '3x5_12x18':      { pageW:3,   pageH:5,   sheetW:12, sheetH:18 },
      '2.5x3.5_12x18':  { pageW:2.5, pageH:3.5, sheetW:12, sheetH:18 },
    };
    const p = P[value]; if (!p) return;
    document.getElementById('page-w').value  = p.pageW;
    document.getElementById('page-h').value  = p.pageH;
    document.getElementById('sheet-w').value = p.sheetW;
    document.getElementById('sheet-h').value = p.sheetH;
    this.onSettingsChange();
  },

  onSettingsChange() {
    const get = id => parseFloat(document.getElementById(id)?.value) || 0;
    const sel = id => document.getElementById(id)?.value || '';

    this.settings.pageW       = get('page-w')  || 4;
    this.settings.pageH       = get('page-h')  || 6;
    this.settings.sheetW      = get('sheet-w') || 12;
    this.settings.sheetH      = get('sheet-h') || 18;
    this.settings.bleed       = get('bleed')   || 0.125;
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
  showProgress(text, pct=0) {
    document.getElementById('progress-overlay').classList.add('visible');
    document.getElementById('progress-text').textContent = text;
    document.getElementById('progress-bar').style.width  = pct + '%';
    document.getElementById('progress-sub').textContent  = '';
  },
  updateProgress(text, pct) {
    document.getElementById('progress-text').textContent = text;
    document.getElementById('progress-bar').style.width  = pct + '%';
  },
  hideProgress() {
    document.getElementById('progress-overlay').classList.remove('visible');
  },

  /* ── 10. INITIALIZATION ─────────────────────────────────────── */
  init() {
    // Check library readiness
    this._checkLibraries();

    // Build Hasticks page
    this.buildHasticksCanvas(480, 720);
    // Defer thumb render until fonts are ready
    document.fonts.ready.then(() => this.renderHasticksThumb());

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
    ['show-bleed','show-marks','show-punch','show-nums'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', () => this.renderPreview());
    });

    // Header nav buttons
    document.getElementById('btn-back-nav')?.addEventListener('click', () => {
      this.goToStep(Math.max(1, this.currentStep - 1));
    });
    document.getElementById('btn-next-nav')?.addEventListener('click', () => {
      this.goToStep(Math.min(4, this.currentStep + 1));
    });

    // Resize handler
    window.addEventListener('resize', () => {
      if (this.sheets.length) this.renderPreview();
      this.renderHasticksThumb();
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
  _magPages:        [],   // ordered user pages in reading order
  _magTotalSpreads: 0,
  _magFlipping:     false,
  _magKeyHandler:   null,

  /**
   * Build the reading-order page list and open the magazine viewer.
   * Spread 0 = cover (right page only, left is blank back cover).
   * Spreads 1..N = pairs of pages.
   */
  openMagazine() {
    const userPages = this.pages.filter(p => !p.isHasticks);
    if (!userPages.length) return;

    // Reading order: all user pages in sequence
    this._magPages = userPages;

    // Spread count:
    // Spread 0 = cover (page 1 right-side, blank left)
    // Spreads 1..N = pairs of pages (pages 2-3, 4-5, …)
    // If even total, last spread is (last page left, blank right)
    const n = this._magPages.length;
    // Total spreads = 1 (cover) + ceil((n-1) / 2)
    this._magTotalSpreads = 1 + Math.ceil((n - 1) / 2);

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
      if (e.key === 'Escape')                               this.closeMagazine();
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

    let sumAspect = 0;
    let count = 0;
    for (const p of this._magPages) {
      if (p && p.canvas) {
        sumAspect += p.canvas.height / p.canvas.width;
        count++;
      }
    }
    let pageAspect = count > 0 ? (sumAspect / count) : (this.settings.pageH / this.settings.pageW);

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
      // Position: starts at the right edge of left page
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
   * We pre-render both the departing and arriving pages onto the flip card,
   * trigger CSS animation, then swap in the real canvases after it completes.
   */
  _magAnimate(targetSpread, direction) {
    this._magFlipping = true;
    const ANIM_MS = 420;

    const flipCard        = document.getElementById('mag-flip-card');
    const flipFront       = document.getElementById('mag-flip-canvas-front');
    const flipBack        = document.getElementById('mag-flip-canvas-back');
    const canvasLeft      = document.getElementById('mag-canvas-left');
    const canvasRight     = document.getElementById('mag-canvas-right');

    if (!flipCard || !flipFront || !flipBack) {
      // Fallback: instant switch
      this.magCurrentSpread = targetSpread;
      this._magRenderSpread(targetSpread);
      this._magUpdateInfo();
      this._magFlipping = false;
      return;
    }

    // For forward flip: the turning leaf shows the right page of current spread (front)
    //  and left page of next spread (back).
    // For backward flip: the turning leaf shows the left page of current spread (front)
    //  and right page of previous spread (back).
    const [curL, curR] = this._magGetSpreadPages(this.magCurrentSpread);
    const [nxtL, nxtR] = this._magGetSpreadPages(targetSpread);

    if (direction === 'forward') {
      // Flip card placed on RIGHT side, turns from right to left
      this._magDrawPageOnCanvas(flipFront, curR);  // departing right page
      this._magDrawPageOnCanvas(flipBack,  nxtL);  // arriving left page of next spread
      flipCard.style.left          = this._magPageW + 'px';
      flipCard.style.transformOrigin = 'left center';
    } else {
      // Flip card placed on LEFT side, turns from left to right
      this._magDrawPageOnCanvas(flipFront, curL);   // departing left page
      this._magDrawPageOnCanvas(flipBack,  nxtR);   // arriving right page of prev spread
      flipCard.style.left          = '0px';
      flipCard.style.transformOrigin = 'right center';
    }

    // Show flip card
    flipCard.classList.remove('flip-forward', 'flip-backward', 'animating');
    void flipCard.offsetWidth; // force reflow
    flipCard.classList.add('animating', direction === 'forward' ? 'flip-forward' : 'flip-backward');

    // Midway through: swap the underlying pages
    setTimeout(() => {
      this.magCurrentSpread = targetSpread;
      this._magRenderSpread(targetSpread);
      this._magUpdateInfo();
    }, ANIM_MS / 2);

    // End of animation: hide flip card
    setTimeout(() => {
      flipCard.classList.remove('animating', 'flip-forward', 'flip-backward');
      this._magFlipping = false;
    }, ANIM_MS);
  },

  /**
   * Get the [leftPage, rightPage] pair for a given spread index.
   * Returns null for blank pages.
   *
   * Spread 0 (cover): left = null (back cover blank), right = page[0]
   * Spread k (k ≥ 1): left = page[2k-1], right = page[2k]
   */
  _magGetSpreadPages(spreadIdx) {
    const pages = this._magPages;
    if (spreadIdx === 0) {
      return [null, pages[0] || null];
    }
    const leftIdx  = 1 + (spreadIdx - 1) * 2;
    const rightIdx = leftIdx + 1;
    return [
      leftIdx  < pages.length ? pages[leftIdx]  : null,
      rightIdx < pages.length ? pages[rightIdx] : null,
    ];
  },

  /** Get 1-based page numbers for display */
  _magGetSpreadNumbers(spreadIdx) {
    const [l, r] = this._magGetSpreadPages(spreadIdx);
    const pages  = this._magPages;
    const numOf  = p => p ? pages.indexOf(p) + 1 : null;
    return [numOf(l), numOf(r)];
  },

  /**
   * Render both page canvases for the current spread.
   * Updates page number badges.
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
   * The canvas must already be sized (width/height set).
   */
  _magDrawPageOnCanvas(canvas, pageObj) {
    if (!canvas) return;
    const W = canvas.width, H = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    if (!pageObj || !pageObj.canvas) {
      // Blank page — warm paper colour
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0,   '#f5f2ed');
      grad.addColorStop(1,   '#e8e5e0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle lines (ruled paper feel)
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

    // Draw the page content scaled to fill the canvas
    ctx.save();
    ctx.drawImage(pageObj.canvas, 0, 0, W, H);
    ctx.restore();
  },

  /** Update the page label and nav button states */
  _magUpdateInfo() {
    const s   = this.magCurrentSpread;
    const tot = this._magTotalSpreads;
    const n   = this._magPages.length;

    // Page label
    const [ln, rn] = this._magGetSpreadNumbers(s);
    let label;
    if (s === 0) {
      label = `Cover  (Page 1 of ${n})`;
    } else if (ln !== null && rn !== null) {
      label = `Pages ${ln}–${rn}  of ${n}`;
    } else if (ln !== null) {
      label = `Page ${ln}  of ${n}`;
    } else {
      label = `Spread ${s + 1} of ${tot}`;
    }
    const labelEl = document.getElementById('mag-page-label');
    if (labelEl) labelEl.textContent = label;

    // Nav buttons
    document.getElementById('mag-prev').disabled = (s === 0);
    document.getElementById('mag-next').disabled = (s >= tot - 1);
  },

  /** Build the filmstrip thumbnail strip */
  _magBuildFilmstrip() {
    const strip = document.getElementById('mag-filmstrip');
    if (!strip) return;
    strip.innerHTML = '';

    const THUMB_H = 56; // px
    
    let sumAspect = 0;
    let count = 0;
    for (const p of this._magPages) {
      if (p && p.canvas) {
        sumAspect += p.canvas.height / p.canvas.width;
        count++;
      }
    }
    const pageAspect = count > 0 ? (sumAspect / count) : (this.settings.pageH / this.settings.pageW);
    
    const thumbPageW = Math.round(THUMB_H / pageAspect);
    const thumbPageH = THUMB_H;

    for (let i = 0; i < this._magTotalSpreads; i++) {
      const [leftPage, rightPage] = this._magGetSpreadPages(i);
      const [lNum, rNum]          = this._magGetSpreadNumbers(i);

      const wrap = document.createElement('div');
      wrap.className = 'mag-thumb-spread';
      wrap.dataset.spread = i;
      wrap.title = i === 0 ? 'Cover' : (rNum ? `Pages ${lNum ?? '—'}–${rNum}` : `Page ${lNum}`);
      wrap.addEventListener('click', () => this.magGoToSpread(i));

      // Left thumb canvas
      const cL = document.createElement('canvas');
      cL.className   = 'mag-thumb-canvas';
      cL.width        = thumbPageW * 2;
      cL.height       = thumbPageH * 2;
      cL.style.width  = thumbPageW + 'px';
      cL.style.height = thumbPageH + 'px';
      this._magDrawPageOnCanvas(cL, leftPage);
      wrap.appendChild(cL);

      // Right thumb canvas
      const cR = document.createElement('canvas');
      cR.className   = 'mag-thumb-canvas';
      cR.width        = thumbPageW * 2;
      cR.height       = thumbPageH * 2;
      cR.style.width  = thumbPageW + 'px';
      cR.style.height = thumbPageH + 'px';
      this._magDrawPageOnCanvas(cR, rightPage);
      wrap.appendChild(cR);

      // Label
      const lbl = document.createElement('div');
      lbl.className   = 'mag-thumb-label';
      lbl.textContent = i === 0 ? 'Cover' : (rNum ? `${lNum || ''}–${rNum}` : `${lNum || ''}`);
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
