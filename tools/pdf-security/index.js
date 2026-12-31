/**
 * PDF Lock & Unlock Module — PageMaker by AK
 * 1. Protect any PDF with User/Owner password & permissions (RC4-128).
 * 2. Unlock a password-protected PDF using its password and save an unlocked copy.
 */
'use strict';

(() => {
  const TEMPLATE = `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="psec-mode-tabs">
          <button class="psec-mode-tab active" data-mode="protect" id="psec-tab-protect">🔐 Protect PDF</button>
          <button class="psec-mode-tab" data-mode="unlock" id="psec-tab-unlock">🔓 Unlock PDF</button>
        </div>

        <div class="card">
          <div class="card-title">1. Select PDF File</div>
          <div class="dropzone" id="psec-dropzone" style="padding:18px 12px;">
            <div style="font-size:28px; margin-bottom:4px;" id="psec-dz-icon">🔐</div>
            <div style="font-size:12px; font-weight:700;" id="psec-dz-title">Drop PDF</div>
          </div>
          <input type="file" id="psec-file-input" accept=".pdf,application/pdf" style="display:none;">
          <div id="psec-file-pill" class="psec-file-pill" style="display:none;">
            <span id="psec-file-name" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
            <span id="psec-file-size" style="color:var(--accent); font-weight:700; flex-shrink:0;"></span>
          </div>
        </div>

        <!-- PROTECT PANEL -->
        <div id="psec-panel-protect">
          <div class="card">
            <div class="card-title">2. Password &amp; Permissions</div>
            <div class="form-group">
              <label class="form-label">Open Password (Required to View)</label>
              <div class="psec-pwd-wrap">
                <input type="password" class="input" id="psec-user-pwd" placeholder="Enter password to lock PDF">
                <button type="button" class="psec-eye-btn" data-target="psec-user-pwd" title="Show/Hide">👁</button>
              </div>
            </div>
            <div class="form-group" style="margin-top:8px;">
              <label class="form-label">Owner Password (Optional)</label>
              <div class="psec-pwd-wrap">
                <input type="password" class="input" id="psec-owner-pwd" placeholder="Optional permissions password">
                <button type="button" class="psec-eye-btn" data-target="psec-owner-pwd" title="Show/Hide">👁</button>
              </div>
            </div>
            <div class="toggles" style="margin-top:10px;">
              <div class="toggle-row">
                <span>Allow Printing</span>
                <label class="toggle"><input type="checkbox" id="psec-allow-print" checked><span class="toggle-slider"></span></label>
              </div>
              <div class="toggle-row">
                <span>Allow Copying Text / Images</span>
                <label class="toggle"><input type="checkbox" id="psec-allow-copy" checked><span class="toggle-slider"></span></label>
              </div>
              <div class="toggle-row">
                <span>Allow Editing / Annotations</span>
                <label class="toggle"><input type="checkbox" id="psec-allow-modify"><span class="toggle-slider"></span></label>
              </div>
            </div>
            <div id="psec-protect-err" class="psec-error"></div>
          </div>

          <button class="btn btn-primary btn-full" id="psec-protect-btn" style="height:44px; font-size:13px;" disabled>
            🔐 Protect &amp; Download PDF
          </button>
        </div>

        <!-- UNLOCK PANEL -->
        <div id="psec-panel-unlock" style="display:none;">
          <div class="card">
            <div class="card-title">2. Unlock with Password</div>
            <div class="form-group">
              <label class="form-label">Current PDF Password</label>
              <div class="psec-pwd-wrap">
                <input type="password" class="input" id="psec-unlock-pwd" placeholder="Enter PDF password">
                <button type="button" class="psec-eye-btn" data-target="psec-unlock-pwd" title="Show/Hide">👁</button>
              </div>
            </div>
            <div class="form-group" style="margin-top:8px;">
              <label class="form-label">Unlocked Copy Quality</label>
              <select class="select" id="psec-unlock-dpi">
                <option value="vector" selected>Original Vector (100% Lossless)</option>
                <option value="600">600 DPI (Ultra High Lossless PNG)</option>
                <option value="300">300 DPI (High Quality Print)</option>
              </select>
            </div>
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:8px; line-height:1.45;">
              Uses the file's valid password to decrypt all pages and save a clean, password-free PDF copy.
            </div>
            <div id="psec-unlock-err" class="psec-error"></div>
          </div>

          <button class="btn btn-primary btn-full" id="psec-unlock-btn" style="height:44px; font-size:13px;" disabled>
            🔓 Unlock &amp; Save Copy
          </button>
        </div>
      </aside>

      <main class="main-content">
        <div class="psec-preview-stage" id="psec-preview-stage">
          <div id="psec-empty-state" style="text-align:center; color:var(--text-muted); max-width:280px;">
            <div style="width:76px; height:76px; margin:0 auto 14px; border-radius:24px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, rgba(251,113,133,0.2), rgba(56,189,248,0.2)); border:1px solid rgba(125,211,252,0.35); box-shadow:0 0 28px rgba(56,189,248,0.22); color:#7dd3fc;">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.4"/></svg>
            </div>
            <div style="font-size:15px; font-weight:700; color:var(--text);">PDF Lock &amp; Unlock</div>
          </div>
          <canvas id="psec-preview-canvas" class="psec-preview-canvas" style="display:none;"></canvas>
        </div>

        <div class="stats-bar">
          <div class="stat"><div class="stat-label">Mode</div><div class="stat-value" id="psec-st-mode">Protect PDF</div></div>
          <div class="stat"><div class="stat-label">Pages</div><div class="stat-value" id="psec-st-pages">—</div></div>
          <div class="stat"><div class="stat-label">Security</div><div class="stat-value" id="psec-st-sec">Ready</div></div>
        </div>
      </main>
    </div>
  `;

  let currentMode = 'protect';
  let loadedFile = null; // { name, bytes }

  function formatSize(bytes) {
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  function showErr(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.style.display = 'block';
    } else {
      el.style.display = 'none';
      el.textContent = '';
    }
  }

  async function renderFirstPagePreview(pdfBytes, password = undefined) {
    if (typeof pdfjsLib === 'undefined') return null;
    window.StudioPdfUtils.initPdfJsWorker();
    const loadingTask = pdfjsLib.getDocument({ data: pdfBytes.slice(), password });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    const vp = page.getViewport({ scale: 1.35 });
    const canvas = document.getElementById('psec-preview-canvas');
    const empty = document.getElementById('psec-empty-state');
    if (canvas) {
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      canvas.style.display = 'block';
    }
    if (empty) empty.style.display = 'none';
    return pdf.numPages;
  }

  async function loadPdfFile(name, bytes) {
    loadedFile = { name, bytes };
    showErr('psec-protect-err', '');
    showErr('psec-unlock-err', '');

    const pill = document.getElementById('psec-file-pill');
    const nameEl = document.getElementById('psec-file-name');
    const sizeEl = document.getElementById('psec-file-size');
    if (pill) pill.style.display = 'flex';
    if (nameEl) nameEl.textContent = name;
    if (sizeEl) sizeEl.textContent = formatSize(bytes.byteLength);

    document.getElementById('psec-protect-btn').disabled = false;
    document.getElementById('psec-unlock-btn').disabled = false;

    const canvas = document.getElementById('psec-preview-canvas');
    const empty = document.getElementById('psec-empty-state');
    if (canvas) canvas.style.display = 'none';
    if (empty) empty.style.display = 'block';

    try {
      const pages = await renderFirstPagePreview(bytes);
      document.getElementById('psec-st-pages').textContent = pages ? String(pages) : '—';
      document.getElementById('psec-st-sec').textContent = 'Unencrypted';
    } catch (err) {
      const isPwdErr = err && (err.name === 'PasswordException' || /password/i.test(err.message || ''));
      if (isPwdErr) {
        document.getElementById('psec-st-pages').textContent = 'Locked';
        document.getElementById('psec-st-sec').textContent = 'Password Protected';
        // Auto-switch to Unlock mode when a locked PDF is dropped
        setMode('unlock');
      } else {
        document.getElementById('psec-st-pages').textContent = '—';
        document.getElementById('psec-st-sec').textContent = 'Ready';
      }
    }
  }

  function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('.psec-mode-tab').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode);
    });
    document.getElementById('psec-panel-protect').style.display = mode === 'protect' ? 'block' : 'none';
    document.getElementById('psec-panel-unlock').style.display = mode === 'unlock' ? 'block' : 'none';
    document.getElementById('psec-dz-icon').textContent = mode === 'protect' ? '🔐' : '🔓';
    document.getElementById('psec-st-mode').textContent = mode === 'protect' ? 'Protect PDF' : 'Unlock PDF';
  }

  function bindEvents() {
    document.querySelectorAll('.psec-mode-tab').forEach(btn => {
      btn.onclick = () => setMode(btn.getAttribute('data-mode'));
    });

    document.querySelectorAll('.psec-eye-btn').forEach(btn => {
      btn.onclick = () => {
        const inp = document.getElementById(btn.getAttribute('data-target'));
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
      };
    });

    const dz = document.getElementById('psec-dropzone');
    const fi = document.getElementById('psec-file-input');
    dz.onclick = () => fi.click();
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('dragover'); };
    dz.ondragleave = () => dz.classList.remove('dragover');
    dz.ondrop = async (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      const f = [...(e.dataTransfer.files || [])].find(x => /\.pdf$/i.test(x.name) || x.type === 'application/pdf');
      if (f) await loadPdfFile(f.name, new Uint8Array(await f.arrayBuffer()));
    };
    fi.onchange = async (e) => {
      const f = e.target.files?.[0];
      if (f) await loadPdfFile(f.name, new Uint8Array(await f.arrayBuffer()));
      e.target.value = '';
    };

    // PROTECT PDF
    document.getElementById('psec-protect-btn').onclick = async () => {
      showErr('psec-protect-err', '');
      if (!loadedFile) return;
      const userPassword = document.getElementById('psec-user-pwd').value;
      const ownerPassword = document.getElementById('psec-owner-pwd').value;
      if (!userPassword && !ownerPassword) {
        showErr('psec-protect-err', 'Please enter a password to protect the PDF.');
        return;
      }

      const allowPrint = document.getElementById('psec-allow-print').checked;
      const allowCopy = document.getElementById('psec-allow-copy').checked;
      const allowModify = document.getElementById('psec-allow-modify').checked;

      window.StudioShell.showProgress('Encrypting PDF (RC4-128)…', 25, loadedFile.name);
      try {
        await new Promise(r => setTimeout(r, 20));
        const encBytes = await window.StudioPdfCrypto.encryptPdfBytes(loadedFile.bytes, {
          userPassword,
          ownerPassword,
          allowPrint,
          allowCopy,
          allowModify
        });
        window.StudioShell.hideProgress();
        const base = loadedFile.name.replace(/\.pdf$/i, '');
        const payload = window.StudioContracts.createPayload({
          kind: 'pdf',
          filename: `${base}_protected.pdf`,
          mimeType: 'application/pdf',
          pdfBytes: encBytes
        });
        document.getElementById('psec-st-sec').textContent = 'Encrypted (RC4-128)';
        window.StudioShell.showExportModal(payload, 'Password Protected • RC4-128');
      } catch (err) {
        window.StudioShell.hideProgress();
        showErr('psec-protect-err', err.message || 'Failed to encrypt PDF.');
      }
    };

    // UNLOCK PDF (Create Unlocked Copy using password)
    document.getElementById('psec-unlock-btn').onclick = async () => {
      showErr('psec-unlock-err', '');
      if (!loadedFile) return;
      const password = document.getElementById('psec-unlock-pwd').value;
      if (!password) {
        showErr('psec-unlock-err', 'Please enter the PDF password.');
        return;
      }
      if (typeof pdfjsLib === 'undefined' || typeof PDFLib === 'undefined') {
        showErr('psec-unlock-err', 'PDF engines are still loading. Please wait a moment and try again.');
        return;
      }

      const modeChoice = document.getElementById('psec-unlock-dpi').value || 'vector';
      window.StudioShell.showProgress('Verifying password & unlocking PDF…', 10, loadedFile.name);

      try {
        let unlockedBytes = null;
        let detailLabel = '';

        // 1. Try 100% Lossless Vector Decryption first when "vector" is selected
        if (modeChoice === 'vector' && window.StudioPdfCrypto && window.StudioPdfCrypto.decryptPdfBytes) {
          const decRes = window.StudioPdfCrypto.decryptPdfBytes(loadedFile.bytes, password);
          if (decRes && !decRes.unsupported && decRes.pdfBytes) {
            unlockedBytes = decRes.pdfBytes;
            let pages = '—';
            try {
              const p = await renderFirstPagePreview(unlockedBytes);
              if (p) pages = p;
            } catch (_) {}
            document.getElementById('psec-st-pages').textContent = String(pages);
            detailLabel = `Lossless Vector Copy • ${pages} page(s)`;
          }
        }

        // 2. High-Res Lossless PNG Fallback (for AES-128 / AES-256 or explicit DPI choice)
        if (!unlockedBytes) {
          const dpi = modeChoice === '300' ? 300 : 600;
          window.StudioPdfUtils.initPdfJsWorker();
          const loadingTask = pdfjsLib.getDocument({ data: loadedFile.bytes.slice(), password });
          const srcPdf = await loadingTask.promise;
          const total = srcPdf.numPages;

          document.getElementById('psec-st-pages').textContent = String(total);
          document.getElementById('psec-st-sec').textContent = 'Decrypted';

          const outDoc = await PDFLib.PDFDocument.create();
          const scale = dpi / 72;

          for (let p = 1; p <= total; p++) {
            const pct = 15 + Math.round((p / total) * 78);
            window.StudioShell.updateProgress(pct, `Unlocking page ${p} of ${total} (${dpi} DPI Lossless)…`);
            const page = await srcPdf.getPage(p);
            const origVp = page.getViewport({ scale: 1 });
            const renderVp = page.getViewport({ scale });

            const cv = document.createElement('canvas');
            cv.width = Math.round(renderVp.width);
            cv.height = Math.round(renderVp.height);
            await page.render({ canvasContext: cv.getContext('2d'), viewport: renderVp }).promise;

            if (p === 1) {
              const prev = document.getElementById('psec-preview-canvas');
              const empty = document.getElementById('psec-empty-state');
              if (prev) {
                prev.width = cv.width;
                prev.height = cv.height;
                prev.getContext('2d').drawImage(cv, 0, 0);
                prev.style.display = 'block';
              }
              if (empty) empty.style.display = 'none';
            }

            const pngBlob = await new Promise(res => cv.toBlob(res, 'image/png'));
            const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
            cv.width = 0; cv.height = 0;

            const embedded = await outDoc.embedPng(pngBytes);
            const outPage = outDoc.addPage([origVp.width, origVp.height]);
            outPage.drawImage(embedded, { x: 0, y: 0, width: origVp.width, height: origVp.height });
          }

          window.StudioShell.updateProgress(96, 'Saving unlocked PDF copy…');
          unlockedBytes = await outDoc.save();
          detailLabel = `Unlocked Copy • ${total} page(s) • ${dpi} DPI Lossless PNG`;
        }

        window.StudioShell.hideProgress();
        const base = loadedFile.name.replace(/\.pdf$/i, '');
        const payload = window.StudioContracts.createPayload({
          kind: 'pdf',
          filename: `${base}_unlocked.pdf`,
          mimeType: 'application/pdf',
          pdfBytes: unlockedBytes
        });
        document.getElementById('psec-st-sec').textContent = 'Unlocked Copy Ready';
        window.StudioShell.showExportModal(payload, detailLabel);
      } catch (err) {
        window.StudioShell.hideProgress();
        const msg = (err && (err.name === 'PasswordException' || /password/i.test(err.message || '')))
          ? 'Incorrect password. Please check the password and try again.'
          : ('Unlock failed: ' + (err.message || String(err)));
        showErr('psec-unlock-err', msg);
      }
    };
  }

  if (window.ToolRegistry) {
    window.ToolRegistry.register({
      id: 'pdf-security',
      name: 'PDF Lock & Unlock',
      icon: '🔐',
      shortDesc: 'Password protect & unlock',
      description: 'Protect any PDF with a password (RC4-128), or create an unlocked password-free copy using its password.',
      order: 5.5,
      accepts: ['pdf'],
      produces: ['pdf'],
      mount(container, incomingPayload) {
        container.innerHTML = TEMPLATE;
        loadedFile = null;
        bindEvents();
        if (incomingPayload && incomingPayload.pdfBytes) {
          loadPdfFile(incomingPayload.filename || 'document.pdf', new Uint8Array(incomingPayload.pdfBytes));
        }
      },
      unmount() {
        loadedFile = null;
      }
    });
  }
})();
