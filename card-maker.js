'use strict';
/* ============================================================
   PageMaker by AK — Card Maker Module
   card-maker.js — Custom Playing Card & UNO Card Engine

   Modules:
     1.  Constants & Deck Definitions
     2.  App State
     3.  Deck Configuration
     4.  File Ingestion (Face Images + Back Image)
     5.  Card Canvas Renderer (face + corner indices)
     6.  Sheet Imposition Engine (N-Up Duplex)
     7.  3D Box Mockup Renderer (Canvas 2D)
     8.  Card Fan Preview Renderer
     9.  PDF Export Engine (pdf-lib)
     10. UI Controller
     11. Progress Helpers
     12. Initialization
   ============================================================ */

/* ── 1. CONSTANTS & DECK DEFINITIONS ─────────────────────────── */
const IN_TO_PT = 72;
const MARK_LEN = 5  / 25.4;   // 5mm crop mark
const MARK_GAP = 2  / 25.4;   // 2mm gap
const RENDER_DPR = 2;

// Standard 52-card deck definition
const PLAYING_DECK = (() => {
  const suits  = [
    { symbol: '♠', name: 'Spades',   color: '#000', short: 'S' },
    { symbol: '♥', name: 'Hearts',   color: '#cc0000', short: 'H' },
    { symbol: '♦', name: 'Diamonds', color: '#cc0000', short: 'D' },
    { symbol: '♣', name: 'Clubs',    color: '#000', short: 'C' },
  ];
  const ranks  = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const cards  = [];
  suits.forEach(s => {
    ranks.forEach(r => {
      cards.push({ rank: r, suit: s.symbol, suitName: s.name, suitColor: s.color, label: `${r}${s.symbol}`, displayName: `${r} of ${s.name}` });
    });
  });
  return cards; // 52 cards
})();

// UNO deck definition (108 cards)
const UNO_DECK = (() => {
  const colors  = ['Red','Yellow','Green','Blue'];
  const numbers = ['0','1','1','2','2','3','3','4','4','5','5','6','6','7','7','8','8','9','9'];
  const actions = ['Skip','Skip','Reverse','Reverse','Draw Two','Draw Two'];
  const cards   = [];

  colors.forEach(c => {
    numbers.forEach(n => cards.push({ rank: n, suit: c, label: `${c} ${n}`, displayName: `${c} ${n}`, isUno: true }));
    actions.forEach(a => cards.push({ rank: a.substring(0,2), suit: c, label: `${c} ${a}`, displayName: `${c} ${a}`, isUno: true }));
  });
  // Wild cards
  for (let i = 0; i < 4; i++) cards.push({ rank: 'W',  suit: 'Wild', label: 'Wild',        displayName: 'Wild',           isUno: true, isWild: true });
  for (let i = 0; i < 4; i++) cards.push({ rank: 'W4', suit: 'Wild', label: 'Wild +4',     displayName: 'Wild Draw Four', isUno: true, isWild: true });
  return cards; // 108 cards
})();

const DECK_CONFIGS = {
  playing: {
    name: 'Standard 52-Card Deck',
    cardW:  2.5,
    cardH:  3.5,
    cornerR: 0.125,
    cards: PLAYING_DECK,
    totalCards: 52,
    defaultFileName: 'poker_deck_print',
  },
  uno: {
    name: 'UNO Deck (108 Cards)',
    cardW:  2.25,
    cardH:  3.5,
    cornerR: 0.1,
    cards: UNO_DECK,
    totalCards: 108,
    defaultFileName: 'uno_deck_print',
  },
};

const BOX_SCHEMES = {
  navy:    { bg: '#0d1b3e', accent: '#e8a838', text: '#e8d8a0', label: 'Navy & Gold' },
  black:   { bg: '#111114', accent: '#cccccc', text: '#f0f0f0', label: 'Midnight Black' },
  crimson: { bg: '#5c0000', accent: '#e8a838', text: '#e8d8a0', label: 'Crimson & Gold' },
  forest:  { bg: '#0a2e1a', accent: '#a8e888', text: '#c8f0b0', label: 'Forest Green' },
};

/* ── 2. APP STATE ────────────────────────────────────────────── */
const CardApp = {
  currentStep:   1,
  deckType:      'playing',         // 'playing' | 'uno'
  sheetSize:     '12x18',           // '12x18' | '13x19'
  uploadMode:    'bulk',            // 'bulk' | 'individual'
  boxScheme:     'navy',
  boxView:       '3d',              // '3d' | 'dieline' | 'sheet'
  boxLogoImg:    null,              // Image element for Hasticks or custom logo
  previewSide:   'front',
  previewSheetIdx: 0,

  // Uploaded data
  faceImages:    [],                // Array of {canvas, name, cardIndex}
  backCanvas:    null,              // Single canvas for back

  // Computed layout
  grid:          null,              // {cols, rows, pps, cellW, cellH, offsetX, offsetY}
  sheets:        [],                // [{front:[slots], back:[slots]}]

  // Mockup animation
  _mockupAnimFrame: null,
  _mockupAngle:     -0.42,

  /* ── 3. DECK CONFIGURATION ─────────────────────────────────── */

  setDeckType(type) {
    this.deckType = type;
    document.querySelectorAll('.deck-type-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`deck-${type}`)?.classList.add('active');
    this._updateDeckSpecs();
    this._computeGrid();
    this._updateStats();
    this._updateExportSummary();
    this._renderPreviewSheetIfReady();
  },

  setSheetSize(size) {
    this.sheetSize = size;
    document.querySelectorAll('.sheet-toggle-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`sheet-${size}`)?.classList.add('active');
    this._computeGrid();
    this._updateStats();
    this._updateExportSummary();
    this._renderPreviewSheetIfReady();
  },

  setUploadMode(mode) {
    this.uploadMode = mode;
    document.getElementById('tab-bulk')?.classList.toggle('active', mode === 'bulk');
    document.getElementById('tab-individual')?.classList.toggle('active', mode === 'individual');
    document.getElementById('mode-bulk').style.display = mode === 'bulk' ? '' : 'none';
    document.getElementById('mode-individual').style.display = mode === 'individual' ? '' : 'none';
    if (mode === 'individual') this._buildIndividualGrid();
  },

  setBoxScheme(scheme) {
    this.boxScheme = scheme;
    document.querySelectorAll('.color-scheme-btn').forEach(b => b.classList.remove('active'));
    event?.target?.closest('.color-scheme-btn')?.classList.add('active');
    this._drawMockup();
  },

  setBoxView(view) {
    this.boxView = view;
    document.querySelectorAll('#cm-mockup-preview .sheet-tab').forEach(b => b.classList.remove('active'));
    document.getElementById(`box-view-${view}`)?.classList.add('active');
    const legend = document.getElementById('box-view-legend');
    if (legend) legend.style.display = (view === 'dieline' || view === 'sheet') ? 'flex' : 'none';

    if (view === '3d') {
      if (document.getElementById('animate-box')?.checked) this._startMockupAnimation();
      else this._drawMockup();
    } else {
      this._stopMockupAnimation();
      this._drawMockup();
    }
  },

  initBoxLogo() {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.boxLogoImg = img;
      if (this.currentStep === 4) this._drawMockup();
    };
    img.onerror = () => {
      console.warn('Hasticks logo image load fallback');
    };
    img.src = 'hasticks_logo.png';
  },

  onBoxLogoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        this.boxLogoImg = img;
        const prev = document.getElementById('box-logo-img');
        if (prev) prev.src = ev.target.result;
        this._drawMockup();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  },

  resetHasticksLogo() {
    const prev = document.getElementById('box-logo-img');
    if (prev) prev.src = 'hasticks_logo.png';
    const brand = document.getElementById('box-brand-text');
    if (brand) brand.value = 'HASTICKS';
    const motto = document.getElementById('box-motto-text');
    if (motto) motto.value = 'PEEL | STICK | SMILE';
    this.initBoxLogo();
  },

  _getDeckConfig() {
    return DECK_CONFIGS[this.deckType];
  },

  _getSheetDims() {
    return this.sheetSize === '13x19' ? { w: 13, h: 19 } : { w: 12, h: 18 };
  },

  _getBleed() {
    return parseFloat(document.getElementById('card-bleed')?.value || '0.125');
  },

  _updateDeckSpecs() {
    const cfg = this._getDeckConfig();
    const el  = document.getElementById('deck-specs');
    if (!el) return;
    const bleed = this._getBleed();
    const sheet = this._getSheetDims();
    this._computeGrid();
    const g = this.grid;
    el.innerHTML = `
      <div class="detail-row"><span>Deck Name</span><span>${cfg.name}</span></div>
      <div class="detail-row"><span>Total Cards</span><span class="accent">${cfg.totalCards}</span></div>
      <div class="detail-row"><span>Card Size (Trim)</span><span>${cfg.cardW}" × ${cfg.cardH}"</span></div>
      <div class="detail-row"><span>Card Size (Bleed)</span><span>${(cfg.cardW + bleed*2).toFixed(4)}" × ${(cfg.cardH + bleed*2).toFixed(4)}"</span></div>
      <div class="detail-row"><span>Corner Radius</span><span>${cfg.cornerR}"</span></div>
      <div class="detail-row"><span>Cards per Sheet</span><span class="accent">${g ? g.pps : '—'}</span></div>
      <div class="detail-row"><span>Grid Layout</span><span>${g ? `${g.cols} × ${g.rows}` : '—'}</span></div>
      <div class="detail-row"><span>Sheets Required</span><span class="green">${g ? Math.ceil(cfg.totalCards / g.pps) : '—'}</span></div>
    `;
  },

  _computeGrid() {
    const cfg   = this._getDeckConfig();
    const sheet = this._getSheetDims();
    const bleed = this._getBleed();
    const cellW = cfg.cardW + bleed * 2;
    const cellH = cfg.cardH + bleed * 2;
    const cols  = Math.max(1, Math.floor(sheet.w / cellW));
    const rows  = Math.max(1, Math.floor(sheet.h / cellH));
    const pps   = cols * rows;
    const offsetX = (sheet.w - cols * cellW) / 2;
    const offsetY = (sheet.h - rows * cellH) / 2;
    this.grid = { cols, rows, pps, cellW, cellH, offsetX, offsetY };
    this._computeSheets();
    return this.grid;
  },

  _computeSheets() {
    if (!this.grid) return;
    const cfg   = this._getDeckConfig();
    const total = cfg.totalCards;
    const pps   = this.grid.pps;
    const { cols, rows } = this.grid;

    this.sheets = [];
    const cards = cfg.cards;

    for (let i = 0; i < total; i += pps * 2) {
      const frontSlots = [];
      const backSlots  = [];

      for (let j = 0; j < pps; j++) {
        const idx = i + j;
        frontSlots.push(idx < total ? { cardIndex: idx, card: cards[idx], faceCanvas: this.faceImages[idx]?.canvas || null } : null);
      }
      for (let j = 0; j < pps; j++) {
        const idx = i + pps + j;
        backSlots.push(idx < total ? { cardIndex: idx, card: cards[idx], faceCanvas: this.faceImages[idx]?.canvas || null } : null);
      }

      // Reverse back rows for duplex registration (long-edge flip)
      const reversedBack = [];
      for (let r = 0; r < rows; r++) {
        const row = backSlots.slice(r * cols, (r + 1) * cols);
        row.reverse();
        reversedBack.push(...row);
      }

      this.sheets.push({ front: frontSlots, back: reversedBack });
    }
  },

  /* ── 4. FILE INGESTION ─────────────────────────────────────── */

  onFaceFileInput(e) {
    this._handleFaceFiles([...e.target.files]);
    e.target.value = '';
  },

  onBackFileInput(e) {
    const file = e.target.files[0];
    if (file) this._handleBackFile(file);
    e.target.value = '';
  },

  async _handleFaceFiles(files) {
    if (!files.length) return;
    const imgs = files.filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(f.name));
    if (!imgs.length) { alert('No image files found.'); return; }

    // Natural sort by filename
    imgs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

    const cfg = this._getDeckConfig();
    this._showProgress('Loading face images…', 0);

    for (let i = 0; i < imgs.length; i++) {
      this._updateProgress(`Loading "${imgs[i].name}"…`, (i / imgs.length) * 90);
      const canvas = await this._loadImageFile(imgs[i]);
      this.faceImages[i] = { canvas, name: imgs[i].name, cardIndex: i };
    }

    this._hideProgress();
    this._computeSheets();
    this._renderFaceThumbs();
    this._updateFaceCount();
    this._updateStats();
    this._updateExportSummary();
    this._renderPreviewSheetIfReady();
    this.markStepDone(2);
  },

  async _handleBackFile(file) {
    this._showProgress('Loading back image…', 0);
    const canvas = await this._loadImageFile(file);
    this.backCanvas = canvas;
    this._hideProgress();

    // Show preview in sidebar
    const bc = document.getElementById('back-canvas');
    const ph = document.getElementById('back-preview-placeholder');
    if (bc && ph) {
      bc.width  = canvas.width;
      bc.height = canvas.height;
      bc.getContext('2d').drawImage(canvas, 0, 0);
      bc.style.display = 'block';
      ph.style.display = 'none';
    }

    // Show metadata
    const meta = document.getElementById('back-preview-meta');
    if (meta) {
      meta.innerHTML = `<b>${file.name}</b><br>${canvas.width} × ${canvas.height}px<br>${(file.size / 1024).toFixed(0)} KB`;
    }

    // Update fan preview
    this._renderBackFan();
    this._updateStats();
    this.markStepDone(3);
  },

  _loadImageFile(file) {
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
        img.onerror = () => reject(new Error('Cannot load: ' + file.name));
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  clearFaces() {
    this.faceImages = [];
    this._computeSheets();
    this._renderFaceThumbs();
    this._updateFaceCount();
    this._updateStats();
    document.getElementById('face-thumb-grid').innerHTML = '';
    document.getElementById('face-thumbs-card').style.display = 'none';
    this._renderPreviewSheetIfReady();
  },

  /* ── 5. CARD CANVAS RENDERER ─────────────────────────────────── */

  /**
   * Draw a single card face onto a canvas context at (x, y) with dimensions (w, h).
   * Supports Standard Playing Cards (Ref 1) and UNO Cards (Ref 3).
   */
  _drawCardFace(ctx, slot, x, y, w, h, isExport = false) {
    if (slot && slot.card && slot.card.isUno) {
      this._drawUnoCardFace(ctx, slot, x, y, w, h, isExport);
      return;
    }

    const cfg = this._getDeckConfig();
    const showIndices  = document.getElementById('show-indices')?.checked  ?? true;
    const showSuits    = document.getElementById('show-suits')?.checked    ?? true;
    const roundCorners = document.getElementById('round-corners')?.checked ?? true;
    const r = roundCorners ? cfg.cornerR * (w / cfg.cardW) : 0;

    ctx.save();

    // 1. Rounded Card Outer Clip
    if (roundCorners && r > 0) {
      ctx.beginPath();
      this._roundRect(ctx, x, y, w, h, r);
      ctx.clip();
    }

    // 2. White Card Stock Base
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w, h);

    // 3. Framed Photo Artwork Area (Matching Ref 1: 12-Card Grid)
    // Left/Right margin ~16%, Top/Bottom margin ~10%
    const framePadX = w * 0.165;
    const framePadY = h * 0.105;
    const frameW    = w - framePadX * 2;
    const frameH    = h - framePadY * 2;
    const frameR    = w * 0.045; // Subtle rounded corners on inner photo

    if (slot && slot.faceCanvas) {
      ctx.save();
      ctx.beginPath();
      this._roundRect(ctx, x + framePadX, y + framePadY, frameW, frameH, frameR);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Aspect-fill / center crop into frame
      const img = slot.faceCanvas;
      const imgAspect = img.width / img.height;
      const frameAspect = frameW / frameH;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (imgAspect > frameAspect) {
        sw = img.height * frameAspect;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / frameAspect;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, x + framePadX, y + framePadY, frameW, frameH);
      ctx.restore();

      // Subtle inner frame border
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth   = 0.7;
      ctx.beginPath();
      this._roundRect(ctx, x + framePadX, y + framePadY, frameW, frameH, frameR);
      ctx.stroke();
      ctx.restore();

    } else if (slot && slot.card) {
      // Placeholder: elegant suit emblem in center frame
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.02)';
      ctx.beginPath();
      this._roundRect(ctx, x + framePadX, y + framePadY, frameW, frameH, frameR);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth   = 0.5;
      ctx.stroke();

      const card = slot.card;
      ctx.fillStyle    = card.suitColor || '#1a1a24';
      ctx.font         = `900 ${w * 0.32}px Inter, sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.suit || '♠', x + w / 2, y + h / 2);
      ctx.restore();
    }

    // 4. Corner Indices Overlay (Matching Ref 1: Rank on top, Suit symbol below)
    if (showIndices && slot && slot.card) {
      const card    = slot.card;
      const isRed   = card.suitColor === '#cc0000';
      const fgColor = isRed ? '#cc0000' : '#111116';
      const fsRank  = w * 0.125;   // Font size for rank
      const fsSuit  = w * 0.105;   // Font size for suit symbol
      const padX    = w * 0.055;   // Margin from left
      const padY    = h * 0.04;    // Margin from top

      // ── Top-Left Corner ──
      ctx.save();
      ctx.fillStyle    = fgColor;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'top';

      const rankCenterX = x + padX + fsRank * 0.38;
      ctx.font = `800 ${fsRank}px Inter, sans-serif`;
      ctx.fillText(card.rank, rankCenterX, y + padY);

      if (showSuits) {
        ctx.font = `700 ${fsSuit}px Inter, sans-serif`;
        ctx.fillText(card.suit || '', rankCenterX, y + padY + fsRank * 0.95);
      }
      ctx.restore();

      // ── Bottom-Right Corner (180° Inverted) ──
      ctx.save();
      ctx.translate(x + w - padX - fsRank * 0.38, y + h - padY);
      ctx.rotate(Math.PI);
      ctx.fillStyle    = fgColor;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'top';

      ctx.font = `800 ${fsRank}px Inter, sans-serif`;
      ctx.fillText(card.rank, 0, 0);

      if (showSuits) {
        ctx.font = `700 ${fsSuit}px Inter, sans-serif`;
        ctx.fillText(card.suit || '', 0, fsRank * 0.95);
      }
      ctx.restore();
    }

    ctx.restore();

    // 5. Card Trim Border (Preview only)
    if (!isExport) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.14)';
      ctx.lineWidth   = 0.5;
      if (roundCorners && r > 0) {
        ctx.beginPath();
        this._roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
        ctx.stroke();
      } else {
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      }
      ctx.restore();
    }
  },

  /**
   * Draw an authentic UNO card face (Matching Ref 3: UNO Deck Reference Sheet)
   */
  _drawUnoCardFace(ctx, slot, x, y, w, h, isExport = false) {
    const cfg = this._getDeckConfig();
    const roundCorners = document.getElementById('round-corners')?.checked ?? true;
    const r = roundCorners ? (cfg.cornerR || 0.1) * (w / (cfg.cardW || 2.25)) : 0;
    const card = slot.card;

    // Color Palette matching authentic UNO cards
    const UNO_COLORS = {
      Red:    '#d72638',
      Yellow: '#f5b700',
      Green:  '#2e8540',
      Blue:   '#0077c8',
      Wild:   '#1b1b1f',
    };
    const cardColor = UNO_COLORS[card.suit] || '#d72638';
    const isWild = card.suit === 'Wild' || card.isWild;

    ctx.save();

    // 1. Rounded Card Outer Clip
    if (roundCorners && r > 0) {
      ctx.beginPath();
      this._roundRect(ctx, x, y, w, h, r);
      ctx.clip();
    }

    // 2. Outer Card Solid Background
    ctx.fillStyle = cardColor;
    ctx.fillRect(x, y, w, h);

    // White pin-stripe border inside
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth   = Math.max(1, w * 0.02);
    const borderPad = w * 0.06;
    ctx.beginPath();
    this._roundRect(ctx, x + borderPad, y + borderPad, w - borderPad * 2, h - borderPad * 2, r * 0.75);
    ctx.stroke();

    // 3. Angled Center Oval Frame (Matching Ref 3)
    const ovalCenterX = x + w / 2;
    const ovalCenterY = y + h / 2;
    const ovalRadiusX = w * 0.38;
    const ovalRadiusY = h * 0.32;
    const ovalAngle   = -25 * (Math.PI / 180); // Tilted -25°

    ctx.save();
    ctx.translate(ovalCenterX, ovalCenterY);
    ctx.rotate(ovalAngle);

    // Oval path
    ctx.beginPath();
    ctx.ellipse(0, 0, ovalRadiusX, ovalRadiusY, 0, 0, Math.PI * 2);

    if (slot && slot.faceCanvas) {
      // User Custom Photo clipped inside tilted oval
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Undo rotation for photo so photo is upright
      ctx.rotate(-ovalAngle);
      const img = slot.faceCanvas;
      const imgAspect = img.width / img.height;
      const pW = w * 0.72;
      const pH = h * 0.62;
      const targetAspect = pW / pH;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (imgAspect > targetAspect) {
        sw = img.height * targetAspect;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / targetAspect;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, -pW / 2, -pH / 2, pW, pH);
      ctx.rotate(ovalAngle);

    } else if (isWild && card.rank === 'W') {
      // Wild 4-Quadrant Color Oval (Red, Blue, Yellow, Green)
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Draw 4 color quadrants
      const quadColors = ['#d72638', '#0077c8', '#f5b700', '#2e8540'];
      for (let q = 0; q < 4; q++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, ovalRadiusX * 0.9, q * (Math.PI / 2), (q + 1) * (Math.PI / 2));
        ctx.closePath();
        ctx.fillStyle = quadColors[q];
        ctx.fill();
      }

    } else {
      // Standard UNO White Center Oval
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Draw big tilted symbol/number in center
      ctx.fillStyle    = cardColor;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.font         = `900 italic ${w * 0.38}px Arial, Helvetica, sans-serif`;

      const rank = card.rank;
      if (rank === 'Skip' || rank === 'Sk') {
        ctx.font = `900 ${w * 0.34}px Arial, sans-serif`;
        ctx.fillText('⊘', 0, 0);
      } else if (rank === 'Reverse' || rank === 'Re') {
        ctx.font = `900 ${w * 0.32}px Arial, sans-serif`;
        ctx.fillText('⇄', 0, 0);
      } else if (rank === 'Draw Two' || rank === 'Dr' || rank === '+2') {
        ctx.font = `900 italic ${w * 0.28}px Arial, sans-serif`;
        ctx.fillText('+2', 0, 0);
      } else if (rank === 'W4' || rank === '+4') {
        ctx.fillStyle = '#111116';
        ctx.font      = `900 italic ${w * 0.32}px Arial, sans-serif`;
        ctx.fillText('+4', 0, 0);
      } else {
        ctx.fillText(rank, 0, 0);
      }
    }

    // Oval outline
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth   = 1;
    ctx.stroke();
    ctx.restore();

    // 4. Corner Numbers / Icons
    const rankLabel = card.rank === 'Skip' || card.rank === 'Sk' ? '⊘' :
                      card.rank === 'Reverse' || card.rank === 'Re' ? '⇄' :
                      card.rank === 'Draw Two' || card.rank === 'Dr' ? '+2' :
                      card.rank === 'W4' ? '+4' :
                      card.rank === 'W' ? '★' : card.rank;

    const fs = w * 0.14;
    const cPad = w * 0.08;

    // Top-left
    ctx.save();
    ctx.fillStyle    = '#ffffff';
    ctx.font         = `900 italic ${fs}px Arial, Helvetica, sans-serif`;
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowColor  = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur   = 3;
    ctx.fillText(rankLabel, x + cPad, y + cPad);
    ctx.restore();

    // Bottom-right (inverted)
    ctx.save();
    ctx.translate(x + w - cPad, y + h - cPad);
    ctx.rotate(Math.PI);
    ctx.fillStyle    = '#ffffff';
    ctx.font         = `900 italic ${fs}px Arial, Helvetica, sans-serif`;
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowColor  = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur   = 3;
    ctx.fillText(rankLabel, 0, 0);
    ctx.restore();

    ctx.restore();

    // 5. Trim outline
    if (!isExport) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth   = 0.5;
      if (roundCorners && r > 0) {
        ctx.beginPath();
        this._roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
        ctx.stroke();
      }
      ctx.restore();
    }
  },

  /** Draw a single card back onto ctx */
  _drawCardBack(ctx, x, y, w, h) {
    const cfg = this._getDeckConfig();
    const roundCorners = document.getElementById('round-corners')?.checked ?? true;
    const r = roundCorners ? cfg.cornerR * (w / cfg.cardW) : 0;
    const doMirror = document.getElementById('back-mirror')?.checked ?? false;

    ctx.save();
    if (roundCorners && r > 0) {
      ctx.beginPath();
      this._roundRect(ctx, x, y, w, h, r);
      ctx.clip();
    }

    if (this.backCanvas) {
      if (doMirror) {
        ctx.save();
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(this.backCanvas, 0, 0, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(this.backCanvas, x, y, w, h);
      }
    } else {
      // Default dark back pattern
      const scheme = BOX_SCHEMES[this.boxScheme];
      const grad   = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0,    scheme.bg);
      grad.addColorStop(0.5,  '#0f2850');
      grad.addColorStop(1,    scheme.bg);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Simple pattern
      ctx.strokeStyle = scheme.accent;
      ctx.lineWidth   = 0.5;
      ctx.globalAlpha = 0.25;
      for (let d = -w; d < w + h; d += 12) {
        ctx.beginPath();
        ctx.moveTo(x + d,     y);
        ctx.lineTo(x + d + h, y + h);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Center symbol
      ctx.fillStyle    = scheme.accent;
      ctx.font         = `900 ${w * 0.25}px Inter, serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha  = 0.6;
      ctx.fillText('PK', x + w / 2, y + h / 2);
      ctx.globalAlpha  = 1;
    }

    ctx.restore();
  },

  _roundRect(ctx, x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y,     x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x,     y + h, r);
    ctx.arcTo(x,     y + h, x,     y,     r);
    ctx.arcTo(x,     y,     x + w, y,     r);
    ctx.closePath();
  },

  /* ── 6. SHEET RENDERER ──────────────────────────────────────── */

  _renderSheet(ctx, slots, side, pxPerIn, W, H, isExport = false) {
    const cfg    = this._getDeckConfig();
    const g      = this.grid;
    const bleed  = this._getBleed();
    const showBleed = document.getElementById('cm-bleed-marks')?.checked ?? true;
    const showMarks = document.getElementById('cm-crop-marks')?.checked  ?? true;

    // Paper background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    if (!isExport) {
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
    }

    slots.forEach((slot, i) => {
      const col   = i % g.cols;
      const row   = Math.floor(i / g.cols);
      const cellX = (g.offsetX + col * g.cellW) * pxPerIn;
      const cellY = (g.offsetY + row * g.cellH) * pxPerIn;
      const blPx  = bleed * pxPerIn;
      const pgX   = cellX + blPx;
      const pgY   = cellY + blPx;
      const pgW   = cfg.cardW * pxPerIn;
      const pgH   = cfg.cardH * pxPerIn;

      // Bleed tint (preview only)
      if (!isExport && showBleed && bleed > 0) {
        ctx.fillStyle = 'rgba(255,210,160,0.18)';
        ctx.fillRect(cellX, cellY, g.cellW * pxPerIn, g.cellH * pxPerIn);
      }

      if (slot !== null) {
        if (side === 'front') {
          this._drawCardFace(ctx, slot, pgX, pgY, pgW, pgH, isExport);
        } else {
          this._drawCardBack(ctx, pgX, pgY, pgW, pgH);
        }
      } else {
        // Empty slot: clean white (for overrun slots)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cellX, cellY, g.cellW * pxPerIn, g.cellH * pxPerIn);
      }

      // Crop marks
      if (showMarks || isExport) {
        this._drawCropMarks(ctx, pgX, pgY, pgW, pgH, MARK_LEN * pxPerIn, MARK_GAP * pxPerIn);
      }
    });

    // Sheet label (preview only)
    if (!isExport) {
      const sheet = this._getSheetDims();
      const label = `PageMaker by AK  ·  ${sheet.w}"×${sheet.h}"  ·  ${side.toUpperCase()}  ·  ${cfg.name}`;
      ctx.save();
      ctx.fillStyle    = 'rgba(120,120,140,0.5)';
      ctx.font         = '400 9px Inter, sans-serif';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, W / 2, H - 4);
      ctx.restore();
    }
  },

  _drawCropMarks(ctx, px, py, pw, ph, markLen, markGap) {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth   = 0.7;
    ctx.setLineDash([]);

    [
      { cx: px,      cy: py,      dx: -1, dy: -1 },
      { cx: px + pw, cy: py,      dx:  1, dy: -1 },
      { cx: px,      cy: py + ph, dx: -1, dy:  1 },
      { cx: px + pw, cy: py + ph, dx:  1, dy:  1 },
    ].forEach(({ cx, cy, dx, dy }) => {
      ctx.beginPath(); ctx.moveTo(cx + dx * markGap, cy); ctx.lineTo(cx + dx * (markGap + markLen), cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy + dy * markGap); ctx.lineTo(cx, cy + dy * (markGap + markLen)); ctx.stroke();
    });
    ctx.restore();
  },

  /* ── 7. BOX PACKAGING & DIELINE ENGINE ──────────────────────── */

  _drawMockup() {
    const canvas = document.getElementById('mockup-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W   = canvas.width;
    const H   = canvas.height;

    ctx.clearRect(0, 0, W, H);

    if (this.boxView === 'dieline') {
      this._drawFlatDieline(ctx, W, H, false);
    } else if (this.boxView === 'sheet') {
      this._drawBoxImpositionSheet(ctx, W, H, false);
    } else {
      this._draw3DBox(ctx, W, H);
    }
  },

  /* ── 3D BOX ASSEMBLED RENDERER ── */
  _draw3DBox(ctx, W, H) {
    const scheme    = BOX_SCHEMES[this.boxScheme];
    const brandText = document.getElementById('box-brand-text')?.value || 'HASTICKS';
    const mottoText = document.getElementById('box-motto-text')?.value || 'PEEL | STICK | SMILE';
    const labelText = document.getElementById('box-label-text')?.value || '52 Custom Playing Cards';
    const showMinis = document.getElementById('show-miniatures')?.checked ?? true;

    // Background
    const bgGrad = ctx.createRadialGradient(W * 0.4, H * 0.4, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
    bgGrad.addColorStop(0, '#1c152b');
    bgGrad.addColorStop(0.6, '#0d0d18');
    bgGrad.addColorStop(1, '#050508');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Surface reflection
    const surfGrad = ctx.createLinearGradient(0, H * 0.65, 0, H);
    surfGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
    surfGrad.addColorStop(1, 'rgba(255,255,255,0.005)');
    ctx.fillStyle = surfGrad;
    ctx.fillRect(0, H * 0.65, W, H * 0.35);

    // Ground line
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.75);
    ctx.lineTo(W, H * 0.75);
    ctx.stroke();

    // 3D Isometric / Oblique projection
    const angle = this._mockupAngle || -0.42;
    const cosA  = Math.cos(angle);
    const sinA  = Math.sin(angle);

    const bH = H * 0.56;  // height
    const bW = W * 0.22;  // width
    const bD = W * 0.12;  // depth

    const ox = W * 0.48;
    const oy = H * 0.75;

    const BL = { x: ox,      y: oy };
    const BR = { x: ox + bW, y: oy };
    const TR = { x: ox + bW, y: oy - bH };
    const TL = { x: ox,      y: oy - bH };

    const DR  = { x: ox + bW + bD * 0.7, y: oy - bD * 0.3 };
    const DTR = { x: ox + bW + bD * 0.7, y: oy - bH - bD * 0.3 };
    const DTL = { x: ox + bD * 0.7,      y: oy - bH - bD * 0.3 };

    // ── Right Spine face ──
    ctx.beginPath();
    ctx.moveTo(BR.x, BR.y); ctx.lineTo(DR.x, DR.y);
    ctx.lineTo(DTR.x, DTR.y); ctx.lineTo(TR.x, TR.y);
    ctx.closePath();
    const rightGrad = ctx.createLinearGradient(BR.x, 0, DR.x, 0);
    rightGrad.addColorStop(0, this._lightenColor(scheme.bg, -0.15));
    rightGrad.addColorStop(1, this._lightenColor(scheme.bg, -0.3));
    ctx.fillStyle = rightGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth   = 1;
    ctx.stroke();

    // Spine text (motto)
    ctx.save();
    const spineMidX = (BR.x + DR.x) / 2;
    const spineMidY = (BR.y + DTR.y) / 2;
    ctx.translate(spineMidX, spineMidY);
    ctx.rotate(-Math.PI / 2 + (sinA * 0.3));
    ctx.fillStyle    = scheme.accent;
    ctx.font         = `700 ${bW * 0.08}px Inter, sans-serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha  = 0.85;
    ctx.fillText(mottoText.toUpperCase(), 0, 0);
    ctx.globalAlpha  = 1;
    ctx.restore();

    // ── Top Tuck Flap face ──
    ctx.beginPath();
    ctx.moveTo(TL.x, TL.y); ctx.lineTo(TR.x, TR.y);
    ctx.lineTo(DTR.x, DTR.y); ctx.lineTo(DTL.x, DTL.y);
    ctx.closePath();
    const topGrad = ctx.createLinearGradient(TL.x, TL.y, DTR.x, DTR.y);
    topGrad.addColorStop(0, this._lightenColor(scheme.bg, 0.25));
    topGrad.addColorStop(1, this._lightenColor(scheme.bg, 0.1));
    ctx.fillStyle = topGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.stroke();

    // Top flap logo / text
    ctx.save();
    const topMidX = (TL.x + DTR.x) / 2;
    const topMidY = (TL.y + DTR.y) / 2;
    ctx.fillStyle = scheme.accent;
    ctx.font      = `800 ${bW * 0.075}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(brandText.toUpperCase(), topMidX, topMidY);
    ctx.restore();

    // ── Front face ──
    ctx.beginPath();
    ctx.moveTo(BL.x, BL.y); ctx.lineTo(BR.x, BR.y);
    ctx.lineTo(TR.x, TR.y); ctx.lineTo(TL.x, TL.y);
    ctx.closePath();
    const frontGrad = ctx.createLinearGradient(BL.x, BL.y, BR.x, TR.y);
    frontGrad.addColorStop(0, scheme.bg);
    frontGrad.addColorStop(0.4, this._lightenColor(scheme.bg, 0.12));
    frontGrad.addColorStop(1, this._lightenColor(scheme.bg, 0.05));
    ctx.fillStyle = frontGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();

    // Gold decorative border
    ctx.strokeStyle = scheme.accent;
    ctx.lineWidth   = 1.5;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    const pb = 8;
    ctx.rect(BL.x + pb, TL.y + pb, bW - pb * 2, bH - pb * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.3;
    ctx.lineWidth   = 0.5;
    ctx.beginPath();
    ctx.rect(BL.x + pb + 3, TL.y + pb + 3, bW - pb * 2 - 6, bH - pb * 2 - 6);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const cx = (BL.x + BR.x) / 2;
    const cy = (TL.y + BL.y) / 2;

    // ── Hasticks Company Logo ──
    const logoY = TL.y + bH * 0.24;
    const logoR = bW * 0.22;

    if (this.boxLogoImg && this.boxLogoImg.complete && this.boxLogoImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, logoY, logoR, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(this.boxLogoImg, cx - logoR, logoY - logoR, logoR * 2, logoR * 2);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, logoY, logoR, 0, Math.PI * 2);
      ctx.strokeStyle = scheme.accent;
      ctx.lineWidth   = 1.5;
      ctx.shadowColor = scheme.accent;
      ctx.shadowBlur  = 10;
      ctx.stroke();
      ctx.restore();
    } else {
      // Fallback logo badge
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, logoY, logoR, 0, Math.PI * 2);
      const logoGrad = ctx.createRadialGradient(cx, logoY - logoR * 0.3, 0, cx, logoY, logoR);
      logoGrad.addColorStop(0, this._lightenColor(scheme.accent, 0.3));
      logoGrad.addColorStop(1, scheme.accent);
      ctx.fillStyle   = logoGrad;
      ctx.shadowColor = scheme.accent;
      ctx.shadowBlur  = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth   = 1;
      ctx.stroke();

      ctx.fillStyle    = '#1a1000';
      ctx.font         = `900 ${logoR * 0.65}px Inter, sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brandText.substring(0, 3).toUpperCase(), cx, logoY);
      ctx.restore();
    }

    // ── Brand Name Typography ──
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.font         = `900 ${bW * 0.13}px Inter, sans-serif`;
    ctx.fillStyle    = scheme.accent;
    ctx.shadowColor  = scheme.accent;
    ctx.shadowBlur   = 8;
    ctx.fillText(brandText.toUpperCase(), cx, logoY + logoR + bH * 0.08);
    ctx.shadowBlur = 0;

    // ── Motto / Tagline Banner ──
    const mottoY = logoY + logoR + bH * 0.17;
    ctx.font         = `700 ${bW * 0.075}px Inter, sans-serif`;
    ctx.fillStyle    = '#ffffff';
    ctx.globalAlpha  = 0.9;
    ctx.fillText(mottoText.toUpperCase(), cx, mottoY);
    ctx.globalAlpha  = 1;

    // ── Deck Title ──
    ctx.font      = `600 ${bW * 0.065}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(labelText.toUpperCase(), cx, mottoY + bH * 0.09);

    // Bottom spec
    ctx.font      = `500 ${bW * 0.052}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('52 POKER CARDS · 300 GSM', cx, BL.y - pb - 10);
    ctx.restore();

    // ── Ground shadow & spotlight ──
    ctx.save();
    ctx.globalAlpha = 0.4;
    const shadowGrad = ctx.createRadialGradient(cx, oy + 10, 0, cx, oy + 10, bW * 0.75);
    shadowGrad.addColorStop(0, 'rgba(0,0,0,0.6)');
    shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(cx + bD * 0.2, oy + 14, bW * 0.6, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  /* ── 2D FLAT DIELINE RENDERER (UNFOLDED NET) ── */
  _drawFlatDieline(ctx, W, H, isExport = false) {
    // Fill blueprint workspace background
    if (!isExport) {
      ctx.fillStyle = '#0e111a';
      ctx.fillRect(0, 0, W, H);

      // Subtle blueprint grid
      ctx.strokeStyle = 'rgba(80,168,255,0.04)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
    }

    // TB-000P Net dimensions for 52 Poker Cards (in inches):
    // Width: LeftSpine(0.75) + Front(2.55) + RightSpine(0.75) + Back(2.55) + Glue(0.45) = 7.05"
    // Height: TopTongue(0.60) + TopFlap(0.75) + Body(3.55) + BottomFlap(0.75) + BottomTongue(0.50) = 6.15"
    const netW = 7.05;
    const netH = 6.15;

    // Scale to fit canvas with margin
    const margin = isExport ? 40 : 60;
    const scale  = Math.min((W - margin * 2) / netW, (H - margin * 2) / netH);

    const ox = (W - netW * scale) / 2;
    const oy = (H - netH * scale) / 2;

    this._drawSingleBoxDieline(ctx, ox, oy, scale, isExport, true);
  },

  /* ── 12x18 PRESS SHEET IMPOSITION (2 BOXES PER SHEET) ── */
  _drawBoxImpositionSheet(ctx, W, H, isExport = false) {
    // 12" x 18" press sheet (Landscape: 18" wide x 12" high)
    const sheetW = 18;
    const sheetH = 12;

    const margin = isExport ? 20 : 40;
    const scale  = Math.min((W - margin * 2) / sheetW, (H - margin * 2) / sheetH);

    const sheetPxW = sheetW * scale;
    const sheetPxH = sheetH * scale;
    const ox = (W - sheetPxW) / 2;
    const oy = (H - sheetPxH) / 2;

    // Workspace background
    if (!isExport) {
      ctx.fillStyle = '#0b0d14';
      ctx.fillRect(0, 0, W, H);
    }

    // 12x18 Paper sheet
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox, oy, sheetPxW, sheetPxH);
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox, oy, sheetPxW, sheetPxH);

    // Two boxes side-by-side along the 18" width
    const netW = 7.05;
    const netH = 6.15;

    // Box 1 (Left)
    const box1Ox = ox + (sheetW * 0.26 - netW / 2) * scale;
    const box1Oy = oy + (sheetH / 2 - netH / 2) * scale;
    this._drawSingleBoxDieline(ctx, box1Ox, box1Oy, scale, isExport, false);

    // Box 2 (Right)
    const box2Ox = ox + (sheetW * 0.74 - netW / 2) * scale;
    const box2Oy = oy + (sheetH / 2 - netH / 2) * scale;
    this._drawSingleBoxDieline(ctx, box2Ox, box2Oy, scale, isExport, false);

    // Sheet Metadata and Crop marks
    ctx.save();
    ctx.fillStyle    = '#111118';
    ctx.font         = `700 ${Math.max(10, scale * 0.18)}px Inter, sans-serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('PageMaker by AK  ·  12" × 18" Tuck Box Press Sheet (2 Boxes per Sheet)  ·  HASTICKS 52-Card Poker Deck', ox + sheetPxW / 2, oy + 12);

    ctx.font      = `400 ${Math.max(8, scale * 0.13)}px Inter, sans-serif`;
    ctx.fillStyle = '#666677';
    ctx.fillText('Stock: 300–350 GSM C1S Artboard  ·  Solid Red Line = Die-Cut  ·  Dashed Blue Line = Score / Crease  ·  CMYK SWOP v2', ox + sheetPxW / 2, oy + sheetPxH - 24);

    // CMYK Color Control Bars at top margin
    const cmykColors = ['#00ffff','#ff00ff','#ffff00','#000000','#ff0000','#00ff00','#0000ff','#888888'];
    const barW = 16 * (scale / 60);
    const barH = 8 * (scale / 60);
    const barStartX = ox + (sheetPxW - cmykColors.length * (barW + 2)) / 2;
    cmykColors.forEach((col, idx) => {
      ctx.fillStyle = col;
      ctx.fillRect(barStartX + idx * (barW + 2), oy + 32, barW, barH);
    });

    // Sheet Corner Crop Marks
    const markLen = 12;
    const markPad = 8;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth   = 0.8;
    [
      { x: ox + markPad, y: oy + markPad, dx: 1, dy: 1 },
      { x: ox + sheetPxW - markPad, y: oy + markPad, dx: -1, dy: 1 },
      { x: ox + markPad, y: oy + sheetPxH - markPad, dx: 1, dy: -1 },
      { x: ox + sheetPxW - markPad, y: oy + sheetPxH - markPad, dx: -1, dy: -1 },
    ].forEach(m => {
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + m.dx * markLen, m.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x, m.y + m.dy * markLen); ctx.stroke();
    });

    ctx.restore();
  },

  /* ── CORE SINGLE TUCK BOX DIELINE RENDERER (EXACT TB-000P NET) ── */
  _drawSingleBoxDieline(ctx, ox, oy, scale, isExport, showAnnotations = true) {
    const isUno     = this.deckType === 'uno';
    const scheme    = isUno ? { bg: '#c4121a', accent: '#ffdd00', text: '#ffffff', label: 'UNO Red' } : BOX_SCHEMES[this.boxScheme];
    const brandText = document.getElementById('box-brand-text')?.value || 'HASTICKS';
    const mottoText = document.getElementById('box-motto-text')?.value || 'PEEL | STICK | SMILE';
    const labelText = document.getElementById('box-label-text')?.value || (isUno ? 'UNO Custom Deck (108 Cards)' : '52 Custom Playing Cards');

    const showCut    = document.getElementById('show-box-cut')?.checked    ?? true;
    const showCrease = document.getElementById('show-box-crease')?.checked ?? true;
    const showDims   = (document.getElementById('show-box-dims')?.checked  ?? true) && showAnnotations;
    const showBleed  = document.getElementById('show-box-bleed')?.checked ?? true;

    // Exact 52-card Poker Tuck Box Dimensions (in inches) — TB-000P Spec:
    const boxW = 2.55;  // front & back panel
    const boxH = 3.55;  // main body height
    const boxD = isUno ? 1.10 : 0.75;  // spine depth (adjusted for 108 vs 52 cards)
    const glueW = 0.45; // glue tab
    const topFlapH = boxD;
    const topTongueH = 0.60;
    const dustFlapH = 0.55;
    const bottomFlapH = boxD;
    const bottomTongueH = 0.50;
    const thumbR = 0.35;

    // Pixel dimensions:
    const wBox = boxW * scale;
    const hBox = boxH * scale;
    const dBox = boxD * scale;
    const wGlue = glueW * scale;
    const hTopFlap = topFlapH * scale;
    const hTopTongue = topTongueH * scale;
    const hDust = dustFlapH * scale;
    const hBottomFlap = bottomFlapH * scale;
    const hBottomTongue = bottomTongueH * scale;
    const rThumb = thumbR * scale;
    const cornerR = 0.25 * scale;
    const chamfer = 0.12 * scale;

    // X positions (left to right) — TB-000P Layout:
    // Left Side (X0-X1) -> Front (X1-X2) -> Right Side (X2-X3) -> Back (X3-X4) -> Glue Tab (X4-X5)
    const X0 = ox;                    // Left Side left
    const X1 = X0 + dBox;             // Left Side right / Front left
    const X2 = X1 + wBox;             // Front right / Right Side left
    const X3 = X2 + dBox;             // Right Side right / Back left
    const X4 = X3 + wBox;             // Back right / Glue Tab left
    const X5 = X4 + wGlue;            // Glue Tab right edge

    // Y positions (top to bottom):
    const Y_topTongue    = oy;
    const Y_topFlap      = Y_topTongue + hTopTongue;
    const Y_bodyTop      = Y_topFlap + hTopFlap;
    const Y_dustTop      = Y_bodyTop - hDust;
    const Y_bodyBottom   = Y_bodyTop + hBox;
    const Y_dustBottom   = Y_bodyBottom + hDust;
    const Y_bottomFlap   = Y_bodyBottom + hBottomFlap;
    const Y_bottomTongue = Y_bottomFlap + hBottomTongue;

    ctx.save();

    // ── 1. BLEED UNDERLAY (0.125") ──
    if (showBleed) {
      const bl = 0.125 * scale;
      ctx.fillStyle = 'rgba(232,168,56,0.06)';
      ctx.fillRect(X0 - bl, Y_topTongue - bl, (X5 - X0) + bl * 2, (Y_bottomTongue - Y_topTongue) + bl * 2);
    }

    // ── 2. PANEL BACKGROUNDS & ARTWORK ──

    // 2a. Left Side Panel (Side 1) [X0, X1]
    ctx.fillStyle = scheme.bg;
    ctx.fillRect(X0, Y_bodyTop, dBox, hBox);
    ctx.save();
    ctx.translate(X0 + dBox / 2, Y_bodyTop + hBox / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = scheme.accent;
    ctx.font      = `800 ${Math.max(8, scale * 0.14)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`★ ${brandText.toUpperCase()} · ${isUno ? 'UNO DECK' : '52 PLAYING CARDS'} ★`, 0, 0);
    ctx.restore();

    // Left Dust Flaps (Top & Bottom)
    ctx.fillStyle = this._lightenColor(scheme.bg, -0.06);
    ctx.fillRect(X0, Y_dustTop, dBox, hDust);
    ctx.fillRect(X0, Y_bodyBottom, dBox, hDust);

    // 2b. Front Panel [X1, X2]
    ctx.fillStyle = scheme.bg;
    ctx.fillRect(X1, Y_bodyTop, wBox, hBox);

    // Front Decorative Framing
    ctx.strokeStyle = scheme.accent;
    ctx.lineWidth   = 1.5;
    ctx.globalAlpha = 0.8;
    const pad = 8 * (scale / 85);
    ctx.strokeRect(X1 + pad, Y_bodyTop + pad, wBox - pad * 2, hBox - pad * 2);
    ctx.globalAlpha = 0.35;
    ctx.strokeRect(X1 + pad + 3, Y_bodyTop + pad + 3, wBox - pad * 2 - 6, hBox - pad * 2 - 6);
    ctx.globalAlpha = 1;

    const frontCx = X1 + wBox / 2;

    // Hasticks Logo on Front
    const logoR = wBox * 0.22;
    const logoY = Y_bodyTop + hBox * 0.26;

    if (this.boxLogoImg && this.boxLogoImg.complete && this.boxLogoImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(frontCx, logoY, logoR, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(this.boxLogoImg, frontCx - logoR, logoY - logoR, logoR * 2, logoR * 2);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(frontCx, logoY, logoR, 0, Math.PI * 2);
      ctx.strokeStyle = scheme.accent;
      ctx.lineWidth   = 1.5;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = scheme.accent;
      ctx.beginPath();
      ctx.arc(frontCx, logoY, logoR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.font      = `900 ${logoR * 0.7}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brandText.substring(0, 3), frontCx, logoY);
    }

    // Front Panel Typography
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';

    // Brand Name
    ctx.font      = `900 ${Math.max(10, scale * 0.22)}px Inter, sans-serif`;
    ctx.fillStyle = scheme.accent;
    ctx.fillText(brandText.toUpperCase(), frontCx, logoY + logoR + hBox * 0.08);

    // Motto Tagline Ribbon ("PEEL | STICK | SMILE")
    ctx.font      = `800 ${Math.max(8, scale * 0.13)}px Inter, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(mottoText.toUpperCase(), frontCx, logoY + logoR + hBox * 0.17);

    // Deck Title
    ctx.font      = `600 ${Math.max(7, scale * 0.11)}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(labelText.toUpperCase(), frontCx, logoY + logoR + hBox * 0.25);

    // Bottom Spec Text
    ctx.font      = `500 ${Math.max(6, scale * 0.09)}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText(isUno ? 'UNO SIZE · 108 CARDS · 300 GSM' : 'POKER SIZE · 300 GSM PREMIUM LINEN', frontCx, Y_bodyBottom - pad - 6);
    ctx.restore();

    // 2c. Top Tuck Flap (Above Front Panel) [X1, X2]
    ctx.fillStyle = this._lightenColor(scheme.bg, 0.08);
    ctx.fillRect(X1, Y_topFlap, wBox, hTopFlap);
    ctx.fillStyle = scheme.accent;
    ctx.font      = `800 ${Math.max(8, scale * 0.13)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${brandText.toUpperCase()} · TOP`, frontCx, Y_topFlap + hTopFlap / 2);

    // Top Tuck Tongue (Above Top Flap) [X1, X2]
    ctx.fillStyle = this._lightenColor(scheme.bg, 0.14);
    ctx.beginPath();
    ctx.moveTo(X1, Y_topFlap);
    ctx.lineTo(X1, Y_topTongue + cornerR);
    ctx.arcTo(X1, Y_topTongue, X1 + cornerR, Y_topTongue, cornerR);
    ctx.lineTo(X2 - cornerR, Y_topTongue);
    ctx.arcTo(X2, Y_topTongue, X2, Y_topTongue + cornerR, cornerR);
    ctx.lineTo(X2, Y_topFlap);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font      = `700 ${Math.max(7, scale * 0.1)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(mottoText.toUpperCase(), frontCx, Y_topTongue + hTopTongue / 2);

    // 2d. Right Side Panel (Side 2) [X2, X3]
    ctx.fillStyle = scheme.bg;
    ctx.fillRect(X2, Y_bodyTop, dBox, hBox);
    ctx.save();
    ctx.translate(X2 + dBox / 2, Y_bodyTop + hBox / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = scheme.accent;
    ctx.font      = `800 ${Math.max(8, scale * 0.14)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`★ ${mottoText.toUpperCase()} ★`, 0, 0);
    ctx.restore();

    // Right Dust Flaps (Top & Bottom)
    ctx.fillStyle = this._lightenColor(scheme.bg, -0.06);
    ctx.fillRect(X2, Y_dustTop, dBox, hDust);
    ctx.fillRect(X2, Y_bodyBottom, dBox, hDust);

    // 2e. Back Panel [X3, X4]
    ctx.fillStyle = scheme.bg;
    ctx.fillRect(X3, Y_bodyTop, wBox, hBox);

    const backCx = X3 + wBox / 2;

    // Card Back Preview Artwork on Back Panel
    if (this.backCanvas) {
      const bPad = 10 * (scale / 85);
      ctx.drawImage(this.backCanvas, X3 + bPad, Y_bodyTop + bPad, wBox - bPad * 2, hBox * 0.55);
    } else {
      ctx.save();
      ctx.strokeStyle = 'rgba(232,168,56,0.15)';
      ctx.lineWidth   = 0.5;
      for (let d = -wBox; d < wBox + hBox; d += 10) {
        ctx.beginPath();
        ctx.moveTo(X3 + d, Y_bodyTop);
        ctx.lineTo(X3 + d + hBox * 0.55, Y_bodyTop + hBox * 0.55);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Back Panel Typography & Barcode
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.font         = `800 ${Math.max(9, scale * 0.15)}px Inter, sans-serif`;
    ctx.fillStyle    = scheme.accent;
    ctx.fillText(brandText.toUpperCase(), backCx, Y_bodyBottom - hBox * 0.32);

    ctx.font      = `600 ${Math.max(7, scale * 0.11)}px Inter, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(mottoText.toUpperCase(), backCx, Y_bodyBottom - hBox * 0.24);

    // Barcode Simulation
    const bcW = wBox * 0.6;
    const bcH = hBox * 0.1;
    const bcX = backCx - bcW / 2;
    const bcY = Y_bodyBottom - bcH - pad - 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bcX, bcY, bcW, bcH);
    ctx.fillStyle = '#000000';
    for (let bx = bcX + 4; bx < bcX + bcW - 4; bx += 3) {
      ctx.fillRect(bx, bcY + 2, (bx % 2 === 0 ? 1.5 : 1), bcH - 4);
    }
    ctx.restore();

    // 2f. Bottom Flap & Tongue (Below Back Panel) [X3, X4]
    ctx.fillStyle = this._lightenColor(scheme.bg, 0.08);
    ctx.fillRect(X3, Y_bodyBottom, wBox, hBottomFlap);
    ctx.fillStyle = scheme.accent;
    ctx.font      = `800 ${Math.max(8, scale * 0.13)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${brandText.toUpperCase()} · BOTTOM`, backCx, Y_bodyBottom + hBottomFlap / 2);

    ctx.fillStyle = this._lightenColor(scheme.bg, 0.14);
    ctx.beginPath();
    ctx.moveTo(X3, Y_bottomFlap);
    ctx.lineTo(X3, Y_bottomTongue - cornerR);
    ctx.arcTo(X3, Y_bottomTongue, X3 + cornerR, Y_bottomTongue, cornerR);
    ctx.lineTo(X4 - cornerR, Y_bottomTongue);
    ctx.arcTo(X4, Y_bottomTongue, X4, Y_bottomTongue - cornerR, cornerR);
    ctx.lineTo(X4, Y_bottomFlap);
    ctx.closePath();
    ctx.fill();

    // 2g. Glue Tab Panel (Attached to Right of Back Panel) [X4, X5]
    ctx.fillStyle = '#1e1e28';
    ctx.fillRect(X4, Y_bodyTop, wGlue, hBox);

    // Glue Hatch Pattern
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth   = 0.7;
    for (let d = -hBox; d < wGlue + hBox; d += 8) {
      ctx.beginPath();
      ctx.moveTo(X4 + Math.max(0, d), Y_bodyTop + Math.max(0, -d));
      ctx.lineTo(X4 + Math.min(wGlue, d + hBox), Y_bodyTop + Math.min(hBox, hBox - d));
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(X4 + wGlue / 2, Y_bodyTop + hBox / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font      = `700 ${Math.max(6.5, scale * 0.09)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GLUE AREA. PLEASE EXTEND YOUR DESIGN HERE FOR PRINT BLEEDING.', 0, 0);
    ctx.restore();

    // ── 3. CREASE / SCORE LINES (DASHED BLUE #3090e8) ──
    if (showCrease) {
      ctx.save();
      ctx.strokeStyle = '#3090e8';
      ctx.lineWidth   = 1.5;
      ctx.setLineDash([5, 3]);

      // Vertical crease lines
      [X1, X2, X3, X4].forEach(x => {
        ctx.beginPath(); ctx.moveTo(x, Y_bodyTop); ctx.lineTo(x, Y_bodyBottom); ctx.stroke();
      });

      // Horizontal crease lines:
      // Body top fold: along Left Side, Front, Right Side, and Back (except thumb notch)
      ctx.beginPath(); ctx.moveTo(X0, Y_bodyTop); ctx.lineTo(X3, Y_bodyTop); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X3, Y_bodyTop); ctx.lineTo(backCx - rThumb, Y_bodyTop); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(backCx + rThumb, Y_bodyTop); ctx.lineTo(X4, Y_bodyTop); ctx.stroke();

      // Body bottom fold: along Left Side, Front, Right Side, Back
      ctx.beginPath(); ctx.moveTo(X0, Y_bodyBottom); ctx.lineTo(X4, Y_bodyBottom); ctx.stroke();

      // Top tongue fold
      ctx.beginPath(); ctx.moveTo(X1, Y_topFlap); ctx.lineTo(X2, Y_topFlap); ctx.stroke();
      // Bottom tongue fold
      ctx.beginPath(); ctx.moveTo(X3, Y_bottomFlap); ctx.lineTo(X4, Y_bottomFlap); ctx.stroke();

      ctx.restore();
    }

    // ── 4. CUT LINES (SOLID RED #e84040) ──
    if (showCut) {
      ctx.save();
      ctx.strokeStyle = '#e84040';
      ctx.lineWidth   = 1.6;
      ctx.setLineDash([]);

      ctx.beginPath();
      // 1. Left Side Top Dust Flap
      ctx.moveTo(X0, Y_bodyTop);
      ctx.lineTo(X0, Y_dustTop + chamfer);
      ctx.lineTo(X0 + chamfer, Y_dustTop);
      ctx.lineTo(X1, Y_dustTop);
      ctx.lineTo(X1, Y_bodyTop);

      // 2. Front Top Tuck Flap & Rounded Tongue
      ctx.lineTo(X1, Y_topFlap);
      ctx.lineTo(X1, Y_topTongue + cornerR);
      ctx.arcTo(X1, Y_topTongue, X1 + cornerR, Y_topTongue, cornerR);
      ctx.lineTo(X2 - cornerR, Y_topTongue);
      ctx.arcTo(X2, Y_topTongue, X2, Y_topTongue + cornerR, cornerR);
      ctx.lineTo(X2, Y_topFlap);
      ctx.lineTo(X2, Y_bodyTop);

      // 3. Right Top Dust Flap
      ctx.lineTo(X2, Y_dustTop);
      ctx.lineTo(X3 - chamfer, Y_dustTop);
      ctx.lineTo(X3, Y_dustTop + chamfer);
      ctx.lineTo(X3, Y_bodyTop);

      // 4. Back Top Edge with Thumb Notch Arc
      ctx.lineTo(backCx - rThumb, Y_bodyTop);
      ctx.arc(backCx, Y_bodyTop, rThumb, Math.PI, 0, true);
      ctx.lineTo(X4, Y_bodyTop);

      // 5. Glue Tab (far right edge)
      ctx.lineTo(X5, Y_bodyTop + chamfer);
      ctx.lineTo(X5, Y_bodyBottom - chamfer);
      ctx.lineTo(X4, Y_bodyBottom);

      // 6. Back Bottom Flap & Rounded Tongue
      ctx.lineTo(X4, Y_bottomFlap);
      ctx.lineTo(X4, Y_bottomTongue - cornerR);
      ctx.arcTo(X4, Y_bottomTongue, X4 - cornerR, Y_bottomTongue, cornerR);
      ctx.lineTo(X3 + cornerR, Y_bottomTongue);
      ctx.arcTo(X3, Y_bottomTongue, X3, Y_bottomTongue - cornerR, cornerR);
      ctx.lineTo(X3, Y_bottomFlap);
      ctx.lineTo(X3, Y_bodyBottom);

      // 7. Right Bottom Dust Flap
      ctx.lineTo(X3, Y_dustBottom - chamfer);
      ctx.lineTo(X3 - chamfer, Y_dustBottom);
      ctx.lineTo(X2, Y_dustBottom);
      ctx.lineTo(X2, Y_bodyBottom);

      // 8. Front Bottom Edge
      ctx.lineTo(X1, Y_bodyBottom);

      // 9. Left Bottom Dust Flap
      ctx.lineTo(X1, Y_dustBottom);
      ctx.lineTo(X0 + chamfer, Y_dustBottom);
      ctx.lineTo(X0, Y_dustBottom - chamfer);
      ctx.lineTo(X0, Y_bodyBottom);

      // 10. Left Side outer edge back to top
      ctx.lineTo(X0, Y_bodyTop);

      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // ── 5. BLUEPRINT HEADER & ANNOTATIONS (MATCHING REF 2: TB-000P) ──
    if (showAnnotations) {
      ctx.save();

      // Top Blueprint Header
      ctx.fillStyle    = '#2d84d6';
      ctx.font         = `700 ${Math.max(9, scale * 0.17)}px Inter, sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`Tuck box die line for plastic card stock playing cards (${isUno ? 'UNO size card 2.25" × 3.5"' : 'Poker size card 2.5" × 3.5"'})`, (X0 + X5) / 2, Y_topTongue - 28);

      ctx.fillStyle = '#d03030';
      ctx.font      = `600 ${Math.max(8, scale * 0.13)}px Inter, sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText('Printed side', X5, Y_topTongue - 28);
      ctx.fillText('TB-000P', X5, Y_topTongue - 14);

      // Bleed instruction arrow
      ctx.fillStyle = '#d03030';
      ctx.strokeStyle = '#d03030';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 2]);
      ctx.font = `500 ${Math.max(7, scale * 0.11)}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.beginPath();
      ctx.moveTo(X2 + 10, Y_topFlap - 4);
      ctx.lineTo(X2 + 40, Y_topFlap - 4);
      ctx.stroke();
      ctx.fillText('This area is for color bleeding.', X2 + 45, Y_topFlap - 8);
      ctx.fillText('Please extend your design to this area', X2 + 45, Y_topFlap + 4);

      // Dimension Arrows
      if (showDims) {
        ctx.strokeStyle = '#40a0e8';
        ctx.fillStyle   = '#40a0e8';
        ctx.lineWidth   = 0.8;
        ctx.setLineDash([]);
        ctx.font        = `600 ${Math.max(7, scale * 0.1)}px var(--mono), monospace`;
        ctx.textAlign   = 'center';

        // Width annotations (bottom)
        const dimY = Y_bottomTongue + 18;
        this._drawDimArrow(ctx, X0, dimY, X1, dimY, `Spine: ${boxD}"`);
        this._drawDimArrow(ctx, X1, dimY, X2, dimY, `Front: ${boxW}"`);
        this._drawDimArrow(ctx, X2, dimY, X3, dimY, `Spine: ${boxD}"`);
        this._drawDimArrow(ctx, X3, dimY, X4, dimY, `Back: ${boxW}"`);
        this._drawDimArrow(ctx, X4, dimY, X5, dimY, `Glue: ${glueW}"`);

        // Height annotation (right)
        const dimX = X5 + 24;
        this._drawDimArrowVert(ctx, dimX, Y_bodyTop, dimX, Y_bodyBottom, `Body: ${boxH}" [90.2mm]`);
        this._drawDimArrowVert(ctx, dimX, Y_topTongue, dimX, Y_bodyTop, `Top Lid: ${(topFlapH + topTongueH).toFixed(2)}"`);
        this._drawDimArrowVert(ctx, dimX + 28, Y_topTongue, dimX + 28, Y_bottomTongue, `Total Net: 6.15" [156mm]`);
      }

      ctx.restore();
    }

    ctx.restore();
  },

  _drawDimArrow(ctx, x1, y, x2, y2, label) {
    ctx.beginPath();
    ctx.moveTo(x1, y); ctx.lineTo(x2, y);
    ctx.moveTo(x1, y - 4); ctx.lineTo(x1, y + 4);
    ctx.moveTo(x2, y - 4); ctx.lineTo(x2, y + 4);
    ctx.stroke();
    ctx.fillText(label, (x1 + x2) / 2, y - 5);
  },

  _drawDimArrowVert(ctx, x, y1, x2, y2, label) {
    ctx.beginPath();
    ctx.moveTo(x, y1); ctx.lineTo(x, y2);
    ctx.moveTo(x - 4, y1); ctx.lineTo(x + 4, y1);
    ctx.moveTo(x - 4, y2); ctx.lineTo(x + 4, y2);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 12, (y1 + y2) / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  },

  _lightenColor(hex, amount) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r   = Math.min(255, Math.max(0, (num >> 16) + Math.round(amount * 255)));
    const g   = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(amount * 255)));
    const b   = Math.min(255, Math.max(0, (num & 0xff) + Math.round(amount * 255)));
    return `rgb(${r},${g},${b})`;
  },

  _startMockupAnimation() {
    const doAnimate = document.getElementById('animate-box')?.checked ?? true;
    if (!doAnimate || this.boxView !== '3d') { this._drawMockup(); return; }

    let t = 0;
    const animate = () => {
      t += 0.008;
      this._mockupAngle = -0.42 + Math.sin(t) * 0.18;
      this._drawMockup();
      this._mockupAnimFrame = requestAnimationFrame(animate);
    };
    if (this._mockupAnimFrame) cancelAnimationFrame(this._mockupAnimFrame);
    this._mockupAnimFrame = requestAnimationFrame(animate);
  },

  _stopMockupAnimation() {
    if (this._mockupAnimFrame) {
      cancelAnimationFrame(this._mockupAnimFrame);
      this._mockupAnimFrame = null;
    }
  },

  refreshMockup() {
    this._stopMockupAnimation();
    this._drawMockup();
    if (this.boxView === '3d' && document.getElementById('animate-box')?.checked) {
      this._startMockupAnimation();
    }
  },

  /* ── DOWNLOAD 12x18 BOX PRINT SHEET (PDF - 300 DPI) ── */
  async downloadBoxSheetPDF() {
    if (typeof PDFLib === 'undefined') { alert('pdf-lib library not loaded.'); return; }
    this._showProgress('Rendering 12×18 Box Print Sheet (300 DPI)…', 10);

    try {
      const { PDFDocument, PDFName, PDFString } = PDFLib;
      const pdfDoc = await PDFDocument.create();

      // 12" x 18" in PDF points (Landscape: 18" wide x 12" high)
      const sheetWpt = 18 * IN_TO_PT; // 1296 pt
      const sheetHpt = 12 * IN_TO_PT; // 864 pt

      const dpi = 300;
      const canvasW = Math.round(18 * dpi); // 5400 px
      const canvasH = Math.round(12 * dpi); // 3600 px

      this._updateProgress('Rasterising 2-Up tuck box dielines at 300 DPI…', 40);

      const off = document.createElement('canvas');
      off.width = canvasW;
      off.height = canvasH;
      const ctx = off.getContext('2d');

      this._drawBoxImpositionSheet(ctx, canvasW, canvasH, true);

      this._updateProgress('Embedding high-res artwork into PDF…', 75);
      const jpgBytes = await this._canvasToJpeg(off, 0.95);
      const img      = await pdfDoc.embedJpg(jpgBytes);
      const pdfPage  = pdfDoc.addPage([sheetWpt, sheetHpt]);
      pdfPage.drawImage(img, { x: 0, y: 0, width: sheetWpt, height: sheetHpt });

      // Add CMYK OutputIntent
      this._addOutputIntent(pdfDoc, PDFName, PDFString);

      this._updateProgress('Serialising print-ready PDF…', 92);
      const pdfBytes = await pdfDoc.save();
      this._hideProgress();

      const filename = 'hasticks_52card_box_12x18_print.pdf';
      const blob     = new Blob([pdfBytes], { type: 'application/pdf' });
      const blobUrl  = URL.createObjectURL(blob);
      const sizeStr  = (pdfBytes.byteLength / (1024 * 1024)).toFixed(2) + ' MB';

      this._showExportResultModal({
        type: 'pdf',
        filename,
        blobUrl,
        bytes: pdfBytes,
        sizeStr,
        details: '12" × 18" Tuck Box Press Sheet (2 Boxes per Sheet) · 300 DPI · CMYK SWOP v2',
      });

      await this._saveFileUniversal({
        bytes: pdfBytes,
        filename,
        mimeType: 'application/pdf',
        description: 'PDF Document (.pdf)'
      });

    } catch (err) {
      this._hideProgress();
      console.error('Box sheet PDF error:', err);
      alert('Box sheet PDF export failed:\n' + err.message);
    }
  },

  /* ── DOWNLOAD SINGLE FLAT DIELINE (PDF/PNG) ── */
  async downloadFlatDielinePDF() {
    if (typeof PDFLib === 'undefined') { alert('pdf-lib library not loaded.'); return; }
    this._showProgress('Generating flat dieline blueprint…', 20);

    try {
      const { PDFDocument, PDFName, PDFString } = PDFLib;
      const pdfDoc = await PDFDocument.create();

      // Flat net is 7.05" x 6.15". With 0.5" margin: 8.5" x 11" page
      const pageWpt = 11 * IN_TO_PT;
      const pageHpt = 8.5 * IN_TO_PT;

      const dpi = 300;
      const canvasW = Math.round(11 * dpi);
      const canvasH = Math.round(8.5 * dpi);

      const off = document.createElement('canvas');
      off.width = canvasW;
      off.height = canvasH;
      const ctx = off.getContext('2d');

      this._drawFlatDieline(ctx, canvasW, canvasH, true);

      const jpgBytes = await this._canvasToJpeg(off, 0.95);
      const img      = await pdfDoc.embedJpg(jpgBytes);
      const pdfPage  = pdfDoc.addPage([pageWpt, pageHpt]);
      pdfPage.drawImage(img, { x: 0, y: 0, width: pageWpt, height: pageHpt });

      this._addOutputIntent(pdfDoc, PDFName, PDFString);

      const pdfBytes = await pdfDoc.save();
      this._hideProgress();

      const filename = 'hasticks_52card_box_dieline_template.pdf';
      const blob     = new Blob([pdfBytes], { type: 'application/pdf' });
      const blobUrl  = URL.createObjectURL(blob);
      const sizeStr  = (pdfBytes.byteLength / (1024 * 1024)).toFixed(2) + ' MB';

      this._showExportResultModal({
        type: 'pdf',
        filename,
        blobUrl,
        bytes: pdfBytes,
        sizeStr,
        details: 'Flat Unfolded Tuck Box Net (52 Poker Cards) · 1:1 Blueprint Scale · 300 DPI',
      });

      await this._saveFileUniversal({
        bytes: pdfBytes,
        filename,
        mimeType: 'application/pdf',
        description: 'PDF Document (.pdf)'
      });

    } catch (err) {
      this._hideProgress();
      console.error('Flat dieline export error:', err);
      alert('Flat dieline export failed:\n' + err.message);
    }
  },

  /* ── DOWNLOAD 3D BOX MOCKUP (PNG) ── */
  async downloadMockup() {
    this._stopMockupAnimation();
    this._drawMockup();
    const canvas = document.getElementById('mockup-canvas');
    if (!canvas) return;

    const dataUrl  = canvas.toDataURL('image/png');
    const blob     = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const filename = this.boxView === 'dieline' ? 'hasticks_box_dieline.png' :
                     this.boxView === 'sheet'   ? 'hasticks_box_12x18_sheet.png' :
                     'hasticks_3d_box_mockup.png';
    const sizeStr  = (blob.size / 1024).toFixed(0) + ' KB';
    const blobUrl  = URL.createObjectURL(blob);

    this._showExportResultModal({
      type: 'png',
      filename,
      blobUrl,
      dataUrl,
      bytes: blob,
      sizeStr,
      details: this.boxView === 'dieline' ? 'Flat Packaging Dieline Net · PNG format' :
               this.boxView === 'sheet'   ? '12" × 18" Imposed Box Sheet (2 Up) · PNG format' :
               '3D Assembled Box Presentation Mockup · PNG format',
      previewImgSrc: dataUrl,
    });

    await this._saveFileUniversal({
      bytes: blob,
      dataUrl,
      filename,
      mimeType: 'image/png',
      description: 'PNG Image File (.png)'
    });

    if (this.boxView === '3d' && document.getElementById('animate-box')?.checked) {
      this._startMockupAnimation();
    }
  },

  /* ── 8. CARD FAN PREVIEW RENDERER ────────────────────────────── */

  _renderBackFan() {
    const fanIds = ['fan-card-1','fan-card-2','fan-card-3','fan-card-4','fan-card-5'];
    fanIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (this.backCanvas) {
        el.style.backgroundImage  = `url(${this.backCanvas.toDataURL()})`;
        el.style.backgroundSize   = 'cover';
        el.style.backgroundPosition = 'center';
      } else {
        el.style.backgroundImage = '';
        const scheme = BOX_SCHEMES[this.boxScheme];
        el.style.background = `linear-gradient(135deg, ${scheme.bg} 0%, #0f2850 50%, ${scheme.bg} 100%)`;
      }
    });
  },

  /* ── SHEET PREVIEW RENDERING ──────────────────────────────────── */

  _renderPreviewSheetIfReady() {
    if (this.currentStep === 1 || this.currentStep === 2) {
      this._renderSheetPreview();
    } else if (this.currentStep === 5) {
      this._renderPrintSheetPreview();
    }
  },

  _renderSheetPreview() {
    if (!this.grid) this._computeGrid();
    if (!this.sheets.length) { this._computeSheets(); }

    const canvas = document.getElementById('cm-sheet-canvas');
    const placeholder = document.getElementById('cm-placeholder');
    if (!canvas || !this.sheets.length) return;

    canvas.style.display = 'block';
    if (placeholder) placeholder.style.display = 'none';

    const wrap    = document.getElementById('cm-canvas-wrap');
    const avW     = (wrap?.clientWidth  || 800) - 48;
    const avH     = (wrap?.clientHeight || 600) - 48;
    const sheet   = this._getSheetDims();
    const ratio   = sheet.w / sheet.h;
    let dispW, dispH;
    if (avW / avH > ratio) {
      dispH = Math.min(avH, 900); dispW = dispH * ratio;
    } else {
      dispW = Math.min(avW, 1100); dispH = dispW / ratio;
    }
    dispW = Math.round(dispW); dispH = Math.round(dispH);

    canvas.width  = dispW * RENDER_DPR;
    canvas.height = dispH * RENDER_DPR;
    canvas.style.width  = dispW + 'px';
    canvas.style.height = dispH + 'px';

    const ctx     = canvas.getContext('2d');
    ctx.scale(RENDER_DPR, RENDER_DPR);
    const pxPerIn = dispW / sheet.w;
    const sh      = this.sheets[0];
    const slots   = sh.front;

    this._renderSheet(ctx, slots, 'front', pxPerIn, dispW, dispH, false);
  },

  _renderPrintSheetPreview() {
    if (!this.grid || !this.sheets.length) return;
    const canvas = document.getElementById('cm-print-canvas');
    if (!canvas) return;

    const idx   = Math.min(this.previewSheetIdx, this.sheets.length - 1);
    const sh    = this.sheets[idx];
    const side  = this.previewSide;
    const slots = side === 'front' ? sh.front : sh.back;

    const wrap   = document.getElementById('cm-canvas-wrap');
    const avW    = (wrap?.clientWidth  || 800) - 80;
    const avH    = (wrap?.clientHeight || 600) - 120;
    const sheet  = this._getSheetDims();
    const ratio  = sheet.w / sheet.h;
    let dispW, dispH;
    if (avW / avH > ratio) {
      dispH = Math.min(avH, 800); dispW = dispH * ratio;
    } else {
      dispW = Math.min(avW, 1000); dispH = dispW / ratio;
    }
    dispW = Math.round(dispW); dispH = Math.round(dispH);

    canvas.width  = dispW * RENDER_DPR;
    canvas.height = dispH * RENDER_DPR;
    canvas.style.width  = dispW + 'px';
    canvas.style.height = dispH + 'px';

    const ctx     = canvas.getContext('2d');
    ctx.scale(RENDER_DPR, RENDER_DPR);
    const pxPerIn = dispW / sheet.w;

    this._renderSheet(ctx, slots, side, pxPerIn, dispW, dispH, false);

    const label = document.getElementById('cm-sheet-label');
    if (label) label.textContent = `Sheet ${idx + 1} of ${this.sheets.length} · ${side.toUpperCase()}`;

    document.getElementById('cm-sheet-prev').disabled = idx === 0 && side === 'front';
    document.getElementById('cm-sheet-next').disabled = idx === this.sheets.length - 1 && side === 'back';
  },

  previewSheetSide(side) {
    this.previewSide = side;
    document.getElementById('sheet-tab-front')?.classList.toggle('active', side === 'front');
    document.getElementById('sheet-tab-back')?.classList.toggle('active',  side === 'back');
    this._renderPrintSheetPreview();
  },

  prevSheet() {
    if (this.previewSide === 'back') {
      this.previewSide = 'front';
    } else if (this.previewSheetIdx > 0) {
      this.previewSheetIdx--;
      this.previewSide = 'back';
    }
    this.previewSheetSide(this.previewSide);
  },

  nextSheet() {
    if (this.previewSide === 'front') {
      this.previewSide = 'back';
    } else if (this.previewSheetIdx < this.sheets.length - 1) {
      this.previewSheetIdx++;
      this.previewSide = 'front';
    }
    this.previewSheetSide(this.previewSide);
  },

  /* ── 9. PDF EXPORT ENGINE ─────────────────────────────────────── */

  async exportPDF() {
    if (!this.sheets.length) { alert('No layout computed. Configure deck first.'); return; }
    if (typeof PDFLib === 'undefined') { alert('pdf-lib not loaded. Check internet connection.'); return; }

    const btn = document.getElementById('cm-export-btn');
    btn.disabled = true;
    this._showProgress('Initialising PDF…', 0);

    try {
      const { PDFDocument, rgb, PDFName, PDFString } = PDFLib;
      const pdfDoc = await PDFDocument.create();

      const dpi      = parseInt(document.getElementById('cm-export-dpi')?.value || '300');
      const mode     = document.getElementById('cm-export-mode')?.value || 'duplex';
      const doCMYK   = document.getElementById('cm-cmyk')?.checked ?? true;
      const filename = (document.getElementById('cm-filename')?.value || 'custom_cards_print').trim() || 'custom_cards_print';

      const sheetDims = this._getSheetDims();
      const sheetWpt  = sheetDims.w * IN_TO_PT;
      const sheetHpt  = sheetDims.h * IN_TO_PT;

      // Build pages list
      const pageOrder = [];
      if (mode === 'fronts') {
        this.sheets.forEach(sh => pageOrder.push({ sh, side: 'front' }));
      } else if (mode === 'backs') {
        this.sheets.forEach(sh => pageOrder.push({ sh, side: 'back' }));
      } else if (mode === 'interleaved') {
        this.sheets.forEach(sh => { pageOrder.push({ sh, side: 'front' }); pageOrder.push({ sh, side: 'back' }); });
      } else {
        // duplex: all fronts first, then all backs
        this.sheets.forEach(sh => pageOrder.push({ sh, side: 'front' }));
        this.sheets.forEach(sh => pageOrder.push({ sh, side: 'back'  }));
      }

      const canvasW = Math.round(sheetDims.w * dpi);
      const canvasH = Math.round(sheetDims.h * dpi);

      for (let i = 0; i < pageOrder.length; i++) {
        const { sh, side } = pageOrder[i];
        this._updateProgress(`Rendering sheet ${i + 1} of ${pageOrder.length}…`, 5 + (i / pageOrder.length) * 85);

        const slots = side === 'front' ? sh.front : sh.back;

        // Rasterize at export DPI
        const off  = document.createElement('canvas');
        off.width  = canvasW;
        off.height = canvasH;
        this._renderSheet(off.getContext('2d'), slots, side, dpi, canvasW, canvasH, true);

        const jpgBytes = await this._canvasToJpeg(off, 0.94);
        const img      = await pdfDoc.embedJpg(jpgBytes);
        const pdfPage  = pdfDoc.addPage([sheetWpt, sheetHpt]);
        pdfPage.drawImage(img, { x: 0, y: 0, width: sheetWpt, height: sheetHpt });

        // Vector crop marks on top
        const doMarks = document.getElementById('cm-crop-marks')?.checked ?? true;
        if (doMarks) {
          this._pdfCropMarks(pdfPage, slots, sheetHpt, dpi);
        }
      }

      // CMYK OutputIntent
      if (doCMYK) this._addOutputIntent(pdfDoc, PDFName, PDFString);

      this._updateProgress('Serialising PDF…', 96);
      const pdfBytes = await pdfDoc.save();
      this._hideProgress();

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
        details: `${this.sheets.length} Sheet(s) · ${pageOrder.length} PDF Pages · ${dpi} DPI · CMYK SWOP v2`,
      });

      // Also trigger file saving
      await this._saveFileUniversal({
        bytes: pdfBytes,
        filename: outName,
        mimeType: 'application/pdf',
        description: 'PDF Document (.pdf)'
      });

    } catch (err) {
      this._hideProgress();
      console.error('PDF export error:', err);
      alert('Export failed:\n' + err.message);
    } finally {
      btn.disabled = false;
    }
  },

  _pdfCropMarks(pdfPage, slots, sheetHpt, dpi) {
    const g        = this.grid;
    const cfg      = this._getDeckConfig();
    const bleed    = this._getBleed();
    const markLen  = MARK_LEN * IN_TO_PT;
    const markGap  = MARK_GAP * IN_TO_PT;
    const black    = PDFLib.rgb(0, 0, 0);

    slots.forEach((slot, i) => {
      if (!slot) return;
      const col    = i % g.cols;
      const row    = Math.floor(i / g.cols);
      const cellX  = (g.offsetX + col * g.cellW) * IN_TO_PT;
      const cellYpdf = sheetHpt - (g.offsetY + row * g.cellH) * IN_TO_PT - g.cellH * IN_TO_PT;
      const blPt   = bleed * IN_TO_PT;
      const pgX    = cellX + blPt;
      const pgYpdf = cellYpdf + blPt;
      const pgW    = cfg.cardW * IN_TO_PT;
      const pgH    = cfg.cardH * IN_TO_PT;

      [
        { cx: pgX,      cy: pgYpdf + pgH, dx: -1, dy:  1 },
        { cx: pgX + pgW,cy: pgYpdf + pgH, dx:  1, dy:  1 },
        { cx: pgX,      cy: pgYpdf,       dx: -1, dy: -1 },
        { cx: pgX + pgW,cy: pgYpdf,       dx:  1, dy: -1 },
      ].forEach(({ cx, cy, dx, dy }) => {
        pdfPage.drawLine({ start:{x: cx + dx*markGap, y: cy}, end:{x: cx + dx*(markGap+markLen), y: cy}, thickness: 0.5, color: black });
        pdfPage.drawLine({ start:{x: cx, y: cy + dy*markGap}, end:{x: cx, y: cy + dy*(markGap+markLen)}, thickness: 0.5, color: black });
      });
    });
  },

  _addOutputIntent(pdfDoc, PDFName, PDFString) {
    try {
      const intentDict = pdfDoc.context.obj({
        Type: PDFName.of('OutputIntent'),
        S:    PDFName.of('GTS_SWOP'),
        OutputConditionIdentifier: PDFString.of('U.S. Web Coated (SWOP) v2'),
        Info:         PDFString.of('U.S. Web Coated (SWOP) v2'),
        RegistryName: PDFString.of('http://www.color.org'),
      });
      const ref = pdfDoc.context.register(intentDict);
      pdfDoc.catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([ref]));
    } catch (e) {
      console.warn('OutputIntent failed (non-fatal):', e);
    }
  },

  _canvasToJpeg(canvas, quality = 0.94) {
    return new Promise(resolve => {
      canvas.toBlob(blob => blob.arrayBuffer().then(buf => resolve(new Uint8Array(buf))), 'image/jpeg', quality);
    });
  },

  /**
   * Universal file saving helper
   * Uses File System Access API (showSaveFilePicker) when available,
   * with fallback to Blob URL + anchor download.
   */
  async _saveFileUniversal({ bytes, dataUrl, filename, mimeType, description }) {
    // 1. Try File System Access API (Native OS Save As dialog)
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
        if (err.name === 'AbortError') {
          // User cancelled the file dialog
          return { success: false, cancelled: true };
        }
        console.warn('showSaveFilePicker not permitted or threw error, falling back:', err);
      }
    }

    // 2. Fallback: create Blob URL and trigger download link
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
   * Open the Export / Download result modal with direct action buttons
   */
  _showExportResultModal({ type, filename, blobUrl, dataUrl, bytes, sizeStr, details, previewImgSrc }) {
    const modal = document.getElementById('cm-export-modal');
    const icon  = document.getElementById('cm-export-modal-icon');
    const title = document.getElementById('cm-export-modal-title');
    const sub   = document.getElementById('cm-export-modal-sub');
    const cont  = document.getElementById('cm-export-modal-content');
    if (!modal || !cont) return;

    this._lastExportData = { type, filename, blobUrl, dataUrl, bytes, mimeType: type === 'pdf' ? 'application/pdf' : 'image/png' };

    const isPdf = type === 'pdf';
    if (icon)  icon.innerHTML = isPdf ? '&#128196;' : '&#128444;';
    if (title) title.textContent = isPdf ? 'PDF Ready for Printing!' : 'Mockup PNG Ready!';
    if (sub)   sub.textContent = isPdf ? 'Your print-ready imposition PDF has been generated' : 'High-resolution 3D box presentation mockup generated';

    let previewHtml = '';
    if (previewImgSrc) {
      previewHtml = `
        <div class="cm-mockup-preview-wrap">
          <img src="${previewImgSrc}" class="cm-mockup-preview-img" alt="Mockup Preview">
          <span style="font-size:10px;color:var(--text-dim);">Right-click image above &rarr; "Save image as..." if needed</span>
        </div>
      `;
    }

    cont.innerHTML = `
      ${previewHtml}
      <div class="cm-export-summary-card">
        <div class="cm-export-file-badge">
          <span>&#128190; ${filename}</span>
          <span class="accent">${sizeStr || ''}</span>
        </div>
        <div class="cm-export-meta-row">
          <span>${details || ''}</span>
          <span class="green">&#10003; Ready</span>
        </div>
      </div>

      <div class="cm-export-actions">
        <button class="cm-export-btn-primary" onclick="CardApp._openLastExportInNewTab()">
          <span>&#128065;</span> Open in New Window / Viewer
        </button>
        <div class="cm-export-btn-row">
          <button class="btn btn-secondary" onclick="CardApp._saveLastExportDialog()">
            <span>&#128190;</span> Save As (${isPdf ? '.pdf' : '.png'})
          </button>
          <a class="btn btn-secondary" href="${blobUrl || dataUrl}" download="${filename}" style="text-decoration:none;display:flex;align-items:center;justify-content:center;gap:6px;">
            <span>&#11015;</span> Direct Download
          </a>
        </div>
      </div>

      <div class="cm-export-tip">
        <span>&#8505;</span>
        <div>
          <b>Opening Instructions:</b> Click <b>Open in New Window</b> to view and print immediately.<br>
          If your browser saved the file with a random name or missing extension, simply rename the file to add <b>${isPdf ? '.pdf' : '.png'}</b> at the end.
        </div>
      </div>
    `;

    modal.style.display = 'flex';
  },

  _openLastExportInNewTab() {
    if (!this._lastExportData) return;
    const url = this._lastExportData.blobUrl || this._lastExportData.dataUrl;
    if (url) {
      window.open(url, '_blank');
    }
  },

  async _saveLastExportDialog() {
    if (!this._lastExportData) return;
    const { bytes, dataUrl, filename, mimeType } = this._lastExportData;
    await this._saveFileUniversal({
      bytes,
      dataUrl,
      filename,
      mimeType,
      description: mimeType === 'application/pdf' ? 'PDF Document' : 'PNG Image'
    });
  },

  closeExportModal(e) {
    if (e && e.target !== document.getElementById('cm-export-modal')) return;
    const modal = document.getElementById('cm-export-modal');
    if (modal) modal.style.display = 'none';
  },

  /* ── 10. UI CONTROLLER ─────────────────────────────────────────── */

  goToStep(n) {
    if (n < 1 || n > 5) return;
    this.currentStep = n;

    // Stop mockup animation when leaving step 4
    if (n !== 4) this._stopMockupAnimation();

    // Update sidebar
    for (let i = 1; i <= 5; i++) {
      const panel = document.getElementById(`cm-panel-${i}`);
      const btn   = document.getElementById(`cm-step-btn-${i}`);
      if (panel) panel.style.display = i === n ? 'flex' : 'none';
      if (btn)   btn.classList.toggle('active', i === n);
    }

    // Main preview section switching
    const sections = {
      1: 'cm-layout-preview',
      2: 'cm-layout-preview',
      3: 'cm-back-preview-main',
      4: 'cm-mockup-preview',
      5: 'cm-sheet-preview',
    };
    Object.entries(sections).forEach(([step, id]) => {
      const el = document.getElementById(id);
      if (el) el.style.display = parseInt(step) === n ? 'flex' : 'none';
    });
    // Dedup: step 1 and 2 share cm-layout-preview
    if (n === 1 || n === 2) {
      document.getElementById('cm-layout-preview').style.display = 'flex';
    }

    // Step-specific side effects
    if (n === 1) {
      this._updateDeckSpecs();
      this._renderSheetPreview();
    } else if (n === 2) {
      this._updateFaceCount();
      this._renderFaceThumbs();
      this._renderSheetPreview();
    } else if (n === 3) {
      this._renderBackFan();
    } else if (n === 4) {
      this.setBoxView(this.boxView || '3d');
    } else if (n === 5) {
      this._updateExportSummary();
      this._renderPrintSheetPreview();
    }

    this._updateNavButtons();

    const titles = ['', 'Select Deck Type', 'Upload Card Faces', 'Upload Card Back', 'Box Packaging & Dieline (52 Cards)', 'Export Print-Ready PDF'];
    const el = document.getElementById('cm-toolbar-title');
    if (el) el.textContent = titles[n] || '';

    this._updatePreviewChips();
  },

  markStepDone(n) {
    document.getElementById(`cm-step-btn-${n}`)?.classList.add('done');
  },

  _updateNavButtons() {
    document.getElementById('cm-btn-back').disabled = this.currentStep <= 1;
    document.getElementById('cm-btn-next').disabled = this.currentStep >= 5;
  },

  _updatePreviewChips() {
    const cfg   = this._getDeckConfig();
    const sheet = this._getSheetDims();
    const g     = this.grid;
    const el    = document.getElementById('cm-preview-chips');
    if (!el) return;
    el.innerHTML = `
      <span class="preview-chip">${cfg.totalCards} cards</span>
      <span class="preview-chip">${sheet.w}"×${sheet.h}"</span>
      ${g ? `<span class="preview-chip">${g.cols}×${g.rows} grid</span>` : ''}
    `;
  },

  _updateFaceCount() {
    const cfg   = this._getDeckConfig();
    const count = this.faceImages.filter(Boolean).length;
    const el    = document.getElementById('face-count-badge');
    if (el) el.textContent = `${count} / ${cfg.totalCards}`;
    const fill = document.getElementById('face-progress-fill');
    if (fill) fill.style.width = `${(count / cfg.totalCards) * 100}%`;
  },

  _renderFaceThumbs() {
    const grid = document.getElementById('face-thumb-grid');
    const card = document.getElementById('face-thumbs-card');
    const cfg  = this._getDeckConfig();
    if (!grid) return;

    const filled = this.faceImages.filter(Boolean).length;
    if (filled === 0) { if (card) card.style.display = 'none'; return; }
    if (card) card.style.display = '';

    grid.innerHTML = '';
    this.faceImages.slice(0, cfg.totalCards).forEach((img, i) => {
      const el = document.createElement('div');
      el.className = `face-thumb ${img ? 'filled' : 'empty-slot'}`;
      el.title     = img ? `${img.name} → Card ${i + 1}` : `Card ${i + 1} (unassigned)`;
      el.onclick   = () => img && this._openCardModal(i, img);

      if (img) {
        const cv = document.createElement('canvas');
        cv.width  = 80; cv.height = 112;
        const ctx = cv.getContext('2d');
        ctx.drawImage(img.canvas, 0, 0, 80, 112);
        el.appendChild(cv);
      } else {
        el.innerHTML = `<span style="font-size:10px">+</span><span style="font-size:7px">${i + 1}</span>`;
      }

      const num = document.createElement('div');
      num.className   = 'face-thumb-num';
      num.textContent = i + 1;
      el.appendChild(num);
      grid.appendChild(el);
    });
  },

  _buildIndividualGrid() {
    const grid = document.getElementById('individual-card-grid');
    const cfg  = this._getDeckConfig();
    if (!grid) return;

    grid.innerHTML = '';
    cfg.cards.forEach((card, i) => {
      const el   = document.createElement('div');
      el.className = `ind-card-slot ${this.faceImages[i] ? 'has-image' : ''}`;
      el.title     = card.displayName;

      if (this.faceImages[i]) {
        const img = document.createElement('img');
        img.src = this.faceImages[i].canvas.toDataURL('image/jpeg', 0.6);
        el.appendChild(img);
      } else {
        el.innerHTML = `<span style="font-size:9px;font-weight:700;">+</span>`;
      }

      const label = document.createElement('div');
      label.className   = 'ind-card-label';
      label.textContent = card.label;
      el.appendChild(label);

      el.onclick = () => this._openIndividualUpload(i, card);
      grid.appendChild(el);
    });
  },

  _openIndividualUpload(cardIndex, card) {
    const inp = document.createElement('input');
    inp.type   = 'file';
    inp.accept = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';
    inp.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const canvas = await this._loadImageFile(file);
      this.faceImages[cardIndex] = { canvas, name: file.name, cardIndex };
      this._computeSheets();
      this._renderFaceThumbs();
      this._buildIndividualGrid();
      this._updateFaceCount();
      this._updateStats();
    };
    inp.click();
  },

  _openCardModal(idx, img) {
    const cfg  = this._getDeckConfig();
    const card = cfg.cards[idx];
    const modal = document.getElementById('cm-card-modal');
    const title = document.getElementById('cm-modal-title');
    const body  = document.getElementById('cm-modal-body');
    if (!modal) return;

    title.textContent = card ? `Card ${idx + 1}: ${card.displayName}` : `Card ${idx + 1}`;
    body.innerHTML    = '';

    // Preview canvas
    const cv  = document.createElement('canvas');
    cv.width  = 250; cv.height = 350;
    const ctx = cv.getContext('2d');
    const slot = { cardIndex: idx, card, faceCanvas: img.canvas };
    this._drawCardFace(ctx, slot, 0, 0, 250, 350, false);
    cv.style.borderRadius = '10px';
    cv.style.boxShadow    = '0 8px 24px rgba(0,0,0,0.5)';
    body.appendChild(cv);

    const info = document.createElement('div');
    info.style.cssText = 'flex:1;font-size:12px;color:var(--text-muted);line-height:2;';
    info.innerHTML = `
      <b style="color:var(--text);">${card?.displayName || ''}</b><br>
      File: ${img.name}<br>
      Size: ${img.canvas.width}×${img.canvas.height}px<br>
      Position: Card #${idx + 1}<br><br>
      <button class="btn btn-secondary btn-sm" onclick="CardApp._replaceCardImage(${idx})">Replace Image</button>
    `;
    body.appendChild(info);

    modal.style.display = 'flex';
  },

  _replaceCardImage(cardIndex) {
    this.closeCardModal();
    const inp  = document.createElement('input');
    inp.type   = 'file';
    inp.accept = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';
    inp.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const canvas = await this._loadImageFile(file);
      this.faceImages[cardIndex] = { canvas, name: file.name, cardIndex };
      this._computeSheets();
      this._renderFaceThumbs();
      this._updateFaceCount();
      this._updateStats();
      this._renderPreviewSheetIfReady();
    };
    inp.click();
  },

  closeCardModal(e) {
    if (e && e.target !== document.getElementById('cm-card-modal')) return;
    const modal = document.getElementById('cm-card-modal');
    if (modal) modal.style.display = 'none';
  },

  _updateStats() {
    const cfg   = this._getDeckConfig();
    const sheet = this._getSheetDims();
    const g     = this.grid;
    const set   = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

    set('cm-stat-deck',       this.deckType === 'uno' ? 'UNO' : 'Standard');
    set('cm-stat-cards',      cfg.totalCards);
    set('cm-stat-faces',      `${this.faceImages.filter(Boolean).length} / ${cfg.totalCards}`);
    set('cm-stat-grid',       g ? `${g.cols}×${g.rows}` : '—');
    set('cm-stat-sheets',     this.sheets.length > 0 ? this.sheets.length : '—');
    set('cm-stat-sheet-size', `${sheet.w}"×${sheet.h}"`);
  },

  _updateExportSummary() {
    const el = document.getElementById('cm-export-summary');
    if (!el) return;
    const cfg  = this._getDeckConfig();
    const g    = this.grid;
    const mode = document.getElementById('cm-export-mode')?.value || 'duplex';
    const dpi  = document.getElementById('cm-export-dpi')?.value || '300';
    const pdfPages = mode === 'duplex' ? this.sheets.length * 2 :
                     mode === 'fronts' || mode === 'backs' ? this.sheets.length :
                     this.sheets.length * 2;

    el.innerHTML = `
      <div class="detail-row"><span>Deck</span><span>${cfg.name}</span></div>
      <div class="detail-row"><span>Total Cards</span><span class="accent">${cfg.totalCards}</span></div>
      <div class="detail-row"><span>Faces Uploaded</span><span>${this.faceImages.filter(Boolean).length}</span></div>
      <div class="detail-row"><span>Card Size (trim)</span><span>${cfg.cardW}" × ${cfg.cardH}"</span></div>
      <div class="detail-row"><span>Bleed</span><span>${this._getBleed()}"</span></div>
      <div class="detail-row"><span>Grid</span><span>${g ? `${g.cols} × ${g.rows}` : '—'}</span></div>
      <div class="detail-row"><span>Sheets</span><span class="green">${this.sheets.length}</span></div>
      <div class="detail-row"><span>PDF Pages</span><span class="accent">${pdfPages}</span></div>
      <div class="detail-row"><span>Resolution</span><span>${dpi} DPI</span></div>
    `;
  },

  /* ── 11. PROGRESS HELPERS ──────────────────────────────────────── */

  _showProgress(text, pct) {
    const ov = document.getElementById('cm-progress-overlay');
    if (ov) ov.classList.add('visible');
    this._updateProgress(text, pct);
  },

  _updateProgress(text, pct) {
    const t  = document.getElementById('cm-progress-text');
    const b  = document.getElementById('cm-progress-bar');
    if (t) t.textContent   = text;
    if (b) b.style.width   = `${Math.round(pct)}%`;
  },

  _hideProgress() {
    const ov = document.getElementById('cm-progress-overlay');
    if (ov) ov.classList.remove('visible');
  },

  /* ── 12. INITIALIZATION ─────────────────────────────────────────── */

  init() {
    // Drag-and-drop for face images
    const faceZone = document.getElementById('face-drop-zone');
    if (faceZone) {
      faceZone.addEventListener('dragover', e => { e.preventDefault(); faceZone.classList.add('drag-over'); });
      faceZone.addEventListener('dragleave', () => faceZone.classList.remove('drag-over'));
      faceZone.addEventListener('drop', e => {
        e.preventDefault(); faceZone.classList.remove('drag-over');
        const files = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/'));
        if (files.length) this._handleFaceFiles(files);
      });
    }

    // Drag-and-drop for back image
    const backZone = document.getElementById('back-drop-zone');
    if (backZone) {
      backZone.addEventListener('dragover', e => { e.preventDefault(); backZone.classList.add('drag-over'); });
      backZone.addEventListener('dragleave', () => backZone.classList.remove('drag-over'));
      backZone.addEventListener('drop', e => {
        e.preventDefault(); backZone.classList.remove('drag-over');
        const file = [...e.dataTransfer.files].find(f => f.type.startsWith('image/'));
        if (file) this._handleBackFile(file);
      });
    }

    // Keyboard shortcut: Escape closes modals
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        this.closeCardModal();
        this.closeExportModal();
      }
    });

    // Live re-render on toggle changes
    ['show-indices','show-suits','round-corners','back-bleed','back-mirror','show-back-preview'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', () => this._renderPreviewSheetIfReady());
    });

    document.getElementById('card-bleed')?.addEventListener('change', () => {
      this._computeGrid();
      this._updateDeckSpecs();
      this._updateStats();
      this._renderPreviewSheetIfReady();
    });

    document.getElementById('box-label-text')?.addEventListener('input', () => this._drawMockup());
    document.getElementById('box-brand-text')?.addEventListener('input', () => this._drawMockup());
    document.getElementById('box-motto-text')?.addEventListener('input', () => this._drawMockup());
    document.getElementById('show-box-logo')?.addEventListener('change', () => this._drawMockup());
    document.getElementById('show-miniatures')?.addEventListener('change', () => this._drawMockup());
    document.getElementById('show-box-cut')?.addEventListener('change', () => this._drawMockup());
    document.getElementById('show-box-crease')?.addEventListener('change', () => this._drawMockup());
    document.getElementById('show-box-dims')?.addEventListener('change', () => this._drawMockup());
    document.getElementById('show-box-bleed')?.addEventListener('change', () => this._drawMockup());
    document.getElementById('animate-box')?.addEventListener('change', (e) => {
      if (e.target.checked && this.boxView === '3d') this._startMockupAnimation();
      else { this._stopMockupAnimation(); this._drawMockup(); }
    });

    document.getElementById('cm-export-dpi')?.addEventListener('change', () => this._updateExportSummary());
    document.getElementById('cm-export-mode')?.addEventListener('change', () => this._updateExportSummary());

    // Init logo image (Hasticks)
    this.initBoxLogo();

    // Init state
    this._computeGrid();
    this._computeSheets();
    this._updateDeckSpecs();
    this._updateStats();
    this._updateExportSummary();
    this._updateNavButtons();
    this._updatePreviewChips();

    // Lib status
    const libEl = document.getElementById('lib-status');
    if (typeof PDFLib !== 'undefined') {
      if (libEl) {
        libEl.textContent = '✓ PDF Ready';
        libEl.classList.remove('loading');
      }
    } else {
      if (libEl) { libEl.textContent = '⚠ PDF loading…'; libEl.classList.add('loading'); }
      // Wait for pdf-lib
      const check = setInterval(() => {
        if (typeof PDFLib !== 'undefined') {
          clearInterval(check);
          if (libEl) { libEl.textContent = '✓ PDF Ready'; libEl.classList.remove('loading'); }
        }
      }, 500);
    }

    console.log('[CardApp] Card Maker initialized. PageMaker by AK.');
  },
};

// ── Auto-initialize ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => CardApp.init());
