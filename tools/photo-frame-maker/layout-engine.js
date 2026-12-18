/**
 * Photo Frame Sheet Maker — Pure-Function Layout Engine
 * All geometry is stored in millimetres (floating point).
 * Converts to px or pt only for display and PDF export.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PhotoFrameLayoutEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MM_PER_IN = 25.4;
  const PT_PER_IN = 72;
  const PT_PER_MM = PT_PER_IN / MM_PER_IN; // 2.83464566929...
  const PX_DPI_DEFAULT = 600;

  const SHEET_PRESETS = {
    '13x19': { id: '13x19', name: '13 × 19 in', widthMm: 13 * MM_PER_IN, heightMm: 19 * MM_PER_IN },
    '12x18': { id: '12x18', name: '12 × 18 in', widthMm: 12 * MM_PER_IN, heightMm: 18 * MM_PER_IN },
    'a4':    { id: 'a4',    name: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
    'a5':    { id: 'a5',    name: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 }
  };

  const DEFAULT_MARGINS = {
    bleedMm: 3,
    safeMm: 5,
    outerMm: 8,
    gutterMm: 5,
    matMm: 5
  };

  function mmToPt(mm) {
    return mm * PT_PER_MM;
  }

  function ptToMm(pt) {
    return pt / PT_PER_MM;
  }

  function unitToMm(val, unit, dpi = PX_DPI_DEFAULT) {
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return 0;
    switch (unit) {
      case 'mm': return n;
      case 'cm': return n * 10;
      case 'in': return n * MM_PER_IN;
      case 'px': return (n / dpi) * MM_PER_IN;
      default:   return n;
    }
  }

  function mmToUnit(mm, unit, dpi = PX_DPI_DEFAULT) {
    switch (unit) {
      case 'mm': return mm;
      case 'cm': return mm / 10;
      case 'in': return mm / MM_PER_IN;
      case 'px': return (mm / MM_PER_IN) * dpi;
      default:   return mm;
    }
  }

  function resolveSheetDimensions(sheetSpec) {
    const orientation = sheetSpec.orientation === 'landscape' ? 'landscape' : 'portrait';
    let baseW, baseH;
    if (sheetSpec.presetId && SHEET_PRESETS[sheetSpec.presetId]) {
      baseW = SHEET_PRESETS[sheetSpec.presetId].widthMm;
      baseH = SHEET_PRESETS[sheetSpec.presetId].heightMm;
    } else {
      const unit = sheetSpec.customUnit || 'mm';
      baseW = unitToMm(sheetSpec.customW || 210, unit, PX_DPI_DEFAULT);
      baseH = unitToMm(sheetSpec.customH || 297, unit, PX_DPI_DEFAULT);
    }
    const minSide = Math.min(baseW, baseH);
    const maxSide = Math.max(baseW, baseH);
    return orientation === 'landscape'
      ? { widthMm: maxSide, heightMm: minSide, orientation }
      : { widthMm: minSide, heightMm: maxSide, orientation };
  }

  function getContentBounds(sheet, margins) {
    const inset = Math.max(margins.outerMm || 0, margins.safeMm || 0);
    const xMm = inset;
    const yMm = inset;
    const wMm = sheet.widthMm - inset * 2;
    const hMm = sheet.heightMm - inset * 2;
    return { xMm, yMm, wMm, hMm, insetMm: inset };
  }

  function computeSlotOuterBox(slot) {
    const mat = slot.mat && slot.mat.enabled ? (slot.mat.thicknessMm || 0) : 0;
    return {
      xMm: slot.xMm - mat,
      yMm: slot.yMm - mat,
      wMm: slot.wMm + mat * 2,
      hMm: slot.hMm + mat * 2
    };
  }

  function boxesOverlap(a, b, eps = 0.01) {
    return (
      a.xMm < b.xMm + b.wMm - eps &&
      a.xMm + a.wMm > b.xMm + eps &&
      a.yMm < b.yMm + b.hMm - eps &&
      a.yMm + a.hMm > b.yMm + eps
    );
  }

  function makeSlot(id, xMm, yMm, wMm, hMm, matMm, shape = 'rect', aspectLocked = false, photo = null, extra = {}) {
    return {
      id,
      xMm: Number(xMm.toFixed(4)),
      yMm: Number(yMm.toFixed(4)),
      wMm: Number(wMm.toFixed(4)),
      hMm: Number(hMm.toFixed(4)),
      shape,
      cornerRadiusMm: shape === 'rounded' ? Math.min(6, Math.min(wMm, hMm) * 0.1) : 0,
      aspectLocked,
      locked: false,
      zOrder: extra.zOrder || 0,
      grayscale: !!extra.grayscale,
      featherPct: extra.featherPct || 0, // 0..45 blurry submerged edges
      isHero: !!extra.isHero,
      mat: {
        enabled: matMm > 0,
        thicknessMm: matMm,
        colorCmyk: [0, 0, 0, 0.06],
        cutLine: true
      },
      photo
    };
  }

  function fitSlotInsideCell(cellX, cellY, cellW, cellH, matMm, targetAspect, id, shape = 'rect', photo = null) {
    const maxSlotW = cellW - matMm * 2;
    const maxSlotH = cellH - matMm * 2;
    if (maxSlotW <= 2 || maxSlotH <= 2) return null;

    let slotW = maxSlotW;
    let slotH = maxSlotH;
    let aspectLocked = false;
    if (targetAspect && targetAspect > 0) {
      aspectLocked = true;
      if (maxSlotW / maxSlotH > targetAspect) {
        slotH = maxSlotH;
        slotW = slotH * targetAspect;
      } else {
        slotW = maxSlotW;
        slotH = slotW / targetAspect;
      }
    }
    const slotX = cellX + (cellW - slotW) / 2;
    const slotY = cellY + (cellH - slotH) / 2;
    return makeSlot(id, slotX, slotY, slotW, slotH, matMm, shape, aspectLocked, photo);
  }

  function generateUniformGrid({ sheet, margins, slotCount = 4, targetAspect = null, shape = 'rect', existingPhotos = [] }) {
    const bounds = getContentBounds(sheet, margins);
    const gutter = Math.max(0, margins.gutterMm || 0);
    const matMm = Math.max(0, margins.matMm || 0);

    if (bounds.wMm <= matMm * 2 + 4 || bounds.hMm <= matMm * 2 + 4) {
      return { ok: false, error: 'Sheet usable area is too small for current margins and mat thickness.', slots: [] };
    }

    // Find cols x rows >= slotCount maximizing per-slot area
    let best = null;
    for (let cols = 1; cols <= slotCount; cols++) {
      const rows = Math.ceil(slotCount / cols);
      const cellW = (bounds.wMm - gutter * (cols - 1)) / cols;
      const cellH = (bounds.hMm - gutter * (rows - 1)) / rows;
      if (cellW <= matMm * 2 + 4 || cellH <= matMm * 2 + 4) continue;

      const testSlot = fitSlotInsideCell(0, 0, cellW, cellH, matMm, targetAspect, 'tmp', shape);
      if (!testSlot) continue;
      const area = testSlot.wMm * testSlot.hMm;
      if (!best || area > best.area) {
        best = { cols, rows, cellW, cellH, area };
      }
    }

    if (!best) {
      return {
        ok: false,
        error: `Cannot fit ${slotCount} slots on ${sheet.widthMm.toFixed(1)}×${sheet.heightMm.toFixed(1)} mm with ${gutter} mm gutter and ${matMm} mm mat.`,
        slots: []
      };
    }

    const slots = [];
    for (let i = 0; i < slotCount; i++) {
      const r = Math.floor(i / best.cols);
      const c = i % best.cols;
      const cellX = bounds.xMm + c * (best.cellW + gutter);
      const cellY = bounds.yMm + r * (best.cellH + gutter);
      const slot = fitSlotInsideCell(
        cellX, cellY, best.cellW, best.cellH, matMm, targetAspect,
        `slot_${i + 1}`, shape, existingPhotos[i] || null
      );
      slots.push(slot);
    }

    return { ok: true, style: 'uniform', label: `Uniform Grid (${best.cols}×${best.rows})`, slots };
  }

  function generateHeroSupporting({ sheet, margins, slotCount = 4, targetAspect = null, shape = 'rect', existingPhotos = [] }) {
    if (slotCount < 2) {
      return generateUniformGrid({ sheet, margins, slotCount: 1, targetAspect, shape, existingPhotos });
    }
    const bounds = getContentBounds(sheet, margins);
    const gutter = Math.max(0, margins.gutterMm || 0);
    const matMm = Math.max(0, margins.matMm || 0);
    const isLandscape = sheet.widthMm >= sheet.heightMm;
    const supCount = slotCount - 1;

    const slots = [];
    if (isLandscape) {
      const heroW = (bounds.wMm - gutter) * 0.58;
      const sideW = bounds.wMm - gutter - heroW;
      const hero = fitSlotInsideCell(bounds.xMm, bounds.yMm, heroW, bounds.hMm, matMm, targetAspect, 'slot_1', shape, existingPhotos[0] || null);
      if (!hero) return { ok: false, error: 'Hero slot cannot fit in landscape sheet.', slots: [] };
      slots.push(hero);

      const cellH = (bounds.hMm - gutter * (supCount - 1)) / supCount;
      for (let i = 0; i < supCount; i++) {
        const s = fitSlotInsideCell(bounds.xMm + heroW + gutter, bounds.yMm + i * (cellH + gutter), sideW, cellH, matMm, targetAspect, `slot_${i + 2}`, shape, existingPhotos[i + 1] || null);
        if (!s) return { ok: false, error: `Supporting slot ${i + 2} cannot fit.`, slots: [] };
        slots.push(s);
      }
    } else {
      const heroH = (bounds.hMm - gutter) * 0.58;
      const botH = bounds.hMm - gutter - heroH;
      const hero = fitSlotInsideCell(bounds.xMm, bounds.yMm, bounds.wMm, heroH, matMm, targetAspect, 'slot_1', shape, existingPhotos[0] || null);
      if (!hero) return { ok: false, error: 'Hero slot cannot fit in portrait sheet.', slots: [] };
      slots.push(hero);

      const cellW = (bounds.wMm - gutter * (supCount - 1)) / supCount;
      for (let i = 0; i < supCount; i++) {
        const s = fitSlotInsideCell(bounds.xMm + i * (cellW + gutter), bounds.yMm + heroH + gutter, cellW, botH, matMm, targetAspect, `slot_${i + 2}`, shape, existingPhotos[i + 1] || null);
        if (!s) return { ok: false, error: `Supporting slot ${i + 2} cannot fit.`, slots: [] };
        slots.push(s);
      }
    }

    return { ok: true, style: 'hero', label: 'Hero + Supporting', slots };
  }

  function generateMixedCollage({ sheet, margins, slotCount = 5, targetAspect = null, shape = 'rect', existingPhotos = [] }) {
    if (slotCount <= 2) {
      return generateHeroSupporting({ sheet, margins, slotCount, targetAspect, shape, existingPhotos });
    }
    const bounds = getContentBounds(sheet, margins);
    const gutter = Math.max(0, margins.gutterMm || 0);
    const matMm = Math.max(0, margins.matMm || 0);

    // Split into 2 or 3 balanced rows with varying column counts (e.g. 2 top, 3 bottom)
    const rowCount = slotCount >= 7 ? 3 : 2;
    const perRow = [];
    let rem = slotCount;
    for (let r = 0; r < rowCount; r++) {
      const rowsLeft = rowCount - r;
      const cnt = r === 0 ? Math.max(1, Math.floor(rem / rowsLeft)) : Math.ceil(rem / rowsLeft);
      perRow.push(cnt);
      rem -= cnt;
    }

    const rowH = (bounds.hMm - gutter * (rowCount - 1)) / rowCount;
    const slots = [];
    let idx = 0;
    for (let r = 0; r < rowCount; r++) {
      const cols = perRow[r];
      const cellW = (bounds.wMm - gutter * (cols - 1)) / cols;
      const cellY = bounds.yMm + r * (rowH + gutter);
      for (let c = 0; c < cols; c++) {
        const cellX = bounds.xMm + c * (cellW + gutter);
        const s = fitSlotInsideCell(cellX, cellY, cellW, cellHFromRow(rowH), matMm, targetAspect, `slot_${idx + 1}`, shape, existingPhotos[idx] || null);
        if (!s) return { ok: false, error: 'Mixed collage cannot fit all slots within margins.', slots: [] };
        slots.push(s);
        idx++;
      }
    }
    return { ok: true, style: 'collage', label: `Mixed Collage (${perRow.join('+')})`, slots };
  }

  function cellHFromRow(rowH) { return rowH; }

  /**
   * Creative Template 1 & 2A: B&W Background Grid Mosaic + Centered Color Front Hero
   */
  function generateHeroMosaic({ sheet, margins, bgCols = 3, bgRows = 4, bottomReserveMm = 0, existingPhotos = [], heroIndex = 0 }) {
    const inset = Math.max(margins.outerMm || 0, margins.safeMm || 0);
    const avW = sheet.widthMm - inset * 2;
    const avH = sheet.heightMm - inset * 2 - bottomReserveMm;
    const gutter = Math.max(1, margins.gutterMm || 2);

    const cellW = (avW - gutter * (bgCols - 1)) / bgCols;
    const cellH = (avH - gutter * (bgRows - 1)) / bgRows;
    if (cellW <= 5 || cellH <= 5) {
      return { ok: false, error: 'Sheet too small for mosaic grid.', slots: [] };
    }

    const bgPhotos = existingPhotos.filter((_, idx) => idx !== heroIndex);
    const slots = [];
    let pIdx = 0;
    for (let r = 0; r < bgRows; r++) {
      for (let c = 0; c < bgCols; c++) {
        const photo = bgPhotos.length ? bgPhotos[pIdx % bgPhotos.length] : null;
        slots.push(makeSlot(
          `bg_${r * bgCols + c + 1}`,
          inset + c * (cellW + gutter),
          inset + r * (cellH + gutter),
          cellW,
          cellH,
          0,
          'rect',
          false,
          photo,
          { zOrder: 1, grayscale: true }
        ));
        pIdx++;
      }
    }

    // Centered Front Hero Slot
    const heroW = avW * 0.56;
    const heroH = avH * 0.62;
    const heroX = inset + (avW - heroW) / 2;
    const heroY = inset + (avH - heroH) * 0.55;
    slots.push(makeSlot(
      'hero_front',
      heroX,
      heroY,
      heroW,
      heroH,
      3,
      'rounded',
      false,
      existingPhotos[heroIndex] || null,
      { zOrder: 10, grayscale: false, isHero: true }
    ));

    return { ok: true, style: 'hero_mosaic', label: `Mosaic (${bgCols}×${bgRows}) + Front Hero`, slots };
  }

  /**
   * Creative Template 2B: Radial Fan Mosaic + Front Hero
   */
  function generateRadialMosaicHero({ sheet, margins, existingPhotos = [], heroIndex = 0 }) {
    const inset = Math.max(margins.outerMm || 0, margins.safeMm || 0);
    const avW = sheet.widthMm - inset * 2;
    const avH = sheet.heightMm - inset * 2;
    const bgPhotos = existingPhotos.filter((_, idx) => idx !== heroIndex);
    const slots = [];

    const centerX = inset + avW * 0.72;
    const centerY = inset + avH * 0.52;
    const rings = [
      { radius: Math.min(avW, avH) * 0.34, count: 10, size: Math.min(avW, avH) * 0.13 },
      { radius: Math.min(avW, avH) * 0.50, count: 14, size: Math.min(avW, avH) * 0.14 },
      { radius: Math.min(avW, avH) * 0.66, count: 18, size: Math.min(avW, avH) * 0.15 }
    ];

    let pIdx = 0;
    rings.forEach((ring, rIdx) => {
      for (let i = 0; i < ring.count; i++) {
        const ang = (Math.PI * 0.55) + (i / Math.max(1, ring.count - 1)) * (Math.PI * 0.95);
        const cx = centerX + Math.cos(ang) * ring.radius;
        const cy = centerY + Math.sin(ang) * ring.radius;
        const x = cx - ring.size / 2;
        const y = cy - ring.size / 2;
        if (x + ring.size < inset || x > inset + avW || y + ring.size < inset || y > inset + avH) continue;
        const photo = bgPhotos.length ? bgPhotos[pIdx % bgPhotos.length] : null;
        slots.push(makeSlot(
          `rad_${rIdx}_${i}`,
          Math.max(inset, Math.min(inset + avW - ring.size, x)),
          Math.max(inset, Math.min(inset + avH - ring.size, y)),
          ring.size,
          ring.size,
          1.5,
          'rect',
          true,
          photo,
          { zOrder: 1, grayscale: true }
        ));
        pIdx++;
      }
    });

    const heroW = avW * 0.54;
    const heroH = avH * 0.68;
    slots.push(makeSlot(
      'hero_front',
      inset + avW * 0.20,
      inset + avH * 0.22,
      heroW,
      heroH,
      0,
      'rounded',
      false,
      existingPhotos[heroIndex] || null,
      { zOrder: 10, grayscale: false, isHero: true }
    ));

    return { ok: true, style: 'radial_hero', label: 'Radial Mosaic + Front Hero', slots };
  }

  /**
   * Creative Template 3: Feathered / Blended Edge Collage (photos submerge into each other)
   */
  function generateBlendedCollage({ sheet, margins, existingPhotos = [], heroIndex = 0 }) {
    const inset = Math.max(margins.outerMm || 0, margins.safeMm || 0);
    const avW = sheet.widthMm - inset * 2;
    const avH = sheet.heightMm - inset * 2;
    const others = existingPhotos.filter((_, idx) => idx !== heroIndex);
    const p = i => (others[i] || existingPhotos[i] || null);

    const slots = [
      // Large soft-blended top/right backdrop (B&W)
      makeSlot('blend_backdrop', inset + avW * 0.12, inset, avW * 0.88, avH * 0.58, 0, 'rect', false, p(0), { zOrder: 1, grayscale: true, featherPct: 28 }),
      // Mid-left color photo submerged into backdrop
      makeSlot('blend_left', inset, inset + avH * 0.20, avW * 0.50, avH * 0.44, 0, 'rect', false, p(1), { zOrder: 3, grayscale: false, featherPct: 26 }),
      // Bottom-left hero photo
      makeSlot('hero_front', inset + avW * 0.02, inset + avH * 0.52, avW * 0.56, avH * 0.48, 0, 'rect', false, existingPhotos[heroIndex] || p(2), { zOrder: 6, grayscale: false, featherPct: 24, isHero: true }),
      // Bottom-right detail photo
      makeSlot('blend_detail', inset + avW * 0.48, inset + avH * 0.58, avW * 0.52, avH * 0.42, 0, 'rect', false, p(3), { zOrder: 5, grayscale: false, featherPct: 28 })
    ];

    return { ok: true, style: 'blended_edges', label: 'Blended / Feathered Edges', slots };
  }

  function generateLayoutOptions(params) {
    const options = [];
    const u = generateUniformGrid(params);
    if (u.ok) options.push(u);
    const h = generateHeroSupporting(params);
    if (h.ok) options.push(h);
    const m = generateMixedCollage(params);
    if (m.ok) options.push(m);
    return options;
  }

  function validateLayout(doc) {
    const errors = [];
    const warnings = [];
    const sheet = doc.sheet;
    const margins = doc.margins;
    const bounds = getContentBounds(sheet, margins);

    if (bounds.wMm <= 0 || bounds.hMm <= 0) {
      errors.push('Sheet dimensions are smaller than the outer/safe margins.');
    }

    const outers = doc.slots.map(s => ({ id: s.id, box: computeSlotOuterBox(s), slot: s }));
    for (const item of outers) {
      const b = item.box;
      if (item.slot.wMm <= 1 || item.slot.hMm <= 1) {
        errors.push(`${item.id} has non-positive dimensions.`);
      }
      if (
        b.xMm < bounds.xMm - 0.05 ||
        b.yMm < bounds.yMm - 0.05 ||
        b.xMm + b.wMm > bounds.xMm + bounds.wMm + 0.05 ||
        b.yMm + b.hMm > bounds.yMm + bounds.hMm + 0.05
      ) {
        warnings.push(`${item.id} extends outside the safe area.`);
      }
    }

    for (let i = 0; i < outers.length; i++) {
      for (let j = i + 1; j < outers.length; j++) {
        const a = outers[i].slot;
        const b = outers[j].slot;
        if ((a.zOrder || 0) !== (b.zOrder || 0) || a.isHero || b.isHero || (a.featherPct || 0) > 0 || (b.featherPct || 0) > 0) {
          continue;
        }
        if (boxesOverlap(outers[i].box, outers[j].box)) {
          errors.push(`${outers[i].id} overlaps ${outers[j].id}.`);
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  /**
   * Reflow layout when toggling portrait <-> landscape without distorting photos or locked aspect ratios.
   */
  function reflowOnOrientationChange(doc, newOrientation) {
    const nextSheet = resolveSheetDimensions({ ...doc.sheet, orientation: newOrientation });
    const count = doc.slots.length;
    if (count === 0) {
      return { ok: true, doc: { ...doc, sheet: { ...doc.sheet, ...nextSheet } } };
    }

    // Preserve each slot's photo, mat, shape, and locked aspect ratio
    const bounds = getContentBounds(nextSheet, doc.margins);
    const gutter = Math.max(0, doc.margins.gutterMm || 0);
    const matMm = Math.max(0, doc.margins.matMm || 0);

    let bestGrid = null;
    for (let cols = 1; cols <= count; cols++) {
      const rows = Math.ceil(count / cols);
      const cellW = (bounds.wMm - gutter * (cols - 1)) / cols;
      const cellH = (bounds.hMm - gutter * (rows - 1)) / rows;
      if (cellW <= matMm * 2 + 2 || cellH <= matMm * 2 + 2) continue;
      const area = cellW * cellH;
      if (!bestGrid || area > bestGrid.area) {
        bestGrid = { cols, rows, cellW, cellH, area };
      }
    }

    if (!bestGrid) {
      return { ok: false, error: 'Cannot reflow slots into the new orientation within safe margins.' };
    }

    const newSlots = doc.slots.map((oldSlot, idx) => {
      const r = Math.floor(idx / bestGrid.cols);
      const c = idx % bestGrid.cols;
      const cellX = bounds.xMm + c * (bestGrid.cellW + gutter);
      const cellY = bounds.yMm + r * (bestGrid.cellH + gutter);
      const slotMat = oldSlot.mat?.enabled ? (oldSlot.mat.thicknessMm || 0) : 0;
      const maxW = bestGrid.cellW - slotMat * 2;
      const maxH = bestGrid.cellH - slotMat * 2;
      const targetAspect = oldSlot.aspectLocked ? (oldSlot.wMm / oldSlot.hMm) : null;

      let wMm = maxW;
      let hMm = maxH;
      if (targetAspect && targetAspect > 0) {
        if (maxW / maxH > targetAspect) {
          hMm = maxH;
          wMm = hMm * targetAspect;
        } else {
          wMm = maxW;
          hMm = wMm / targetAspect;
        }
      }
      return {
        ...oldSlot,
        xMm: Number((cellX + (bestGrid.cellW - wMm) / 2).toFixed(4)),
        yMm: Number((cellY + (bestGrid.cellH - hMm) / 2).toFixed(4)),
        wMm: Number(wMm.toFixed(4)),
        hMm: Number(hMm.toFixed(4))
      };
    });

    return {
      ok: true,
      doc: {
        ...doc,
        sheet: { ...doc.sheet, ...nextSheet },
        slots: newSlots
      }
    };
  }

  return {
    MM_PER_IN,
    PT_PER_IN,
    PT_PER_MM,
    PX_DPI_DEFAULT,
    SHEET_PRESETS,
    DEFAULT_MARGINS,
    mmToPt,
    ptToMm,
    unitToMm,
    mmToUnit,
    resolveSheetDimensions,
    getContentBounds,
    computeSlotOuterBox,
    boxesOverlap,
    makeSlot,
    generateUniformGrid,
    generateHeroSupporting,
    generateMixedCollage,
    generateHeroMosaic,
    generateRadialMosaicHero,
    generateBlendedCollage,
    generateLayoutOptions,
    validateLayout,
    reflowOnOrientationChange
  };
});
