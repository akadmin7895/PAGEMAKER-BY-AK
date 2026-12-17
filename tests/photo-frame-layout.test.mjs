import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const LE = require('../tools/photo-frame-maker/layout-engine.js');

function approx(a, b, tol = 0.05) {
  assert.ok(Math.abs(a - b) <= tol, `Expected ${a} ≈ ${b} (diff ${Math.abs(a - b)})`);
}

// 1. Exact PDF trim sizes in points
{
  const s13x19 = LE.resolveSheetDimensions({ presetId: '13x19', orientation: 'portrait' });
  approx(LE.mmToPt(s13x19.widthMm), 936);
  approx(LE.mmToPt(s13x19.heightMm), 1368);

  const s12x18 = LE.resolveSheetDimensions({ presetId: '12x18', orientation: 'portrait' });
  approx(LE.mmToPt(s12x18.widthMm), 864);
  approx(LE.mmToPt(s12x18.heightMm), 1296);

  const a4 = LE.resolveSheetDimensions({ presetId: 'a4', orientation: 'portrait' });
  approx(LE.mmToPt(a4.widthMm), 595.28);
  approx(LE.mmToPt(a4.heightMm), 841.89);

  const a5 = LE.resolveSheetDimensions({ presetId: 'a5', orientation: 'portrait' });
  approx(LE.mmToPt(a5.widthMm), 419.53);
  approx(LE.mmToPt(a5.heightMm), 595.28);

  // Landscape orientation
  const a4L = LE.resolveSheetDimensions({ presetId: 'a4', orientation: 'landscape' });
  approx(LE.mmToPt(a4L.widthMm), 841.89);
  approx(LE.mmToPt(a4L.heightMm), 595.28);

  // Custom px at 600 DPI (e.g. 6000 x 9000 px = 10 x 15 in = 720 x 1080 pt)
  const customPx = LE.resolveSheetDimensions({ customW: 6000, customH: 9000, customUnit: 'px', orientation: 'portrait' });
  approx(LE.mmToPt(customPx.widthMm), 720);
  approx(LE.mmToPt(customPx.heightMm), 1080);

  // Custom cm
  const customCm = LE.resolveSheetDimensions({ customW: 20, customH: 30, customUnit: 'cm', orientation: 'portrait' });
  approx(customCm.widthMm, 200);
  approx(customCm.heightMm, 300);
}

// 2. Balanced layout options: uniform, hero, collage -> no overlaps, inside safe area
{
  const sheet = LE.resolveSheetDimensions({ presetId: '13x19', orientation: 'portrait' });
  const margins = { ...LE.DEFAULT_MARGINS };
  const opts = LE.generateLayoutOptions({ sheet, margins, slotCount: 6, targetAspect: 2 / 3 });
  assert.equal(opts.length, 3, 'Should generate uniform, hero, and collage options');

  for (const opt of opts) {
    assert.equal(opt.slots.length, 6);
    const val = LE.validateLayout({ sheet, margins, slots: opt.slots });
    assert.equal(val.valid, true, `Layout ${opt.style} errors: ${val.errors.join(', ')}`);
    assert.equal(val.warnings.length, 0, `Layout ${opt.style} warnings: ${val.warnings.join(', ')}`);
  }
}

// 3. Reflow on portrait -> landscape preserves photo & locked aspect ratio
{
  const sheet = LE.resolveSheetDimensions({ presetId: '12x18', orientation: 'portrait' });
  const margins = { ...LE.DEFAULT_MARGINS };
  const fakePhotos = [
    { assetId: 'a1', fileName: 'p1.jpg' },
    { assetId: 'a2', fileName: 'p2.jpg' },
    { assetId: 'a3', fileName: 'p3.jpg' },
    { assetId: 'a4', fileName: 'p4.jpg' }
  ];
  const grid = LE.generateUniformGrid({ sheet, margins, slotCount: 4, targetAspect: 0.75, existingPhotos: fakePhotos });
  const doc = { sheet, margins, slots: grid.slots };

  const reflowed = LE.reflowOnOrientationChange(doc, 'landscape');
  assert.equal(reflowed.ok, true);
  assert.equal(reflowed.doc.sheet.orientation, 'landscape');
  assert.equal(reflowed.doc.slots.length, 4);
  reflowed.doc.slots.forEach((s, i) => {
    assert.equal(s.photo.assetId, fakePhotos[i].assetId);
    approx(s.wMm / s.hMm, 0.75, 0.01);
  });
}

// 4. Impossible fit produces clear error message
{
  const a5 = LE.resolveSheetDimensions({ presetId: 'a5', orientation: 'portrait' });
  const impossible = LE.generateUniformGrid({
    sheet: a5,
    margins: { bleedMm: 3, safeMm: 5, outerMm: 8, gutterMm: 5, matMm: 10 },
    slotCount: 40
  });
  assert.equal(impossible.ok, false);
  assert.ok(impossible.error.includes('Cannot fit'), `Unexpected error: ${impossible.error}`);
}

console.log('ALL PHOTO FRAME LAYOUT ENGINE TESTS PASSED');
