/**
 * Combined Workflow Pipeline Builder
 * Chains separated tools sequentially in memory using StudioContracts.
 */
(() => {
  'use strict';

  const TEMPLATE = `
    <div class="pb-layout">
      <aside class="sidebar">
        <div class="card">
          <div class="card-title">1. Pipeline Input</div>
          <div class="drop-zone" id="pb-drop-zone" onclick="document.getElementById('pb-file-input').click()">
            <span class="drop-icon">&#9881;</span>
            <div class="drop-title">Drop Source PDF or Images</div>
            <div class="drop-subtitle">Or load from Studio memory</div>
          </div>
          <input type="file" id="pb-file-input" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*" style="display:none">
          <button class="btn btn-secondary btn-full" id="pb-use-memory-btn" style="margin-top:8px; font-size:11.5px;">
            &#128230; Use Last Studio Output in Memory
          </button>
          <div id="pb-input-info" class="info-box" style="margin-top:8px; display:none;">
            <span class="info-icon">&#10003;</span>
            <span id="pb-input-text"></span>
          </div>
        </div>

        <div class="card">
          <div class="card-title">2. Quick Presets</div>
          <button class="btn btn-secondary btn-full" id="pb-preset-booklet-tiff" style="margin-bottom:6px; font-size:11.5px; text-align:left;">
            &#128214; Resize A4 &rarr; Booklet &rarr; 300 DPI CMYK TIFF
          </button>
          <button class="btn btn-secondary btn-full" id="pb-preset-fit-png" style="font-size:11.5px; text-align:left;">
            &#128196; Fit to A3 &rarr; 300 DPI PNG
          </button>
        </div>

        <div class="card">
          <div class="card-title">3. Add Step</div>
          <div style="display:flex; gap:6px;">
            <select class="select" id="pb-add-tool-select" style="flex:1;"></select>
            <button class="btn btn-secondary" id="pb-add-step-btn">+ Add</button>
          </div>
        </div>

        <button class="btn btn-primary btn-full" id="pb-run-btn" style="height:44px; font-size:13.5px;">
          &#9654; Run Pipeline &amp; Export
        </button>
      </aside>

      <main class="studio-panel-scroll">
        <div style="max-width:740px; margin:0 auto;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
            <div>
              <h2 style="margin:0; font-size:16px;">Workflow Pipeline Chain</h2>
              <div style="font-size:11.5px; color:var(--text-muted);">Each step receives the previous step's standardized StudioPayload in memory.</div>
            </div>
            <button class="btn btn-ghost btn-sm" id="pb-clear-btn">Clear Steps</button>
          </div>

          <div id="pb-steps-list"></div>
        </div>
      </main>
    </div>
  `;

  const state = {
    inputPayload: null,
    steps: [] // [{ id, toolId, config, status }]
  };

  function defaultConfigFor(toolId) {
    if (toolId === 'booklet-imposer') {
      return { mode: 'booklet', sheetKey: 'a4', gutterIn: 0.125, marginIn: 0.25, duplexFlip: 'short', sideFilter: 'interleaved' };
    }
    if (toolId === 'file-color-converter') {
      return { format: 'tiff-multi', dpi: 300, colorSpace: 'cmyk' };
    }
    if (toolId === 'polaroid-maker') {
      return { sheetKey: '12x18', formatKey: '600' };
    }
    if (toolId === 'magazine-tiff') {
      return { sheetKey: 'a4', dpi: 300, colorSpace: 'cmyk', gutterMm: 4, marginMm: 6, flipBackLongEdge: false };
    }
    return {};
  }

  function renderStepConfig(step, idx) {
    if (step.toolId === 'booklet-imposer') {
      return `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Mode</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="mode">
              <option value="booklet" ${step.config.mode === 'booklet' ? 'selected' : ''}>Booklet (Saddle-Stitch)</option>
              <option value="fit" ${step.config.mode === 'fit' ? 'selected' : ''}>Fit / Scale to Sheet</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Target Sheet</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="sheetKey">
              <option value="a4" ${step.config.sheetKey === 'a4' ? 'selected' : ''}>A4</option>
              <option value="a3" ${step.config.sheetKey === 'a3' ? 'selected' : ''}>A3</option>
              <option value="12x18" ${step.config.sheetKey === '12x18' ? 'selected' : ''}>12 × 18"</option>
              <option value="13x19" ${step.config.sheetKey === '13x19' ? 'selected' : ''}>13 × 19"</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Duplex Flip</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="duplexFlip">
              <option value="short" ${step.config.duplexFlip === 'short' ? 'selected' : ''}>Short-Edge</option>
              <option value="long" ${step.config.duplexFlip === 'long' ? 'selected' : ''}>Long-Edge</option>
            </select>
          </div>
        </div>
      `;
    }
    if (step.toolId === 'file-color-converter') {
      return `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Output Format</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="format">
              <option value="tiff-multi" ${step.config.format === 'tiff-multi' ? 'selected' : ''}>Multi-Page TIFF</option>
              <option value="tiff-single" ${step.config.format === 'tiff-single' ? 'selected' : ''}>Single-Page TIFF</option>
              <option value="png" ${step.config.format === 'png' ? 'selected' : ''}>PNG</option>
              <option value="jpeg" ${step.config.format === 'jpeg' ? 'selected' : ''}>JPEG</option>
              <option value="svg" ${step.config.format === 'svg' ? 'selected' : ''}>SVG</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">DPI</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="dpi" data-type="int">
              <option value="150" ${step.config.dpi === 150 ? 'selected' : ''}>150 DPI</option>
              <option value="300" ${step.config.dpi === 300 ? 'selected' : ''}>300 DPI</option>
              <option value="600" ${step.config.dpi === 600 ? 'selected' : ''}>600 DPI</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Color</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="colorSpace">
              <option value="cmyk" ${step.config.colorSpace === 'cmyk' ? 'selected' : ''}>CMYK</option>
              <option value="rgb" ${step.config.colorSpace === 'rgb' ? 'selected' : ''}>RGB</option>
            </select>
          </div>
        </div>
      `;
    }
    if (step.toolId === 'magazine-tiff') {
      return `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Sheet</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="sheetKey">
              <option value="a4" ${step.config.sheetKey === 'a4' ? 'selected' : ''}>A4 Landscape</option>
              <option value="a3" ${step.config.sheetKey === 'a3' ? 'selected' : ''}>A3 Landscape</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">DPI</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="dpi" data-type="int">
              <option value="300" ${step.config.dpi === 300 ? 'selected' : ''}>300 DPI</option>
              <option value="600" ${step.config.dpi === 600 ? 'selected' : ''}>600 DPI</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Color</label>
            <select class="select pb-cfg" data-idx="${idx}" data-key="colorSpace">
              <option value="cmyk" ${step.config.colorSpace === 'cmyk' ? 'selected' : ''}>CMYK</option>
              <option value="rgb" ${step.config.colorSpace === 'rgb' ? 'selected' : ''}>RGB</option>
            </select>
          </div>
        </div>
      `;
    }
    return `<div style="font-size:11px; color:var(--text-muted);">Uses active tool configuration.</div>`;
  }

  function renderSteps() {
    const list = document.getElementById('pb-steps-list');
    if (!list) return;

    if (!state.steps.length) {
      list.innerHTML = `
        <div class="info-box">
          <span class="info-icon">&#8505;</span>
          <span>No steps added yet. Choose a preset on the left or click <b>+ Add</b> to chain tools.</span>
        </div>`;
      return;
    }

    list.innerHTML = state.steps.map((step, idx) => {
      const tool = window.ToolRegistry.get(step.toolId);
      const statusClass = step.status || 'pending';
      return `
        ${idx > 0 ? '<div class="pb-arrow">&#8595;</div>' : ''}
        <div class="pb-step-card ${statusClass}">
          <div class="pb-step-header">
            <div class="pb-step-title">
              <span class="pb-step-num">${idx + 1}</span>
              <span>${tool?.icon || '🛠'} ${tool?.name || step.toolId}</span>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="pb-status-pill ${statusClass}">${statusClass.toUpperCase()}</span>
              <button class="btn btn-ghost btn-sm pb-del-btn" data-idx="${idx}" style="color:var(--red);">✕</button>
            </div>
          </div>
          ${renderStepConfig(step, idx)}
        </div>
      `;
    }).join('');

    list.querySelectorAll('.pb-cfg').forEach(el => {
      el.onchange = () => {
        const idx = parseInt(el.getAttribute('data-idx'), 10);
        const key = el.getAttribute('data-key');
        const val = el.getAttribute('data-type') === 'int' ? parseInt(el.value, 10) : el.value;
        state.steps[idx].config[key] = val;
      };
    });

    list.querySelectorAll('.pb-del-btn').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        state.steps.splice(idx, 1);
        renderSteps();
      };
    });
  }

  function setInputPayload(payload) {
    state.inputPayload = payload;
    const info = document.getElementById('pb-input-info');
    const txt = document.getElementById('pb-input-text');
    if (info && txt && payload) {
      info.style.display = 'flex';
      txt.textContent = `${payload.filename} (${payload.kind})`;
    }
  }

  async function loadFiles(files) {
    if (!files.length) return;
    const f = files[0];
    if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
      const bytes = new Uint8Array(await f.arrayBuffer());
      setInputPayload(window.StudioContracts.createPayload({
        kind: 'pdf',
        filename: f.name,
        mimeType: 'application/pdf',
        pdfBytes: bytes
      }));
    } else {
      const images = [];
      for (const imf of files) {
        if (!imf.type.startsWith('image/')) continue;
        const dataUrl = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = e => res(e.target.result);
          r.onerror = rej;
          r.readAsDataURL(imf);
        });
        const img = await new Promise((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = dataUrl;
        });
        images.push({ name: imf.name, width: img.width, height: img.height, dpi: 300, colorSpace: 'rgb', img, dataUrl });
      }
      setInputPayload(window.StudioContracts.createPayload({
        kind: 'images',
        filename: f.name,
        mimeType: 'image/png',
        images
      }));
    }
  }

  async function runPipeline() {
    if (!state.inputPayload) {
      alert('Please upload an input PDF/Image or click "Use Last Studio Output in Memory".');
      return;
    }
    if (!state.steps.length) {
      alert('Please add at least one tool step to the pipeline.');
      return;
    }

    let current = state.inputPayload;
    state.steps.forEach(s => { s.status = 'pending'; });
    renderSteps();

    window.StudioShell.showProgress('Running Workflow Pipeline…', 10);

    try {
      for (let i = 0; i < state.steps.length; i++) {
        const step = state.steps[i];
        const tool = window.ToolRegistry.get(step.toolId);
        step.status = 'running';
        renderSteps();
        window.StudioShell.updateProgress(
          15 + Math.round((i / state.steps.length) * 80),
          `Step ${i + 1}/${state.steps.length}: ${tool.name}…`
        );

        current = await tool.run(current, step.config);
        step.status = 'done';
        renderSteps();
      }

      window.StudioShell.hideProgress();
      window.StudioShell.showExportModal(current, `Pipeline completed (${state.steps.length} steps)`);
    } catch (err) {
      const running = state.steps.find(s => s.status === 'running');
      if (running) running.status = 'error';
      renderSteps();
      window.StudioShell.hideProgress();
      alert('Pipeline error: ' + err.message);
    }
  }

  function bindEvents() {
    const sel = document.getElementById('pb-add-tool-select');
    if (sel) {
      const tools = window.ToolRegistry.listPipelineTools();
      sel.innerHTML = tools.map(t => `<option value="${t.id}">${t.icon} ${t.name}</option>`).join('');
    }

    const fileInput = document.getElementById('pb-file-input');
    const dropZone = document.getElementById('pb-drop-zone');
    if (fileInput) fileInput.onchange = e => loadFiles(Array.from(e.target.files || []));
    if (dropZone) {
      dropZone.ondragover = e => { e.preventDefault(); dropZone.classList.add('drag-active'); };
      dropZone.ondragleave = () => dropZone.classList.remove('drag-active');
      dropZone.ondrop = e => { e.preventDefault(); dropZone.classList.remove('drag-active'); loadFiles(Array.from(e.dataTransfer?.files || [])); };
    }

    const memBtn = document.getElementById('pb-use-memory-btn');
    if (memBtn) {
      memBtn.onclick = () => {
        if (!window.StudioShell.sharedPayload) {
          alert('No output in Studio memory yet. Export from any tool first.');
          return;
        }
        setInputPayload(window.StudioShell.sharedPayload);
      };
    }

    const addBtn = document.getElementById('pb-add-step-btn');
    if (addBtn) {
      addBtn.onclick = () => {
        const toolId = document.getElementById('pb-add-tool-select')?.value;
        if (!toolId) return;
        state.steps.push({ id: Date.now(), toolId, config: defaultConfigFor(toolId), status: 'pending' });
        renderSteps();
      };
    }

    const p1 = document.getElementById('pb-preset-booklet-tiff');
    if (p1) {
      p1.onclick = () => {
        state.steps = [
          { id: 1, toolId: 'booklet-imposer', config: { mode: 'fit', sheetKey: 'a4', gutterIn: 0, marginIn: 0.2, duplexFlip: 'short', sideFilter: 'interleaved' }, status: 'pending' },
          { id: 2, toolId: 'booklet-imposer', config: { mode: 'booklet', sheetKey: 'a4', gutterIn: 0.125, marginIn: 0.2, duplexFlip: 'short', sideFilter: 'interleaved' }, status: 'pending' },
          { id: 3, toolId: 'file-color-converter', config: { format: 'tiff-multi', dpi: 300, colorSpace: 'cmyk' }, status: 'pending' }
        ];
        renderSteps();
      };
    }

    const p2 = document.getElementById('pb-preset-fit-png');
    if (p2) {
      p2.onclick = () => {
        state.steps = [
          { id: 1, toolId: 'booklet-imposer', config: { mode: 'fit', sheetKey: 'a3', gutterIn: 0, marginIn: 0.25, duplexFlip: 'short', sideFilter: 'interleaved' }, status: 'pending' },
          { id: 2, toolId: 'file-color-converter', config: { format: 'png', dpi: 300, colorSpace: 'rgb' }, status: 'pending' }
        ];
        renderSteps();
      };
    }

    const clr = document.getElementById('pb-clear-btn');
    if (clr) clr.onclick = () => { state.steps = []; renderSteps(); };

    const runBtn = document.getElementById('pb-run-btn');
    if (runBtn) runBtn.onclick = runPipeline;
  }

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'pipeline-builder',
      name: 'Pipeline Builder',
      icon: '⚡',
      shortDesc: 'Chain tools together',
      description: 'Chain separated tools sequentially in memory (e.g. Resize PDF → Booklet Impose → 300 DPI CMYK Multi-Page TIFF).',
      order: 6,
      accepts: ['pdf', 'images'],
      produces: ['pdf', 'blob'],
      pipelineCapable: false,
      mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        bindEvents();
        if (incomingPayload) setInputPayload(incomingPayload);
        else if (window.StudioShell.sharedPayload) setInputPayload(window.StudioShell.sharedPayload);
        if (!state.steps.length) {
          document.getElementById('pb-preset-booklet-tiff')?.click();
        } else {
          renderSteps();
        }
      },
      unmount() {}
    });
  }
})();
