/**
 * Photo Frame Sheet Maker — Main Studio Module
 */
(() => {
  'use strict';

  const TEMPLATE = `
    <div class="app-layout" id="pfm-root">
      <aside class="sidebar">
        <div class="pfm-tabs">
          <button class="pfm-tab active" data-tab="sheet">Sheet</button>
          <button class="pfm-tab" data-tab="slot">Slot</button>
          <button class="pfm-tab" data-tab="project">Saved</button>
          <button class="pfm-tab" data-tab="export">Export</button>
        </div>

        <!-- TAB 1: SHEET & LAYOUT -->
        <div class="pfm-panel" id="pfm-panel-sheet">
          <div class="card">
            <div class="card-title">Sheet Size &amp; Orientation</div>
            <div class="form-group">
              <label class="form-label">Preset</label>
              <select class="select" id="pfm-sheet-preset">
                <option value="13x19">13 × 19 in (936 × 1368 pt)</option>
                <option value="12x18">12 × 18 in (864 × 1296 pt)</option>
                <option value="a4" selected>A4 (210 × 297 mm)</option>
                <option value="a5">A5 (148 × 210 mm)</option>
                <option value="custom">Custom Size</option>
              </select>
            </div>
            <div id="pfm-custom-sheet" style="display:none; margin-top:8px;">
              <div class="form-row">
                <div class="form-group"><label class="form-label">Width</label><input type="number" class="input" id="pfm-custom-w" value="210" step="0.1" min="10"></div>
                <div class="form-group"><label class="form-label">Height</label><input type="number" class="input" id="pfm-custom-h" value="297" step="0.1" min="10"></div>
                <div class="form-group">
                  <label class="form-label">Unit</label>
                  <select class="select" id="pfm-custom-unit">
                    <option value="mm">mm</option>
                    <option value="cm">cm</option>
                    <option value="in">in</option>
                    <option value="px">px (600 DPI)</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="pfm-pill-row" style="margin-top:8px;">
              <button class="pfm-pill active" id="pfm-ori-portrait">Portrait</button>
              <button class="pfm-pill" id="pfm-ori-landscape">Landscape</button>
            </div>
          </div>

          <div class="card">
            <div class="card-title">Margins &amp; Mat Defaults (mm)</div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Bleed</label><input type="number" class="input pfm-m-in" id="pfm-bleed" value="3" min="0" max="25" step="0.5"></div>
              <div class="form-group"><label class="form-label">Safe</label><input type="number" class="input pfm-m-in" id="pfm-safe" value="5" min="0" max="30" step="0.5"></div>
              <div class="form-group"><label class="form-label">Outer</label><input type="number" class="input pfm-m-in" id="pfm-outer" value="8" min="0" max="50" step="0.5"></div>
            </div>
            <div class="form-row" style="margin-top:6px;">
              <div class="form-group"><label class="form-label">Gutter</label><input type="number" class="input pfm-m-in" id="pfm-gutter" value="5" min="0" max="40" step="0.5"></div>
              <div class="form-group"><label class="form-label">Default Mat</label><input type="number" class="input pfm-m-in" id="pfm-mat" value="5" min="0" max="30" step="0.5"></div>
            </div>
          </div>

          <div class="card">
            <div class="card-title">Auto-Generate Layout</div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Slots</label><input type="number" class="input" id="pfm-gen-count" value="4" min="1" max="36"></div>
              <div class="form-group">
                <label class="form-label">Aspect</label>
                <select class="select" id="pfm-gen-aspect">
                  <option value="">Free</option>
                  <option value="0.6667">2:3 Portrait</option>
                  <option value="1.5">3:2 Landscape</option>
                  <option value="0.75">3:4 Portrait</option>
                  <option value="0.8">4:5 Portrait</option>
                  <option value="1">1:1 Square</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Shape</label>
                <select class="select" id="pfm-gen-shape">
                  <option value="rect">Rect</option>
                  <option value="rounded">Rounded</option>
                  <option value="circle">Circle</option>
                  <option value="oval">Oval</option>
                </select>
              </div>
            </div>
            <div id="pfm-layout-options" class="pfm-pill-row" style="margin-top:8px;"></div>
            <div id="pfm-layout-error" class="info-box warning" style="display:none; margin-top:8px;"></div>
            <div style="display:flex; gap:6px; margin-top:8px;">
              <button class="btn btn-secondary btn-sm" id="pfm-add-slot" style="flex:1;">+ Add Slot</button>
              <button class="btn btn-secondary btn-sm" id="pfm-ref-upload-btn" style="flex:1;">&#128247; From Reference</button>
              <input type="file" id="pfm-ref-input" multiple accept="image/*" style="display:none">
            </div>
          </div>

          <div class="card">
            <div class="card-title">Photos (Drag &amp; Drop / Auto-Fill)</div>
            <div class="drop-zone" id="pfm-drop-zone" onclick="document.getElementById('pfm-photo-input').click()" style="padding:14px;">
              <div class="drop-title" style="font-size:12px;">Drop Photos Here</div>
              <div class="drop-subtitle" style="font-size:10.5px;">Auto-fills empty slots; EXIF-aware</div>
            </div>
            <input type="file" id="pfm-photo-input" multiple accept="image/*" style="display:none">
            <div class="form-group" style="margin-top:8px;">
              <label class="form-label">Which Photo as Front Hero?</label>
              <select class="select" id="pfm-hero-photo">
                <option value="0">Upload photos to choose Front Hero…</option>
              </select>
            </div>
          </div>

          <div class="card">
            <div class="card-title">Creative Collage Templates</div>
            <div class="pfm-pill-row">
              <button class="pfm-pill" id="pfm-tpl-collage-text">1. Collage + Hero + Text</button>
              <button class="pfm-pill" id="pfm-tpl-grid-hero">2A. Grid Mosaic + Hero</button>
              <button class="pfm-pill" id="pfm-tpl-radial-hero">2B. Radial Fan + Hero</button>
              <button class="pfm-pill" id="pfm-tpl-blended">3. Blended Blurry Edges</button>
            </div>
          </div>

          <div class="card">
            <div class="card-title">Optional Input Text Box</div>
            <label class="qc-check-row" style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; font-weight:700;">
              <input type="checkbox" id="pfm-tb-enable" style="width:16px; height:16px; accent-color:var(--accent);">
              <span>Place Text Box on Sheet</span>
            </label>
            <div id="pfm-tb-opts" style="display:none; margin-top:8px; padding-top:8px; border-top:1px solid var(--border);">
              <div class="form-group">
                <label class="form-label">Main Text / Names</label>
                <input type="text" class="input" id="pfm-tb-title" value="Riyansh ♥ Riya" placeholder="e.g. Riyansh ♥ Riya">
              </div>
              <div class="form-group" style="margin-top:6px;">
                <label class="form-label">Subtitle / Date</label>
                <input type="text" class="input" id="pfm-tb-sub" value="27 March 2026" placeholder="e.g. 27 March 2026">
              </div>
              <div class="form-row" style="margin-top:6px;">
                <div class="form-group">
                  <label class="form-label">Font</label>
                  <select class="select" id="pfm-tb-font">
                    <option value="'Caveat', cursive" selected>Handwritten (Caveat)</option>
                    <option value="'Kalam', cursive">Casual (Kalam)</option>
                    <option value="'Inter', sans-serif">Clean Sans</option>
                    <option value="Georgia, serif">Classic Serif</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Color</label>
                  <input type="color" class="input" id="pfm-tb-color" value="#111827" style="height:34px; padding:2px;">
                </div>
              </div>
              <div class="form-row" style="margin-top:6px;">
                <div class="form-group"><label class="form-label">Size (pt)</label><input type="number" class="input" id="pfm-tb-size" value="28" min="10" max="96"></div>
                <div class="form-group"><label class="form-label">Y Position (%)</label><input type="number" class="input" id="pfm-tb-y" value="90" min="5" max="98"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 2: SELECTED SLOT -->
        <div class="pfm-panel" id="pfm-panel-slot" style="display:none;">
          <div id="pfm-no-slot" class="info-box"><span>Select a slot on the sheet to edit its geometry, mat, or photo crop.</span></div>
          <div id="pfm-slot-controls" style="display:none;">
            <div class="card">
              <div class="card-title">Slot Geometry (mm) <span id="pfm-sel-id" style="font-family:var(--mono); color:var(--accent);"></span></div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">X (mm)</label><input type="number" class="input" id="pfm-sx" step="0.5"></div>
                <div class="form-group"><label class="form-label">Y (mm)</label><input type="number" class="input" id="pfm-sy" step="0.5"></div>
              </div>
              <div class="form-row" style="margin-top:6px;">
                <div class="form-group"><label class="form-label">W (mm)</label><input type="number" class="input" id="pfm-sw" step="0.5" min="5"></div>
                <div class="form-group"><label class="form-label">H (mm)</label><input type="number" class="input" id="pfm-sh" step="0.5" min="5"></div>
              </div>
              <div class="form-row" style="margin-top:6px;">
                <div class="form-group">
                  <label class="form-label">Shape</label>
                  <select class="select" id="pfm-sshape">
                    <option value="rect">Rectangle</option>
                    <option value="rounded">Rounded Rect</option>
                    <option value="circle">Circle</option>
                    <option value="oval">Oval</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Mat (mm)</label><input type="number" class="input" id="pfm-smat" step="0.5" min="0" max="30"></div>
              </div>
              <div class="toggles" style="margin-top:8px;">
                <div class="toggle-row"><span>Lock Aspect Ratio</span><label class="toggle"><input type="checkbox" id="pfm-saspect"><span class="toggle-slider"></span></label></div>
                <div class="toggle-row"><span>Lock Slot Position</span><label class="toggle"><input type="checkbox" id="pfm-slock"><span class="toggle-slider"></span></label></div>
                <div class="toggle-row"><span>Mat Cut Line</span><label class="toggle"><input type="checkbox" id="pfm-scut"><span class="toggle-slider"></span></label></div>
                <div class="toggle-row"><span>Black &amp; White (Grayscale)</span><label class="toggle"><input type="checkbox" id="pfm-sgray"><span class="toggle-slider"></span></label></div>
              </div>
              <div class="form-group" style="margin-top:8px;">
                <label class="form-label">Edge Feather / Blurry Blend (<span id="pfm-feather-lbl">0%</span>)</label>
                <input type="range" class="adjust-slider" id="pfm-sfeather" min="0" max="45" step="2" value="0" style="width:100%;">
              </div>
              <div style="display:flex; gap:6px; margin-top:8px;">
                <button class="btn btn-secondary btn-sm" id="pfm-swap-mode" style="flex:1;">&#8644; Swap With Slot…</button>
                <button class="btn btn-ghost btn-sm" id="pfm-del-slot" style="color:var(--red);">Delete Slot</button>
              </div>
            </div>

            <div class="card">
              <div class="card-title">Photo Crop &amp; Fit</div>
              <div class="pfm-pill-row" id="pfm-fit-row">
                <button class="pfm-pill active" data-fit="fill">Fill</button>
                <button class="pfm-pill" data-fit="fit">Fit</button>
                <button class="pfm-pill" data-fit="stretch">Stretch</button>
              </div>
              <div id="pfm-stretch-warn" class="info-box warning" style="display:none; margin-top:6px; font-size:11px;">
                Stretch distorts photo aspect ratio.
              </div>
              <div class="form-group" style="margin-top:8px;">
                <label class="form-label">Zoom (<span id="pfm-zoom-lbl">1.00×</span>)</label>
                <input type="range" class="adjust-slider" id="pfm-pzoom" min="0.5" max="3" step="0.05" value="1" style="width:100%;">
              </div>
              <div class="pfm-pill-row" style="margin-top:8px;">
                <button class="pfm-pill" id="pfm-prot90">↻ 90°</button>
                <button class="pfm-pill" id="pfm-pflipx">⇄ Flip H</button>
                <button class="pfm-pill" id="pfm-pflipy">⇅ Flip V</button>
                <button class="pfm-pill" id="pfm-preset-crop">Reset</button>
              </div>
              <div style="display:flex; gap:6px; margin-top:8px;">
                <button class="btn btn-secondary btn-sm" id="pfm-preplace" style="flex:1;">Replace</button>
                <button class="btn btn-ghost btn-sm" id="pfm-pclear" style="color:var(--red);">Clear</button>
                <input type="file" id="pfm-replace-input" accept="image/*" style="display:none">
              </div>
              <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border);">
                <div class="form-label" style="margin-bottom:6px;">Background Removal &amp; BG Color</div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">BG Fill</label>
                    <select class="select" id="pfm-bg-mode">
                      <option value="transparent">Transparent (Cutout)</option>
                      <option value="#ffffff">White (#ffffff)</option>
                      <option value="#dbeafe">Passport Blue</option>
                      <option value="#0f172a">Dark Slate</option>
                      <option value="custom">Custom Color…</option>
                    </select>
                  </div>
                  <div class="form-group" id="pfm-bg-color-wrap" style="display:none;">
                    <label class="form-label">Color</label>
                    <input type="color" class="input" id="pfm-bg-color" value="#ffffff" style="height:34px; padding:2px;">
                  </div>
                </div>
                <div class="form-group" style="margin-top:6px;">
                  <label class="form-label">Tolerance (<span id="pfm-bg-tol-lbl">34</span>)</label>
                  <input type="range" class="adjust-slider" id="pfm-bg-tol" min="10" max="80" step="2" value="34" style="width:100%;">
                </div>
                <div style="display:flex; gap:6px; margin-top:6px;">
                  <button class="btn btn-primary btn-sm" id="pfm-remove-bg" style="flex:1;">&#9986; Remove BG</button>
                  <button class="btn btn-ghost btn-sm" id="pfm-restore-bg">Restore</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 3: SAVED PROJECTS & TEMPLATES -->
        <div class="pfm-panel" id="pfm-panel-project" style="display:none;">
          <div class="card">
            <div class="card-title">Project Persistence</div>
            <div class="form-group">
              <label class="form-label">Project Name</label>
              <input type="text" class="input" id="pfm-proj-name" value="Photo Frame Sheet 1">
            </div>
            <div style="display:flex; gap:6px; margin-top:8px;">
              <button class="btn btn-primary btn-sm" id="pfm-save-proj" style="flex:1;">Save Project</button>
              <button class="btn btn-secondary btn-sm" id="pfm-save-tpl" style="flex:1;">Save Template</button>
            </div>
          </div>
          <div class="card">
            <div class="card-title">Saved Projects</div>
            <div id="pfm-proj-list" style="font-size:11.5px; color:var(--text-muted);">Loading…</div>
          </div>
          <div class="card">
            <div class="card-title">Saved Templates</div>
            <div id="pfm-tpl-list" style="font-size:11.5px; color:var(--text-muted);">Loading…</div>
          </div>
        </div>

        <!-- TAB 4: PREFLIGHT & MULTI-FORMAT EXPORT -->
        <div class="pfm-panel" id="pfm-panel-export" style="display:none;">
          <div class="card">
            <div class="card-title">Output Format, Color &amp; Quality</div>
            <div class="form-group">
              <label class="form-label">Output Format</label>
              <select class="select" id="pfm-exp-format">
                <option value="pdf">PDF — Vector + 600 PPI Photos (.pdf)</option>
                <option value="tiff">TIFF — Uncompressed Print Image (.tif)</option>
                <option value="png">PNG — Lossless High-Res (.png)</option>
                <option value="jpeg">JPEG — High Quality 98% (.jpg)</option>
              </select>
            </div>
            <div class="form-row" style="margin-top:8px;">
              <div class="form-group">
                <label class="form-label">Color Space</label>
                <select class="select" id="pfm-exp-color">
                  <option value="cmyk">CMYK (Press / Print Ready)</option>
                  <option value="rgb">RGB (Digital / Photo Lab)</option>
                </select>
              </div>
              <div class="form-group" id="pfm-exp-dpi-wrap">
                <label class="form-label">Resolution (DPI)</label>
                <select class="select" id="pfm-exp-dpi">
                  <option value="300" selected>300 DPI (Print)</option>
                  <option value="600">600 DPI (Ultra High)</option>
                </select>
              </div>
            </div>
            <div class="form-group" id="pfm-icc-wrap" style="margin-top:8px;">
              <label class="form-label">CMYK ICC Profile</label>
              <select class="select" id="pfm-icc-select">
                <option value="fogra39">Coated FOGRA39 (ISO 12647-2:2004)</option>
                <option value="swop">U.S. Web Coated (SWOP) v2</option>
                <option value="custom">Upload Custom .icc / .icm File…</option>
              </select>
              <input type="file" id="pfm-icc-file" accept=".icc,.icm" style="display:none">
              <div id="pfm-icc-status" style="font-size:10.5px; color:var(--text-muted); margin-top:4px;">
                Upload your local CoatedFOGRA39.icc for exact LittleCMS2 ICC separation, or use built-in calibrated CMYK.
              </div>
            </div>
            <div class="toggles" style="margin-top:8px;">
              <div class="toggle-row"><span>Export K-Only Cut Lines</span><label class="toggle"><input type="checkbox" id="pfm-exp-cut" checked><span class="toggle-slider"></span></label></div>
              <div class="toggle-row"><span>Export Trim Crop Marks</span><label class="toggle"><input type="checkbox" id="pfm-exp-crop" checked><span class="toggle-slider"></span></label></div>
            </div>
          </div>

          <div class="card">
            <div class="card-title">Preflight Check</div>
            <div id="pfm-preflight-list" style="max-height:220px; overflow-y:auto;"></div>
            <button class="btn btn-secondary btn-sm btn-full" id="pfm-run-preflight" style="margin-top:8px;">Re-run Preflight</button>
          </div>

          <button class="btn btn-primary btn-full" id="pfm-export-pdf-btn" style="height:44px; font-size:13px;">
            &#11015; Finalize &amp; Download Output
          </button>
        </div>
      </aside>

      <main class="main-content">
        <div class="preview-toolbar">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" id="pfm-undo" title="Undo (Ctrl+Z)">↶ Undo</button>
            <button class="btn btn-secondary btn-sm" id="pfm-redo" title="Redo (Ctrl+Y)">↷ Redo</button>
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; margin-left:6px; cursor:pointer;"><input type="checkbox" id="pfm-g-trim" checked> Trim</label>
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; cursor:pointer;"><input type="checkbox" id="pfm-g-bleed" checked> Bleed</label>
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; cursor:pointer;"><input type="checkbox" id="pfm-g-safe" checked> Safe</label>
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; cursor:pointer;"><input type="checkbox" id="pfm-g-slots" checked> Slots</label>
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; cursor:pointer;"><input type="checkbox" id="pfm-g-mats" checked> Mats</label>
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; cursor:pointer;"><input type="checkbox" id="pfm-snap" checked> Snap</label>
          </div>
          <div style="margin-left:auto; display:flex; align-items:center; gap:8px;">
            <button class="btn btn-secondary btn-sm" id="pfm-clean-preview">👁 Clean Preview</button>
            <button class="btn btn-primary btn-sm" id="pfm-quick-export-tab" title="Choose CMYK / RGB & Download Format">⬇ Export</button>
          </div>
        </div>
        <div class="canvas-wrap" id="pfm-canvas-wrap">
          <canvas id="pfm-canvas" style="box-shadow:0 12px 36px rgba(0,0,0,0.55); cursor:grab;"></canvas>
        </div>
        <div class="stats-bar">
          <div class="stat"><div class="stat-label">Sheet</div><div class="stat-value" id="pfm-st-sheet">210 × 297 mm</div></div>
          <div class="stat"><div class="stat-label">Points</div><div class="stat-value" id="pfm-st-pt">595.28 × 841.89 pt</div></div>
          <div class="stat"><div class="stat-label">Slots</div><div class="stat-value" id="pfm-st-slots">4</div></div>
          <div class="stat" style="margin-left:auto;"><div class="stat-label">Status</div><div class="stat-value" id="pfm-st-val">Valid</div></div>
        </div>
      </main>
    </div>

    <!-- REFERENCE IMAGE ANALYZER MODAL -->
    <div class="cm-modal-overlay" id="pfm-ref-modal" style="display:none;">
      <div class="cm-modal-box" style="max-width:860px; width:95%;">
        <button class="cm-modal-close" id="pfm-ref-close">&#10005;</button>
        <div class="cm-modal-title" style="margin-bottom:4px;">Template from Reference Image</div>
        <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:10px;">
          Review detected boxes (move/resize/add/delete; amber = low confidence) and choose physical sheet size.
        </div>
        <div class="pfm-ref-stage">
          <canvas id="pfm-ref-canvas" style="display:block; max-width:100%;"></canvas>
        </div>
        <div class="form-row" style="margin-top:12px;">
          <div class="form-group">
            <label class="form-label">Physical Sheet Size (Required)</label>
            <select class="select" id="pfm-ref-sheet">
              <option value="13x19">13 × 19 in</option>
              <option value="12x18">12 × 18 in</option>
              <option value="a4" selected>A4 (210 × 297 mm)</option>
              <option value="a5">A5 (148 × 210 mm)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Template Name</label>
            <input type="text" class="input" id="pfm-ref-name" value="Reference Template">
          </div>
        </div>
        <div style="display:flex; gap:8px; margin-top:12px;">
          <button class="btn btn-secondary btn-sm" id="pfm-ref-add-box">+ Add Box</button>
          <button class="btn btn-ghost btn-sm" id="pfm-ref-del-box" style="color:var(--red);">Delete Selected</button>
          <button class="btn btn-primary" id="pfm-ref-accept" style="margin-left:auto;">Accept Template</button>
        </div>
      </div>
    </div>
  `;

  const assetMap = new Map(); // assetId -> { blob, previewImg, url, origW, origH, exifOrientation }
  let doc = null;
  let selectedSlotId = null;
  let swapSourceId = null;
  let cleanPreview = false;
  let snapEnabled = true;
  let snapLines = [];
  let undoStack = [];
  let redoStack = [];
  let iccBytes = null;
  let iccProfileName = 'Coated FOGRA39 (ISO 12647-2:2004)';
  let exportCancelled = false;

  // Reference analyzer state
  let refQueue = [];
  let activeRef = null;
  let refSelIdx = -1;

  function createInitialDoc() {
    const LE = window.PhotoFrameLayoutEngine;
    const sheet = LE.resolveSheetDimensions({ presetId: 'a4', orientation: 'portrait' });
    const margins = { ...LE.DEFAULT_MARGINS };
    const gen = LE.generateUniformGrid({ sheet, margins, slotCount: 4 });
    return {
      id: null,
      toolId: 'photo-frame-maker',
      name: 'Photo Frame Sheet 1',
      sheet: { presetId: 'a4', ...sheet, customW: 210, customH: 297, customUnit: 'mm' },
      margins,
      guides: { trim: true, bleed: true, safe: true, slotBounds: true, mats: true },
      textBox: { enabled: false, title: 'Riyansh ♥ Riya', subtitle: '27 March 2026', font: "'Caveat', cursive", color: '#111827', sizePt: 28, yPct: 90 },
      slots: gen.slots,
      exportOptions: { iccProfileId: 'fogra39', cutLines: true, cropMarks: true }
    };
  }

  function snapshot() {
    return JSON.stringify(doc);
  }

  function pushHistory() {
    undoStack.push(snapshot());
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    doc = JSON.parse(undoStack.pop());
    refreshAll();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    doc = JSON.parse(redoStack.pop());
    refreshAll();
  }

  let _renderMeta = { pxPerMm: 1, trimX: 0, trimY: 0 };

  function refreshCanvas() {
    const canvas = document.getElementById('pfm-canvas');
    if (!canvas) return;
    _renderMeta = window.PhotoFrameEditor.renderSheet(canvas, doc, assetMap, {
      selectedSlotId,
      cleanPreview,
      snapLines
    });
  }

  function refreshStats() {
    const LE = window.PhotoFrameLayoutEngine;
    const sh = document.getElementById('pfm-st-sheet');
    const pt = document.getElementById('pfm-st-pt');
    const sl = document.getElementById('pfm-st-slots');
    const vl = document.getElementById('pfm-st-val');
    if (sh) sh.textContent = `${doc.sheet.widthMm.toFixed(1)} × ${doc.sheet.heightMm.toFixed(1)} mm`;
    if (pt) pt.textContent = `${LE.mmToPt(doc.sheet.widthMm).toFixed(2)} × ${LE.mmToPt(doc.sheet.heightMm).toFixed(2)} pt`;
    if (sl) sl.textContent = doc.slots.length;
    const v = LE.validateLayout(doc);
    if (vl) {
      vl.textContent = v.valid ? (v.warnings.length ? `${v.warnings.length} Warn` : 'Valid') : `${v.errors.length} Error`;
      vl.style.color = v.valid ? (v.warnings.length ? '#f59e0b' : 'var(--green)') : 'var(--red)';
    }
    const errBox = document.getElementById('pfm-layout-error');
    if (errBox) {
      if (!v.valid || v.warnings.length) {
        errBox.style.display = 'flex';
        errBox.textContent = [...v.errors, ...v.warnings].join(' • ');
      } else {
        errBox.style.display = 'none';
      }
    }
  }

  function refreshSlotPanel() {
    const noSlot = document.getElementById('pfm-no-slot');
    const ctrl = document.getElementById('pfm-slot-controls');
    const slot = doc.slots.find(s => s.id === selectedSlotId);
    if (!slot) {
      if (noSlot) noSlot.style.display = 'flex';
      if (ctrl) ctrl.style.display = 'none';
      return;
    }
    if (noSlot) noSlot.style.display = 'none';
    if (ctrl) ctrl.style.display = 'block';

    document.getElementById('pfm-sel-id').textContent = slot.id;
    document.getElementById('pfm-sx').value = slot.xMm.toFixed(1);
    document.getElementById('pfm-sy').value = slot.yMm.toFixed(1);
    document.getElementById('pfm-sw').value = slot.wMm.toFixed(1);
    document.getElementById('pfm-sh').value = slot.hMm.toFixed(1);
    document.getElementById('pfm-sshape').value = slot.shape || 'rect';
    document.getElementById('pfm-smat').value = slot.mat?.enabled ? slot.mat.thicknessMm : 0;
    document.getElementById('pfm-saspect').checked = !!slot.aspectLocked;
    document.getElementById('pfm-slock').checked = !!slot.locked;
    document.getElementById('pfm-scut').checked = slot.mat?.cutLine !== false;
    const grayEl = document.getElementById('pfm-sgray');
    const feathEl = document.getElementById('pfm-sfeather');
    const feathLbl = document.getElementById('pfm-feather-lbl');
    if (grayEl) grayEl.checked = !!slot.grayscale;
    if (feathEl) feathEl.value = slot.featherPct || 0;
    if (feathLbl) feathLbl.textContent = `${slot.featherPct || 0}%`;

    const p = slot.photo;
    const fitMode = p?.fitMode || 'fill';
    document.querySelectorAll('#pfm-fit-row .pfm-pill').forEach(b => b.classList.toggle('active', b.getAttribute('data-fit') === fitMode));
    const zoom = p?.zoom || 1;
    document.getElementById('pfm-pzoom').value = zoom;
    document.getElementById('pfm-zoom-lbl').textContent = `${zoom.toFixed(2)}×`;
    document.getElementById('pfm-stretch-warn').style.display = window.PhotoFrameEditor.isStretchDistorted(slot) ? 'flex' : 'none';
  }

  function refreshLayoutOptionButtons() {
    const LE = window.PhotoFrameLayoutEngine;
    const wrap = document.getElementById('pfm-layout-options');
    const errBox = document.getElementById('pfm-layout-error');
    if (!wrap) return;
    const count = Math.max(1, parseInt(document.getElementById('pfm-gen-count')?.value, 10) || 4);
    const aspVal = parseFloat(document.getElementById('pfm-gen-aspect')?.value);
    const targetAspect = Number.isFinite(aspVal) && aspVal > 0 ? aspVal : null;
    const shape = document.getElementById('pfm-gen-shape')?.value || 'rect';
    const existingPhotos = doc.slots.map(s => s.photo).filter(Boolean);

    const opts = LE.generateLayoutOptions({
      sheet: doc.sheet,
      margins: doc.margins,
      slotCount: count,
      targetAspect,
      shape,
      existingPhotos
    });

    wrap.innerHTML = '';
    if (!opts.length) {
      if (errBox) {
        errBox.style.display = 'flex';
        errBox.textContent = `Cannot fit ${count} slots on ${doc.sheet.widthMm.toFixed(1)}×${doc.sheet.heightMm.toFixed(1)} mm with current margins/gutter/mat.`;
      }
      return;
    }

    opts.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'pfm-pill';
      btn.textContent = opt.label;
      btn.onclick = () => {
        pushHistory();
        doc.slots = opt.slots;
        selectedSlotId = doc.slots[0]?.id || null;
        refreshAll();
      };
      wrap.appendChild(btn);
    });
  }

  function refreshPreflight() {
    const list = document.getElementById('pfm-preflight-list');
    if (!list) return;
    const res = window.PhotoFramePdfExport.runPreflight(doc);
    list.innerHTML = res.items.map(it => `<div class="pfm-preflight-item ${it.level}">${it.message}</div>`).join('');
  }

  function refreshHeroPhotoSelector() {
    const sel = document.getElementById('pfm-hero-photo');
    if (!sel) return;
    const entries = Array.from(assetMap.entries());
    if (!entries.length) {
      sel.innerHTML = `<option value="0">Upload photos to choose Front Hero…</option>`;
      return;
    }
    const cur = sel.value || '0';
    sel.innerHTML = entries.map(([id, a], idx) => `<option value="${idx}">${idx + 1}. ${a.name || id}</option>`).join('');
    if (Number(cur) < entries.length) sel.value = cur;
  }

  function refreshAll() {
    refreshCanvas();
    refreshStats();
    refreshSlotPanel();
    refreshLayoutOptionButtons();
    refreshHeroPhotoSelector();
  }

  async function ingestPhotoFiles(files, targetSlotId = null) {
    const imgs = files.filter(f => f.type.startsWith('image/'));
    if (!imgs.length) return;
    window.StudioShell.showProgress(`Preparing ${imgs.length} photo(s) in Web Worker…`, 10);

    pushHistory();
    let nextEmptyIdx = 0;

    for (let i = 0; i < imgs.length; i++) {
      const file = imgs[i];
      window.StudioShell.updateProgress(10 + Math.round(((i + 1) / imgs.length) * 85), `Processing ${file.name}…`);
      const exifOrientation = await window.PhotoFrameEditor.readExifOrientation(file);
      const prev = await window.PhotoFrameEditor.createDownscaledPreview(file, 900);
      const assetId = 'ast_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

      assetMap.set(assetId, {
        name: file.name,
        blob: file,
        previewImg: prev.img,
        url: prev.url,
        origW: prev.origW,
        origH: prev.origH,
        exifOrientation
      });
      if (window.StudioProjectStore) {
        window.StudioProjectStore.saveAsset(assetId, file, { name: file.name, origW: prev.origW, origH: prev.origH, exifOrientation }).catch(() => {});
      }

      const photoObj = {
        assetId,
        fileName: file.name,
        origW: prev.origW,
        origH: prev.origH,
        exifOrientation,
        panX: 0,
        panY: 0,
        zoom: 1,
        fitMode: 'fill',
        rotateDeg: 0,
        flipH: false,
        flipV: false
      };

      if (targetSlotId && i === 0) {
        const s = doc.slots.find(x => x.id === targetSlotId);
        if (s) s.photo = photoObj;
      } else {
        while (nextEmptyIdx < doc.slots.length && doc.slots[nextEmptyIdx].photo) nextEmptyIdx++;
        if (nextEmptyIdx < doc.slots.length) {
          doc.slots[nextEmptyIdx].photo = photoObj;
        }
      }
    }

    window.StudioShell.hideProgress();
    refreshAll();
  }

  async function refreshSavedLists() {
    if (!window.StudioProjectStore) return;
    const projs = await window.StudioProjectStore.listProjects('photo-frame-maker');
    const tpls = await window.StudioProjectStore.listTemplates('photo-frame-maker');

    const pList = document.getElementById('pfm-proj-list');
    if (pList) {
      pList.innerHTML = projs.length ? projs.map(p => `
        <div style="display:flex; align-items:center; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border);">
          <span style="font-weight:600; color:var(--text);">${p.name}</span>
          <div style="display:flex; gap:4px;">
            <button class="btn btn-secondary btn-sm pfm-load-proj" data-id="${p.id}">Open</button>
            <button class="btn btn-ghost btn-sm pfm-dup-proj" data-id="${p.id}">Dup</button>
            <button class="btn btn-ghost btn-sm pfm-del-proj" data-id="${p.id}" style="color:var(--red);">✕</button>
          </div>
        </div>
      `).join('') : 'No saved projects yet.';

      pList.querySelectorAll('.pfm-load-proj').forEach(b => b.onclick = async () => {
        const loaded = await window.StudioProjectStore.loadProject(b.getAttribute('data-id'));
        if (!loaded) return;
        for (const s of loaded.slots) {
          if (s.photo && s.photo.assetId && !assetMap.has(s.photo.assetId)) {
            const ast = await window.StudioProjectStore.getAsset(s.photo.assetId);
            if (ast && ast.blob) {
              const prev = await window.PhotoFrameEditor.createDownscaledPreview(ast.blob, 900);
              assetMap.set(s.photo.assetId, { blob: ast.blob, previewImg: prev.img, url: prev.url, origW: prev.origW, origH: prev.origH, exifOrientation: s.photo.exifOrientation || 1 });
            }
          }
        }
        doc = loaded;
        selectedSlotId = doc.slots[0]?.id || null;
        document.getElementById('pfm-proj-name').value = doc.name || 'Project';
        refreshAll();
      });
      pList.querySelectorAll('.pfm-dup-proj').forEach(b => b.onclick = async () => {
        await window.StudioProjectStore.duplicateProject(b.getAttribute('data-id'));
        refreshSavedLists();
      });
      pList.querySelectorAll('.pfm-del-proj').forEach(b => b.onclick = async () => {
        await window.StudioProjectStore.deleteProject(b.getAttribute('data-id'));
        refreshSavedLists();
      });
    }

    const tList = document.getElementById('pfm-tpl-list');
    if (tList) {
      tList.innerHTML = tpls.length ? tpls.map(t => `
        <div style="display:flex; align-items:center; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border);">
          <span style="font-weight:600; color:var(--text);">${t.name} (${t.slots.length})</span>
          <div style="display:flex; gap:4px;">
            <button class="btn btn-secondary btn-sm pfm-load-tpl" data-id="${t.id}">Apply</button>
            <button class="btn btn-ghost btn-sm pfm-dup-tpl" data-id="${t.id}">Dup</button>
            <button class="btn btn-ghost btn-sm pfm-del-tpl" data-id="${t.id}" style="color:var(--red);">✕</button>
          </div>
        </div>
      `).join('') : 'No saved templates yet.';

      tList.querySelectorAll('.pfm-load-tpl').forEach(b => b.onclick = () => {
        const tpl = tpls.find(x => x.id === b.getAttribute('data-id'));
        if (!tpl) return;
        pushHistory();
        doc.sheet = JSON.parse(JSON.stringify(tpl.sheet));
        doc.margins = JSON.parse(JSON.stringify(tpl.margins));
        doc.slots = tpl.slots.map(s => ({ ...JSON.parse(JSON.stringify(s)), photo: null }));
        selectedSlotId = doc.slots[0]?.id || null;
        refreshAll();
      });
      tList.querySelectorAll('.pfm-dup-tpl').forEach(b => b.onclick = async () => {
        await window.StudioProjectStore.duplicateTemplate(b.getAttribute('data-id'));
        refreshSavedLists();
      });
      tList.querySelectorAll('.pfm-del-tpl').forEach(b => b.onclick = async () => {
        await window.StudioProjectStore.deleteTemplate(b.getAttribute('data-id'));
        refreshSavedLists();
      });
    }
  }

  function renderRefModal() {
    const modal = document.getElementById('pfm-ref-modal');
    const canvas = document.getElementById('pfm-ref-canvas');
    if (!modal || !canvas || !activeRef) return;
    modal.style.display = 'flex';
    document.getElementById('pfm-ref-name').value = activeRef.fileName.replace(/\.[^/.]+$/, '');

    canvas.width = activeRef.widthPx;
    canvas.height = activeRef.heightPx;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(activeRef.previewCanvas, 0, 0);

    activeRef.detections.forEach((d, idx) => {
      const x = d.xNorm * canvas.width;
      const y = d.yNorm * canvas.height;
      const w = d.wNorm * canvas.width;
      const h = d.hNorm * canvas.height;
      const low = d.confidence < 0.65;
      const sel = idx === refSelIdx;
      ctx.strokeStyle = sel ? '#38bdf8' : (low ? '#f59e0b' : '#22c55e');
      ctx.lineWidth = sel ? 3 : 2;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = sel ? '#38bdf8' : (low ? '#f59e0b' : '#22c55e');
      ctx.fillRect(x, Math.max(0, y - 18), 110, 18);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText(`#${idx + 1} ${d.shape}${low ? ' ⚠' : ''}`, x + 4, Math.max(13, y - 5));
    });
  }

  function bindCanvasInteractions() {
    const canvas = document.getElementById('pfm-canvas');
    if (!canvas) return;
    let dragMode = null; // 'move' | 'resize' | 'pan'
    let dragSlot = null;
    let startX = 0, startY = 0, origSlot = null, origPhoto = null;

    const toSheetMm = e => {
      const r = canvas.getBoundingClientRect();
      const xPx = e.clientX - r.left;
      const yPx = e.clientY - r.top;
      return {
        xMm: (xPx - _renderMeta.trimX) / _renderMeta.pxPerMm,
        yMm: (yPx - _renderMeta.trimY) / _renderMeta.pxPerMm
      };
    };

    canvas.onmousedown = e => {
      const pt = toSheetMm(e);
      // Hit test resize handle first
      const sel = doc.slots.find(s => s.id === selectedSlotId);
      if (sel && !sel.locked && Math.abs(pt.xMm - (sel.xMm + sel.wMm)) < 5 && Math.abs(pt.yMm - (sel.yMm + sel.hMm)) < 5) {
        pushHistory();
        dragMode = 'resize';
        dragSlot = sel;
        startX = pt.xMm; startY = pt.yMm;
        origSlot = { ...sel };
        return;
      }

      const hit = [...doc.slots].reverse().find(s =>
        pt.xMm >= s.xMm && pt.xMm <= s.xMm + s.wMm && pt.yMm >= s.yMm && pt.yMm <= s.yMm + s.hMm
      );

      if (!hit) {
        selectedSlotId = null;
        swapSourceId = null;
        refreshAll();
        return;
      }

      if (swapSourceId && swapSourceId !== hit.id) {
        pushHistory();
        const a = doc.slots.find(s => s.id === swapSourceId);
        if (a) {
          const tmp = a.photo;
          a.photo = hit.photo;
          hit.photo = tmp;
        }
        swapSourceId = null;
        selectedSlotId = hit.id;
        refreshAll();
        return;
      }

      selectedSlotId = hit.id;
      refreshSlotPanel();
      refreshCanvas();

      if (e.shiftKey || !hit.photo) {
        if (!hit.locked) {
          pushHistory();
          dragMode = 'move';
          dragSlot = hit;
          startX = pt.xMm; startY = pt.yMm;
          origSlot = { ...hit };
        }
      } else {
        pushHistory();
        dragMode = 'pan';
        dragSlot = hit;
        startX = pt.xMm; startY = pt.yMm;
        origPhoto = { ...hit.photo };
      }
    };

    window.addEventListener('mousemove', e => {
      if (!dragMode || !dragSlot) return;
      const pt = toSheetMm(e);
      const dx = pt.xMm - startX;
      const dy = pt.yMm - startY;
      snapLines = [];

      if (dragMode === 'move') {
        let nx = origSlot.xMm + dx;
        let ny = origSlot.yMm + dy;
        if (snapEnabled) {
          const cx = doc.sheet.widthMm / 2;
          const cy = doc.sheet.heightMm / 2;
          if (Math.abs((nx + dragSlot.wMm / 2) - cx) < 2) { nx = cx - dragSlot.wMm / 2; snapLines.push({ axis: 'x', mm: cx }); }
          if (Math.abs((ny + dragSlot.hMm / 2) - cy) < 2) { ny = cy - dragSlot.hMm / 2; snapLines.push({ axis: 'y', mm: cy }); }
        }
        dragSlot.xMm = Number(nx.toFixed(2));
        dragSlot.yMm = Number(ny.toFixed(2));
      } else if (dragMode === 'resize') {
        let nw = Math.max(10, origSlot.wMm + dx);
        let nh = Math.max(10, origSlot.hMm + dy);
        if (dragSlot.aspectLocked) {
          const asp = origSlot.wMm / origSlot.hMm;
          nh = nw / asp;
        }
        dragSlot.wMm = Number(nw.toFixed(2));
        dragSlot.hMm = Number(nh.toFixed(2));
      } else if (dragMode === 'pan' && dragSlot.photo) {
        dragSlot.photo.panX = Number(((origPhoto.panX || 0) + dx).toFixed(2));
        dragSlot.photo.panY = Number(((origPhoto.panY || 0) + dy).toFixed(2));
      }
      refreshCanvas();
    });

    window.addEventListener('mouseup', () => {
      if (dragMode) {
        dragMode = null; dragSlot = null; snapLines = [];
        refreshAll();
      }
    });
  }

  function bindEvents() {
    const LE = window.PhotoFrameLayoutEngine;

    // Tabs
    document.querySelectorAll('.pfm-tab').forEach(tab => {
      tab.onclick = () => {
        const id = tab.getAttribute('data-tab');
        document.querySelectorAll('.pfm-tab').forEach(t => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.pfm-panel').forEach(p => p.style.display = p.id === `pfm-panel-${id}` ? 'block' : 'none');
        if (id === 'export') refreshPreflight();
        if (id === 'project') refreshSavedLists();
      };
    });

    // Sheet preset & orientation
    const presetEl = document.getElementById('pfm-sheet-preset');
    const customBox = document.getElementById('pfm-custom-sheet');
    const applySheetSpec = () => {
      pushHistory();
      const presetId = presetEl.value;
      const spec = {
        presetId: presetId === 'custom' ? null : presetId,
        customW: parseFloat(document.getElementById('pfm-custom-w').value) || 210,
        customH: parseFloat(document.getElementById('pfm-custom-h').value) || 297,
        customUnit: document.getElementById('pfm-custom-unit').value,
        orientation: doc.sheet.orientation
      };
      const resolved = LE.resolveSheetDimensions(spec);
      doc.sheet = { ...doc.sheet, ...spec, ...resolved };
      refreshAll();
    };
    if (presetEl) presetEl.onchange = () => {
      if (customBox) customBox.style.display = presetEl.value === 'custom' ? 'block' : 'none';
      applySheetSpec();
    };
    ['pfm-custom-w', 'pfm-custom-h', 'pfm-custom-unit'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', applySheetSpec);
    });

    const setOri = ori => {
      pushHistory();
      const res = LE.reflowOnOrientationChange(doc, ori);
      if (!res.ok) { alert(res.error); return; }
      doc = res.doc;
      document.getElementById('pfm-ori-portrait').classList.toggle('active', ori === 'portrait');
      document.getElementById('pfm-ori-landscape').classList.toggle('active', ori === 'landscape');
      refreshAll();
    };
    document.getElementById('pfm-ori-portrait').onclick = () => setOri('portrait');
    document.getElementById('pfm-ori-landscape').onclick = () => setOri('landscape');

    // Margins
    ['pfm-bleed', 'pfm-safe', 'pfm-outer', 'pfm-gutter', 'pfm-mat'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', () => {
        pushHistory();
        doc.margins.bleedMm = Math.max(0, parseFloat(document.getElementById('pfm-bleed').value) || 0);
        doc.margins.safeMm = Math.max(0, parseFloat(document.getElementById('pfm-safe').value) || 0);
        doc.margins.outerMm = Math.max(0, parseFloat(document.getElementById('pfm-outer').value) || 0);
        doc.margins.gutterMm = Math.max(0, parseFloat(document.getElementById('pfm-gutter').value) || 0);
        doc.margins.matMm = Math.max(0, parseFloat(document.getElementById('pfm-mat').value) || 0);
        refreshAll();
      });
    });

    ['pfm-gen-count', 'pfm-gen-aspect', 'pfm-gen-shape'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', refreshLayoutOptionButtons);
    });

    document.getElementById('pfm-add-slot').onclick = () => {
      pushHistory();
      const idx = doc.slots.length + 1;
      doc.slots.push(LE.makeSlot(`slot_${idx}_${Date.now().toString().slice(-3)}`, doc.margins.outerMm + 5, doc.margins.outerMm + 5, 60, 80, doc.margins.matMm));
      selectedSlotId = doc.slots[doc.slots.length - 1].id;
      refreshAll();
    };

    // Photos dropzone
    const pIn = document.getElementById('pfm-photo-input');
    const dz = document.getElementById('pfm-drop-zone');
    if (pIn) pIn.onchange = e => ingestPhotoFiles(Array.from(e.target.files || []));
    if (dz) {
      dz.ondragover = e => { e.preventDefault(); dz.classList.add('drag-active'); };
      dz.ondragleave = () => dz.classList.remove('drag-active');
      dz.ondrop = e => { e.preventDefault(); dz.classList.remove('drag-active'); ingestPhotoFiles(Array.from(e.dataTransfer?.files || [])); };
    }

    // Slot editing controls
    const updateSelSlot = fn => {
      const s = doc.slots.find(x => x.id === selectedSlotId);
      if (!s) return;
      pushHistory();
      fn(s);
      refreshAll();
    };
    document.getElementById('pfm-sx').onchange = e => updateSelSlot(s => { if (!s.locked) s.xMm = parseFloat(e.target.value) || 0; });
    document.getElementById('pfm-sy').onchange = e => updateSelSlot(s => { if (!s.locked) s.yMm = parseFloat(e.target.value) || 0; });
    document.getElementById('pfm-sw').onchange = e => updateSelSlot(s => { if (!s.locked) s.wMm = Math.max(5, parseFloat(e.target.value) || 10); });
    document.getElementById('pfm-sh').onchange = e => updateSelSlot(s => { if (!s.locked) s.hMm = Math.max(5, parseFloat(e.target.value) || 10); });
    document.getElementById('pfm-sshape').onchange = e => updateSelSlot(s => { s.shape = e.target.value; s.cornerRadiusMm = s.shape === 'rounded' ? 5 : 0; });
    document.getElementById('pfm-smat').onchange = e => updateSelSlot(s => { const v = Math.max(0, parseFloat(e.target.value) || 0); s.mat.thicknessMm = v; s.mat.enabled = v > 0; });
    document.getElementById('pfm-saspect').onchange = e => updateSelSlot(s => { s.aspectLocked = e.target.checked; });
    document.getElementById('pfm-slock').onchange = e => updateSelSlot(s => { s.locked = e.target.checked; });
    document.getElementById('pfm-scut').onchange = e => updateSelSlot(s => { s.mat.cutLine = e.target.checked; });
    document.getElementById('pfm-sgray').onchange = e => updateSelSlot(s => { s.grayscale = e.target.checked; });
    document.getElementById('pfm-sfeather').oninput = e => {
      const s = doc.slots.find(x => x.id === selectedSlotId);
      if (s) {
        s.featherPct = parseInt(e.target.value, 10) || 0;
        document.getElementById('pfm-feather-lbl').textContent = `${s.featherPct}%`;
        refreshCanvas();
      }
    };

    // Creative Collage Templates & Front Hero Photo Selector
    const getUploadedPhotoObjects = () => Array.from(assetMap.entries()).map(([assetId, a]) => ({
      assetId, fileName: a.name || assetId, origW: a.origW, origH: a.origH, exifOrientation: a.exifOrientation,
      panX: 0, panY: 0, zoom: 1, fitMode: 'fill', rotateDeg: 0, flipH: false, flipV: false
    }));
    const getHeroIdx = () => Math.max(0, parseInt(document.getElementById('pfm-hero-photo')?.value, 10) || 0);

    document.getElementById('pfm-hero-photo').onchange = () => {
      const photos = getUploadedPhotoObjects();
      const hIdx = getHeroIdx();
      const heroSlot = doc.slots.find(s => s.isHero);
      if (heroSlot && photos[hIdx]) {
        pushHistory();
        heroSlot.photo = photos[hIdx];
        refreshAll();
      }
    };

    document.getElementById('pfm-tpl-collage-text').onclick = () => {
      pushHistory();
      const res = LE.generateHeroMosaic({ sheet: doc.sheet, margins: doc.margins, bgCols: 3, bgRows: 4, bottomReserveMm: doc.sheet.heightMm * 0.16, existingPhotos: getUploadedPhotoObjects(), heroIndex: getHeroIdx() });
      if (res.ok) { doc.slots = res.slots; doc.textBox.enabled = true; document.getElementById('pfm-tb-enable').checked = true; document.getElementById('pfm-tb-opts').style.display = 'block'; selectedSlotId = 'hero_front'; refreshAll(); }
    };
    document.getElementById('pfm-tpl-grid-hero').onclick = () => {
      pushHistory();
      const res = LE.generateHeroMosaic({ sheet: doc.sheet, margins: doc.margins, bgCols: 5, bgRows: 8, bottomReserveMm: 0, existingPhotos: getUploadedPhotoObjects(), heroIndex: getHeroIdx() });
      if (res.ok) { doc.slots = res.slots; selectedSlotId = 'hero_front'; refreshAll(); }
    };
    document.getElementById('pfm-tpl-radial-hero').onclick = () => {
      pushHistory();
      const res = LE.generateRadialMosaicHero({ sheet: doc.sheet, margins: doc.margins, existingPhotos: getUploadedPhotoObjects(), heroIndex: getHeroIdx() });
      if (res.ok) { doc.slots = res.slots; selectedSlotId = 'hero_front'; refreshAll(); }
    };
    document.getElementById('pfm-tpl-blended').onclick = () => {
      pushHistory();
      const res = LE.generateBlendedCollage({ sheet: doc.sheet, margins: doc.margins, existingPhotos: getUploadedPhotoObjects(), heroIndex: getHeroIdx() });
      if (res.ok) { doc.slots = res.slots; selectedSlotId = 'hero_front'; refreshAll(); }
    };

    // Optional Input Text Box
    const syncTextBox = () => {
      doc.textBox.enabled = document.getElementById('pfm-tb-enable').checked;
      document.getElementById('pfm-tb-opts').style.display = doc.textBox.enabled ? 'block' : 'none';
      doc.textBox.title = document.getElementById('pfm-tb-title').value;
      doc.textBox.subtitle = document.getElementById('pfm-tb-sub').value;
      doc.textBox.font = document.getElementById('pfm-tb-font').value;
      doc.textBox.color = document.getElementById('pfm-tb-color').value;
      doc.textBox.sizePt = parseInt(document.getElementById('pfm-tb-size').value, 10) || 28;
      doc.textBox.yPct = parseInt(document.getElementById('pfm-tb-y').value, 10) || 90;
      refreshCanvas();
    };
    ['pfm-tb-enable', 'pfm-tb-title', 'pfm-tb-sub', 'pfm-tb-font', 'pfm-tb-color', 'pfm-tb-size', 'pfm-tb-y'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', syncTextBox);
      document.getElementById(id)?.addEventListener('change', syncTextBox);
    });

    document.getElementById('pfm-del-slot').onclick = () => {
      pushHistory();
      doc.slots = doc.slots.filter(s => s.id !== selectedSlotId);
      selectedSlotId = null;
      refreshAll();
    };
    document.getElementById('pfm-swap-mode').onclick = () => {
      swapSourceId = selectedSlotId;
      alert('Now click the target slot on the sheet to swap photos.');
    };

    document.querySelectorAll('#pfm-fit-row .pfm-pill').forEach(b => {
      b.onclick = () => updateSelSlot(s => { if (s.photo) s.photo.fitMode = b.getAttribute('data-fit'); });
    });
    document.getElementById('pfm-pzoom').oninput = e => {
      const s = doc.slots.find(x => x.id === selectedSlotId);
      if (s && s.photo) {
        s.photo.zoom = parseFloat(e.target.value) || 1;
        document.getElementById('pfm-zoom-lbl').textContent = `${s.photo.zoom.toFixed(2)}×`;
        refreshCanvas();
      }
    };
    document.getElementById('pfm-prot90').onclick = () => updateSelSlot(s => { if (s.photo) s.photo.rotateDeg = ((s.photo.rotateDeg || 0) + 90) % 360; });
    document.getElementById('pfm-pflipx').onclick = () => updateSelSlot(s => { if (s.photo) s.photo.flipH = !s.photo.flipH; });
    document.getElementById('pfm-pflipy').onclick = () => updateSelSlot(s => { if (s.photo) s.photo.flipV = !s.photo.flipV; });
    document.getElementById('pfm-preset-crop').onclick = () => updateSelSlot(s => {
      if (s.photo) { s.photo.panX = 0; s.photo.panY = 0; s.photo.zoom = 1; s.photo.rotateDeg = 0; s.photo.flipH = false; s.photo.flipV = false; s.photo.fitMode = 'fill'; }
    });
    document.getElementById('pfm-pclear').onclick = () => updateSelSlot(s => { s.photo = null; });
    document.getElementById('pfm-preplace').onclick = () => document.getElementById('pfm-replace-input').click();
    document.getElementById('pfm-replace-input').onchange = e => ingestPhotoFiles(Array.from(e.target.files || []), selectedSlotId);

    // Remove Background & BG Color
    const bgModeEl = document.getElementById('pfm-bg-mode');
    const bgColorWrap = document.getElementById('pfm-bg-color-wrap');
    const bgColorEl = document.getElementById('pfm-bg-color');
    const bgTolEl = document.getElementById('pfm-bg-tol');
    const bgTolLbl = document.getElementById('pfm-bg-tol-lbl');
    if (bgModeEl) bgModeEl.onchange = () => {
      if (bgColorWrap) bgColorWrap.style.display = bgModeEl.value === 'custom' ? 'block' : 'none';
    };
    if (bgTolEl) bgTolEl.oninput = () => { if (bgTolLbl) bgTolLbl.textContent = bgTolEl.value; };

    document.getElementById('pfm-remove-bg').onclick = async () => {
      const s = doc.slots.find(x => x.id === selectedSlotId);
      if (!s || !s.photo) return;
      const asset = assetMap.get(s.photo.assetId);
      if (!asset) return;
      if (!asset.originalBlob) asset.originalBlob = asset.blob;

      const mode = bgModeEl?.value || 'transparent';
      const bgColor = mode === 'transparent' ? null : (mode === 'custom' ? (bgColorEl?.value || '#ffffff') : mode);
      const tolerance = parseInt(bgTolEl?.value, 10) || 34;

      window.StudioShell.showProgress('Removing background…', 40);
      try {
        const res = await window.StudioBgRemover.removeBackground(asset.originalBlob, { tolerance, feather: 2, bgColor });
        const prev = await window.PhotoFrameEditor.createDownscaledPreview(res.blob, 900);
        asset.blob = res.blob;
        asset.previewImg = prev.img;
        asset.url = prev.url;
        window.StudioShell.hideProgress();
        refreshCanvas();
      } catch (err) {
        window.StudioShell.hideProgress();
        alert('Background removal failed: ' + err.message);
      }
    };

    document.getElementById('pfm-restore-bg').onclick = async () => {
      const s = doc.slots.find(x => x.id === selectedSlotId);
      if (!s || !s.photo) return;
      const asset = assetMap.get(s.photo.assetId);
      if (!asset || !asset.originalBlob) return;
      const prev = await window.PhotoFrameEditor.createDownscaledPreview(asset.originalBlob, 900);
      asset.blob = asset.originalBlob;
      asset.previewImg = prev.img;
      asset.url = prev.url;
      refreshCanvas();
    };

    // Guides, Undo/Redo, Clean Preview
    document.getElementById('pfm-undo').onclick = undo;
    document.getElementById('pfm-redo').onclick = redo;
    document.getElementById('pfm-snap').onchange = e => { snapEnabled = e.target.checked; };
    document.getElementById('pfm-clean-preview').onclick = () => { cleanPreview = !cleanPreview; refreshCanvas(); };
    [
      ['pfm-g-trim', 'trim'], ['pfm-g-bleed', 'bleed'], ['pfm-g-safe', 'safe'], ['pfm-g-slots', 'slotBounds'], ['pfm-g-mats', 'mats']
    ].forEach(([id, key]) => {
      document.getElementById(id)?.addEventListener('change', e => { doc.guides[key] = e.target.checked; refreshCanvas(); });
    });

    // Keyboard nudging & undo/redo
    window.addEventListener('keydown', e => {
      if (!document.getElementById('pfm-root')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      const sel = doc.slots.find(s => s.id === selectedSlotId);
      if (!sel || sel.locked) return;
      const step = e.shiftKey ? 2 : 0.5;
      if (e.key === 'ArrowLeft') { sel.xMm -= step; refreshCanvas(); }
      else if (e.key === 'ArrowRight') { sel.xMm += step; refreshCanvas(); }
      else if (e.key === 'ArrowUp') { sel.yMm -= step; refreshCanvas(); }
      else if (e.key === 'ArrowDown') { sel.yMm += step; refreshCanvas(); }
    });

    // Save Project / Template
    document.getElementById('pfm-save-proj').onclick = async () => {
      doc.name = document.getElementById('pfm-proj-name').value || 'Photo Frame Sheet';
      const saved = await window.StudioProjectStore.saveProject(doc);
      doc.id = saved.id;
      refreshSavedLists();
      alert('Project saved!');
    };
    document.getElementById('pfm-save-tpl').onclick = async () => {
      const name = (document.getElementById('pfm-proj-name').value || 'Frame') + ' Template';
      await window.StudioProjectStore.saveTemplate({
        toolId: 'photo-frame-maker',
        name,
        sheet: doc.sheet,
        margins: doc.margins,
        slots: doc.slots.map(s => ({ ...s, photo: null }))
      });
      refreshSavedLists();
      alert('Template saved!');
    };

    // Reference Image Analyzer
    document.getElementById('pfm-ref-upload-btn').onclick = () => document.getElementById('pfm-ref-input').click();
    document.getElementById('pfm-ref-input').onchange = async e => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      window.StudioShell.showProgress('Analyzing reference image(s)…', 25);
      refQueue = [];
      for (const f of files) {
        refQueue.push(await window.PhotoFrameTemplateAnalyzer.analyzeReferenceImage(f));
      }
      window.StudioShell.hideProgress();
      activeRef = refQueue.shift();
      refSelIdx = activeRef.detections.length ? 0 : -1;
      renderRefModal();
    };
    document.getElementById('pfm-ref-close').onclick = () => { document.getElementById('pfm-ref-modal').style.display = 'none'; };
    document.getElementById('pfm-ref-add-box').onclick = () => {
      if (!activeRef) return;
      activeRef.detections.push({ xNorm: 0.25, yNorm: 0.25, wNorm: 0.3, hNorm: 0.3, shape: 'rect', confidence: 1.0, matMm: 5 });
      refSelIdx = activeRef.detections.length - 1;
      renderRefModal();
    };
    document.getElementById('pfm-ref-del-box').onclick = () => {
      if (!activeRef || refSelIdx < 0) return;
      activeRef.detections.splice(refSelIdx, 1);
      refSelIdx = activeRef.detections.length ? 0 : -1;
      renderRefModal();
    };
    document.getElementById('pfm-ref-accept').onclick = async () => {
      if (!activeRef) return;
      const sheetKey = document.getElementById('pfm-ref-sheet').value;
      const sheet = LE.resolveSheetDimensions({ presetId: sheetKey, orientation: activeRef.widthPx > activeRef.heightPx ? 'landscape' : 'portrait' });
      const slots = window.PhotoFrameTemplateAnalyzer.convertDetectionsToSlots(activeRef.detections, sheet.widthMm, sheet.heightMm);
      const tplName = document.getElementById('pfm-ref-name').value || activeRef.fileName;
      if (window.StudioProjectStore) {
        await window.StudioProjectStore.saveTemplate({ toolId: 'photo-frame-maker', name: tplName, sheet: { presetId: sheetKey, ...sheet }, margins: doc.margins, slots });
      }
      pushHistory();
      doc.sheet = { presetId: sheetKey, ...sheet };
      doc.slots = slots;
      selectedSlotId = slots[0]?.id || null;
      refreshAll();
      if (refQueue.length) {
        activeRef = refQueue.shift();
        refSelIdx = activeRef.detections.length ? 0 : -1;
        renderRefModal();
      } else {
        document.getElementById('pfm-ref-modal').style.display = 'none';
      }
    };

    // ICC upload & Export
    document.getElementById('pfm-icc-select').onchange = e => {
      if (e.target.value === 'custom') document.getElementById('pfm-icc-file').click();
      else iccProfileName = e.target.options[e.target.selectedIndex].text;
    };
    document.getElementById('pfm-icc-file').onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      iccBytes = new Uint8Array(await f.arrayBuffer());
      iccProfileName = f.name;
      document.getElementById('pfm-icc-status').textContent = `Loaded ICC: ${f.name} (${(iccBytes.byteLength / 1024).toFixed(0)} KB)`;
    };
    document.getElementById('pfm-run-preflight').onclick = refreshPreflight;
    const quickExpBtn = document.getElementById('pfm-quick-export-tab');
    if (quickExpBtn) {
      quickExpBtn.onclick = () => {
        const expTab = document.querySelector('.pfm-tab[data-tab="export"]');
        if (expTab) expTab.click();
      };
    }

    const fmtSel = document.getElementById('pfm-exp-format');
    const colSel = document.getElementById('pfm-exp-color');
    const syncExportControls = () => {
      const fmt = fmtSel ? fmtSel.value : 'pdf';
      const col = colSel ? colSel.value : 'cmyk';
      const dpiWrap = document.getElementById('pfm-exp-dpi-wrap');
      const iccWrap = document.getElementById('pfm-icc-wrap');
      if (dpiWrap) dpiWrap.style.display = fmt === 'pdf' ? 'none' : '';
      if (iccWrap) iccWrap.style.display = (col === 'cmyk' && (fmt === 'pdf' || fmt === 'tiff')) ? '' : 'none';
    };
    if (fmtSel) fmtSel.onchange = syncExportControls;
    if (colSel) colSel.onchange = syncExportControls;
    syncExportControls();

    document.getElementById('pfm-export-pdf-btn').onclick = async () => {
      const fmt = fmtSel ? fmtSel.value : 'pdf';
      const colorMode = colSel ? colSel.value : 'cmyk';
      const dpi = parseInt(document.getElementById('pfm-exp-dpi')?.value || '300', 10);
      const baseName = (doc.name || 'photo_frame_sheet').replace(/[^a-z0-9_-]/gi, '_');

      doc.exportOptions.cutLines = document.getElementById('pfm-exp-cut').checked;
      doc.exportOptions.cropMarks = document.getElementById('pfm-exp-crop').checked;
      const pre = window.PhotoFramePdfExport.runPreflight(doc);
      if (pre.hasBlockers) {
        alert('Fix layout errors in Preflight before exporting.');
        return;
      }
      exportCancelled = false;
      window.StudioShell.showProgress(`Exporting ${fmt.toUpperCase()} (${colorMode.toUpperCase()})…`, 10, 'Preparing high-resolution output…');
      try {
        if (fmt === 'pdf') {
          const { pdfBytes, colorEngineUsed } = await window.PhotoFramePdfExport.exportPdf(doc, assetMap, {
            colorMode,
            iccBytes,
            iccProfileName,
            onProgress: (pct, msg) => window.StudioShell.updateProgress(pct, msg),
            shouldCancel: () => exportCancelled
          });
          window.StudioShell.hideProgress();
          const payload = window.StudioContracts.createPayload({
            kind: 'pdf',
            filename: `${baseName}_${colorMode}.pdf`,
            mimeType: 'application/pdf',
            pdfBytes
          });
          window.StudioShell.showExportModal(payload, `${colorMode.toUpperCase()} (${colorEngineUsed}) • ${doc.sheet.widthMm.toFixed(1)}×${doc.sheet.heightMm.toFixed(1)} mm`);
        } else {
          // High-Resolution Raster Render (TIFF / PNG / JPEG at 300 or 600 DPI)
          const off = document.createElement('canvas');
          window.PhotoFrameEditor.renderSheet(off, doc, assetMap, {
            cleanPreview: true,
            exportDpi: dpi
          });
          window.StudioShell.updateProgress(65, `Encoding ${fmt.toUpperCase()} at ${dpi} DPI…`);
          let blob, ext, mime;
          if (fmt === 'tiff') {
            const tiffBytes = window.StudioTiffEncoder.encode([off], colorMode, dpi);
            ext = 'tif';
            mime = 'image/tiff';
            blob = new Blob([tiffBytes], { type: mime });
          } else if (fmt === 'png') {
            ext = 'png';
            mime = 'image/png';
            blob = await new Promise(res => off.toBlob(res, mime));
          } else {
            ext = 'jpg';
            mime = 'image/jpeg';
            blob = await new Promise(res => off.toBlob(res, mime, 0.98));
          }
          off.width = 0; off.height = 0;
          window.StudioShell.hideProgress();
          const outName = `${baseName}_${dpi}dpi_${fmt === 'tiff' ? colorMode : 'rgb'}.${ext}`;
          const payload = window.StudioContracts.createPayload({
            kind: 'image',
            filename: outName,
            mimeType: mime,
            blob
          });
          const colorLabel = fmt === 'tiff' ? colorMode.toUpperCase() : 'sRGB (High Quality)';
          window.StudioShell.showExportModal(payload, `${dpi} DPI • ${colorLabel} • ${doc.sheet.widthMm.toFixed(1)}×${doc.sheet.heightMm.toFixed(1)} mm`);
        }
      } catch (err) {
        window.StudioShell.hideProgress();
        alert('Export failed: ' + err.message);
      }
    };

    bindCanvasInteractions();
  }

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'photo-frame-maker',
      name: 'Photo Frame Sheet Maker',
      icon: '🖼️',
      shortDesc: 'Multi-frame CMYK PDF',
      description: 'Lay out multiple photo frames with mats on 13×19", 12×18", A4, A5, or custom sheets and export vector CMYK PDFs.',
      order: 2.5,
      accepts: ['images'],
      produces: ['pdf'],
      mount(container) {
        container.innerHTML = TEMPLATE;
        if (!doc) doc = createInitialDoc();
        selectedSlotId = doc.slots[0]?.id || null;
        bindEvents();
        refreshAll();
      },
      unmount() {},
      async run() {
        if (!doc) doc = createInitialDoc();
        const { pdfBytes } = await window.PhotoFramePdfExport.exportPdf(doc, assetMap, { iccBytes, iccProfileName });
        return window.StudioContracts.createPayload({
          kind: 'pdf',
          filename: `${(doc.name || 'photo_frame_sheet').replace(/[^a-z0-9_-]/gi, '_')}_cmyk.pdf`,
          mimeType: 'application/pdf',
          pdfBytes
        });
      }
    });
  }
})();
