/**
 * Photo Frame Sheet Maker — Interactive Editor, Web Worker Preview & EXIF Reader
 * Non-destructive edits; stores all geometry in millimetres.
 */
'use strict';

window.PhotoFrameEditor = (() => {
  const MM_TO_DISPLAY_PX = 3.2; // Base scale before zoom-to-fit

  // Web Worker for background downscaled preview generation
  let _worker = null;
  let _workerReqId = 0;
  const _workerPending = new Map();

  function getPreviewWorker() {
    if (_worker) return _worker;
    const workerCode = `
      self.onmessage = async (e) => {
        const { id, blob, maxDim } = e.data;
        try {
          const bmp = await createImageBitmap(blob);
          const origW = bmp.width;
          const origH = bmp.height;
          const sc = Math.min(1, maxDim / Math.max(origW, origH));
          const w = Math.max(1, Math.round(origW * sc));
          const h = Math.max(1, Math.round(origH * sc));
          const oc = new OffscreenCanvas(w, h);
          const ctx = oc.getContext('2d');
          ctx.drawImage(bmp, 0, 0, w, h);
          bmp.close();
          const outBlob = await oc.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
          self.postMessage({ id, ok: true, blob: outBlob, origW, origH, prevW: w, prevH: h });
        } catch (err) {
          self.postMessage({ id, ok: false, error: err.message });
        }
      };
    `;
    const url = URL.createObjectURL(new Blob([workerCode], { type: 'application/javascript' }));
    _worker = new Worker(url);
    _worker.onmessage = e => {
      const { id, ...rest } = e.data;
      const cb = _workerPending.get(id);
      if (cb) {
        _workerPending.delete(id);
        cb(rest);
      }
    };
    return _worker;
  }

  function createDownscaledPreview(blob, maxDim = 900) {
    if (typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined') {
      return new Promise(resolve => {
        const id = ++_workerReqId;
        _workerPending.set(id, async res => {
          if (res.ok) {
            const url = URL.createObjectURL(res.blob);
            const img = new Image();
            img.onload = () => resolve({ img, url, origW: res.origW, origH: res.origH });
            img.onerror = () => fallbackDecode(blob).then(resolve);
            img.src = url;
          } else {
            fallbackDecode(blob).then(resolve);
          }
        });
        getPreviewWorker().postMessage({ id, blob, maxDim });
      });
    }
    return fallbackDecode(blob);
  }

  function fallbackDecode(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => resolve({ img, url, origW: img.naturalWidth, origH: img.naturalHeight });
      img.onerror = reject;
      img.src = url;
    });
  }

  /**
   * Read JPEG EXIF Orientation tag (1..8). Returns 1 if not found.
   */
  async function readExifOrientation(blob) {
    try {
      const slice = blob.slice(0, 65536);
      const buf = await slice.arrayBuffer();
      const view = new DataView(buf);
      if (view.getUint16(0, false) !== 0xFFD8) return 1;
      let offset = 2;
      while (offset < view.byteLength) {
        const marker = view.getUint16(offset, false);
        offset += 2;
        if (marker === 0xFFE1) {
          if (view.getUint32(offset + 2, false) !== 0x45786966) return 1;
          const tiffStart = offset + 8;
          const le = view.getUint16(tiffStart, false) === 0x4949;
          const firstIfd = view.getUint32(tiffStart + 4, le);
          const entries = view.getUint16(tiffStart + firstIfd, le);
          for (let i = 0; i < entries; i++) {
            const ent = tiffStart + firstIfd + 2 + i * 12;
            if (view.getUint16(ent, le) === 0x0112) {
              return view.getUint16(ent + 8, le) || 1;
            }
          }
          return 1;
        } else if ((marker & 0xFF00) !== 0xFF00) {
          break;
        } else {
          offset += view.getUint16(offset, false);
        }
      }
    } catch (_) {}
    return 1;
  }

  function applyExifTransform(ctx, orientation, w, h) {
    switch (orientation) {
      case 2: ctx.translate(w, 0); ctx.scale(-1, 1); break;
      case 3: ctx.translate(w, h); ctx.rotate(Math.PI); break;
      case 4: ctx.translate(0, h); ctx.scale(1, -1); break;
      case 5: ctx.rotate(0.5 * Math.PI); ctx.scale(1, -1); break;
      case 6: ctx.rotate(0.5 * Math.PI); ctx.translate(0, -h); break;
      case 7: ctx.rotate(0.5 * Math.PI); ctx.translate(w, -h); ctx.scale(-1, 1); break;
      case 8: ctx.rotate(-0.5 * Math.PI); ctx.translate(-w, 0); break;
      default: break;
    }
  }

  function drawPhotoIntoBox(ctx, img, p, sx, sy, sw, sh, pxPerMm, grayscale = false) {
    const effW = (p.exifOrientation >= 5 && p.exifOrientation <= 8) ? img.height : img.width;
    const effH = (p.exifOrientation >= 5 && p.exifOrientation <= 8) ? img.width : img.height;
    ctx.save();
    if (grayscale) ctx.filter = 'grayscale(100%)';
    const cx = sx + sw / 2 + (p.panX || 0) * pxPerMm;
    const cy = sy + sh / 2 + (p.panY || 0) * pxPerMm;
    ctx.translate(cx, cy);
    if (p.rotateDeg) ctx.rotate((p.rotateDeg * Math.PI) / 180);
    ctx.scale(p.flipH ? -1 : 1, p.flipV ? -1 : 1);

    let drawW, drawH;
    const zoom = p.zoom || 1;
    if (p.fitMode === 'stretch') {
      drawW = sw * zoom;
      drawH = sh * zoom;
    } else if (p.fitMode === 'fit') {
      const sc = Math.min(sw / effW, sh / effH) * zoom;
      drawW = effW * sc;
      drawH = effH * sc;
    } else {
      const sc = Math.max(sw / effW, sh / effH) * zoom;
      drawW = effW * sc;
      drawH = effH * sc;
    }

    ctx.translate(-drawW / 2, -drawH / 2);
    ctx.scale(drawW / effW, drawH / effH);
    applyExifTransform(ctx, p.exifOrientation || 1, effW, effH);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  function cmykToCssPreview([c, m, y, k]) {
    const r = Math.round(255 * (1 - c) * (1 - k));
    const g = Math.round(255 * (1 - m) * (1 - k));
    const b = Math.round(255 * (1 - y) * (1 - k));
    return `rgb(${r},${g},${b})`;
  }

  function traceShapePath(ctx, x, y, w, h, shape, rPx = 0) {
    ctx.beginPath();
    if (shape === 'circle') {
      const rad = Math.min(w, h) / 2;
      ctx.arc(x + w / 2, y + h / 2, rad, 0, Math.PI * 2);
    } else if (shape === 'oval') {
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === 'rounded' && rPx > 0) {
      const r = Math.min(rPx, w / 2, h / 2);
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
    } else {
      ctx.rect(x, y, w, h);
    }
  }

  function computeEffectiveDimensions(photo) {
    const ori = photo.exifOrientation || 1;
    const swapped = ori >= 5 && ori <= 8;
    const baseW = swapped ? photo.origH : photo.origW;
    const baseH = swapped ? photo.origW : photo.origH;
    const rot = Math.abs(photo.rotateDeg || 0) % 180;
    if (rot === 90) return { w: baseH, h: baseW };
    return { w: baseW, h: baseH };
  }

  function isStretchDistorted(slot) {
    if (!slot.photo || slot.photo.fitMode !== 'stretch') return false;
    const dims = computeEffectiveDimensions(slot.photo);
    const imgAspect = dims.w / dims.h;
    const slotAspect = slot.wMm / slot.hMm;
    return Math.abs(imgAspect - slotAspect) / slotAspect > 0.03;
  }

  function renderSheet(canvas, doc, assetMap, options = {}) {
    const { selectedSlotId = null, cleanPreview = false, snapLines = [], exportDpi = null } = options;
    const bleed = doc.margins.bleedMm || 0;
    const totalWmm = doc.sheet.widthMm + bleed * 2;
    const totalHmm = doc.sheet.heightMm + bleed * 2;

    let pxPerMm, dpr, dispW, dispH;
    if (exportDpi && exportDpi > 0) {
      pxPerMm = exportDpi / 25.4;
      dpr = 1;
      dispW = Math.round(totalWmm * pxPerMm);
      dispH = Math.round(totalHmm * pxPerMm);
    } else {
      const wrap = canvas.parentElement;
      const maxW = Math.max(300, (wrap?.clientWidth || 720) - 36);
      const maxH = Math.max(300, (wrap?.clientHeight || 560) - 36);
      pxPerMm = Math.min(maxW / totalWmm, maxH / totalHmm);
      dpr = window.devicePixelRatio || 1;
      dispW = Math.round(totalWmm * pxPerMm);
      dispH = Math.round(totalHmm * pxPerMm);
      canvas.style.width = `${dispW}px`;
      canvas.style.height = `${dispH}px`;
    }
    canvas.width = Math.round(dispW * dpr);
    canvas.height = Math.round(dispH * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Bleed / sheet background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dispW, dispH);

    const trimX = bleed * pxPerMm;
    const trimY = bleed * pxPerMm;
    const trimW = doc.sheet.widthMm * pxPerMm;
    const trimH = doc.sheet.heightMm * pxPerMm;

    // Sort slots by zOrder for layered templates (background mosaic -> foreground hero / blended)
    const sortedSlots = [...doc.slots].sort((a, b) => (a.zOrder || 0) - (b.zOrder || 0));

    // Draw Mats & Slots
    for (const slot of sortedSlots) {
      const sx = trimX + slot.xMm * pxPerMm;
      const sy = trimY + slot.yMm * pxPerMm;
      const sw = slot.wMm * pxPerMm;
      const sh = slot.hMm * pxPerMm;
      const rPx = (slot.cornerRadiusMm || 0) * pxPerMm;

      // Mat border
      if (slot.mat && slot.mat.enabled && (!cleanPreview ? doc.guides.mats : true)) {
        const mPx = (slot.mat.thicknessMm || 0) * pxPerMm;
        ctx.save();
        ctx.fillStyle = slot.isHero ? '#ffffff' : cmykToCssPreview(slot.mat.colorCmyk || [0, 0, 0, 0.06]);
        traceShapePath(ctx, sx - mPx, sy - mPx, sw + mPx * 2, sh + mPx * 2, slot.shape, rPx + mPx * 0.5);
        ctx.fill();
        if (slot.mat.cutLine && !slot.isHero) {
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Slot background / photo (with optional grayscale & feathered/blurry submerged edges)
      const asset = slot.photo ? assetMap.get(slot.photo.assetId) : null;
      if (slot.photo && asset && asset.previewImg) {
        const feather = Math.max(0, Math.min(48, slot.featherPct || 0));
        if (feather > 0) {
          // Render photo to offscreen canvas and apply soft 4-edge alpha feathering
          const off = document.createElement('canvas');
          off.width = Math.max(2, Math.round(sw));
          off.height = Math.max(2, Math.round(sh));
          const octx = off.getContext('2d');
          drawPhotoIntoBox(octx, asset.previewImg, slot.photo, 0, 0, off.width, off.height, pxPerMm, slot.grayscale);

          // Apply soft edge alpha mask
          octx.globalCompositeOperation = 'destination-in';
          const fx = Math.max(2, off.width * (feather / 100));
          const fy = Math.max(2, off.height * (feather / 100));

          const gradH = octx.createLinearGradient(0, 0, off.width, 0);
          gradH.addColorStop(0, 'rgba(0,0,0,0)');
          gradH.addColorStop(fx / off.width, 'rgba(0,0,0,1)');
          gradH.addColorStop(1 - fx / off.width, 'rgba(0,0,0,1)');
          gradH.addColorStop(1, 'rgba(0,0,0,0)');
          octx.fillStyle = gradH;
          octx.fillRect(0, 0, off.width, off.height);

          const gradV = octx.createLinearGradient(0, 0, 0, off.height);
          gradV.addColorStop(0, 'rgba(0,0,0,0)');
          gradV.addColorStop(fy / off.height, 'rgba(0,0,0,1)');
          gradV.addColorStop(1 - fy / off.height, 'rgba(0,0,0,1)');
          gradV.addColorStop(1, 'rgba(0,0,0,0)');
          octx.fillStyle = gradV;
          octx.fillRect(0, 0, off.width, off.height);

          ctx.drawImage(off, sx, sy, sw, sh);
        } else {
          ctx.save();
          traceShapePath(ctx, sx, sy, sw, sh, slot.shape, rPx);
          ctx.clip();
          drawPhotoIntoBox(ctx, asset.previewImg, slot.photo, sx, sy, sw, sh, pxPerMm, slot.grayscale);
          ctx.restore();
        }
      } else {
        ctx.save();
        traceShapePath(ctx, sx, sy, sw, sh, slot.shape, rPx);
        ctx.clip();
        ctx.fillStyle = slot.grayscale ? '#cbd5e1' : '#e2e8f0';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = '#64748b';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.isHero ? 'FRONT HERO' : slot.id.replace('slot_', '#'), sx + sw / 2, sy + sh / 2);
        ctx.restore();
      }

      // Slot bounds / selection / warning
      if (!cleanPreview) {
        const isSel = slot.id === selectedSlotId;
        if (doc.guides.slotBounds || isSel) {
          ctx.save();
          ctx.strokeStyle = isSel ? '#38bdf8' : 'rgba(15, 23, 42, 0.35)';
          ctx.lineWidth = isSel ? 2 : 1;
          traceShapePath(ctx, sx, sy, sw, sh, slot.shape, rPx);
          ctx.stroke();
          ctx.restore();
        }

        if (isSel) {
          // Resize handle bottom-right
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(sx + sw - 6, sy + sh - 6, 10, 10);
        }

        if (isStretchDistorted(slot)) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
          ctx.fillRect(sx + 4, sy + 4, 72, 16);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 9px JetBrains Mono, monospace';
          ctx.fillText('DISTORTED', sx + 40, sy + 12);
        }
      }
    }

      // Optional Input Text Box Overlay (only rendered when enabled)
    if (doc.textBox && doc.textBox.enabled) {
      const tb = doc.textBox;
      const yPos = trimY + trimH * ((tb.yPct ?? 88) / 100);
      const fontSz = Math.max(12, Math.round((tb.sizePt || 26) * (pxPerMm / 2.834)));
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = tb.color || '#111827';
      ctx.font = `700 ${fontSz}px ${tb.font || "'Caveat', cursive"}`;
      if (tb.title) {
        ctx.fillText(tb.title, trimX + trimW / 2, yPos);
      }
      if (tb.subtitle) {
        ctx.font = `600 ${Math.max(9, Math.round(fontSz * 0.45))}px 'Inter', sans-serif`;
        ctx.fillText(tb.subtitle, trimX + trimW / 2, yPos + fontSz * 0.85);
      }
      ctx.restore();
    }

    // Guides (Bleed, Trim, Safe Margin) — never exported
    if (!cleanPreview) {
      if (doc.guides.bleed && bleed > 0) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(0.5, 0.5, dispW - 1, dispH - 1);
        ctx.setLineDash([]);
      }
      if (doc.guides.trim) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 1;
        ctx.strokeRect(trimX, trimY, trimW, trimH);
      }
      if (doc.guides.safe) {
        const inset = Math.max(doc.margins.outerMm || 0, doc.margins.safeMm || 0) * pxPerMm;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(trimX + inset, trimY + inset, trimW - inset * 2, trimH - inset * 2);
        ctx.setLineDash([]);
      }
      // Snap lines
      if (snapLines.length) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        for (const ln of snapLines) {
          ctx.beginPath();
          if (ln.axis === 'x') {
            const lx = trimX + ln.mm * pxPerMm;
            ctx.moveTo(lx, 0); ctx.lineTo(lx, dispH);
          } else {
            const ly = trimY + ln.mm * pxPerMm;
            ctx.moveTo(0, ly); ctx.lineTo(dispW, ly);
          }
          ctx.stroke();
        }
      }
    }

    return { pxPerMm, trimX, trimY };
  }

  return {
    MM_TO_DISPLAY_PX,
    createDownscaledPreview,
    readExifOrientation,
    applyExifTransform,
    cmykToCssPreview,
    computeEffectiveDimensions,
    isStretchDistorted,
    renderSheet
  };
})();
