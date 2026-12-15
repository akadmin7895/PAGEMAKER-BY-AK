/**
 * Unified Studio Shell for PageMaker by AK
 * Manages tool navigation, mounting/unmounting, shared memory payload handoff,
 * progress overlay, and export modal.
 */
'use strict';

window.StudioShell = {
  activeToolId: null,
  activeToolInstance: null,
  sharedPayload: null, // Last StudioPayload produced by any tool

  init() {
    this._checkLibraries();
    this.renderNav();

    // Check URL query param ?tool=... or default to first registered tool
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('tool');
    const tools = window.ToolRegistry.list();
    const initial = (requested && window.ToolRegistry.get(requested))
      ? requested
      : (tools[0]?.id || null);

    if (initial) {
      this.openTool(initial);
    }
  },

  _checkLibraries() {
    const badge = document.getElementById('studio-lib-status');
    if (!badge) return;
    const hasPdfLib = typeof PDFLib !== 'undefined';
    const hasPdfJs = typeof pdfjsLib !== 'undefined';
    if (hasPdfLib && hasPdfJs) {
      window.StudioPdfUtils.initPdfJsWorker();
      badge.textContent = '✓ Studio Ready';
      badge.className = 'offline-badge offline-badge-ok';
      badge.title = 'pdf-lib & pdf.js loaded';
    } else {
      badge.textContent = '⚙ Loading engines…';
      setTimeout(() => this._checkLibraries(), 500);
    }
  },

  renderNav() {
    const nav = document.getElementById('studio-tool-nav');
    if (!nav) return;

    const tools = window.ToolRegistry.list();
    nav.innerHTML = '';

    tools.forEach(tool => {
      const btn = document.createElement('button');
      btn.className = 'studio-nav-btn' + (tool.id === this.activeToolId ? ' active' : '');
      btn.id = `studio-nav-${tool.id}`;
      btn.title = tool.description || tool.name;
      btn.onclick = () => this.openTool(tool.id);

      btn.innerHTML = `
        <span class="studio-nav-icon">${tool.icon || '🛠'}</span>
        <span class="studio-nav-text">
          <span class="studio-nav-name">${tool.name}</span>
          <span class="studio-nav-sub">${tool.shortDesc || ''}</span>
        </span>
      `;
      nav.appendChild(btn);
    });
  },

  openTool(toolId, incomingPayload = null) {
    const tool = window.ToolRegistry.get(toolId);
    if (!tool) return;

    if (this.activeToolInstance && typeof this.activeToolInstance.unmount === 'function') {
      try {
        this.activeToolInstance.unmount();
      } catch (e) {
        console.warn('Unmount error:', e);
      }
    }

    this.activeToolId = toolId;
    this.activeToolInstance = tool;

    // Update active nav highlight
    document.querySelectorAll('.studio-nav-btn').forEach(b => {
      b.classList.toggle('active', b.id === `studio-nav-${toolId}`);
    });

    // Update header subtitle & URL without reload
    const sub = document.getElementById('studio-active-tool-label');
    if (sub) sub.textContent = `${tool.icon || ''} ${tool.name}`;

    const url = new URL(window.location.href);
    url.searchParams.set('tool', toolId);
    window.history.replaceState({}, '', url.toString());

    // Mount tool into viewport
    const viewport = document.getElementById('studio-viewport');
    if (viewport) {
      viewport.innerHTML = '';
      const payloadToPass = incomingPayload || null;
      tool.mount(viewport, payloadToPass);
    }
  },

  setSharedPayload(payload) {
    this.sharedPayload = payload;
    const pill = document.getElementById('studio-memory-pill');
    if (pill && payload) {
      pill.style.display = 'inline-flex';
      pill.textContent = `📦 In Memory: ${payload.filename}`;
      pill.title = `Ready to hand off (${payload.kind})`;
    }
  },

  showProgress(text, pct = 0, sub = 'Please wait') {
    const o = document.getElementById('studio-progress-overlay');
    const t = document.getElementById('studio-progress-text');
    const s = document.getElementById('studio-progress-sub');
    const b = document.getElementById('studio-progress-bar');
    if (t) t.textContent = text;
    if (s) s.textContent = sub;
    if (b) b.style.width = `${pct}%`;
    if (o) o.style.display = 'flex';
  },

  updateProgress(pct, text) {
    const t = document.getElementById('studio-progress-text');
    const b = document.getElementById('studio-progress-bar');
    if (text && t) t.textContent = text;
    if (b) b.style.width = `${pct}%`;
  },

  hideProgress() {
    const o = document.getElementById('studio-progress-overlay');
    if (o) o.style.display = 'none';
  },

  showExportModal(payload, details = '') {
    this.setSharedPayload(payload);

    const modal = document.getElementById('studio-export-modal');
    const title = document.getElementById('studio-export-title');
    const sub = document.getElementById('studio-export-sub');
    const content = document.getElementById('studio-export-content');
    if (!modal || !content) return;

    const blob = payload.blob || new Blob([payload.pdfBytes], { type: payload.mimeType });
    const blobUrl = URL.createObjectURL(blob);
    const sizeMB = blob.size >= 1024 * 1024
      ? (blob.size / (1024 * 1024)).toFixed(2) + ' MB'
      : Math.max(1, Math.round(blob.size / 1024)) + ' KB';
    const ext = (payload.filename.split('.').pop() || 'FILE').toUpperCase();

    if (title) title.textContent = `${ext} Ready!`;
    if (sub) sub.textContent = 'Exported and stored in Studio memory for chaining';

    // Compatible downstream tools for quick handoff
    const downstream = window.ToolRegistry.listPipelineTools().filter(t => t.id !== this.activeToolId);
    const handoffButtons = downstream.map(t => `
      <button class="btn btn-secondary btn-sm studio-handoff-btn" data-tool="${t.id}">
        ${t.icon} Send to ${t.name}
      </button>
    `).join('');

    content.innerHTML = `
      <div class="pm-export-file-info">
        <div class="pm-export-filename">${payload.filename}</div>
        <div class="pm-export-meta">
          <span class="pm-export-badge">${ext}</span>
          <span>&bull; ${sizeMB}</span>
          ${details ? `<span>&bull; ${details}</span>` : ''}
        </div>
      </div>

      <div class="pm-export-actions">
        <a href="${blobUrl}" download="${payload.filename}" class="btn btn-primary btn-full">
          &#11015; Download ${payload.filename}
        </a>
        <div style="display:flex; gap:8px; margin-top:6px;">
          <a href="${blobUrl}" target="_blank" rel="noopener" class="btn btn-secondary btn-full" style="text-decoration:none; text-align:center;">
            &#128065; Open in New Tab
          </a>
          <button class="btn btn-ghost" onclick="StudioShell.closeExportModal()">Close</button>
        </div>
      </div>

      ${handoffButtons ? `
        <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border);">
          <div style="font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;">
            Chain Output to Another Tool
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${handoffButtons}
          </div>
        </div>
      ` : ''}
    `;

    content.querySelectorAll('.studio-handoff-btn').forEach(btn => {
      btn.onclick = () => {
        const targetId = btn.getAttribute('data-tool');
        this.closeExportModal();
        this.openTool(targetId, this.sharedPayload);
      };
    });

    modal.style.display = 'flex';
  },

  closeExportModal(e) {
    if (e && e.target && e.target.closest && e.target.closest('.cm-export-modal-box')) return;
    const modal = document.getElementById('studio-export-modal');
    if (modal) modal.style.display = 'none';
  }
};
