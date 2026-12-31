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

    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('tool');
      window.history.replaceState({}, '', url.toString());
    } catch (_) {}

    const viewport = document.getElementById('studio-viewport');
    if (!viewport) return;

    const TOOL_SVGS = {
      'polaroid-maker': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="6" y="6" width="12" height="10" rx="1"/><circle cx="12" cy="11" r="2.2"/></svg>`,
      'deck-maker': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="M4 7v11a2 2 0 0 0 2 2h9"/><path d="M12 9l2 3-2 3-2-3z"/></svg>`,
      'photo-frame-maker': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="6" y="6" width="5" height="6" rx="1"/><rect x="13" y="6" width="5" height="12" rx="1"/><rect x="6" y="14" width="5" height="4" rx="1"/></svg>`,
      'magazine-imposer': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="8" height="16" rx="1"/><rect x="13" y="4" width="8" height="16" rx="1"/><path d="M12 3v18"/></svg>`,
      'quick-converter': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
      'file-color-converter': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="10" r="1.3"/><circle cx="14.5" cy="10" r="1.3"/><circle cx="12" cy="14.5" r="1.3"/></svg>`,
      'booklet-imposer': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2z"/><path d="M22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/></svg>`,
      'magazine-tiff': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
      'pdf-security': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.4"/></svg>`,
      'pipeline-builder': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
    };

    const TOOL_COLORS = {
      'polaroid-maker': '#38bdf8',
      'deck-maker': '#a78bfa',
      'photo-frame-maker': '#34d399',
      'magazine-imposer': '#60a5fa',
      'quick-converter': '#f472b6',
      'file-color-converter': '#2dd4bf',
      'booklet-imposer': '#818cf8',
      'magazine-tiff': '#e879f9',
      'pdf-security': '#fb7185',
      'pipeline-builder': '#fbbf24'
    };

    const tools = window.ToolRegistry.list();
    viewport.innerHTML = `
      <div class="home-dashboard">
        <div class="home-hero">
          <div style="display:flex; align-items:center; gap:14px;">
            <img src="favicon.png" alt="PM" style="width:44px; height:44px; border-radius:12px; box-shadow:0 0 18px rgba(56,189,248,0.35);">
            <div>
              <div class="home-hero-title">PageMaker <span>by AK</span></div>
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <a href="downloads/PageMakerByAK.apk" download="PageMakerByAK.apk" class="apk-bubble-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
              Android APK
            </a>
          </div>
        </div>
        <div class="home-tool-grid">
          ${tools.map(t => {
            const accent = TOOL_COLORS[t.id] || '#38bdf8';
            return `
            <button class="home-tool-card" data-tool="${t.id}" style="--tool-accent:${accent};">
              <div class="home-tool-top">
                <div class="home-tool-icon">${TOOL_SVGS[t.id] || t.icon || '🛠'}</div>
                <div style="min-width:0; flex:1;">
                  <div class="home-tool-name">${t.name}</div>
                </div>
                <span class="home-tool-cta">&rarr;</span>
              </div>
            </button>`;
          }).join('')}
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

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tool', toolId);
      window.history.replaceState({}, '', url.toString());
    } catch (_) {}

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
