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

    // Check URL query param ?tool=... or default to Home Dashboard
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('tool');

    if (requested && requested !== 'home' && window.ToolRegistry.get(requested)) {
      this.openTool(requested);
    } else {
      this.showHome();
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
    const quick = document.getElementById('studio-quick-switch');
    if (quick) {
      const tools = window.ToolRegistry.list();
      quick.innerHTML = `<option value="home">&#127968; Home Dashboard</option>` +
        tools.map(t => `<option value="${t.id}">${t.icon || ''} ${t.name}</option>`).join('');
    }
  },

  showHome() {
    if (this.activeToolInstance && typeof this.activeToolInstance.unmount === 'function') {
      try { this.activeToolInstance.unmount(); } catch (e) { console.warn('Unmount error:', e); }
    }
    this.activeToolId = 'home';
    this.activeToolInstance = null;

    const homeBtn = document.getElementById('studio-home-btn');
    if (homeBtn) homeBtn.style.display = 'none';

    const quick = document.getElementById('studio-quick-switch');
    if (quick) quick.value = 'home';

    const sub = document.getElementById('studio-active-tool-label');
    if (sub) sub.textContent = 'Modular Print & Imposition Studio';

    const url = new URL(window.location.href);
    url.searchParams.delete('tool');
    window.history.replaceState({}, '', url.toString());

    const viewport = document.getElementById('studio-viewport');
    if (!viewport) return;

    const tools = window.ToolRegistry.list();
    viewport.innerHTML = `
      <div class="home-dashboard">
        <div class="home-hero">
          <div>
            <div class="home-hero-title">PageMaker <span>by AK</span> Studio</div>
            <div class="home-hero-sub">Select a print, imposition, or conversion workflow below to launch full-screen.</div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <a href="downloads/PageMakerByAK.apk" download="PageMakerByAK.apk" class="btn btn-primary btn-sm" style="text-decoration:none;">
              &#128241; Download Android APK
            </a>
            <span class="imposition-metric-badge">${tools.length} Modular Tools Ready</span>
          </div>
        </div>
        <div class="home-tool-grid">
          ${tools.map(t => `
            <button class="home-tool-card" data-tool="${t.id}">
              <div class="home-tool-top">
                <div class="home-tool-icon">${t.icon || '🛠'}</div>
                <div>
                  <div class="home-tool-name">${t.name}</div>
                  <div class="home-tool-tag">${t.shortDesc || ''}</div>
                </div>
              </div>
              <div class="home-tool-desc">${t.description || ''}</div>
              <div class="home-tool-cta">Open ${t.name} &rarr;</div>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    viewport.querySelectorAll('.home-tool-card').forEach(card => {
      card.onclick = () => this.openTool(card.getAttribute('data-tool'));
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

    const homeBtn = document.getElementById('studio-home-btn');
    if (homeBtn) homeBtn.style.display = 'inline-flex';

    const quick = document.getElementById('studio-quick-switch');
    if (quick) quick.value = toolId;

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
