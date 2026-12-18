/**
 * Quick File Converter
 * Standalone converter for PDF, JPEG, PNG, TIFF -> TIFF, PDF, PNG, JPEG
 * Includes:
 * - Tick option for White Base Sheet (A4, A3, 12x18, 13x19, Custom)
 * - Tick option for Image Resize (px / cm / in) + Indian Govt Exam Presets (SSC, UPSC, RRB, DSSSB, UP Police)
 * - Quality % slider & Target File Size (KB / MB) adjuster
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

  const EXAM_PRESETS = {
    '':              { label: '— Custom Dimensions —' },
    'ssc_photo':     { label: 'SSC Photo (3.5×4.5 cm, ~40 KB)',          w: 3.5, h: 4.5, unit: 'cm', fmt: 'jpeg', targetVal: 40,  targetUnit: 'KB', fit: 'cover' },
    'ssc_sig':       { label: 'SSC Signature (4.0×2.0 cm, ~18 KB)',      w: 4.0, h: 2.0, unit: 'cm', fmt: 'jpeg', targetVal: 18,  targetUnit: 'KB', fit: 'contain' },
    'upsc_photo':    { label: 'UPSC Photo (350×350 px, ~100 KB)',        w: 350, h: 350, unit: 'px', fmt: 'jpeg', targetVal: 100, targetUnit: 'KB', fit: 'cover' },
    'upsc_sig':      { label: 'UPSC Signature (350×350 px, ~80 KB)',     w: 350, h: 350, unit: 'px', fmt: 'jpeg', targetVal: 80,  targetUnit: 'KB', fit: 'contain' },
    'upsc_doc':      { label: 'UPSC Document PDF (A4, ~300 KB)',         w: 8.27,h: 11.69,unit:'in', fmt: 'pdf',  targetVal: 300, targetUnit: 'KB', fit: 'contain' },
    'rrb_photo':     { label: 'RRB Photo (3.5×4.5 cm, ~50 KB)',          w: 3.5, h: 4.5, unit: 'cm', fmt: 'jpeg', targetVal: 50,  targetUnit: 'KB', fit: 'cover' },
    'rrb_sig':       { label: 'RRB Signature (140×60 px, ~40 KB)',       w: 140, h: 60,  unit: 'px', fmt: 'jpeg', targetVal: 40,  targetUnit: 'KB', fit: 'contain' },
    'dsssb_photo':   { label: 'DSSSB Postcard Photo (480×672 px, ~150 KB)', w: 480, h: 672, unit: 'px', fmt: 'jpeg', targetVal: 150, targetUnit: 'KB', fit: 'cover' },
    'dsssb_sig':     { label: 'DSSSB Signature (140×110 px, ~30 KB)',    w: 140, h: 110, unit: 'px', fmt: 'jpeg', targetVal: 30,  targetUnit: 'KB', fit: 'contain' },
    'dsssb_thumb':   { label: 'DSSSB Thumb Impr. (110×140 px, ~30 KB)',  w: 110, h: 140, unit: 'px', fmt: 'jpeg', targetVal: 30,  targetUnit: 'KB', fit: 'contain' },
    'up_photo':      { label: 'UP Police / UPPSC Photo (3.5×4.5 cm, ~40 KB)', w: 3.5, h: 4.5, unit: 'cm', fmt: 'jpeg', targetVal: 40, targetUnit: 'KB', fit: 'cover' },
    'up_sig':        { label: 'UP Police Signature (3.5×1.5 cm, ~15 KB)',w: 3.5, h: 1.5, unit: 'cm', fmt: 'jpeg', targetVal: 15,  targetUnit: 'KB', fit: 'contain' },
    'govt_doc_200k': { label: 'Govt Exam Doc PDF (A4, ~200 KB)',         w: 8.27,h: 11.69,unit:'in', fmt: 'pdf',  targetVal: 200, targetUnit: 'KB', fit: 'contain' }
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
          <div class="card-title">2. Convert To &amp; Size / Quality</div>
          <div class="form-group">
            <label class="form-label">Target Format</label>
            <select class="select" id="qc-output-format">
              <option value="tiff-multi">TIFF — Multi-Page (.tif)</option>
              <option value="tiff-single">TIFF — Single-Page (.tif / .zip)</option>
              <option value="pdf">PDF Document (.pdf)</option>
              <option value="docx">Word Document — Editable Text (.docx)</option>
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

          <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border);">
            <label class="qc-check-row">
              <input type="checkbox" id="qc-use-size-quality">
              <span>Adjust Size / Quality (% or KB/MB)</span>
            </label>
            <div id="qc-size-quality-opts" class="qc-base-sheet-box" style="display:none; border-top:none; padding-top:4px;">
              <div class="form-group">
                <label class="form-label">Size / Quality Mode</label>
                <select class="select" id="qc-size-mode">
                  <option value="quality">Quality % Slider</option>
                  <option value="target">Target File Size (KB / MB)</option>
                </select>
              </div>
              <div id="qc-quality-wrap" style="margin-top:4px;">
                <div class="adjust-control-header" style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); margin-bottom:4px;">
                  <span>Quality</span>
                  <span id="qc-quality-val" style="font-family:var(--mono); color:var(--text); font-weight:700;">90%</span>
                </div>
                <input type="range" class="adjust-slider" id="qc-quality-slider" min="10" max="100" step="1" value="90" style="width:100%;">
              </div>
              <div id="qc-target-wrap" style="display:none; margin-top:4px;">
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">Max Size</label>
                    <input type="number" class="input" id="qc-target-val" value="50" min="1" max="5000" step="1">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Unit</label>
                    <select class="select" id="qc-target-unit">
                      <option value="KB" selected>KB</option>
                      <option value="MB">MB</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">3. Resize &amp; Exam Presets</div>
          <label class="qc-check-row">
            <input type="checkbox" id="qc-use-resize">
            <span>Resize Dimensions (px / cm / in)</span>
          </label>
          <div id="qc-resize-opts" class="qc-base-sheet-box" style="display:none;">
            <div class="form-group">
              <label class="form-label">Exam Preset (Optional)</label>
              <select class="select" id="qc-exam-preset">
                ${Object.entries(EXAM_PRESETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Width</label>
                <input type="number" class="input" id="qc-resize-w" value="413" min="1" max="20000" step="0.1">
              </div>
              <div class="form-group">
                <label class="form-label">Height</label>
                <input type="number" class="input" id="qc-resize-h" value="531" min="1" max="20000" step="0.1">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Unit</label>
                <select class="select" id="qc-resize-unit">
                  <option value="px" selected>Pixels (px)</option>
                  <option value="cm">Centimeters (cm)</option>
                  <option value="in">Inches (in)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Fit Mode</label>
                <select class="select" id="qc-resize-fit">
                  <option value="contain" selected>Contain (White Pad)</option>
                  <option value="cover">Cover (Center Crop)</option>
                  <option value="stretch">Stretch Exact</option>
                </select>
              </div>
            </div>
            <div id="qc-resize-px-info" style="font-size:10.5px; font-family:var(--mono); color:var(--accent);">
              Output: 413 × 531 px
            </div>
          </div>
          <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border);">
            <label class="qc-check-row">
              <input type="checkbox" id="qc-use-bg-remove">
              <span>Remove Background &amp; Add BG Color</span>
            </label>
            <div id="qc-bg-opts" class="qc-base-sheet-box" style="display:none; border-top:none; padding-top:4px;">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">BG Color</label>
                  <select class="select" id="qc-bg-mode">
                    <option value="#ffffff">White (#ffffff)</option>
                    <option value="#dbeafe">Passport Blue</option>
                    <option value="#1d4ed8">Royal Blue</option>
                    <option value="transparent">Transparent (PNG)</option>
                    <option value="custom">Custom Color…</option>
                  </select>
                </div>
                <div class="form-group" id="qc-bg-color-wrap" style="display:none;">
                  <label class="form-label">Custom</label>
                  <input type="color" class="input" id="qc-bg-color" value="#ffffff" style="height:34px; padding:2px;">
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Tolerance (<span id="qc-bg-tol-lbl">34</span>)</label>
                <input type="range" class="adjust-slider" id="qc-bg-tol" min="10" max="80" step="2" value="34" style="width:100%;">
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">4. Base Sheet Requirement</div>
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
            <div class="placeholder-sub">Convert PDF, TIFF, PNG, or JPEG; resize in px/cm/in for Govt Exams (SSC, UPSC, RRB, DSSSB, UP Police); adjust Quality % or KB/MB size.</div>
          </div>
          <canvas id="qc-preview-canvas" style="display:none; max-width:95%; max-height:95%; box-shadow:0 12px 36px rgba(0,0,0,0.55); background:#fff;"></canvas>
        </div>
        <div class="stats-bar">
          <div class="stat"><div class="stat-label">Pages</div><div class="stat-value" id="qc-stat-pages">0</div></div>
          <div class="stat"><div class="stat-label">Output</div><div class="stat-value" id="qc-stat-fmt">TIFF</div></div>
          <div class="stat"><div class="stat-label">Dimensions</div><div class="stat-value" id="qc-stat-dim">—</div></div>
          <div class="stat" style="margin-left:auto;"><div class="stat-label">Size Target</div><div class="stat-value" id="qc-stat-size">90% Quality</div></div>
        </div>
      </main>
    </div>
  `;

  const state = {
    sourceFiles: [],
    rawCanvases: [],
    activeIdx: 0,
    baseName: 'converted',
    outputFormat: 'tiff-multi',
    dpi: 300,
    colorSpace: 'cmyk',
    useSizeQuality: false,
    sizeMode: 'quality', // 'quality' | 'target'
    qualityPct: 90,
    targetVal: 50,
    targetUnit: 'KB',
    useResize: false,
    resizeW: 413,
    resizeH: 531,
    resizeUnit: 'px',
    resizeFit: 'contain',
    useBgRemove: false,
    bgMode: '#ffffff',
    bgCustomColor: '#ffffff',
    bgTolerance: 34,
    useBaseSheet: false,
    sheetKey: 'a4_p',
    customW: 8.27,
    customH: 11.69,
    sheetMargin: 0.25
  };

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
        throw new Error(`Unsupported TIFF compression (${compression}).`);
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

  function getResizeTargetPx(dpi = state.dpi) {
    let w = state.resizeW;
    let h = state.resizeH;
    if (state.resizeUnit === 'in') {
      w = w * dpi;
      h = h * dpi;
    } else if (state.resizeUnit === 'cm') {
      w = (w / 2.54) * dpi;
      h = (h / 2.54) * dpi;
    }
    return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
  }

  function applyResizeCanvas(srcCanvas, dpi) {
    if (!state.useResize) return srcCanvas;
    const { w, h } = getResizeTargetPx(dpi);
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    if (state.resizeFit === 'stretch') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
    } else if (state.resizeFit === 'cover') {
      const sc = Math.max(w / srcCanvas.width, h / srcCanvas.height);
      const dw = srcCanvas.width * sc;
      const dh = srcCanvas.height * sc;
      ctx.drawImage(srcCanvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else {
      const sc = Math.min(w / srcCanvas.width, h / srcCanvas.height);
      const dw = srcCanvas.width * sc;
      const dh = srcCanvas.height * sc;
      ctx.drawImage(srcCanvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    return out;
  }

  function getSheetDimsIn() {
    if (state.sheetKey === 'custom') return { w: state.customW, h: state.customH };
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

  async function composeCanvas(srcCanvas, dpi) {
    let cur = srcCanvas;
    if (state.useBgRemove && window.StudioBgRemover) {
      const bgColor = state.bgMode === 'transparent' ? null : (state.bgMode === 'custom' ? state.bgCustomColor : state.bgMode);
      const res = await window.StudioBgRemover.removeBackground(cur, { tolerance: state.bgTolerance, feather: 2, bgColor });
      cur = res.canvas;
    }
    return placeOnWhiteSheet(applyResizeCanvas(cur, dpi), dpi);
  }

  /**
   * Encode canvas to JPEG/PNG Blob respecting Quality % or Target KB/MB.
   */
  async function encodeCanvasWithBudget(canvas, mime, targetBytes = null) {
    const toBlob = (c, m, q) => new Promise(res => c.toBlob(res, m, q));

    if (!targetBytes) {
      const q = state.useSizeQuality ? (state.qualityPct / 100) : 0.94;
      return toBlob(canvas, mime, q);
    }

    if (mime === 'image/jpeg') {
      // Binary search quality 0.05..0.98
      let lo = 0.05, hi = 0.98, best = null;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        const b = await toBlob(canvas, mime, mid);
        if (b.size <= targetBytes) {
          best = b;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      if (best) return best;

      // If still too large even at 0.05, scale down progressively
      let cur = canvas;
      for (let step = 0; step < 5; step++) {
        const scaled = document.createElement('canvas');
        scaled.width = Math.max(32, Math.round(cur.width * 0.78));
        scaled.height = Math.max(32, Math.round(cur.height * 0.78));
        scaled.getContext('2d').drawImage(cur, 0, 0, scaled.width, scaled.height);
        const b = await toBlob(scaled, mime, 0.55);
        if (b.size <= targetBytes) return b;
        cur = scaled;
      }
      return toBlob(cur, mime, 0.05);
    }

    // PNG: scale down if exceeds targetBytes
    let cur = canvas;
    let b = await toBlob(cur, mime);
    for (let step = 0; step < 6 && b.size > targetBytes; step++) {
      const scaled = document.createElement('canvas');
      scaled.width = Math.max(32, Math.round(cur.width * 0.75));
      scaled.height = Math.max(32, Math.round(cur.height * 0.75));
      scaled.getContext('2d').drawImage(cur, 0, 0, scaled.width, scaled.height);
      b = await toBlob(scaled, mime);
      cur = scaled;
    }
    return b;
  }

  function renderPreview() {
    const canvas = document.getElementById('qc-preview-canvas');
    const ph = document.getElementById('qc-placeholder');
    const lbl = document.getElementById('qc-page-label');
    const sPages = document.getElementById('qc-stat-pages');
    const sFmt = document.getElementById('qc-stat-fmt');
    const sDim = document.getElementById('qc-stat-dim');
    const sSize = document.getElementById('qc-stat-size');
    const badge = document.getElementById('qc-summary-badge');
    const pxInfo = document.getElementById('qc-resize-px-info');

    const targetPx = getResizeTargetPx(state.dpi);
    if (pxInfo) pxInfo.textContent = `Output: ${targetPx.w} × ${targetPx.h} px (@ ${state.dpi} DPI)`;
    if (sPages) sPages.textContent = state.rawCanvases.length;
    if (sFmt) sFmt.textContent = state.outputFormat.toUpperCase();
    if (sSize) {
      sSize.textContent = !state.useSizeQuality
        ? 'Default (94%)'
        : (state.sizeMode === 'target' ? `<= ${state.targetVal} ${state.targetUnit}` : `${state.qualityPct}% Quality`);
    }
    if (badge) {
      badge.textContent = `${state.outputFormat.toUpperCase()} • ${state.dpi} DPI${state.useResize ? ` • ${targetPx.w}×${targetPx.h}px` : ''}`;
    }

    if (!canvas || !ph || !state.rawCanvases.length) {
      if (canvas) canvas.style.display = 'none';
      if (ph) ph.style.display = 'flex';
      if (lbl) lbl.textContent = 'Page 0 of 0';
      if (sDim) sDim.textContent = '—';
      return;
    }

    if (state.activeIdx >= state.rawCanvases.length) state.activeIdx = 0;
    const src = state.rawCanvases[state.activeIdx];
    composeCanvas(src, state.useResize ? state.dpi : 110).then(composed => {
      canvas.width = composed.width;
      canvas.height = composed.height;
      canvas.getContext('2d').drawImage(composed, 0, 0);
      canvas.style.display = 'block';
      ph.style.display = 'none';

      if (lbl) lbl.textContent = `Page ${state.activeIdx + 1} of ${state.rawCanvases.length}`;
      if (sDim) {
        const outDims = state.useResize ? targetPx : { w: composed.width, h: composed.height };
        sDim.textContent = `${outDims.w} × ${outDims.h} px`;
      }
    });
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
        for (const p of pages) out.push(await composeCanvas(p.canvas, dpi));
      } else if (src.type === 'tiff') {
        for (const c of src.canvases) out.push(await composeCanvas(c, dpi));
      } else if (src.type === 'image') {
        const scale = dpi / 96;
        const c = window.StudioColorUtils.toWhiteBackedCanvas(
          src.img,
          Math.round(src.img.width * scale),
          Math.round(src.img.height * scale)
        );
        out.push(await composeCanvas(c, dpi));
      }
    }
    return out;
  }

  async function executeConvert() {
    const fmt = state.outputFormat;
    const dpi = state.dpi;
    const color = state.colorSpace;
    const baseName = state.baseName;

    const targetBytes = (state.useSizeQuality && state.sizeMode === 'target')
      ? Math.max(1024, Math.round(state.targetVal * (state.targetUnit === 'MB' ? 1024 * 1024 : 1024)))
      : null;

    if (fmt === 'docx') {
      const pdfSrc = state.sourceFiles.find(s => s.type === 'pdf');
      if (!pdfSrc || !pdfSrc.bytes) {
        throw new Error('PDF to DOCX (Text Editing) requires a PDF input file.');
      }
      window.StudioShell.showProgress('Extracting editable text from PDF to DOCX…', 25);
      const docxBlob = await window.StudioDocxEncoder.pdfToDocxBlob(pdfSrc.bytes, (cur, tot) => {
        window.StudioShell.updateProgress(25 + Math.round((cur / tot) * 65), `Extracting page ${cur} of ${tot}…`);
      });
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_editable.docx`,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        blob: docxBlob
      });
    }

    window.StudioShell.showProgress(`Converting ${state.rawCanvases.length} page(s) to ${fmt.toUpperCase()}…`, 25);
    const pages = await buildHighResPages();

    if (fmt === 'pdf') {
      const { PDFDocument } = PDFLib;
      const pdfDoc = await PDFDocument.create();
      const perPageBudget = targetBytes ? Math.max(2048, Math.floor((targetBytes * 0.92) / pages.length)) : null;

      for (let i = 0; i < pages.length; i++) {
        window.StudioShell.updateProgress(35 + Math.round((i / pages.length) * 55));
        const c = pages[i];
        const jpgBlob = await encodeCanvasWithBudget(c, 'image/jpeg', perPageBudget);
        const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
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
      const blob = await encodeCanvasWithBudget(pages[0], mime, targetBytes);
      return window.StudioContracts.createPayload({
        kind: 'blob',
        filename: `${baseName}_${dpi}dpi.${ext}`,
        mimeType: mime,
        blob
      });
    }
    const entries = [];
    for (let i = 0; i < pages.length; i++) {
      const b = await encodeCanvasWithBudget(pages[i], mime, targetBytes);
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

    // Quality % & Target KB/MB
    const useSQEl = document.getElementById('qc-use-size-quality');
    const sqOpts = document.getElementById('qc-size-quality-opts');
    const sizeModeEl = document.getElementById('qc-size-mode');
    const qualWrap = document.getElementById('qc-quality-wrap');
    const targWrap = document.getElementById('qc-target-wrap');
    const qualSlider = document.getElementById('qc-quality-slider');
    const qualVal = document.getElementById('qc-quality-val');
    const targValEl = document.getElementById('qc-target-val');
    const targUnitEl = document.getElementById('qc-target-unit');

    if (useSQEl) {
      useSQEl.onchange = () => {
        state.useSizeQuality = useSQEl.checked;
        if (sqOpts) sqOpts.style.display = state.useSizeQuality ? 'flex' : 'none';
        renderPreview();
      };
    }
    if (sizeModeEl) {
      sizeModeEl.onchange = () => {
        state.sizeMode = sizeModeEl.value;
        if (qualWrap) qualWrap.style.display = state.sizeMode === 'quality' ? 'block' : 'none';
        if (targWrap) targWrap.style.display = state.sizeMode === 'target' ? 'block' : 'none';
        renderPreview();
      };
    }
    if (qualSlider) {
      qualSlider.oninput = () => {
        state.qualityPct = parseInt(qualSlider.value, 10) || 90;
        if (qualVal) qualVal.textContent = `${state.qualityPct}%`;
        renderPreview();
      };
    }
    if (targValEl) targValEl.onchange = () => { state.targetVal = Math.max(1, parseFloat(targValEl.value) || 50); renderPreview(); };
    if (targUnitEl) targUnitEl.onchange = () => { state.targetUnit = targUnitEl.value; renderPreview(); };

    // Resize & Exam Presets
    const useResizeEl = document.getElementById('qc-use-resize');
    const resizeOpts = document.getElementById('qc-resize-opts');
    const examEl = document.getElementById('qc-exam-preset');
    const rwEl = document.getElementById('qc-resize-w');
    const rhEl = document.getElementById('qc-resize-h');
    const runitEl = document.getElementById('qc-resize-unit');
    const rfitEl = document.getElementById('qc-resize-fit');

    if (useResizeEl) {
      useResizeEl.onchange = () => {
        state.useResize = useResizeEl.checked;
        if (resizeOpts) resizeOpts.style.display = state.useResize ? 'flex' : 'none';
        renderPreview();
      };
    }
    if (examEl) {
      examEl.onchange = () => {
        const p = EXAM_PRESETS[examEl.value];
        if (!p || !p.w) return;
        state.resizeW = p.w;
        state.resizeH = p.h;
        state.resizeUnit = p.unit;
        state.resizeFit = p.fit || 'contain';
        if (rwEl) rwEl.value = p.w;
        if (rhEl) rhEl.value = p.h;
        if (runitEl) runitEl.value = p.unit;
        if (rfitEl) rfitEl.value = state.resizeFit;

        if (p.fmt && fmtEl) {
          state.outputFormat = p.fmt;
          fmtEl.value = p.fmt;
          if (colWrap) colWrap.style.display = p.fmt.startsWith('tiff') ? 'block' : 'none';
        }
        if (p.targetVal) {
          state.useSizeQuality = true;
          state.sizeMode = 'target';
          state.targetVal = p.targetVal;
          state.targetUnit = p.targetUnit || 'KB';
          if (useSQEl) useSQEl.checked = true;
          if (sqOpts) sqOpts.style.display = 'flex';
          if (sizeModeEl) sizeModeEl.value = 'target';
          if (qualWrap) qualWrap.style.display = 'none';
          if (targWrap) targWrap.style.display = 'block';
          if (targValEl) targValEl.value = p.targetVal;
          if (targUnitEl) targUnitEl.value = state.targetUnit;
        }
        renderPreview();
      };
    }
    if (rwEl) rwEl.onchange = () => { state.resizeW = Math.max(0.1, parseFloat(rwEl.value) || 100); renderPreview(); };
    if (rhEl) rhEl.onchange = () => { state.resizeH = Math.max(0.1, parseFloat(rhEl.value) || 100); renderPreview(); };
    if (runitEl) runitEl.onchange = () => { state.resizeUnit = runitEl.value; renderPreview(); };
    if (rfitEl) rfitEl.onchange = () => { state.resizeFit = rfitEl.value; renderPreview(); };

    // Remove Background & BG Color
    const useBgEl = document.getElementById('qc-use-bg-remove');
    const bgOpts = document.getElementById('qc-bg-opts');
    const bgModeEl = document.getElementById('qc-bg-mode');
    const bgColorWrap = document.getElementById('qc-bg-color-wrap');
    const bgColorEl = document.getElementById('qc-bg-color');
    const bgTolEl = document.getElementById('qc-bg-tol');
    const bgTolLbl = document.getElementById('qc-bg-tol-lbl');

    if (useBgEl) useBgEl.onchange = () => { state.useBgRemove = useBgEl.checked; if (bgOpts) bgOpts.style.display = state.useBgRemove ? 'flex' : 'none'; renderPreview(); };
    if (bgModeEl) bgModeEl.onchange = () => { state.bgMode = bgModeEl.value; if (bgColorWrap) bgColorWrap.style.display = state.bgMode === 'custom' ? 'block' : 'none'; renderPreview(); };
    if (bgColorEl) bgColorEl.onchange = () => { state.bgCustomColor = bgColorEl.value; renderPreview(); };
    if (bgTolEl) bgTolEl.oninput = () => { state.bgTolerance = parseInt(bgTolEl.value, 10) || 34; if (bgTolLbl) bgTolLbl.textContent = state.bgTolerance; renderPreview(); };

    // Base Sheet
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
          window.StudioShell.showExportModal(payload, `${state.dpi} DPI${state.useResize ? ' • Resized' : ''}${state.useBaseSheet ? ' • White Base Sheet' : ''}`);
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
      shortDesc: 'Convert & Exam Resize',
      description: 'Convert PDF/TIFF/PNG/JPEG, resize in px/cm/in for Govt Exams (SSC, UPSC, RRB, DSSSB, UP Police), adjust Quality % or KB/MB, and place on white A4/A3/Custom sheet.',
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
