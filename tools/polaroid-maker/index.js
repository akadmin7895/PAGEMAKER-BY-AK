/**
 * Polaroid Maker Module — Extracted & Wrapped for PageMaker by AK Studio
 */
(() => {
  'use strict';
  const TEMPLATE = `<div class="app-layout">

  <!-- ── SIDEBAR ────────────────────────────────────────────── -->
  <aside class="sidebar" id="sidebar">

    <div class="polaroid-rainbow-bar"></div>

    <!-- Step Navigation -->
    <nav class="step-nav">
      <button class="step-item active" onclick="PolaroidApp.goToStep(1)" id="step-btn-1">
        <span class="step-num">1</span>
        <span class="step-label">Upload Photos</span>
        <span class="step-check">&#10003;</span>
      </button>
      <button class="step-item" onclick="PolaroidApp.goToStep(2)" id="step-btn-2">
        <span class="step-num">2</span>
        <span class="step-label">Polaroid Style</span>
        <span class="step-check">&#10003;</span>
      </button>
      <button class="step-item" onclick="PolaroidApp.goToStep(3)" id="step-btn-3">
        <span class="step-num">3</span>
        <span class="step-label">Sheet Layout</span>
        <span class="step-check">&#10003;</span>
      </button>
      <button class="step-item" onclick="PolaroidApp.goToStep(4)" id="step-btn-4">
        <span class="step-num">4</span>
        <span class="step-label">Preview &amp; Export</span>
        <span class="step-check">&#10003;</span>
      </button>
    </nav>

    <!-- ── PANEL 1: UPLOAD ──────────────────────────────────── -->
    <div id="panel-1" class="step-panel">
      <div class="card">
        <div class="card-title">Upload Photos</div>
        <div class="drop-zone" id="drop-zone" onclick="document.getElementById('photo-input').click()">
          <span class="drop-icon">&#128247;</span>
          <div class="drop-title">Drop Normal Photos Here</div>
          <div class="drop-subtitle">Auto-fitted into classic Polaroid frames<br>Landscape, portrait, square or panoramic</div>
          <div class="drop-formats">
            <span class="format-chip">JPG</span>
            <span class="format-chip">PNG</span>
            <span class="format-chip">WEBP</span>
          </div>
        </div>
        <input type="file" id="photo-input" multiple
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          style="display:none" onchange="PolaroidApp.onPhotoInput(event)">

        <div style="display:flex; gap:8px; margin-top:10px;">
          <button class="btn btn-secondary btn-full" onclick="PolaroidApp.loadSamplePhotos()" style="font-size:11.5px;">
            &#10024; Load Sample Photos
          </button>
          <button class="btn btn-ghost btn-sm" onclick="PolaroidApp.clearPhotos()" id="btn-clear-photos" style="display:none;">
            Clear
          </button>
        </div>
      </div>

      <!-- Uploaded Photos Gallery -->
      <div class="card" id="card-photo-gallery" style="display:none;">
        <div class="photo-list-header">
          <div class="card-title" style="margin:0;">
            Uploaded Photos (<span id="photo-count-label">0</span>)
          </div>
          <button class="btn btn-secondary btn-sm" onclick="document.getElementById('photo-input').click()">
            + Add More
          </button>
        </div>
        <div class="photo-gallery" id="photo-gallery"></div>
      </div>

      <div class="info-box">
        <span class="info-icon">&#8505;</span>
        <span>Any normal rectangular photo will automatically be centered and cropped into the iconic Polaroid photo frame. You can fine-tune crop, zoom, skew, and rotation anytime.</span>
      </div>

      <button class="btn btn-primary btn-full" onclick="PolaroidApp.goToStep(2)" id="btn-to-step2" disabled>
        Configure Polaroid Style &rarr;
      </button>
    </div>

    <!-- ── PANEL 2: POLAROID STYLE & FORMAT ─────────────────── -->
    <div id="panel-2" class="step-panel" style="display:none;">

      <div class="card">
        <div class="card-title">Polaroid Format Preset</div>
        <div class="format-grid">
          <button class="format-btn active" id="fmt-600" onclick="PolaroidApp.setFormat('600')">
            <div class="format-icon">&#128248;</div>
            <div class="format-name">Polaroid 600 / i-Type</div>
            <div class="format-sub">Classic Square Photo</div>
            <div class="format-dim">3.50 &times; 4.25&#8243;</div>
          </button>

          <button class="format-btn" id="fmt-instax-mini" onclick="PolaroidApp.setFormat('instax-mini')">
            <div class="format-icon">&#128241;</div>
            <div class="format-name">Instax Mini</div>
            <div class="format-sub">Wallet / Pocket Size</div>
            <div class="format-dim">2.13 &times; 3.39&#8243;</div>
          </button>

          <button class="format-btn" id="fmt-instax-square" onclick="PolaroidApp.setFormat('instax-square')">
            <div class="format-icon">&#9635;</div>
            <div class="format-name">Instax Square</div>
            <div class="format-sub">1:1 Square Frame</div>
            <div class="format-dim">2.83 &times; 3.39&#8243;</div>
          </button>

          <button class="format-btn" id="fmt-instax-wide" onclick="PolaroidApp.setFormat('instax-wide')">
            <div class="format-icon">&#127956;</div>
            <div class="format-name">Instax Wide</div>
            <div class="format-sub">Landscape Wide Film</div>
            <div class="format-dim">4.25 &times; 3.39&#8243;</div>
          </button>

          <button class="format-btn" id="fmt-go" onclick="PolaroidApp.setFormat('go')">
            <div class="format-icon">&#128092;</div>
            <div class="format-name">Polaroid Go</div>
            <div class="format-sub">Mini Vintage Film</div>
            <div class="format-dim">2.12 &times; 2.62&#8243;</div>
          </button>

          <button class="format-btn" id="fmt-custom" onclick="PolaroidApp.setFormat('custom')">
            <div class="format-icon">&#9881;</div>
            <div class="format-name">Custom Size</div>
            <div class="format-sub">Custom Dimensions</div>
            <div class="format-dim">Editable &rarr;</div>
          </button>
        </div>

        <!-- Custom Polaroid Dimensions (Hidden unless custom selected) -->
        <div id="custom-format-box" style="display:none; margin-top:10px; padding-top:10px; border-top:1px solid var(--border);">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Card Width (in)</label>
              <input type="number" class="input" id="custom-card-w" value="3.5" min="1" max="10" step="0.05" onchange="PolaroidApp.onCustomFormatChange()">
            </div>
            <div class="form-group">
              <label class="form-label">Card Height (in)</label>
              <input type="number" class="input" id="custom-card-h" value="4.25" min="1" max="10" step="0.05" onchange="PolaroidApp.onCustomFormatChange()">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Photo Margin (in)</label>
              <input type="number" class="input" id="custom-margin-top" value="0.2" min="0.05" max="1" step="0.02" onchange="PolaroidApp.onCustomFormatChange()">
            </div>
            <div class="form-group">
              <label class="form-label">Bottom Chin (in)</label>
              <input type="number" class="input" id="custom-bottom-chin" value="0.95" min="0.2" max="3" step="0.05" onchange="PolaroidApp.onCustomFormatChange()">
            </div>
          </div>
          <div id="custom-photo-dim-info" style="font-size:10.5px; color:var(--text-muted); font-family:var(--mono); margin-top:4px;">
            Photo Window: 3.10&Prime; &times; 3.10&Prime;
          </div>
        </div>
      </div>

      <!-- Frame Styling -->
      <div class="card">
        <div class="card-title">Frame Aesthetics</div>
        <div class="form-group">
          <label class="form-label">Border Palette</label>
          <div class="frame-theme-row">
            <button class="frame-swatch swatch-white active" title="Classic Polar White" onclick="PolaroidApp.setFrameTheme('white')"></button>
            <button class="frame-swatch swatch-warm" title="Vintage Aged Warm" onclick="PolaroidApp.setFrameTheme('warm')"></button>
            <button class="frame-swatch swatch-black" title="Midnight Black Edition" onclick="PolaroidApp.setFrameTheme('black')"></button>
            <button class="frame-swatch swatch-pastel" title="Pastel Blush" onclick="PolaroidApp.setFrameTheme('pastel')"></button>
            <button class="frame-swatch swatch-mint" title="Retro Mint" onclick="PolaroidApp.setFrameTheme('mint')"></button>
          </div>
        </div>

        <div class="toggles" style="margin-top:12px;">
          <div class="toggle-row">
            <span>Rounded Card Corners</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-round-corners" checked onchange="PolaroidApp.updateRender()">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <span>Vintage Paper Drop-Shadow</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-frame-shadow" checked onchange="PolaroidApp.updateRender()">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <span>Subtle Film Grain Texture</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-film-grain" checked onchange="PolaroidApp.updateRender()">
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <!-- Caption & Date Stamp -->
      <div class="card">
        <div class="card-title">Bottom Chin Captions</div>
        <div class="toggle-row" style="margin-bottom:10px;">
          <span>Enable Bottom Text / Date</span>
          <label class="toggle">
            <input type="checkbox" id="toggle-captions" checked onchange="PolaroidApp.toggleCaptions(this.checked)">
            <span class="toggle-slider"></span>
          </label>
        </div>

        <div id="caption-settings-wrap">
          <div class="form-group">
            <label class="form-label">Font Style</label>
            <select class="select" id="caption-font" onchange="PolaroidApp.updateRender()">
              <option value="'Caveat', cursive">Handwritten (Caveat)</option>
              <option value="'Permanent Marker', cursive">Marker (Permanent Marker)</option>
              <option value="'Kalam', cursive">Casual Pen (Kalam)</option>
              <option value="'JetBrains Mono', monospace">Camera Date Stamp (Mono)</option>
              <option value="'Inter', sans-serif">Clean Sans-Serif</option>
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Font Size</label>
              <input type="number" class="input" id="caption-font-size" value="13" min="8" max="24" step="1" onchange="PolaroidApp.updateRender()">
            </div>
            <div class="form-group">
              <label class="form-label">Default Date/Text</label>
              <input type="text" class="input" id="caption-global-text" placeholder="e.g. Summer '26" oninput="PolaroidApp.onGlobalCaptionInput(this.value)">
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex; gap:8px;">
        <button class="btn btn-secondary" onclick="PolaroidApp.goToStep(1)">&larr; Back</button>
        <button class="btn btn-primary" style="flex:1;" onclick="PolaroidApp.goToStep(3)">Configure Sheet Layout &rarr;</button>
      </div>
    </div>

    <!-- ── PANEL 3: SHEET IMPOSITION ────────────────────────── -->
    <div id="panel-3" class="step-panel" style="display:none;">

      <div class="card">
        <div class="card-title">Sheet Size (Pre-Press)</div>
        <div class="sheet-btn-grid">
          <button class="sheet-toggle-btn active" id="sheet-12x18" onclick="PolaroidApp.setSheetSize('12x18')">
            <div class="sheet-toggle-label">12 &times; 18&#8243;</div>
            <div class="sheet-toggle-sub">Standard Wide Press</div>
          </button>
          <button class="sheet-toggle-btn" id="sheet-13x19" onclick="PolaroidApp.setSheetSize('13x19')">
            <div class="sheet-toggle-label">13 &times; 19&#8243;</div>
            <div class="sheet-toggle-sub">Super B / A3+ Press</div>
          </button>
          <button class="sheet-toggle-btn" id="sheet-a3" onclick="PolaroidApp.setSheetSize('a3')">
            <div class="sheet-toggle-label">A3 (11.7 &times; 16.5&#8243;)</div>
            <div class="sheet-toggle-sub">297 &times; 420 mm</div>
          </button>
          <button class="sheet-toggle-btn" id="sheet-a4" onclick="PolaroidApp.setSheetSize('a4')">
            <div class="sheet-toggle-label">A4 (8.3 &times; 11.7&#8243;)</div>
            <div class="sheet-toggle-sub">210 &times; 297 mm</div>
          </button>
        </div>

        <div style="margin-top:8px;">
          <button class="sheet-toggle-btn" id="sheet-custom" onclick="PolaroidApp.setSheetSize('custom')" style="width:100%;">
            <div class="sheet-toggle-label">&#9881; Custom Sheet Dimensions</div>
            <div class="sheet-toggle-sub">Set any custom width &times; height</div>
          </button>
        </div>

        <!-- Custom Sheet Dimensions -->
        <div id="custom-sheet-box" style="display:none; margin-top:10px; padding-top:10px; border-top:1px solid var(--border);">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Sheet Width (in)</label>
              <input type="number" class="input" id="custom-sheet-w" value="12" min="4" max="48" step="0.25" onchange="PolaroidApp.onCustomSheetChange()">
            </div>
            <div class="form-group">
              <label class="form-label">Sheet Height (in)</label>
              <input type="number" class="input" id="custom-sheet-h" value="18" min="4" max="48" step="0.25" onchange="PolaroidApp.onCustomSheetChange()">
            </div>
          </div>
        </div>
      </div>

      <!-- Imposition & Grid Calculation -->
      <div class="card">
        <div class="card-title">
          <span>Grid &amp; Imposition Layout</span>
          <span class="imposition-metric-badge" id="grid-yield-badge">0 / Sheet</span>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Sheet Orientation</label>
            <select class="select" id="sheet-orientation" onchange="PolaroidApp.setOrientation(this.value)">
              <option value="auto">Auto-Maximize Yield &#10024;</option>
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Fill Mode</label>
            <select class="select" id="fill-mode" onchange="PolaroidApp.setFillMode(this.value)">
              <option value="batch">Batch Uploads across Sheets</option>
              <option value="repeat">Repeat Single Photo to Fill Sheet</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-top:6px;">
          <label class="form-label">Sheet Margin</label>
          <select class="select" id="sheet-margin" onchange="PolaroidApp.setSheetMargin(this.value)">
            <option value="0.375">3/8&#8243; (0.375&#8243; Grip)</option>
            <option value="0.5">1/2&#8243; (0.500&#8243; Safe)</option>
            <option value="0.25">1/4&#8243; (0.250&#8243; Tight)</option>
            <option value="0">0&#8243; (Borderless)</option>
          </select>
        </div>

        <!-- Gap Between Polaroids Toggle + Slider -->
        <div class="gap-control-box" style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border);">
          <div class="toggle-row">
            <span>Gap Between Polaroids</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-card-gap" checked onchange="PolaroidApp.toggleCardGap(this.checked)">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div id="card-gap-slider-wrap" style="margin-top:8px;">
            <div class="adjust-control-header">
              <span>Spacing / Cutter Gap</span>
              <span class="adjust-control-val" id="val-card-gap">0.125&#8243;</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-card-gap" min="0.025" max="0.75" step="0.025" value="0.125" oninput="PolaroidApp.setCardGap(this.value)">
          </div>
        </div>

        <div class="toggles" style="margin-top:12px;">
          <div class="toggle-row">
            <span>Allow 90&deg; Rotation for Max Fit</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-auto-rotate" checked onchange="PolaroidApp.recalculateGrid()">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <span>Center Grid on Sheet</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-center-grid" checked onchange="PolaroidApp.recalculateGrid(); PolaroidApp.updateRender();">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <span>Print Corner Crop / Cut Marks</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-crop-marks" checked onchange="PolaroidApp.updateRender()">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <span>Include Sheet Header &amp; CMYK Slug</span>
            <label class="toggle">
              <input type="checkbox" id="toggle-sheet-slug" checked onchange="PolaroidApp.updateRender()">
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>

        <div style="margin-top:10px;">
          <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted);">
            <span>Sheet Surface Utilization</span>
            <span id="efficiency-percent">0%</span>
          </div>
          <div class="efficiency-bar-wrap">
            <div class="efficiency-bar-fill" id="efficiency-fill" style="width:0%;"></div>
          </div>
        </div>
      </div>

      <div style="display:flex; gap:8px;">
        <button class="btn btn-secondary" onclick="PolaroidApp.goToStep(2)">&larr; Back</button>
        <button class="btn btn-primary" style="flex:1;" onclick="PolaroidApp.goToStep(4)">Review &amp; Export &rarr;</button>
      </div>
    </div>

    <!-- ── PANEL 4: PREVIEW & EXPORT ────────────────────────── -->
    <div id="panel-4" class="step-panel" style="display:none;">

      <div class="card">
        <div class="card-title">Production Summary</div>
        <div class="detail-grid" id="production-summary">
          <div class="detail-row"><span class="detail-key">Sheet Size</span><span class="detail-val" id="sum-sheet-size">12 &times; 18&#8243;</span></div>
          <div class="detail-row"><span class="detail-key">Polaroid Model</span><span class="detail-val" id="sum-model">Polaroid 600</span></div>
          <div class="detail-row"><span class="detail-key">Polaroid Dimensions</span><span class="detail-val" id="sum-dims">3.50 &times; 4.25&#8243;</span></div>
          <div class="detail-row"><span class="detail-key">Grid Layout</span><span class="detail-val" id="sum-grid">3 cols &times; 2 rows</span></div>
          <div class="detail-row"><span class="detail-key">Polaroids per Sheet</span><span class="detail-val" id="sum-yield">6 cards</span></div>
          <div class="detail-row"><span class="detail-key">Total Print Sheets</span><span class="detail-val" id="sum-sheets">1 sheet</span></div>
          <div class="detail-row"><span class="detail-key">Total Photos</span><span class="detail-val" id="sum-photos">0 photos</span></div>
          <div class="detail-row"><span class="detail-key">Resolution</span><span class="detail-val" style="color:var(--green); font-weight:700;">300 DPI Pre-Press</span></div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Export Options</div>
        
        <button class="btn btn-primary btn-full" onclick="PolaroidApp.exportPDF()" style="margin-bottom:8px; height:42px; font-size:13px;">
          &#128196; Download Print-Ready PDF (300 DPI)
        </button>

        <button class="btn btn-secondary btn-full" onclick="PolaroidApp.exportCurrentSheetPNG()" style="margin-bottom:8px; font-size:12px;">
          &#128444; Download Current Sheet (High-Res PNG)
        </button>

        <button class="btn btn-ghost btn-full" onclick="PolaroidApp.exportSinglePolaroidPNG()" style="font-size:12px;">
          &#128248; Download Active Polaroid Card (PNG)
        </button>
      </div>

      <div class="info-box">
        <span class="info-icon">&#10003;</span>
        <span>The PDF is formatted with exact physical dimensions in inches, vector hairline crop marks, job slug metadata, and CMYK color registration bars ready for professional print shops.</span>
      </div>

      <div style="display:flex; gap:8px;">
        <button class="btn btn-secondary" onclick="PolaroidApp.goToStep(3)">&larr; Back</button>
        <button class="btn btn-ghost" onclick="PolaroidApp.openAdjustModal(0)">✏ Adjust Photos</button>
      </div>
    </div>

  </aside>

  <!-- ── MAIN CANVAS AREA ───────────────────────────────────── -->
  <main class="main-content" id="main-area">

    <!-- Top Canvas Toolbar -->
    <div class="preview-toolbar" style="flex-wrap:wrap; gap:8px;">
      <!-- Sheet Switcher -->
      <div style="display:flex; align-items:center; gap:6px;">
        <button class="btn btn-secondary btn-sm" onclick="PolaroidApp.prevSheet()" id="btn-prev-sheet" title="Previous Sheet">&#8249; Prev</button>
        <span class="sheet-nav-pill" id="sheet-nav-label">Sheet 1 of 1</span>
        <button class="btn btn-secondary btn-sm" onclick="PolaroidApp.nextSheet()" id="btn-next-sheet" title="Next Sheet">Next &#8250;</button>
      </div>

      <!-- Quick Sheet Size & Gap Controls -->
      <div class="quick-bar-group">
        <label class="quick-bar-label" for="quick-sheet-size">Sheet:</label>
        <select class="select quick-sheet-select" id="quick-sheet-size" onchange="PolaroidApp.setSheetSize(this.value)" title="Select Print Sheet Size">
          <option value="12x18">12 &times; 18&#8243;</option>
          <option value="13x19">13 &times; 19&#8243;</option>
          <option value="a3">A3 (11.7 &times; 16.5&#8243;)</option>
          <option value="a4">A4 (8.3 &times; 11.7&#8243;)</option>
          <option value="custom">Custom Size&hellip;</option>
        </select>
        <div id="quick-custom-sheet-inputs" class="quick-custom-dims" style="display:none;">
          <input type="number" class="input quick-dim-input" id="quick-sheet-w" value="12" min="4" max="48" step="0.25" onchange="PolaroidApp.onQuickCustomSheetChange()" title="Custom Sheet Width (in)">
          <span style="font-size:11px; color:var(--text-muted);">&times;</span>
          <input type="number" class="input quick-dim-input" id="quick-sheet-h" value="18" min="4" max="48" step="0.25" onchange="PolaroidApp.onQuickCustomSheetChange()" title="Custom Sheet Height (in)">
          <span style="font-size:10px; color:var(--text-muted);">in</span>
        </div>

        <span class="quick-bar-divider"></span>

        <button class="btn btn-sm quick-gap-toggle-btn active" id="btn-quick-gap-toggle" onclick="PolaroidApp.toggleCardGap()" title="Toggle Gap Between Polaroids ON/OFF">
          Gap: <span id="quick-gap-state">ON</span>
        </button>
        <input type="range" class="adjust-slider quick-gap-slider" id="quick-slider-gap" min="0.025" max="0.75" step="0.025" value="0.125" oninput="PolaroidApp.setCardGap(this.value)" title="Adjust Gap Between Polaroids">
        <span class="quick-gap-val" id="quick-val-gap">0.125&#8243;</span>
      </div>

      <!-- Quick Adjust Action -->
      <div style="margin-left:auto; display:flex; align-items:center; gap:8px;">
        <button class="btn btn-secondary btn-sm" onclick="PolaroidApp.openAdjustModal()" id="btn-open-adjust-modal" title="Crop, Rotate, Skew, and Enhance selected photo">
          ✏ Crop / Skew / Rotate
        </button>

        <!-- Zoom Controls -->
        <div style="display:flex; align-items:center; gap:4px; margin-left:8px;">
          <button class="btn btn-ghost btn-sm" onclick="PolaroidApp.zoomOut()" title="Zoom Out">&#8722;</button>
          <span style="font-size:11px; font-family:var(--mono); min-width:42px; text-align:center;" id="zoom-label">Fit</span>
          <button class="btn btn-ghost btn-sm" onclick="PolaroidApp.zoomIn()" title="Zoom In">&#43;</button>
          <button class="btn btn-ghost btn-sm" onclick="PolaroidApp.zoomFit()" title="Fit to Viewport">Fit</button>
        </div>
      </div>
    </div>

    <!-- Canvas Viewport -->
    <div class="canvas-wrap" id="canvas-viewport">
      <canvas id="sheet-canvas"></canvas>
    </div>

    <!-- Bottom Status Bar -->
    <div class="stats-bar">
      <div class="stat">
        <div class="stat-label">Sheet Dimension</div>
        <div class="stat-value" id="status-sheet-dim">12 &times; 18 in</div>
      </div>
      <div class="stat">
        <div class="stat-label">Polaroid Model</div>
        <div class="stat-value" id="status-model-name">Polaroid 600</div>
      </div>
      <div class="stat">
        <div class="stat-label">Imposition Grid</div>
        <div class="stat-value" id="status-grid-info">3 &times; 2 (6 cards)</div>
      </div>
      <div class="stat">
        <div class="stat-label">Print Yield</div>
        <div class="stat-value" id="status-yield-info">6 Polaroids / Sheet</div>
      </div>
      <div class="stat" style="margin-left:auto;">
        <div class="stat-label">Active Sheet</div>
        <div class="stat-value" id="status-active-sheet">1 / 1</div>
      </div>
    </div>

  </main>

</div>

<!-- ── INTERACTIVE PHOTO ADJUSTMENT MODAL (CROP / SKEW / ROTATE) ───────────────── -->
<div class="cm-modal-overlay" id="adjust-modal" style="display:none;" onclick="PolaroidApp.closeAdjustModal(event)">
  <div class="cm-modal-box adjust-modal-box">
    
    <!-- Modal Header -->
    <div class="adjust-modal-header">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:18px;">✏</span>
        <div>
          <div class="cm-modal-title" style="margin-bottom:2px;" id="adjust-photo-title">Photo Adjustments &amp; Framing</div>
          <div style="font-size:11px; color:var(--text-muted);">Crop, Pan, Rotate, Skew, Scale &amp; Tone Filter</div>
        </div>
      </div>
      <button class="cm-modal-close" onclick="PolaroidApp.closeAdjustModal()">&#10005;</button>
    </div>

    <!-- Modal Body: Interactive Canvas + Sliders -->
    <div class="adjust-modal-content">
      
      <!-- Left: Interactive Canvas Pan & Preview -->
      <div class="adjust-preview-pane">
        <div class="adjust-canvas-container" id="adjust-canvas-container">
          <canvas id="adjust-canvas" width="400" height="480"></canvas>
        </div>
        <div class="adjust-overlay-tip">&#9757; Drag canvas to pan photo within Polaroid frame</div>
      </div>

      <!-- Right: Detailed Controls Pane -->
      <div class="adjust-controls-pane">
        
        <!-- Section 1: Crop & Scale -->
        <div class="adjust-section">
          <div class="adjust-section-title">&#128269; Zoom &amp; Pan</div>
          
          <div class="adjust-control-row">
            <div class="adjust-control-header">
              <span>Zoom / Scale</span>
              <span class="adjust-control-val" id="val-zoom">1.00&times;</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-zoom" min="0.5" max="3.5" step="0.05" value="1.0" oninput="PolaroidApp.onAdjustChange()">
          </div>

          <div class="adjust-control-row">
            <div class="adjust-control-header">
              <span>Pan Horizontal (X)</span>
              <span class="adjust-control-val" id="val-pan-x">0 px</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-pan-x" min="-200" max="200" step="1" value="0" oninput="PolaroidApp.onAdjustChange()">
          </div>

          <div class="adjust-control-row">
            <div class="adjust-control-header">
              <span>Pan Vertical (Y)</span>
              <span class="adjust-control-val" id="val-pan-y">0 px</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-pan-y" min="-200" max="200" step="1" value="0" oninput="PolaroidApp.onAdjustChange()">
          </div>
        </div>

        <!-- Section 2: Rotation & Flip -->
        <div class="adjust-section">
          <div class="adjust-section-title">&#128257; Rotate &amp; Flip</div>
          
          <div class="btn-group-row">
            <button class="btn btn-secondary" onclick="PolaroidApp.rotateStep(-90)">&#8634; -90&deg;</button>
            <button class="btn btn-secondary" onclick="PolaroidApp.rotateStep(90)">&#8635; +90&deg;</button>
            <button class="btn btn-secondary" onclick="PolaroidApp.toggleFlipX()">&#8644; Flip H</button>
            <button class="btn btn-secondary" onclick="PolaroidApp.toggleFlipY()">&#8645; Flip V</button>
          </div>

          <div class="adjust-control-row" style="margin-top:6px;">
            <div class="adjust-control-header">
              <span>Fine Rotation Angle</span>
              <span class="adjust-control-val" id="val-rotate">0&deg;</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-rotate" min="-180" max="180" step="1" value="0" oninput="PolaroidApp.onAdjustChange()">
          </div>
        </div>

        <!-- Section 3: Skew & Perspective Distortion -->
        <div class="adjust-section">
          <div class="adjust-section-title">&#9651; Skew / Perspective Distortion</div>
          
          <div class="adjust-control-row">
            <div class="adjust-control-header">
              <span>Horizontal Skew (X)</span>
              <span class="adjust-control-val" id="val-skew-x">0&deg;</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-skew-x" min="-45" max="45" step="1" value="0" oninput="PolaroidApp.onAdjustChange()">
          </div>

          <div class="adjust-control-row">
            <div class="adjust-control-header">
              <span>Vertical Skew (Y)</span>
              <span class="adjust-control-val" id="val-skew-y">0&deg;</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-skew-y" min="-45" max="45" step="1" value="0" oninput="PolaroidApp.onAdjustChange()">
          </div>
        </div>

        <!-- Section 4: Polaroid Film Tone & Filters -->
        <div class="adjust-section">
          <div class="adjust-section-title">&#127912; Film Filter Presets</div>
          <div class="filter-chip-grid">
            <button class="filter-chip active" id="chip-normal" onclick="PolaroidApp.setToneFilter('normal')">Natural</button>
            <button class="filter-chip" id="chip-vintage" onclick="PolaroidApp.setToneFilter('vintage')">70s Warm</button>
            <button class="filter-chip" id="chip-matte" onclick="PolaroidApp.setToneFilter('matte')">Faded Matte</button>
            <button class="filter-chip" id="chip-bw" onclick="PolaroidApp.setToneFilter('bw')">Classic B&amp;W</button>
            <button class="filter-chip" id="chip-golden" onclick="PolaroidApp.setToneFilter('golden')">Golden Hour</button>
            <button class="filter-chip" id="chip-cyan" onclick="PolaroidApp.setToneFilter('cyan')">Cool Cyan</button>
          </div>

          <div class="adjust-control-row" style="margin-top:4px;">
            <div class="adjust-control-header">
              <span>Brightness</span>
              <span class="adjust-control-val" id="val-brightness">100%</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-brightness" min="50" max="150" step="2" value="100" oninput="PolaroidApp.onAdjustChange()">
          </div>

          <div class="adjust-control-row">
            <div class="adjust-control-header">
              <span>Contrast</span>
              <span class="adjust-control-val" id="val-contrast">100%</span>
            </div>
            <input type="range" class="adjust-slider" id="slider-contrast" min="50" max="150" step="2" value="100" oninput="PolaroidApp.onAdjustChange()">
          </div>
        </div>

        <!-- Caption for this specific photo -->
        <div class="adjust-section">
          <div class="adjust-section-title">&#9997; Individual Caption</div>
          <input type="text" class="input" id="adjust-caption-input" placeholder="Custom text for this Polaroid..." oninput="PolaroidApp.onCurrentPhotoCaptionChange(this.value)">
        </div>

      </div>

    </div>

    <!-- Modal Footer Actions -->
    <div class="adjust-modal-footer">
      <button class="btn btn-ghost" onclick="PolaroidApp.resetCurrentAdjustments()">
        &#8634; Reset to Default
      </button>

      <div style="display:flex; gap:8px;">
        <button class="btn btn-secondary" onclick="PolaroidApp.applyAdjustmentsToAll()" title="Apply current zoom, skew, rotation and tone to all uploaded photos">
          &#10003; Apply to All Photos
        </button>
        <button class="btn btn-primary" onclick="PolaroidApp.closeAdjustModal()">
          Done
        </button>
      </div>
    </div>

  </div>
</div>

<!-- ── EXPORT RESULT MODAL ──────────────────────────────────── -->
<div class="cm-modal-overlay" id="export-result-modal" style="display:none;" onclick="PolaroidApp.closeExportModal(event)">
  <div class="cm-modal-box cm-export-modal-box">
    <button class="cm-modal-close" onclick="PolaroidApp.closeExportModal()">&#10005;</button>
    <div class="cm-export-modal-header">
      <div class="cm-export-icon" id="export-modal-icon">&#128196;</div>
      <div>
        <div class="cm-modal-title" id="export-modal-title" style="margin-bottom:2px;">PDF Ready for Printing!</div>
        <div class="cm-export-modal-sub" id="export-modal-sub">Your print-ready imposition PDF has been generated</div>
      </div>
    </div>
    <div class="cm-export-modal-content" id="export-modal-content"></div>
  </div>
</div>

<!-- ── PROGRESS OVERLAY ─────────────────────────────────────── -->
<div class="progress-overlay" id="progress-overlay" style="display:none;">
  <div class="progress-box">
    <div class="progress-spinner"></div>
    <div class="progress-text" id="progress-text">Processing&hellip;</div>
    <div class="progress-sub" id="progress-sub">Please wait</div>
    <div class="progress-bar-wrap">
      <div class="progress-bar-fill" id="progress-bar-fill" style="width:0%"></div>
    </div>
  </div>
</div>`;

/**
 * ============================================================
 * PageMaker by AK — polaroid-maker.js
 * Pre-Press Multi-Polaroid Imposition & Auto-Framing Engine
 * Supports standard formats (600, Instax, Go) and custom sizes
 * Automatic auto-fit on 12x18, 13x19 or custom sheets
 * Crop, Pan, Rotate, Skew, Flip, and Vintage Tone adjustments
 * 300 DPI Print-Ready PDF export via pdf-lib
 * ============================================================
 */

'use strict';

const IN_TO_PT = 72; // 1 inch = 72 PostScript points
const PRINT_DPI = 300;

// ── Standard Polaroid & Instant Film Presets (inches) ────────
const POLAROID_PRESETS = {
  '600': {
    name: 'Polaroid 600 / i-Type',
    cardW: 3.50,
    cardH: 4.25,
    photoW: 3.10,
    photoH: 3.10,
    marginTop: 0.20,
    marginLeft: 0.20,
    bottomChin: 0.95,
    cornerRadius: 0.08,
    isSquare: true,
    desc: 'Classic 1:1 square photo with 0.95" signature bottom chin'
  },
  'instax-mini': {
    name: 'Fujifilm Instax Mini',
    cardW: 2.13,
    cardH: 3.39,
    photoW: 1.81,
    photoH: 2.44,
    marginTop: 0.20,
    marginLeft: 0.16,
    bottomChin: 0.75,
    cornerRadius: 0.06,
    isSquare: false,
    desc: 'Wallet / pocket card size (54 × 86 mm)'
  },
  'instax-square': {
    name: 'Fujifilm Instax Square',
    cardW: 2.83,
    cardH: 3.39,
    photoW: 2.44,
    photoH: 2.44,
    marginTop: 0.20,
    marginLeft: 0.195,
    bottomChin: 0.75,
    cornerRadius: 0.06,
    isSquare: true,
    desc: '1:1 Square frame (72 × 86 mm)'
  },
  'instax-wide': {
    name: 'Fujifilm Instax Wide',
    cardW: 4.25,
    cardH: 3.39,
    photoW: 3.90,
    photoH: 2.44,
    marginTop: 0.20,
    marginLeft: 0.175,
    bottomChin: 0.75,
    cornerRadius: 0.06,
    isSquare: false,
    desc: 'Landscape wide instant film (108 × 86 mm)'
  },
  'go': {
    name: 'Polaroid Go',
    cardW: 2.12,
    cardH: 2.62,
    photoW: 1.85,
    photoH: 1.81,
    marginTop: 0.16,
    marginLeft: 0.135,
    bottomChin: 0.65,
    cornerRadius: 0.05,
    isSquare: true,
    desc: 'Pocket mini film (53.9 × 66.6 mm)'
  },
  'custom': {
    name: 'Custom Polaroid',
    cardW: 3.50,
    cardH: 4.25,
    photoW: 3.10,
    photoH: 3.10,
    marginTop: 0.20,
    marginLeft: 0.20,
    bottomChin: 0.95,
    cornerRadius: 0.08,
    isSquare: true,
    desc: 'User specified dimensions'
  }
};

// ── Standard Pre-Press Sheet Sizes (inches) ──────────────────
const SHEET_PRESETS = {
  '12x18': { name: '12 × 18 inches', w: 12.0, h: 18.0, desc: 'Standard Wide Press' },
  '13x19': { name: '13 × 19 inches', w: 13.0, h: 19.0, desc: 'Super B / A3+ Press' },
  'a3':    { name: 'A3 (297 × 420 mm)', w: 11.69, h: 16.54, desc: 'ISO A3 Standard' },
  'a4':    { name: 'A4 (210 × 297 mm)', w: 8.27, h: 11.69, desc: 'ISO A4 Standard' },
  'custom':{ name: 'Custom Sheet', w: 12.0, h: 18.0, desc: 'Custom Dimensions' }
};

// ── Frame Theme Palettes ──────────────────────────────────────
const FRAME_THEMES = {
  white:  { bg: '#ffffff', border: '#e8e8ea', text: '#222225', innerShadow: 'rgba(0,0,0,0.12)' },
  warm:   { bg: '#f6f1e5', border: '#e4dcce', text: '#3c3228', innerShadow: 'rgba(60,40,20,0.12)' },
  black:  { bg: '#1c1c1e', border: '#333336', text: '#f0f0f5', innerShadow: 'rgba(0,0,0,0.40)' },
  pastel: { bg: '#fae3d9', border: '#e8cfc5', text: '#4a3028', innerShadow: 'rgba(80,40,30,0.12)' },
  mint:   { bg: '#d7ede2', border: '#c0d9cd', text: '#204030', innerShadow: 'rgba(20,50,30,0.12)' }
};

// ── Tone Filter Presets ───────────────────────────────────────
const FILTER_PRESETS = {
  normal:  { brightness: 100, contrast: 100, sepia: 0,  saturate: 100, hueRotate: 0 },
  vintage: { brightness: 105, contrast: 110, sepia: 30, saturate: 115, hueRotate: -8 },
  matte:   { brightness: 108, contrast: 88,  sepia: 15, saturate: 85,  hueRotate: 0 },
  bw:      { brightness: 102, contrast: 125, sepia: 0,  saturate: 0,   hueRotate: 0 },
  golden:  { brightness: 106, contrast: 105, sepia: 40, saturate: 130, hueRotate: -15 },
  cyan:    { brightness: 100, contrast: 112, sepia: 10, saturate: 110, hueRotate: 18 }
};

// ── State Management ──────────────────────────────────────────
const PolaroidApp = {
  currentStep: 1,

  // Selected format and dimensions
  formatKey: '600',
  format: Object.assign({}, POLAROID_PRESETS['600']),

  // Selected sheet size
  sheetKey: '12x18',
  sheet: Object.assign({}, SHEET_PRESETS['12x18']),
  orientation: 'auto', // 'auto' | 'landscape' | 'portrait'

  // Imposition settings
  cardGap: 0.125,      // inches
  gapEnabled: true,
  lastNonZeroGap: 0.125,
  sheetMargin: 0.375,  // inches
  fillMode: 'batch',   // 'batch' | 'repeat'
  allowAutoRotate: true,
  centerGrid: true,
  printCropMarks: true,
  printSlug: true,

  // Frame styling
  frameTheme: 'white',
  roundCorners: true,
  frameShadow: true,
  filmGrain: true,

  // Captions
  showCaptions: true,
  captionFont: "'Caveat', cursive",
  captionFontSize: 13,
  globalCaption: '',

  // Uploaded photos array
  // Each: { id, name, img, src, caption, adjust: {...} }
  photos: [],

  // Computed imposition layout
  grid: {
    cols: 3,
    rows: 2,
    cardW: 3.5,
    cardH: 4.25,
    rotated: false,
    sheetW: 18,
    sheetH: 12,
    yield: 6,
    totalSheets: 1,
    startX: 0.5,
    startY: 0.5
  },

  // Active sheet pagination
  activeSheetIndex: 0,

  // Adjust modal state
  activeAdjustIndex: 0,
  isDraggingPan: false,
  dragStartMouseX: 0,
  dragStartMouseY: 0,
  dragStartPanX: 0,
  dragStartPanY: 0,

  // Zoom view state
  viewportZoom: 1.0,

  // Universal export tracking
  _lastExportData: null,

  /* ── 1. INITIALIZATION ──────────────────────────────────────── */

  init() {
    this._checkLibraries();
    this._initDragAndDrop();
    this._initAdjustCanvasEvents();
    this.recalculateGrid();
    this.updateRender();

    // Resize listener for responsive preview canvas
    window.addEventListener('resize', () => {
      this.updateRender();
    });
  },

  _checkLibraries() {
    const badge = document.getElementById('lib-status');
    if (!badge) return;
    if (typeof PDFLib !== 'undefined') {
      badge.textContent = '✓ Ready Offline';
      badge.className = 'offline-badge offline-badge-ok';
      badge.title = 'pdf-lib loaded and ready';
    } else {
      badge.textContent = '⚙ Loading pdf-lib…';
      setTimeout(() => this._checkLibraries(), 800);
    }
  },

  /* ── 2. STEP NAVIGATION ─────────────────────────────────────── */

  goToStep(step) {
    if (step < 1 || step > 4) return;
    this.currentStep = step;

    for (let i = 1; i <= 4; i++) {
      const p = document.getElementById(`panel-${i}`);
      const b = document.getElementById(`step-btn-${i}`);
      if (p) p.style.display = i === step ? 'block' : 'none';
      if (b) {
        b.classList.toggle('active', i === step);
        if (i < step) b.classList.add('visited');
      }
    }

    if (step === 3 || step === 4) {
      this.recalculateGrid();
      this.updateProductionSummary();
    }

    this.updateRender();
  },

  /* ── 3. PHOTO UPLOAD & MANAGEMENT ───────────────────────────── */

  _initDragAndDrop() {
    const zone = document.getElementById('drop-zone');
    if (!zone) return;

    ['dragenter', 'dragover'].forEach(ev => {
      zone.addEventListener(ev, e => {
        e.preventDefault();
        zone.classList.add('drag-active');
      });
    });

    ['dragleave', 'drop'].forEach(ev => {
      zone.addEventListener(ev, e => {
        e.preventDefault();
        zone.classList.remove('drag-active');
      });
    });

    zone.addEventListener('drop', e => {
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length) this.loadFiles(files);
    });
  },

  onPhotoInput(event) {
    const files = Array.from(event.target.files || []);
    if (files.length) this.loadFiles(files);
    event.target.value = '';
  },

  async loadFiles(files) {
    const validFiles = files.filter(f => f.type.startsWith('image/'));
    if (!validFiles.length) {
      alert('Please upload image files (JPG, PNG, WebP).');
      return;
    }

    this._showProgress(`Loading and auto-framing ${validFiles.length} photo(s)…`, 20);

    for (let i = 0; i < validFiles.length; i++) {
      const f = validFiles[i];
      try {
        const dataUrl = await this._readFileAsDataUrl(f);
        const img = await this._loadImage(dataUrl);

        this.photos.push({
          id: 'photo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
          name: f.name.replace(/\.[^/.]+$/, ''),
          img: img,
          src: dataUrl,
          caption: this.globalCaption || '',
          adjust: {
            scale: 1.0,
            panX: 0,
            panY: 0,
            rotate: 0,
            skewX: 0,
            skewY: 0,
            flipH: false,
            flipV: false,
            filter: 'normal',
            brightness: 100,
            contrast: 100
          }
        });
      } catch (err) {
        console.warn('Failed to load image:', f.name, err);
      }
      this._updateProgress(20 + Math.round(((i + 1) / validFiles.length) * 70));
    }

    this._hideProgress();
    this.refreshPhotoListUI();
    this.recalculateGrid();
    this.updateRender();

    // Enable next button
    const btn2 = document.getElementById('btn-to-step2');
    if (btn2) btn2.disabled = this.photos.length === 0;
  },

  _readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = e => resolve(e.target.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  },

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  },

  refreshPhotoListUI() {
    const galleryCard = document.getElementById('card-photo-gallery');
    const gallery = document.getElementById('photo-gallery');
    const countLabel = document.getElementById('photo-count-label');
    const clearBtn = document.getElementById('btn-clear-photos');
    const headerCount = document.getElementById('sheet-count-header');

    const total = this.photos.length;
    if (countLabel) countLabel.textContent = total;
    if (clearBtn) clearBtn.style.display = total > 0 ? 'inline-block' : 'none';
    if (galleryCard) galleryCard.style.display = total > 0 ? 'block' : 'none';

    if (!gallery) return;
    gallery.innerHTML = '';

    this.photos.forEach((p, idx) => {
      const card = document.createElement('div');
      card.className = 'photo-thumb-card' + (idx === this.activeAdjustIndex ? ' active-selected' : '');

      const themeClass = this.frameTheme === 'black' ? 'dark-theme' : this.frameTheme === 'warm' ? 'warm-theme' : '';

      card.innerHTML = `
        <span class="photo-badge-idx">#${idx + 1}</span>
        <div class="mini-polaroid-frame ${themeClass}">
          <div class="mini-polaroid-img-wrap">
            <img src="${p.src}" alt="${p.name}">
          </div>
          <div class="mini-polaroid-caption" style="font-family:${this.captionFont}">${p.caption || p.name}</div>
        </div>
        <div style="font-size:10px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${p.name}">
          ${p.name}
        </div>
        <div class="photo-card-actions">
          <button class="btn btn-secondary btn-sm" onclick="PolaroidApp.openAdjustModal(${idx})" title="Crop, Rotate, Skew">✏ Adjust</button>
          <button class="btn btn-ghost btn-sm" onclick="PolaroidApp.removePhoto(${idx})" title="Remove photo" style="color:var(--red);">✕</button>
        </div>
      `;
      gallery.appendChild(card);
    });

    if (headerCount) {
      headerCount.textContent = `${this.grid.totalSheets} Sheet${this.grid.totalSheets > 1 ? 's' : ''}`;
    }
  },

  removePhoto(idx) {
    this.photos.splice(idx, 1);
    if (this.activeAdjustIndex >= this.photos.length) {
      this.activeAdjustIndex = Math.max(0, this.photos.length - 1);
    }
    this.refreshPhotoListUI();
    this.recalculateGrid();
    this.updateRender();

    const btn2 = document.getElementById('btn-to-step2');
    if (btn2) btn2.disabled = this.photos.length === 0;
  },

  clearPhotos() {
    if (!confirm('Clear all uploaded photos?')) return;
    this.photos = [];
    this.activeSheetIndex = 0;
    this.refreshPhotoListUI();
    this.recalculateGrid();
    this.updateRender();

    const btn2 = document.getElementById('btn-to-step2');
    if (btn2) btn2.disabled = true;
  },

  loadSamplePhotos() {
    this._showProgress('Generating demo photos…', 30);

    const samples = [
      {
        title: 'Golden Sunset Coast',
        caption: 'Malibu Sunsets \'26',
        draw: (ctx, w, h) => {
          const grad = ctx.createLinearGradient(0, 0, 0, h);
          grad.addColorStop(0, '#ff7675');
          grad.addColorStop(0.5, '#fdcb6e');
          grad.addColorStop(0.7, '#e17055');
          grad.addColorStop(1, '#2d3436');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Sun
          ctx.fillStyle = '#ffeaa7';
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.5, w * 0.18, 0, Math.PI * 2);
          ctx.fill();

          // Mountains
          ctx.fillStyle = '#2d3436';
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.lineTo(w * 0.3, h * 0.65);
          ctx.lineTo(w * 0.6, h * 0.8);
          ctx.lineTo(w, h * 0.6);
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
        }
      },
      {
        title: 'Neon Cyber City',
        caption: 'Tokyo Midnight Drive',
        draw: (ctx, w, h) => {
          const grad = ctx.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, '#0984e3');
          grad.addColorStop(0.5, '#6c5ce7');
          grad.addColorStop(1, '#d63031');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Grid lines
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 2;
          for (let x = 0; x < w; x += 40) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
          }
          for (let y = 0; y < h; y += 40) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          }

          ctx.fillStyle = '#fd79a8';
          ctx.font = 'bold 36px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('TOKYO 2026', w / 2, h / 2);
        }
      },
      {
        title: 'Vintage Coffee & Journal',
        caption: 'Rainy Cafe Moments',
        draw: (ctx, w, h) => {
          const grad = ctx.createRadialGradient(w/2, h/2, 20, w/2, h/2, w/2);
          grad.addColorStop(0, '#dcdde1');
          grad.addColorStop(1, '#718093');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Coffee mug top view
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.45, w * 0.22, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#4b2c20';
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.45, w * 0.18, 0, Math.PI * 2);
          ctx.fill();

          // Latte art heart
          ctx.fillStyle = '#f5f6fa';
          ctx.beginPath();
          ctx.arc(w * 0.47, h * 0.43, w * 0.05, 0, Math.PI * 2);
          ctx.arc(w * 0.53, h * 0.43, w * 0.05, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      {
        title: 'Misty Alpine Forest',
        caption: 'Into The Wild Pine',
        draw: (ctx, w, h) => {
          const grad = ctx.createLinearGradient(0, 0, 0, h);
          grad.addColorStop(0, '#74b9ff');
          grad.addColorStop(0.4, '#dfe6e9');
          grad.addColorStop(1, '#1e3799');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Pine trees silhouettes
          ctx.fillStyle = '#0a3d62';
          for (let i = 0; i < 7; i++) {
            const bx = (i / 6) * w;
            const by = h * 0.85;
            const th = h * 0.45 + (i % 3) * 30;
            ctx.beginPath();
            ctx.moveTo(bx, by - th);
            ctx.lineTo(bx - 35, by);
            ctx.lineTo(bx + 35, by);
            ctx.closePath();
            ctx.fill();
          }
        }
      },
      {
        title: 'Retro Summer Roadtrip',
        caption: 'Highway 101 Forever',
        draw: (ctx, w, h) => {
          const grad = ctx.createLinearGradient(0, 0, 0, h);
          grad.addColorStop(0, '#ff9f43');
          grad.addColorStop(0.5, '#ee5253');
          grad.addColorStop(1, '#0abde3');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Palm tree
          ctx.strokeStyle = '#222f3e';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(w * 0.7, h);
          ctx.quadraticCurveTo(w * 0.65, h * 0.6, w * 0.75, h * 0.35);
          ctx.stroke();

          ctx.fillStyle = '#10ac84';
          ctx.beginPath();
          ctx.arc(w * 0.75, h * 0.35, 60, 0, Math.PI);
          ctx.fill();
        }
      },
      {
        title: 'Autumn Birch Path',
        caption: 'Golden October Days',
        draw: (ctx, w, h) => {
          const grad = ctx.createLinearGradient(0, 0, 0, h);
          grad.addColorStop(0, '#feca57');
          grad.addColorStop(0.5, '#ff9f43');
          grad.addColorStop(1, '#576574');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = '#ffffff';
          for (let x = 40; x < w; x += 70) {
            ctx.fillRect(x, 0, 16, h);
          }
        }
      }
    ];

    setTimeout(async () => {
      for (const s of samples) {
        const off = document.createElement('canvas');
        off.width = 800;
        off.height = 600; // Normal rectangular 4:3 photo to test auto-framing!
        const ctx = off.getContext('2d');
        s.draw(ctx, 800, 600);

        const dataUrl = off.toDataURL('image/jpeg', 0.9);
        const img = await this._loadImage(dataUrl);

        this.photos.push({
          id: 'photo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
          name: s.title,
          img: img,
          src: dataUrl,
          caption: s.caption,
          adjust: {
            scale: 1.0,
            panX: 0,
            panY: 0,
            rotate: 0,
            skewX: 0,
            skewY: 0,
            flipH: false,
            flipV: false,
            filter: 'normal',
            brightness: 100,
            contrast: 100
          }
        });
      }

      this._hideProgress();
      this.refreshPhotoListUI();
      this.recalculateGrid();
      this.updateRender();

      const btn2 = document.getElementById('btn-to-step2');
      if (btn2) btn2.disabled = false;
    }, 100);
  },

  /* ── 4. POLAROID FORMAT & STYLE ─────────────────────────────── */

  setFormat(key) {
    this.formatKey = key;
    this.format = Object.assign({}, POLAROID_PRESETS[key] || POLAROID_PRESETS['600']);

    document.querySelectorAll('.format-btn').forEach(btn => {
      btn.classList.toggle('active', btn.id === `fmt-${key}`);
    });

    const customBox = document.getElementById('custom-format-box');
    if (customBox) customBox.style.display = key === 'custom' ? 'block' : 'none';

    if (key === 'custom') {
      this.onCustomFormatChange();
      return;
    }

    this.recalculateGrid();
    this.updateRender();
    this.refreshPhotoListUI();
  },

  onCustomFormatChange() {
    const cardW = parseFloat(document.getElementById('custom-card-w')?.value) || 3.5;
    const cardH = parseFloat(document.getElementById('custom-card-h')?.value) || 4.25;
    const margin = parseFloat(document.getElementById('custom-margin-top')?.value) || 0.2;
    const chin = parseFloat(document.getElementById('custom-bottom-chin')?.value) || 0.95;

    this.format.cardW = Math.max(1, cardW);
    this.format.cardH = Math.max(1, cardH);
    this.format.marginTop = Math.max(0.05, margin);
    this.format.marginLeft = Math.max(0.05, margin);
    this.format.bottomChin = Math.max(0.1, chin);
    this.format.photoW = Math.max(0.5, this.format.cardW - margin * 2);
    this.format.photoH = Math.max(0.5, this.format.cardH - margin - chin);
    this.format.cornerRadius = 0.08;

    const dimInfo = document.getElementById('custom-photo-dim-info');
    if (dimInfo) {
      dimInfo.textContent = `Photo Window: ${this.format.photoW.toFixed(2)}" × ${this.format.photoH.toFixed(2)}"`;
    }

    this.recalculateGrid();
    this.updateRender();
    this.refreshPhotoListUI();
  },

  setFrameTheme(theme) {
    this.frameTheme = theme;
    document.querySelectorAll('.frame-swatch').forEach(swatch => {
      swatch.classList.toggle('active', swatch.classList.contains(`swatch-${theme}`));
    });
    this.updateRender();
    this.refreshPhotoListUI();
  },

  toggleCaptions(enable) {
    this.showCaptions = enable;
    const wrap = document.getElementById('caption-settings-wrap');
    if (wrap) wrap.style.display = enable ? 'block' : 'none';
    this.updateRender();
    this.refreshPhotoListUI();
  },

  onGlobalCaptionInput(val) {
    this.globalCaption = val;
    this.photos.forEach(p => {
      if (!p.caption || p.caption.trim() === '') {
        p.caption = val;
      }
    });
    this.updateRender();
    this.refreshPhotoListUI();
  },

  /* ── 5. SHEET IMPOSITION & LAYOUT ───────────────────────────── */

  setSheetSize(key) {
    this.sheetKey = key;
    this.sheet = Object.assign({}, SHEET_PRESETS[key] || SHEET_PRESETS['12x18']);

    document.querySelectorAll('.sheet-toggle-btn').forEach(btn => {
      btn.classList.toggle('active', btn.id === `sheet-${key}`);
    });

    const quickSelect = document.getElementById('quick-sheet-size');
    if (quickSelect) quickSelect.value = key;

    const customBox = document.getElementById('custom-sheet-box');
    if (customBox) customBox.style.display = key === 'custom' ? 'block' : 'none';

    const quickCustomDims = document.getElementById('quick-custom-sheet-inputs');
    if (quickCustomDims) quickCustomDims.style.display = key === 'custom' ? 'flex' : 'none';

    if (key === 'custom') {
      this.onCustomSheetChange();
      return;
    }

    this.recalculateGrid();
    this.updateRender();
  },

  onCustomSheetChange() {
    const w = Math.max(4, parseFloat(document.getElementById('custom-sheet-w')?.value) || 12);
    const h = Math.max(4, parseFloat(document.getElementById('custom-sheet-h')?.value) || 18);
    this.sheet.w = w;
    this.sheet.h = h;

    const qw = document.getElementById('quick-sheet-w');
    const qh = document.getElementById('quick-sheet-h');
    if (qw) qw.value = w;
    if (qh) qh.value = h;

    this.recalculateGrid();
    this.updateRender();
  },

  onQuickCustomSheetChange() {
    const w = Math.max(4, parseFloat(document.getElementById('quick-sheet-w')?.value) || 12);
    const h = Math.max(4, parseFloat(document.getElementById('quick-sheet-h')?.value) || 18);
    this.sheet.w = w;
    this.sheet.h = h;

    const cw = document.getElementById('custom-sheet-w');
    const ch = document.getElementById('custom-sheet-h');
    if (cw) cw.value = w;
    if (ch) ch.value = h;

    this.recalculateGrid();
    this.updateRender();
  },

  setOrientation(val) {
    this.orientation = val;
    this.recalculateGrid();
    this.updateRender();
  },

  toggleCardGap(enabled) {
    if (typeof enabled === 'boolean') {
      this.gapEnabled = enabled;
    } else {
      this.gapEnabled = !this.gapEnabled;
    }

    if (this.gapEnabled) {
      this.cardGap = this.lastNonZeroGap > 0 ? this.lastNonZeroGap : 0.125;
    } else {
      if (this.cardGap > 0) this.lastNonZeroGap = this.cardGap;
      this.cardGap = 0;
    }

    this._syncGapUI();
    this.recalculateGrid();
    this.updateRender();
  },

  setCardGap(val) {
    const num = Math.max(0, parseFloat(val) || 0);
    this.cardGap = num;
    if (num > 0) {
      this.gapEnabled = true;
      this.lastNonZeroGap = num;
    } else {
      this.gapEnabled = false;
    }

    this._syncGapUI();
    this.recalculateGrid();
    this.updateRender();
  },

  _syncGapUI() {
    const toggleEl = document.getElementById('toggle-card-gap');
    const wrapEl = document.getElementById('card-gap-slider-wrap');
    const sliderEl = document.getElementById('slider-card-gap');
    const valEl = document.getElementById('val-card-gap');

    const quickBtn = document.getElementById('btn-quick-gap-toggle');
    const quickState = document.getElementById('quick-gap-state');
    const quickSlider = document.getElementById('quick-slider-gap');
    const quickVal = document.getElementById('quick-val-gap');

    const displayGap = this.gapEnabled ? this.cardGap : 0;
    const gapText = `${displayGap.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}"`;

    if (toggleEl) toggleEl.checked = this.gapEnabled;
    if (wrapEl) wrapEl.style.display = this.gapEnabled ? 'block' : 'none';
    if (sliderEl && this.gapEnabled) sliderEl.value = this.cardGap;
    if (valEl) valEl.textContent = gapText;

    if (quickBtn) quickBtn.classList.toggle('active', this.gapEnabled);
    if (quickState) quickState.textContent = this.gapEnabled ? 'ON' : 'OFF';
    if (quickSlider) {
      quickSlider.disabled = !this.gapEnabled;
      quickSlider.style.opacity = this.gapEnabled ? '1' : '0.4';
      if (this.gapEnabled) quickSlider.value = this.cardGap;
    }
    if (quickVal) quickVal.textContent = this.gapEnabled ? gapText : '0"';
  },

  setSheetMargin(val) {
    this.sheetMargin = parseFloat(val) || 0;
    this.recalculateGrid();
    this.updateRender();
  },

  setFillMode(val) {
    this.fillMode = val;
    this.recalculateGrid();
    this.updateRender();
  },

  /**
   * Automatically compute optimal imposition grid (columns × rows)
   * Evaluates portrait vs landscape and auto-rotation to maximize cards per sheet
   */
  recalculateGrid() {
    const cardW = this.format.cardW;
    const cardH = this.format.cardH;
    const gap = this.cardGap;
    const margin = this.sheetMargin;

    const baseW = this.sheet.w;
    const baseH = this.sheet.h;

    const autoRotateEl = document.getElementById('toggle-auto-rotate');
    this.allowAutoRotate = autoRotateEl ? autoRotateEl.checked : true;

    // Determine orientations to test
    let sheetConfigs = [];
    if (this.orientation === 'portrait') {
      sheetConfigs.push({ w: Math.min(baseW, baseH), h: Math.max(baseW, baseH) });
    } else if (this.orientation === 'landscape') {
      sheetConfigs.push({ w: Math.max(baseW, baseH), h: Math.min(baseW, baseH) });
    } else {
      // Auto-maximize: test both sheet orientations
      sheetConfigs.push(
        { w: Math.max(baseW, baseH), h: Math.min(baseW, baseH) },
        { w: Math.min(baseW, baseH), h: Math.max(baseW, baseH) }
      );
    }

    let bestYield = -1;
    let bestConfig = null;

    sheetConfigs.forEach(sh => {
      const availW = sh.w - margin * 2;
      const availH = sh.h - margin * 2;

      // Option A: Unrotated cards
      const colsA = Math.max(1, Math.floor((availW + gap) / (cardW + gap)));
      const rowsA = Math.max(1, Math.floor((availH + gap) / (cardH + gap)));
      const yieldA = colsA * rowsA;

      if (yieldA > bestYield) {
        bestYield = yieldA;
        bestConfig = {
          cols: colsA,
          rows: rowsA,
          cardW: cardW,
          cardH: cardH,
          rotated: false,
          sheetW: sh.w,
          sheetH: sh.h,
          yield: yieldA
        };
      }

      // Option B: 90-degree rotated cards (if permitted)
      if (this.allowAutoRotate) {
        const colsB = Math.max(1, Math.floor((availW + gap) / (cardH + gap)));
        const rowsB = Math.max(1, Math.floor((availH + gap) / (cardW + gap)));
        const yieldB = colsB * rowsB;

        if (yieldB > bestYield) {
          bestYield = yieldB;
          bestConfig = {
            cols: colsB,
            rows: rowsB,
            cardW: cardH,
            cardH: cardW,
            rotated: true,
            sheetW: sh.w,
            sheetH: sh.h,
            yield: yieldB
          };
        }
      }
    });

    if (!bestConfig) {
      bestConfig = {
        cols: 1,
        rows: 1,
        cardW: cardW,
        cardH: cardH,
        rotated: false,
        sheetW: baseW,
        sheetH: baseH,
        yield: 1
      };
    }

    // Grid bounding box on sheet
    const totalGridW = bestConfig.cols * bestConfig.cardW + (bestConfig.cols - 1) * gap;
    const totalGridH = bestConfig.rows * bestConfig.cardH + (bestConfig.rows - 1) * gap;
    const centerGridEl = document.getElementById('toggle-center-grid');
    this.centerGrid = centerGridEl ? centerGridEl.checked : true;

    if (this.centerGrid) {
      bestConfig.startX = margin + Math.max(0, (bestConfig.sheetW - margin * 2 - totalGridW) / 2);
      bestConfig.startY = margin + Math.max(0, (bestConfig.sheetH - margin * 2 - totalGridH) / 2);
    } else {
      bestConfig.startX = margin;
      bestConfig.startY = margin;
    }

    // Calculate total sheets required
    let totalSheets = 1;
    if (this.fillMode === 'batch') {
      const numPhotos = this.photos.length || 1;
      totalSheets = Math.max(1, Math.ceil(numPhotos / bestConfig.yield));
    }

    bestConfig.totalSheets = totalSheets;
    this.grid = bestConfig;

    if (this.activeSheetIndex >= totalSheets) {
      this.activeSheetIndex = totalSheets - 1;
    }

    // Update UI Badges & Summary
    const yieldBadge = document.getElementById('grid-yield-badge');
    if (yieldBadge) yieldBadge.textContent = `${this.grid.yield} / Sheet`;

    // Efficiency %
    const cardArea = this.format.cardW * this.format.cardH * this.grid.yield;
    const sheetArea = this.grid.sheetW * this.grid.sheetH;
    const eff = Math.round((cardArea / sheetArea) * 100);
    const effPct = document.getElementById('efficiency-percent');
    const effFill = document.getElementById('efficiency-fill');
    if (effPct) effPct.textContent = `${eff}%`;
    if (effFill) effFill.style.width = `${Math.min(100, eff)}%`;

    this.updatePaginationUI();
    this.updateStatusFooter();
  },

  updatePaginationUI() {
    const label = document.getElementById('sheet-nav-label');
    const prevBtn = document.getElementById('btn-prev-sheet');
    const nextBtn = document.getElementById('btn-next-sheet');

    if (label) {
      label.textContent = `Sheet ${this.activeSheetIndex + 1} of ${this.grid.totalSheets}`;
    }
    if (prevBtn) prevBtn.disabled = this.activeSheetIndex === 0;
    if (nextBtn) nextBtn.disabled = this.activeSheetIndex >= this.grid.totalSheets - 1;
  },

  prevSheet() {
    if (this.activeSheetIndex > 0) {
      this.activeSheetIndex--;
      this.updatePaginationUI();
      this.updateStatusFooter();
      this.updateRender();
    }
  },

  nextSheet() {
    if (this.activeSheetIndex < this.grid.totalSheets - 1) {
      this.activeSheetIndex++;
      this.updatePaginationUI();
      this.updateStatusFooter();
      this.updateRender();
    }
  },

  updateStatusFooter() {
    const sDim = document.getElementById('status-sheet-dim');
    const sMod = document.getElementById('status-model-name');
    const sGrd = document.getElementById('status-grid-info');
    const sYld = document.getElementById('status-yield-info');
    const sAct = document.getElementById('status-active-sheet');

    if (sDim) sDim.textContent = `${this.grid.sheetW}" × ${this.grid.sheetH}"`;
    if (sMod) sMod.textContent = this.format.name;
    if (sGrd) sGrd.textContent = `${this.grid.cols} × ${this.grid.rows} (${this.grid.yield} cards)`;
    if (sYld) sYld.textContent = `${this.grid.yield} Polaroids / Sheet`;
    if (sAct) sAct.textContent = `${this.activeSheetIndex + 1} / ${this.grid.totalSheets}`;
  },

  updateProductionSummary() {
    const sSize = document.getElementById('sum-sheet-size');
    const sMod = document.getElementById('sum-model');
    const sDim = document.getElementById('sum-dims');
    const sGrd = document.getElementById('sum-grid');
    const sYld = document.getElementById('sum-yield');
    const sSht = document.getElementById('sum-sheets');
    const sPho = document.getElementById('sum-photos');

    if (sSize) sSize.textContent = `${this.grid.sheetW}" × ${this.grid.sheetH}" (${this.sheet.desc})`;
    if (sMod) sMod.textContent = this.format.name;
    if (sDim) sDim.textContent = `${this.format.cardW}" × ${this.format.cardH}" (Photo: ${this.format.photoW}" × ${this.format.photoH}")`;
    if (sGrd) sGrd.textContent = `${this.grid.cols} cols × ${this.grid.rows} rows (Gap: ${this.cardGap}")`;
    if (sYld) sYld.textContent = `${this.grid.yield} cards / sheet`;
    if (sSht) sSht.textContent = `${this.grid.totalSheets} sheet${this.grid.totalSheets > 1 ? 's' : ''}`;
    if (sPho) sPho.textContent = `${this.photos.length} uploaded photo${this.photos.length !== 1 ? 's' : ''}`;
  },

  /* ── 6. CANVAS SHEET RENDERING ──────────────────────────────── */

  updateRender() {
    const canvas = document.getElementById('sheet-canvas');
    if (!canvas) return;

    const wrap = document.getElementById('canvas-viewport');
    const avW = (wrap?.clientWidth || 800) - 48;
    const avH = (wrap?.clientHeight || 600) - 48;

    const sheetW = this.grid.sheetW;
    const sheetH = this.grid.sheetH;
    const ratio = sheetW / sheetH;

    let dispW, dispH;
    if (avW / avH > ratio) {
      dispH = Math.min(avH, 880);
      dispW = dispH * ratio;
    } else {
      dispW = Math.min(avW, 1100);
      dispH = dispW / ratio;
    }

    dispW = Math.round(dispW * this.viewportZoom);
    dispH = Math.round(dispH * this.viewportZoom);

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(dispW * dpr);
    canvas.height = Math.round(dispH * dpr);
    canvas.style.width = `${dispW}px`;
    canvas.style.height = `${dispH}px`;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const pxPerIn = dispW / sheetW;

    this._drawSheet(ctx, this.activeSheetIndex, pxPerIn, dispW, dispH, false);
  },

  /**
   * Draws a complete imposition sheet page on any 2D canvas context
   */
  _drawSheet(ctx, sheetIdx, pxPerIn, widthPx, heightPx, isHighResExport) {
    const sheetW = this.grid.sheetW;
    const sheetH = this.grid.sheetH;
    const cols = this.grid.cols;
    const rows = this.grid.rows;
    const cardW = this.grid.cardW;
    const cardH = this.grid.cardH;
    const gap = this.cardGap;
    const startX = this.grid.startX;
    const startY = this.grid.startY;
    const rotated = this.grid.rotated;

    // 1. Sheet background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, widthPx, heightPx);

    // 2. Sheet Crop Marks & Center Ticks
    const showMarks = document.getElementById('toggle-crop-marks')?.checked ?? true;
    if (showMarks) {
      this._drawCropMarks(ctx, pxPerIn);
    }

    // 3. Sheet Slug Header & Color Registration Bars
    const showSlug = document.getElementById('toggle-sheet-slug')?.checked ?? true;
    if (showSlug) {
      this._drawSheetSlug(ctx, sheetIdx, pxPerIn, widthPx, heightPx);
    }

    // 4. Draw Cards in Grid
    const cardsPerSheet = cols * rows;
    const startPhotoIdx = sheetIdx * cardsPerSheet;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const slotIdx = r * cols + c;
        let photo = null;

        if (this.fillMode === 'repeat') {
          // Repeat selected active photo
          photo = this.photos[this.activeAdjustIndex] || this.photos[0] || null;
        } else {
          // Batch distribution
          const pIdx = startPhotoIdx + slotIdx;
          photo = this.photos[pIdx] || null;
        }

        const xIn = startX + c * (cardW + gap);
        const yIn = startY + r * (cardH + gap);

        const xPx = xIn * pxPerIn;
        const yPx = yIn * pxPerIn;
        const wPx = cardW * pxPerIn;
        const hPx = cardH * pxPerIn;

        this._drawPolaroidCard(ctx, photo, xPx, yPx, wPx, hPx, rotated, pxPerIn, slotIdx + 1);
      }
    }
  },

  /**
   * Draws a single Polaroid card into its assigned bounding box
   */
  _drawPolaroidCard(ctx, photo, x, y, w, h, rotated, pxPerIn, slotNum) {
    ctx.save();

    // If card was auto-rotated 90 deg for imposition packing:
    if (rotated) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-h / 2, -w / 2);
      // Swap width and height for card drawing logic
      const tmp = w; w = h; h = tmp;
      x = 0; y = 0;
    }

    const theme = FRAME_THEMES[this.frameTheme] || FRAME_THEMES.white;
    const roundCorners = document.getElementById('toggle-round-corners')?.checked ?? true;
    const frameShadow = document.getElementById('toggle-frame-shadow')?.checked ?? true;
    const filmGrain = document.getElementById('toggle-film-grain')?.checked ?? true;

    const cornerR = roundCorners ? this.format.cornerRadius * pxPerIn : 0;

    // Draw card drop-shadow / border
    if (frameShadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
      ctx.shadowBlur = 6 * (pxPerIn / 50);
      ctx.shadowOffsetY = 2 * (pxPerIn / 50);
    }

    // Card frame fill
    ctx.fillStyle = theme.bg;
    ctx.beginPath();
    this._roundRect(ctx, x, y, w, h, cornerR);
    ctx.fill();

    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Card subtle border
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    this._roundRect(ctx, x, y, w, h, cornerR);
    ctx.stroke();

    // Photo Window Geometry
    const mTop = this.format.marginTop * pxPerIn;
    const mLeft = this.format.marginLeft * pxPerIn;
    const pW = this.format.photoW * pxPerIn;
    const pH = this.format.photoH * pxPerIn;

    const photoX = x + mLeft;
    const photoY = y + mTop;

    // Photo Window Background & Recessed Shadow
    ctx.fillStyle = '#111115';
    ctx.fillRect(photoX, photoY, pW, pH);

    // Inner bevel / inset shadow for realistic instant film appearance
    ctx.strokeStyle = theme.innerShadow;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(photoX, photoY, pW, pH);

    // Draw Cropped, Skewed, Rotated Photo if available
    if (photo && photo.img) {
      ctx.save();
      // Clip to Photo Window
      ctx.beginPath();
      ctx.rect(photoX, photoY, pW, pH);
      ctx.clip();

      const adj = photo.adjust || {};
      const scaleMult = adj.scale || 1.0;
      const panXPx = (adj.panX || 0) * (pxPerIn / 72);
      const panYPx = (adj.panY || 0) * (pxPerIn / 72);
      const rotDeg = adj.rotate || 0;
      const skewXDeg = adj.skewX || 0;
      const skewYDeg = adj.skewY || 0;
      const flipH = adj.flipH || false;
      const flipV = adj.flipV || false;

      // Base auto-fit: calculate aspect ratio cover fill so ANY normal photo covers window
      const baseScale = Math.max(pW / photo.img.width, pH / photo.img.height);
      const drawScale = baseScale * scaleMult;

      // Transform origin: center of photo window + user pan
      const centerX = photoX + pW / 2 + panXPx;
      const centerY = photoY + pH / 2 + panYPx;

      ctx.translate(centerX, centerY);

      // Skew transform (radians)
      const radSkewX = (skewXDeg * Math.PI) / 180;
      const radSkewY = (skewYDeg * Math.PI) / 180;
      ctx.transform(1, Math.tan(radSkewY), Math.tan(radSkewX), 1, 0, 0);

      // Rotate transform
      if (rotDeg !== 0) {
        ctx.rotate((rotDeg * Math.PI) / 180);
      }

      // Flip & Scale
      ctx.scale(flipH ? -drawScale : drawScale, flipV ? -drawScale : drawScale);

      // Apply Filter & Tone
      this._applyCanvasFilter(ctx, adj);

      // Draw image centered at origin
      ctx.drawImage(
        photo.img,
        -photo.img.width / 2,
        -photo.img.height / 2,
        photo.img.width,
        photo.img.height
      );

      ctx.restore();
    } else {
      // Empty placeholder slot
      ctx.fillStyle = '#1e1e24';
      ctx.fillRect(photoX, photoY, pW, pH);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = `${Math.round(11 * (pxPerIn / 50))}px 'Inter', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`Drop Photo Here (#${slotNum})`, photoX + pW / 2, photoY + pH / 2);
    }

    // Subtle film gloss gradient overlay
    const gloss = ctx.createLinearGradient(photoX, photoY, photoX + pW, photoY + pH);
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    gloss.addColorStop(0.3, 'rgba(255, 255, 255, 0.02)');
    gloss.addColorStop(1, 'rgba(0, 0, 0, 0.06)');
    ctx.fillStyle = gloss;
    ctx.fillRect(photoX, photoY, pW, pH);

    // Film grain simulation
    if (filmGrain && photo) {
      this._drawFilmNoise(ctx, photoX, photoY, pW, pH);
    }

    // Bottom Chin Caption / Date Stamp
    const showCaptions = document.getElementById('toggle-captions')?.checked ?? true;
    if (showCaptions) {
      const captionText = (photo?.caption && photo.caption.trim()) ? photo.caption : (this.globalCaption || '');
      if (captionText) {
        const fontName = document.getElementById('caption-font')?.value || "'Caveat', cursive";
        const baseFontSize = parseInt(document.getElementById('caption-font-size')?.value, 10) || 13;
        const fontScale = (pxPerIn / 50) * (baseFontSize / 13);
        const fontSizePx = Math.max(8, Math.round(baseFontSize * fontScale));

        ctx.font = `${fontSizePx}px ${fontName}`;
        ctx.fillStyle = theme.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const chinY = photoY + pH + (h - (mTop + pH)) / 2;
        ctx.fillText(captionText, x + w / 2, chinY);
      }
    }

    ctx.restore();
  },

  _applyCanvasFilter(ctx, adj) {
    const filterKey = adj.filter || 'normal';
    const preset = FILTER_PRESETS[filterKey] || FILTER_PRESETS.normal;

    const b = ((adj.brightness ?? 100) / 100) * (preset.brightness / 100) * 100;
    const c = ((adj.contrast ?? 100) / 100) * (preset.contrast / 100) * 100;
    const sepia = preset.sepia;
    const saturate = preset.saturate;
    const hue = preset.hueRotate;

    // Use standard CSS canvas filter
    ctx.filter = `brightness(${b}%) contrast(${c}%) sepia(${sepia}%) saturate(${saturate}%) hue-rotate(${hue}deg)`;
  },

  _drawFilmNoise(ctx, x, y, w, h) {
    // Light vintage dust specks / texture
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 12; i++) {
      const nx = x + ((i * 37) % Math.round(w));
      const ny = y + ((i * 53) % Math.round(h));
      ctx.fillRect(nx, ny, 1.5, 1.5);
    }
  },

  _drawCropMarks(ctx, pxPerIn) {
    const cols = this.grid.cols;
    const rows = this.grid.rows;
    const cardW = this.grid.cardW;
    const cardH = this.grid.cardH;
    const gap = this.cardGap;
    const startX = this.grid.startX;
    const startY = this.grid.startY;

    const markLen = 0.25 * pxPerIn; // 1/4 inch crop mark
    const offset = 0.0625 * pxPerIn; // 1/16 inch offset from trim line

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 0.5;

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const x = (startX + c * (cardW + gap) - (c > 0 ? gap : 0)) * pxPerIn;
        const y = (startY + r * (cardH + gap) - (r > 0 ? gap : 0)) * pxPerIn;

        // Horizontal tick
        ctx.beginPath();
        ctx.moveTo(x - markLen - offset, y);
        ctx.lineTo(x - offset, y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x + offset, y);
        ctx.lineTo(x + markLen + offset, y);
        ctx.stroke();

        // Vertical tick
        ctx.beginPath();
        ctx.moveTo(x, y - markLen - offset);
        ctx.lineTo(x, y - offset);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x, y + offset);
        ctx.lineTo(x, y + markLen + offset);
        ctx.stroke();
      }
    }
  },

  _drawSheetSlug(ctx, sheetIdx, pxPerIn, widthPx, heightPx) {
    ctx.save();
    const slugY = 12 * (pxPerIn / 72);
    ctx.font = `${Math.round(8 * (pxPerIn / 72))}px 'JetBrains Mono', monospace`;
    ctx.fillStyle = '#444444';
    ctx.textAlign = 'left';

    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const slugText = `PageMaker by AK · POLAROID IMPOSITION ENGINE · Sheet ${sheetIdx + 1} of ${this.grid.totalSheets} · ${this.grid.sheetW}"×${this.grid.sheetH}" · ${this.format.name} (${this.grid.yield} Up) · 300 DPI · ${dateStr}`;
    ctx.fillText(slugText, 16 * (pxPerIn / 72), slugY);

    // CMYK Color Registration Bar in top right
    const barX = widthPx - 180 * (pxPerIn / 72);
    const barY = 6 * (pxPerIn / 72);
    const boxW = 10 * (pxPerIn / 72);
    const boxH = 8 * (pxPerIn / 72);
    const colors = ['#00ffff', '#ff00ff', '#ffff00', '#000000', '#888888', '#ff0000', '#00ff00', '#0000ff'];

    colors.forEach((col, idx) => {
      ctx.fillStyle = col;
      ctx.fillRect(barX + idx * (boxW + 2), barY, boxW, boxH);
      ctx.strokeStyle = '#cccccc';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(barX + idx * (boxW + 2), barY, boxW, boxH);
    });

    ctx.restore();
  },

  _roundRect(ctx, x, y, w, h, r) {
    if (r <= 0) {
      ctx.rect(x, y, w, h);
      return;
    }
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  },

  /* ── 7. INTERACTIVE ADJUSTMENT MODAL (CROP / SKEW / ROTATE) ──── */

  openAdjustModal(idx) {
    if (typeof idx === 'number') {
      this.activeAdjustIndex = idx;
    }
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) {
      alert('Please upload or load sample photos first.');
      return;
    }

    const modal = document.getElementById('adjust-modal');
    const title = document.getElementById('adjust-photo-title');
    const capInput = document.getElementById('adjust-caption-input');

    if (modal) modal.style.display = 'flex';
    if (title) title.textContent = `Adjust Photo: ${photo.name} (#${this.activeAdjustIndex + 1})`;
    if (capInput) capInput.value = photo.caption || '';

    // Populate Sliders from Photo Adjust Properties
    const adj = photo.adjust || {};
    this._setSliderVal('slider-zoom', 'val-zoom', adj.scale ?? 1.0, v => `${parseFloat(v).toFixed(2)}×`);
    this._setSliderVal('slider-pan-x', 'val-pan-x', adj.panX ?? 0, v => `${v} px`);
    this._setSliderVal('slider-pan-y', 'val-pan-y', adj.panY ?? 0, v => `${v} px`);
    this._setSliderVal('slider-rotate', 'val-rotate', adj.rotate ?? 0, v => `${v}°`);
    this._setSliderVal('slider-skew-x', 'val-skew-x', adj.skewX ?? 0, v => `${v}°`);
    this._setSliderVal('slider-skew-y', 'val-skew-y', adj.skewY ?? 0, v => `${v}°`);
    this._setSliderVal('slider-brightness', 'val-brightness', adj.brightness ?? 100, v => `${v}%`);
    this._setSliderVal('slider-contrast', 'val-contrast', adj.contrast ?? 100, v => `${v}%`);

    // Highlight active tone filter chip
    const filterKey = adj.filter || 'normal';
    document.querySelectorAll('.filter-chip').forEach(c => {
      c.classList.toggle('active', c.id === `chip-${filterKey}`);
    });

    this.renderAdjustCanvas();
  },

  closeAdjustModal(e) {
    if (e && e.target && e.target.closest && e.target.closest('.adjust-modal-box')) return;
    const modal = document.getElementById('adjust-modal');
    if (modal) modal.style.display = 'none';

    this.refreshPhotoListUI();
    this.updateRender();
  },

  _setSliderVal(sliderId, labelId, val, formatFn) {
    const s = document.getElementById(sliderId);
    const l = document.getElementById(labelId);
    if (s) s.value = val;
    if (l) l.textContent = formatFn(val);
  },

  onAdjustChange() {
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) return;

    const scale = parseFloat(document.getElementById('slider-zoom')?.value) || 1.0;
    const panX = parseInt(document.getElementById('slider-pan-x')?.value, 10) || 0;
    const panY = parseInt(document.getElementById('slider-pan-y')?.value, 10) || 0;
    const rotate = parseInt(document.getElementById('slider-rotate')?.value, 10) || 0;
    const skewX = parseInt(document.getElementById('slider-skew-x')?.value, 10) || 0;
    const skewY = parseInt(document.getElementById('slider-skew-y')?.value, 10) || 0;
    const brightness = parseInt(document.getElementById('slider-brightness')?.value, 10) || 100;
    const contrast = parseInt(document.getElementById('slider-contrast')?.value, 10) || 100;

    photo.adjust.scale = scale;
    photo.adjust.panX = panX;
    photo.adjust.panY = panY;
    photo.adjust.rotate = rotate;
    photo.adjust.skewX = skewX;
    photo.adjust.skewY = skewY;
    photo.adjust.brightness = brightness;
    photo.adjust.contrast = contrast;

    // Update labels
    const lz = document.getElementById('val-zoom'); if (lz) lz.textContent = `${scale.toFixed(2)}×`;
    const lpx = document.getElementById('val-pan-x'); if (lpx) lpx.textContent = `${panX} px`;
    const lpy = document.getElementById('val-pan-y'); if (lpy) lpy.textContent = `${panY} px`;
    const lr = document.getElementById('val-rotate'); if (lr) lr.textContent = `${rotate}°`;
    const lsx = document.getElementById('val-skew-x'); if (lsx) lsx.textContent = `${skewX}°`;
    const lsy = document.getElementById('val-skew-y'); if (lsy) lsy.textContent = `${skewY}°`;
    const lb = document.getElementById('val-brightness'); if (lb) lb.textContent = `${brightness}%`;
    const lc = document.getElementById('val-contrast'); if (lc) lc.textContent = `${contrast}%`;

    this.renderAdjustCanvas();
  },

  rotateStep(deg) {
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) return;
    let r = (photo.adjust.rotate || 0) + deg;
    while (r > 180) r -= 360;
    while (r < -180) r += 360;
    photo.adjust.rotate = r;

    const s = document.getElementById('slider-rotate');
    const l = document.getElementById('val-rotate');
    if (s) s.value = r;
    if (l) l.textContent = `${r}°`;

    this.renderAdjustCanvas();
  },

  toggleFlipX() {
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) return;
    photo.adjust.flipH = !photo.adjust.flipH;
    this.renderAdjustCanvas();
  },

  toggleFlipY() {
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) return;
    photo.adjust.flipV = !photo.adjust.flipV;
    this.renderAdjustCanvas();
  },

  setToneFilter(key) {
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) return;
    photo.adjust.filter = key;

    document.querySelectorAll('.filter-chip').forEach(c => {
      c.classList.toggle('active', c.id === `chip-${key}`);
    });

    this.renderAdjustCanvas();
  },

  onCurrentPhotoCaptionChange(val) {
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) return;
    photo.caption = val;
    this.renderAdjustCanvas();
  },

  resetCurrentAdjustments() {
    const photo = this.photos[this.activeAdjustIndex];
    if (!photo) return;
    photo.adjust = {
      scale: 1.0,
      panX: 0,
      panY: 0,
      rotate: 0,
      skewX: 0,
      skewY: 0,
      flipH: false,
      flipV: false,
      filter: 'normal',
      brightness: 100,
      contrast: 100
    };
    this.openAdjustModal(this.activeAdjustIndex);
  },

  applyAdjustmentsToAll() {
    const srcPhoto = this.photos[this.activeAdjustIndex];
    if (!srcPhoto) return;

    const template = Object.assign({}, srcPhoto.adjust);

    this.photos.forEach(p => {
      p.adjust = Object.assign({}, template);
    });

    alert('Adjustments (Zoom, Skew, Rotation & Tone Filter) applied to all photos!');
    this.closeAdjustModal();
  },

  _initAdjustCanvasEvents() {
    const container = document.getElementById('adjust-canvas-container');
    if (!container) return;

    container.addEventListener('mousedown', e => {
      const photo = this.photos[this.activeAdjustIndex];
      if (!photo) return;
      this.isDraggingPan = true;
      this.dragStartMouseX = e.clientX;
      this.dragStartMouseY = e.clientY;
      this.dragStartPanX = photo.adjust.panX || 0;
      this.dragStartPanY = photo.adjust.panY || 0;
    });

    window.addEventListener('mousemove', e => {
      if (!this.isDraggingPan) return;
      const photo = this.photos[this.activeAdjustIndex];
      if (!photo) return;

      const dx = e.clientX - this.dragStartMouseX;
      const dy = e.clientY - this.dragStartMouseY;

      photo.adjust.panX = Math.round(this.dragStartPanX + dx);
      photo.adjust.panY = Math.round(this.dragStartPanY + dy);

      const sx = document.getElementById('slider-pan-x');
      const sy = document.getElementById('slider-pan-y');
      const lx = document.getElementById('val-pan-x');
      const ly = document.getElementById('val-pan-y');

      if (sx) sx.value = photo.adjust.panX;
      if (sy) sy.value = photo.adjust.panY;
      if (lx) lx.textContent = `${photo.adjust.panX} px`;
      if (ly) ly.textContent = `${photo.adjust.panY} px`;

      this.renderAdjustCanvas();
    });

    window.addEventListener('mouseup', () => {
      this.isDraggingPan = false;
    });
  },

  renderAdjustCanvas() {
    const canvas = document.getElementById('adjust-canvas');
    const photo = this.photos[this.activeAdjustIndex];
    if (!canvas || !photo) return;

    // Display single card at high preview fidelity (e.g. 100 px per inch)
    const pxPerIn = 90;
    const cardW = this.format.cardW;
    const cardH = this.format.cardH;

    const wPx = Math.round(cardW * pxPerIn);
    const hPx = Math.round(cardH * pxPerIn);

    canvas.width = wPx;
    canvas.height = hPx;
    canvas.style.width = `${wPx}px`;
    canvas.style.height = `${hPx}px`;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, wPx, hPx);

    // Draw single polaroid card centered in canvas
    this._drawPolaroidCard(ctx, photo, 0, 0, wPx, hPx, false, pxPerIn, 1);
  },

  /* ── 8. VIEWPORT ZOOM CONTROLS ──────────────────────────────── */

  zoomIn() {
    this.viewportZoom = Math.min(2.5, this.viewportZoom + 0.15);
    this._updateZoomLabel();
    this.updateRender();
  },

  zoomOut() {
    this.viewportZoom = Math.max(0.4, this.viewportZoom - 0.15);
    this._updateZoomLabel();
    this.updateRender();
  },

  zoomFit() {
    this.viewportZoom = 1.0;
    this._updateZoomLabel();
    this.updateRender();
  },

  _updateZoomLabel() {
    const l = document.getElementById('zoom-label');
    if (l) l.textContent = this.viewportZoom === 1.0 ? 'Fit' : `${Math.round(this.viewportZoom * 100)}%`;
  },

  /* ── 9. PRE-PRESS PDF EXPORT (300 DPI) ───────────────────────── */

  async exportPDF() {
    if (typeof PDFLib === 'undefined') {
      alert('pdf-lib library not loaded yet. Please wait a moment.');
      return;
    }

    if (!this.photos.length) {
      alert('Please upload photos or load sample photos before exporting.');
      return;
    }

    this._showProgress('Rendering 300 DPI Pre-Press Imposition PDF…', 15);

    try {
      const { PDFDocument, PDFName, PDFString } = PDFLib;
      const pdfDoc = await PDFDocument.create();

      const sheetW = this.grid.sheetW;
      const sheetH = this.grid.sheetH;

      // Page dimensions in PDF points (72 points per inch)
      const pageWpt = sheetW * IN_TO_PT;
      const pageHpt = sheetH * IN_TO_PT;

      // High-res pixel dimensions at 300 DPI
      const canvasW = Math.round(sheetW * PRINT_DPI);
      const canvasH = Math.round(sheetH * PRINT_DPI);
      const pxPerIn = PRINT_DPI;

      const totalSheets = this.grid.totalSheets;

      for (let s = 0; s < totalSheets; s++) {
        this._updateProgress(15 + Math.round(((s + 0.5) / totalSheets) * 70));

        const off = document.createElement('canvas');
        off.width = canvasW;
        off.height = canvasH;
        const ctx = off.getContext('2d');

        // Draw full sheet at 300 DPI
        this._drawSheet(ctx, s, pxPerIn, canvasW, canvasH, true);

        // Convert canvas to high quality JPEG
        const jpgBytes = await this._canvasToJpeg(off, 0.94);
        const img = await pdfDoc.embedJpg(jpgBytes);

        const pdfPage = pdfDoc.addPage([pageWpt, pageHpt]);
        pdfPage.drawImage(img, { x: 0, y: 0, width: pageWpt, height: pageHpt });
      }

      this._addOutputIntent(pdfDoc, PDFName, PDFString);

      const pdfBytes = await pdfDoc.save();
      this._hideProgress();

      const filename = `polaroid_imposition_${this.sheetKey}_${this.formatKey}_${totalSheets}sheet.pdf`;
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const sizeStr = (pdfBytes.byteLength / (1024 * 1024)).toFixed(2) + ' MB';

      this._showExportResultModal({
        type: 'pdf',
        filename,
        blobUrl,
        bytes: pdfBytes,
        sizeStr,
        details: `${sheetW}" × ${sheetH}" Press Sheet · ${this.format.name} · ${totalSheets} Page(s) · 300 DPI Pre-Press`
      });

      await this._saveFileUniversal({
        bytes: pdfBytes,
        filename,
        mimeType: 'application/pdf',
        description: 'PDF Document (.pdf)'
      });

    } catch (err) {
      console.error('PDF Generation Error:', err);
      this._hideProgress();
      alert('Failed to generate PDF: ' + err.message);
    }
  },

  async exportCurrentSheetPNG() {
    this._showProgress('Generating High-Res Sheet PNG (300 DPI)…', 30);

    const sheetW = this.grid.sheetW;
    const sheetH = this.grid.sheetH;
    const canvasW = Math.round(sheetW * PRINT_DPI);
    const canvasH = Math.round(sheetH * PRINT_DPI);

    const off = document.createElement('canvas');
    off.width = canvasW;
    off.height = canvasH;
    const ctx = off.getContext('2d');

    this._drawSheet(ctx, this.activeSheetIndex, PRINT_DPI, canvasW, canvasH, true);

    off.toBlob(async blob => {
      this._hideProgress();
      if (!blob) return;

      const filename = `polaroid_sheet_${this.activeSheetIndex + 1}_300dpi.png`;
      const blobUrl = URL.createObjectURL(blob);
      const sizeStr = (blob.size / (1024 * 1024)).toFixed(2) + ' MB';

      this._showExportResultModal({
        type: 'png',
        filename,
        blobUrl,
        bytes: blob,
        sizeStr,
        details: `Imposed Sheet ${this.activeSheetIndex + 1} of ${this.grid.totalSheets} · ${canvasW} × ${canvasH} px · 300 DPI`
      });

      await this._saveFileUniversal({
        bytes: blob,
        filename,
        mimeType: 'image/png',
        description: 'PNG Image File (.png)'
      });
    }, 'image/png');
  },

  async exportSinglePolaroidPNG() {
    const photo = this.photos[this.activeAdjustIndex] || this.photos[0];
    if (!photo) {
      alert('No active photo to export.');
      return;
    }

    const cardW = this.format.cardW;
    const cardH = this.format.cardH;
    const canvasW = Math.round(cardW * PRINT_DPI);
    const canvasH = Math.round(cardH * PRINT_DPI);

    const off = document.createElement('canvas');
    off.width = canvasW;
    off.height = canvasH;
    const ctx = off.getContext('2d');

    this._drawPolaroidCard(ctx, photo, 0, 0, canvasW, canvasH, false, PRINT_DPI, 1);

    off.toBlob(async blob => {
      if (!blob) return;
      const filename = `polaroid_${photo.name.replace(/[^a-z0-9_-]/gi, '_')}.png`;
      const blobUrl = URL.createObjectURL(blob);
      const sizeStr = (blob.size / 1024).toFixed(0) + ' KB';

      this._showExportResultModal({
        type: 'png',
        filename,
        blobUrl,
        bytes: blob,
        sizeStr,
        details: `Single Polaroid Card · ${this.format.name} · ${canvasW} × ${canvasH} px · 300 DPI`
      });

      await this._saveFileUniversal({
        bytes: blob,
        filename,
        mimeType: 'image/png',
        description: 'PNG Image File (.png)'
      });
    }, 'image/png');
  },

  _canvasToJpeg(canvas, quality = 0.94) {
    return new Promise(resolve => {
      canvas.toBlob(blob => {
        blob.arrayBuffer().then(buf => resolve(new Uint8Array(buf)));
      }, 'image/jpeg', quality);
    });
  },

  _addOutputIntent(pdfDoc, PDFName, PDFString) {
    try {
      const intentDict = pdfDoc.context.obj({
        Type: PDFName.of('OutputIntent'),
        S: PDFName.of('GTS_PDFX'),
        OutputConditionIdentifier: PDFString.of('CGATS TR 001 (SWOP)'),
        Info: PDFString.of('U.S. Web Coated (SWOP) v2'),
      });
      const intentRef = pdfDoc.context.register(intentDict);
      pdfDoc.catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([intentRef]));
    } catch (e) {
      // Non-critical metadata addition
    }
  },

  /* ── 10. UNIVERSAL FILE DOWNLOAD & SAVING ────────────────────── */

  async _saveFileUniversal({ bytes, dataUrl, filename, mimeType, description }) {
    if (window.showSaveFilePicker) {
      try {
        const ext = '.' + filename.split('.').pop();
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: description || 'File',
            accept: { [mimeType]: [ext] }
          }]
        });
        const writable = await handle.createWritable();
        if (bytes instanceof Blob) {
          await writable.write(bytes);
        } else if (bytes) {
          await writable.write(bytes);
        }
        await writable.close();
        return { success: true, method: 'picker' };
      } catch (err) {
        if (err.name === 'AbortError') {
          return { success: false, cancelled: true };
        }
        console.warn('showSaveFilePicker failed, fallback to anchor:', err);
      }
    }

    try {
      const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mimeType });
      const url = dataUrl || URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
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

  _showExportResultModal({ type, filename, blobUrl, dataUrl, bytes, sizeStr, details }) {
    const modal = document.getElementById('export-result-modal');
    const icon = document.getElementById('export-modal-icon');
    const title = document.getElementById('export-modal-title');
    const sub = document.getElementById('export-modal-sub');
    const cont = document.getElementById('export-modal-content');
    if (!modal || !cont) return;

    if (window.StudioShell && window.StudioContracts) {
      const _sp = window.StudioContracts.createPayload({
        kind: type === 'pdf' ? 'pdf' : 'blob',
        filename,
        mimeType: type === 'pdf' ? 'application/pdf' : 'image/png',
        blob: bytes instanceof Blob ? bytes : new Blob([bytes], { type: type === 'pdf' ? 'application/pdf' : 'image/png' }),
        pdfBytes: type === 'pdf' ? bytes : null
      });
      window.StudioShell.setSharedPayload(_sp);
    }
    this._lastExportData = { type, filename, blobUrl, dataUrl, bytes, mimeType: type === 'pdf' ? 'application/pdf' : 'image/png' };

    const isPdf = type === 'pdf';
    if (icon) icon.innerHTML = isPdf ? '&#128196;' : '&#128444;';
    if (title) title.textContent = isPdf ? 'PDF Ready for Printing!' : 'High-Res PNG Ready!';
    if (sub) sub.textContent = isPdf ? 'Your print-ready imposition PDF has been generated' : 'Your high-resolution image is ready';

    const safeUrl = blobUrl || dataUrl;

    cont.innerHTML = `
      <div class="pm-export-file-info">
        <div class="pm-export-filename">${filename}</div>
        <div class="pm-export-meta">
          <span class="pm-export-badge">${type.toUpperCase()}</span>
          ${sizeStr ? `<span>&bull; ${sizeStr}</span>` : ''}
          ${details ? `<span>&bull; ${details}</span>` : ''}
        </div>
      </div>

      <div class="pm-export-actions">
        <a href="${safeUrl}" download="${filename}" class="btn btn-primary btn-full pm-export-btn" id="pm-direct-dl-btn">
          &#11015; Download ${filename}
        </a>
        <div style="display:flex;gap:8px;margin-top:6px;">
          <a href="${safeUrl}" target="_blank" rel="noopener" class="btn btn-secondary btn-full" style="text-decoration:none;text-align:center;">
            &#128065; Open in New Tab
          </a>
          <button class="btn btn-ghost" onclick="PolaroidApp.closeExportModal()">Close</button>
        </div>
      </div>
    `;

    modal.style.display = 'flex';
  },

  closeExportModal(e) {
    if (e && e.target && e.target.closest && e.target.closest('.cm-export-modal-box')) return;
    const modal = document.getElementById('export-result-modal');
    if (modal) modal.style.display = 'none';
  },

  /* ── 11. PROGRESS SPINNER OVERLAY ───────────────────────────── */

  _showProgress(text, pct = 0) {
    const o = document.getElementById('progress-overlay');
    const t = document.getElementById('progress-text');
    const b = document.getElementById('progress-bar-fill');
    if (t) t.textContent = text;
    if (b) b.style.width = `${pct}%`;
    if (o) o.style.display = 'flex';
  },

  _updateProgress(pct) {
    const b = document.getElementById('progress-bar-fill');
    if (b) b.style.width = `${pct}%`;
  },

  _hideProgress() {
    const o = document.getElementById('progress-overlay');
    if (o) o.style.display = 'none';
  }
};

// Initialize application on DOM ready


  window.PolaroidApp = PolaroidApp;

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'polaroid-maker',
      name: 'Polaroid Maker',
      icon: '📸',
      shortDesc: 'Auto-frame & gang-run',
      description: 'Auto-frame photos into Polaroid presets and gang-run on 12x18, 13x19, A4, A3 or custom sheets.',
      order: 1,
      accepts: ['images'],
      produces: ['pdf'],
      mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        PolaroidApp.init();
        if (incomingPayload && incomingPayload.images && incomingPayload.images.length) {
          incomingPayload.images.forEach(async (im, i) => {
            if (im.dataUrl) {
              const img = await PolaroidApp._loadImage(im.dataUrl);
              PolaroidApp.photos.push({
                id: 'pipe_' + Date.now() + '_' + i,
                name: im.name || ('Photo ' + (i + 1)),
                img,
                src: im.dataUrl,
                caption: PolaroidApp.globalCaption || '',
                adjust: { scale: 1, panX: 0, panY: 0, rotate: 0, skewX: 0, skewY: 0, flipH: false, flipV: false, filter: 'normal', brightness: 100, contrast: 100 }
              });
              PolaroidApp.refreshPhotoListUI();
              PolaroidApp.recalculateGrid();
              PolaroidApp.updateRender();
              const btn2 = document.getElementById('btn-to-step2');
              if (btn2) btn2.disabled = false;
            }
          });
        }
      },
      unmount() {},
      async run(inputPayload, config = {}) {
        if (config.sheetKey) PolaroidApp.setSheetSize(config.sheetKey);
        if (config.formatKey) PolaroidApp.setFormat(config.formatKey);
        if (!PolaroidApp.photos.length && inputPayload?.images?.length) {
          for (let i = 0; i < inputPayload.images.length; i++) {
            const im = inputPayload.images[i];
            if (im.dataUrl) {
              const img = await PolaroidApp._loadImage(im.dataUrl);
              PolaroidApp.photos.push({
                id: 'pipe_' + Date.now() + '_' + i,
                name: im.name || ('Photo ' + (i + 1)),
                img,
                src: im.dataUrl,
                caption: '',
                adjust: { scale: 1, panX: 0, panY: 0, rotate: 0, skewX: 0, skewY: 0, flipH: false, flipV: false, filter: 'normal', brightness: 100, contrast: 100 }
              });
            }
          }
        }
        PolaroidApp.recalculateGrid();
        const { PDFDocument, PDFName, PDFString } = PDFLib;
        const pdfDoc = await PDFDocument.create();
        const sheetW = PolaroidApp.grid.sheetW;
        const sheetH = PolaroidApp.grid.sheetH;
        const pageWpt = sheetW * 72;
        const pageHpt = sheetH * 72;
        const canvasW = Math.round(sheetW * 300);
        const canvasH = Math.round(sheetH * 300);
        for (let s = 0; s < PolaroidApp.grid.totalSheets; s++) {
          const off = document.createElement('canvas');
          off.width = canvasW;
          off.height = canvasH;
          PolaroidApp._drawSheet(off.getContext('2d'), s, 300, canvasW, canvasH, true);
          const jpgBytes = await PolaroidApp._canvasToJpeg(off, 0.94);
          const img = await pdfDoc.embedJpg(jpgBytes);
          const page = pdfDoc.addPage([pageWpt, pageHpt]);
          page.drawImage(img, { x: 0, y: 0, width: pageWpt, height: pageHpt });
        }
        PolaroidApp._addOutputIntent(pdfDoc, PDFName, PDFString);
        const pdfBytes = await pdfDoc.save();
        return window.StudioContracts.createPayload({
          kind: 'pdf',
          filename: `polaroid_${PolaroidApp.sheetKey}_${PolaroidApp.formatKey}.pdf`,
          mimeType: 'application/pdf',
          pdfBytes,
          sheetConfig: { widthIn: sheetW, heightIn: sheetH, dpi: 300 }
        });
      }
    });
  }
})();
