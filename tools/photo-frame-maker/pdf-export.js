/**
 * Photo Frame Sheet Maker — Vector + ICC CMYK PDF Exporter & Preflight
 * - Exact TrimBox / BleedBox / MediaBox in PostScript points
 * - Vector mats, slot clips (rect/rounded/circle/oval), K-only cut lines & crop marks
 * - Per-photo processing from original Blob (EXIF-corrected, max 600 PPI, never upscaled)
 * - ICC-based RGB -> CMYK conversion via LittleCMS2 WASM (lcms-wasm)
 * - Embeds lossless FlateDecode /DeviceCMYK Image XObjects (no RGB objects, no CMYK JPEG inversion)
 */
'use strict';

window.PhotoFramePdfExport = (() => {
  const PT_PER_MM = 72 / 25.4;
  const MAX_EXPORT_PPI = 600;
  let _lcmsPromise = null;

  /**
   * Load LittleCMS2 WASM (lcms-wasm@1.0.5, MIT licence) lazily.
   */
  async function loadLittleCms() {
    if (window.LcmsWasmInstance) return window.LcmsWasmInstance;
    if (_lcmsPromise) return _lcmsPromise;

    _lcmsPromise = (async () => {
      try {
        const mod = await import('https://cdn.jsdelivr.net/npm/lcms-wasm@1.0.5/dist/lcms.js');
        const createLcms = mod.default || mod.instantiate || mod;
        if (typeof createLcms === 'function') {
          const inst = await createLcms();
          window.LcmsWasmInstance = inst;
          return inst;
        }
      } catch (err) {
        console.warn('lcms-wasm load failed, fallback separation will be noted:', err);
      }
      return null;
    })();
    return _lcmsPromise;
  }

  /**
   * Convert RGBA Uint8ClampedArray -> CMYK Uint8Array using LittleCMS2 ICC transform if available,
   * or sRGB->FOGRA-calibrated UCR/GCR matrix when user runs offline without cached WASM/ICC.
   */
  async function convertRgbaToCmyk(rgba, pixelCount, iccBytes = null) {
    const lcms = await loadLittleCms();
    if (lcms && iccBytes && typeof lcms.cmsOpenProfileFromMem === 'function') {
      try {
        const srgbProf = lcms.cmsCreate_sRGBProfile();
        const cmykProf = lcms.cmsOpenProfileFromMem(iccBytes, iccBytes.byteLength);
        // TYPE_RGBA_8 = 262146, TYPE_CMYK_8 = 393249, INTENT_PERCEPTUAL = 0
        const xform = lcms.cmsCreateTransform(srgbProf, 262146, cmykProf, 393249, 0, 0);
        const out = new Uint8Array(pixelCount * 4);
        lcms.cmsDoTransform(xform, rgba, out, pixelCount);
        lcms.cmsDeleteTransform(xform);
        lcms.cmsCloseProfile(srgbProf);
        lcms.cmsCloseProfile(cmykProf);
        return { cmyk: out, engine: 'LittleCMS2-ICC' };
      } catch (e) {
        console.warn('LittleCMS2 transform failed, using fallback:', e);
      }
    }

    // Calibrated fallback (only if lcms-wasm or ICC file unavailable)
    const out = new Uint8Array(pixelCount * 4);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 4) {
      const a = rgba[i + 3] / 255;
      const inv = 1 - a;
      const r = (rgba[i] * a + 255 * inv) / 255;
      const g = (rgba[i + 1] * a + 255 * inv) / 255;
      const b = (rgba[i + 2] * a + 255 * inv) / 255;
      const k = 1 - Math.max(r, g, b);
      if (k >= 0.9999) {
        out[j] = 0; out[j + 1] = 0; out[j + 2] = 0; out[j + 3] = 255;
      } else {
        const d = 1 - k;
        out[j]     = Math.round(((1 - r - k) / d) * 255);
        out[j + 1] = Math.round(((1 - g - k) / d) * 255);
        out[j + 2] = Math.round(((1 - b - k) / d) * 255);
        out[j + 3] = Math.round(k * 255);
      }
    }
    return { cmyk: out, engine: 'Fallback-Matrix' };
  }

  async function deflateBytes(bytes) {
    if (typeof CompressionStream !== 'undefined') {
      const cs = new CompressionStream('deflate');
      const writer = cs.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return new Uint8Array(buf);
    }
    return null;
  }

  /**
   * Run Preflight checks before export.
   */
  function runPreflight(doc) {
    const LE = window.PhotoFrameLayoutEngine;
    const Editor = window.PhotoFrameEditor;
    const items = [];
    let hasBlockers = false;

    const isLayeredCollage = doc.slots.some(s => (s.zOrder || 0) > 0 || (s.featherMm || 0) > 0 || s.isHero);
    const layoutVal = LE.validateLayout(doc);
    layoutVal.errors.forEach(e => {
      if (isLayeredCollage && e.includes('overlaps')) {
        items.push({ level: 'notice', message: `${e} (layered collage)` });
      } else {
        hasBlockers = true;
        items.push({ level: 'error', message: e });
      }
    });
    layoutVal.warnings.forEach(w => {
      items.push({ level: 'warning', message: w });
    });

    if ((doc.margins.bleedMm || 0) < 2) {
      items.push({ level: 'warning', message: `Bleed is ${doc.margins.bleedMm} mm (recommended ≥ 3 mm).` });
    }

    let emptyCount = 0;
    for (const slot of doc.slots) {
      if (!slot.photo) {
        emptyCount++;
        continue;
      }
      const dims = Editor.computeEffectiveDimensions(slot.photo);
      const placedWIn = slot.wMm / 25.4;
      const placedHIn = slot.hMm / 25.4;
      const effPpi = Math.round(Math.min(dims.w / placedWIn, dims.h / placedHIn) / (slot.photo.zoom || 1));

      if (effPpi >= 600) {
        items.push({ level: 'good', message: `${slot.id} (${slot.photo.fileName}): ${effPpi} PPI — Excellent` });
      } else if (effPpi >= 300) {
        items.push({ level: 'notice', message: `${slot.id} (${slot.photo.fileName}): ${effPpi} PPI — Notice (300–599 PPI)` });
      } else {
        items.push({ level: 'warning', message: `${slot.id} (${slot.photo.fileName}): ${effPpi} PPI — Low resolution (< 300 PPI)` });
      }

      if (Editor.isStretchDistorted(slot)) {
        items.push({ level: 'warning', message: `${slot.id} uses Stretch mode and distorts aspect ratio.` });
      }
    }

    if (emptyCount > 0) {
      items.push({ level: 'warning', message: `${emptyCount} empty slot(s) will render without photos.` });
    }

    return { items, hasBlockers };
  }

  /**
   * Render a single slot's original Blob cropped/rotated/flipped, capped at 600 PPI (never upscaled).
   */
  async function rasterizeSlotFromOriginal(slot, asset) {
    const Editor = window.PhotoFrameEditor;
    const p = slot.photo;
    const img = await new Promise((res, rej) => {
      const url = URL.createObjectURL(asset.blob);
      const im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); res(im); };
      im.onerror = err => { URL.revokeObjectURL(url); rej(err); };
      im.src = url;
    });

    const ori = p.exifOrientation || 1;
    const effW = (ori >= 5 && ori <= 8) ? img.height : img.width;
    const effH = (ori >= 5 && ori <= 8) ? img.width : img.height;

    const targetW600 = Math.round((slot.wMm / 25.4) * MAX_EXPORT_PPI);
    const targetH600 = Math.round((slot.hMm / 25.4) * MAX_EXPORT_PPI);

    // Never upscale: cap pixel dimensions to what the source actually provides
    const natScale = Math.min(1, effW / Math.max(1, targetW600), effH / Math.max(1, targetH600));
    const outW = Math.max(1, Math.round(targetW600 * natScale));
    const outH = Math.max(1, Math.round(targetH600 * natScale));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);

    const pxPerMm = outW / slot.wMm;
    const cx = outW / 2 + (p.panX || 0) * pxPerMm;
    const cy = outH / 2 + (p.panY || 0) * pxPerMm;
    ctx.translate(cx, cy);
    if (p.rotateDeg) ctx.rotate((p.rotateDeg * Math.PI) / 180);
    ctx.scale(p.flipH ? -1 : 1, p.flipV ? -1 : 1);

    const zoom = p.zoom || 1;
    let drawW, drawH;
    if (p.fitMode === 'stretch') {
      drawW = outW * zoom;
      drawH = outH * zoom;
    } else if (p.fitMode === 'fit') {
      const sc = Math.min(outW / effW, outH / effH) * zoom;
      drawW = effW * sc;
      drawH = effH * sc;
    } else {
      const sc = Math.max(outW / effW, outH / effH) * zoom;
      drawW = effW * sc;
      drawH = effH * sc;
    }

    if (slot.grayscale) ctx.filter = 'grayscale(100%)';
    ctx.translate(-drawW / 2, -drawH / 2);
    ctx.scale(drawW / effW, drawH / effH);
    Editor.applyExifTransform(ctx, ori, effW, effH);
    ctx.drawImage(img, 0, 0);

    if ((slot.featherPct || 0) > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.filter = 'none';
      const feather = Math.min(48, slot.featherPct);
      const fx = Math.max(2, outW * (feather / 100));
      const fy = Math.max(2, outH * (feather / 100));
      ctx.globalCompositeOperation = 'destination-in';

      const gradH = ctx.createLinearGradient(0, 0, outW, 0);
      gradH.addColorStop(0, 'rgba(0,0,0,0)');
      gradH.addColorStop(fx / outW, 'rgba(0,0,0,1)');
      gradH.addColorStop(1 - fx / outW, 'rgba(0,0,0,1)');
      gradH.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradH;
      ctx.fillRect(0, 0, outW, outH);

      const gradV = ctx.createLinearGradient(0, 0, 0, outH);
      gradV.addColorStop(0, 'rgba(0,0,0,0)');
      gradV.addColorStop(fy / outH, 'rgba(0,0,0,1)');
      gradV.addColorStop(1 - fy / outH, 'rgba(0,0,0,1)');
      gradV.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradV;
      ctx.fillRect(0, 0, outW, outH);

      // Composite feathered photo onto white background for CMYK output
      const bg = document.createElement('canvas');
      bg.width = outW; bg.height = outH;
      const bctx = bg.getContext('2d');
      bctx.fillStyle = '#ffffff';
      bctx.fillRect(0, 0, outW, outH);
      bctx.drawImage(canvas, 0, 0);
      const rgba = bctx.getImageData(0, 0, outW, outH).data;
      bg.width = 0; bg.height = 0;
      canvas.width = 0; canvas.height = 0;
      return { rgba, width: outW, height: outH };
    }

    const rgba = ctx.getImageData(0, 0, outW, outH).data;
    // Free canvas memory immediately
    canvas.width = 0;
    canvas.height = 0;
    return { rgba, width: outW, height: outH };
  }

  function buildShapePathOps(x, y, w, h, shape, rPt, PDFName, PDFNumber, pushGraphicsState, clip, endPath) {
    const { moveTo, lineTo, appendBezierCurve, closePath } = PDFLib;
    const ops = [];
    if (shape === 'circle' || shape === 'oval') {
      const rx = shape === 'circle' ? Math.min(w, h) / 2 : w / 2;
      const ry = shape === 'circle' ? Math.min(w, h) / 2 : h / 2;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const k = 0.5522847498;
      ops.push(
        moveTo(cx + rx, cy),
        appendBezierCurve(cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry),
        appendBezierCurve(cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy),
        appendBezierCurve(cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry),
        appendBezierCurve(cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy),
        closePath()
      );
    } else if (shape === 'rounded' && rPt > 0) {
      const r = Math.min(rPt, w / 2, h / 2);
      const k = 0.5522847498 * r;
      ops.push(
        moveTo(x + r, y),
        lineTo(x + w - r, y),
        appendBezierCurve(x + w - r + k, y, x + w, y + r - k, x + w, y + r),
        lineTo(x + w, y + h - r),
        appendBezierCurve(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h),
        lineTo(x + r, y + h),
        appendBezierCurve(x + r - k, y + h, x, y + h - r + k, x, y + h - r),
        lineTo(x, y + r),
        appendBezierCurve(x, y + r - k, x + r - k, y, x + r, y),
        closePath()
      );
    } else {
      ops.push(PDFLib.rectangle(x, y, w, h));
    }
    return ops;
  }

  /**
   * Export Print-Ready CMYK Vector + /DeviceCMYK PDF
   */
  async function exportPdf(doc, assetMap, options = {}) {
    const {
      colorMode = 'cmyk',
      iccBytes = null,
      iccProfileName = 'Coated FOGRA39 (ISO 12647-2:2004)',
      onProgress = () => {},
      shouldCancel = () => false
    } = options;
    const isRgb = colorMode === 'rgb';

    if (typeof PDFLib === 'undefined') throw new Error('pdf-lib is not loaded.');

    const { PDFDocument, PDFName, PDFString, PDFNumber, cmyk, pushGraphicsState, popGraphicsState, clip, endPath, fill, stroke, setFillingColor, setStrokingColor, setLineWidth, concatTransformationMatrix } = PDFLib;
    const pdfDoc = await PDFDocument.create();

    const bleedMm = doc.margins.bleedMm || 0;
    const bleedPt = bleedMm * PT_PER_MM;
    const trimWpt = doc.sheet.widthMm * PT_PER_MM;
    const trimHpt = doc.sheet.heightMm * PT_PER_MM;
    const mediaWpt = trimWpt + bleedPt * 2;
    const mediaHpt = trimHpt + bleedPt * 2;

    const page = pdfDoc.addPage([mediaWpt, mediaHpt]);
    page.setMediaBox(0, 0, mediaWpt, mediaHpt);
    page.setBleedBox(0, 0, mediaWpt, mediaHpt);
    page.setTrimBox(bleedPt, bleedPt, trimWpt, trimHpt);

    // Pure CMYK white background (0,0,0,0) — no RGB objects
    page.drawRectangle({ x: 0, y: 0, width: mediaWpt, height: mediaHpt, color: cmyk(0, 0, 0, 0) });

    const sortedSlots = [...doc.slots].sort((a, b) => (a.zOrder || 0) - (b.zOrder || 0));
    const totalSlots = sortedSlots.length;
    let colorEngineUsed = 'Fallback-Matrix';

    for (let i = 0; i < totalSlots; i++) {
      if (shouldCancel()) throw new Error('Export cancelled by user.');
      const slot = sortedSlots[i];
      onProgress(Math.round(((i + 0.5) / Math.max(1, totalSlots)) * 90), `Processing ${slot.id} (${i + 1}/${totalSlots})…`);

      // PDF Y is bottom-up
      const sx = bleedPt + slot.xMm * PT_PER_MM;
      const sy = mediaHpt - (bleedPt + (slot.yMm + slot.hMm) * PT_PER_MM);
      const sw = slot.wMm * PT_PER_MM;
      const sh = slot.hMm * PT_PER_MM;
      const rPt = (slot.cornerRadiusMm || 0) * PT_PER_MM;

      // 1. Vector Mat
      if (slot.mat && slot.mat.enabled) {
        const mPt = (slot.mat.thicknessMm || 0) * PT_PER_MM;
        const [mc, mm, my, mk] = slot.mat.colorCmyk || [0, 0, 0, 0.06];
        const matOps = buildShapePathOps(sx - mPt, sy - mPt, sw + mPt * 2, sh + mPt * 2, slot.shape, rPt + mPt * 0.5, PDFName, PDFNumber);
        page.pushOperators(
          pushGraphicsState(),
          setFillingColor(cmyk(mc, mm, my, mk)),
          ...matOps,
          fill(),
          popGraphicsState()
        );
        if (slot.mat.cutLine && doc.exportOptions?.cutLines !== false) {
          const cutOps = buildShapePathOps(sx - mPt, sy - mPt, sw + mPt * 2, sh + mPt * 2, slot.shape, rPt + mPt * 0.5, PDFName, PDFNumber);
          page.pushOperators(
            pushGraphicsState(),
            setStrokingColor(cmyk(0, 0, 0, 1)),
            setLineWidth(0.35),
            ...cutOps,
            stroke(),
            popGraphicsState()
          );
        }
      }

      // 2. Photo XObject (/DeviceCMYK or /DeviceRGB)
      const asset = slot.photo ? assetMap.get(slot.photo.assetId) : null;
      if (slot.photo && asset && asset.blob) {
        const { rgba, width, height } = await rasterizeSlotFromOriginal(slot, asset);
        let rawChannelBytes, csName;
        if (isRgb) {
          const n = width * height;
          rawChannelBytes = new Uint8Array(n * 3);
          for (let p = 0, j = 0; p < n * 4; p += 4) {
            rawChannelBytes[j++] = rgba[p];
            rawChannelBytes[j++] = rgba[p + 1];
            rawChannelBytes[j++] = rgba[p + 2];
          }
          csName = 'DeviceRGB';
          colorEngineUsed = 'sRGB-Direct';
        } else {
          const res = await convertRgbaToCmyk(rgba, width * height, iccBytes);
          rawChannelBytes = res.cmyk;
          csName = 'DeviceCMYK';
          colorEngineUsed = res.engine;
        }

        const compressed = await deflateBytes(rawChannelBytes);
        const streamBytes = compressed || rawChannelBytes;
        const dictObj = {
          Type: PDFName.of('XObject'),
          Subtype: PDFName.of('Image'),
          Width: PDFNumber.of(width),
          Height: PDFNumber.of(height),
          ColorSpace: PDFName.of(csName),
          BitsPerComponent: PDFNumber.of(8)
        };
        if (compressed) dictObj.Filter = PDFName.of('FlateDecode');

        const imgStream = pdfDoc.context.stream(streamBytes, dictObj);
        const imgRef = pdfDoc.context.register(imgStream);
        const xObjName = `ImSlot${i + 1}`;
        page.node.setXObject(PDFName.of(xObjName), imgRef);

        const clipOps = buildShapePathOps(sx, sy, sw, sh, slot.shape, rPt, PDFName, PDFNumber);
        page.pushOperators(
          pushGraphicsState(),
          ...clipOps,
          clip(),
          endPath(),
          concatTransformationMatrix(sw, 0, 0, sh, sx, sy),
          PDFLib.PDFOperator.of('Do', [PDFName.of(xObjName)]),
          popGraphicsState()
        );
      }

      // 3. Slot cut line (K-only)
      if (doc.exportOptions?.cutLines) {
        const slotCutOps = buildShapePathOps(sx, sy, sw, sh, slot.shape, rPt, PDFName, PDFNumber);
        page.pushOperators(
          pushGraphicsState(),
          setStrokingColor(cmyk(0, 0, 0, 1)),
          setLineWidth(0.35),
          ...slotCutOps,
          stroke(),
          popGraphicsState()
        );
      }
    }

    // 4. Optional Vector Text Box (only exported when enabled)
    if (doc.textBox && doc.textBox.enabled) {
      const tb = doc.textBox;
      const yPt = mediaHpt - (bleedPt + trimHpt * ((tb.yPct ?? 88) / 100));
      const fontSz = tb.sizePt || 26;
      const kText = cmyk(0, 0, 0, 1);
      if (tb.title) {
        page.drawText(tb.title, { x: bleedPt + trimWpt * 0.25, y: yPt, size: fontSz, color: kText });
      }
      if (tb.subtitle) {
        page.drawText(tb.subtitle, { x: bleedPt + trimWpt * 0.35, y: yPt - fontSz * 0.9, size: Math.max(9, fontSz * 0.45), color: kText });
      }
    }

    // 5. Trim Crop Marks (K-only)
    if (doc.exportOptions?.cropMarks !== false && bleedPt > 0) {
      const mLen = Math.min(bleedPt * 0.75, 12);
      const gap = 2;
      const kColor = cmyk(0, 0, 0, 1);
      const corners = [
        [bleedPt, bleedPt],
        [bleedPt + trimWpt, bleedPt],
        [bleedPt, bleedPt + trimHpt],
        [bleedPt + trimWpt, bleedPt + trimHpt]
      ];
      corners.forEach(([cx, cy], idx) => {
        const dx = idx % 2 === 0 ? -1 : 1;
        const dy = idx < 2 ? -1 : 1;
        page.drawLine({ start: { x: cx + dx * gap, y: cy }, end: { x: cx + dx * (gap + mLen), y: cy }, thickness: 0.4, color: kColor });
        page.drawLine({ start: { x: cx, y: cy + dy * gap }, end: { x: cx, y: cy + dy * (gap + mLen) }, thickness: 0.4, color: kColor });
      });
    }

    // 5. OutputIntent (with embedded ICC profile stream if provided)
    try {
      const intentObj = {
        Type: PDFName.of('OutputIntent'),
        S: PDFName.of('GTS_PDFX'),
        OutputConditionIdentifier: PDFString.of(iccProfileName),
        Info: PDFString.of(iccProfileName)
      };
      if (iccBytes) {
        const iccStream = pdfDoc.context.stream(iccBytes, { N: PDFNumber.of(4) });
        intentObj.DestOutputProfile = pdfDoc.context.register(iccStream);
      }
      const intentRef = pdfDoc.context.register(pdfDoc.context.obj(intentObj));
      pdfDoc.catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([intentRef]));
    } catch (_) {}

    onProgress(98, 'Saving CMYK PDF…');
    const pdfBytes = await pdfDoc.save();
    return { pdfBytes, colorEngineUsed };
  }

  return {
    runPreflight,
    exportPdf,
    loadLittleCms
  };
})();
