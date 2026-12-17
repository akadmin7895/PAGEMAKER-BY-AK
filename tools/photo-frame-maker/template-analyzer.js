/**
 * Photo Frame Sheet Maker — Template Analyzer from Reference Image
 * Uses OpenCV.js (lazy-loaded) for perspective/rotation correction and shape detection
 * (rect, rounded, circle, oval), with pure-Canvas fallback if offline.
 * Never guesses physical sheet size: always prompts user for sheet dimensions.
 */
'use strict';

window.PhotoFrameTemplateAnalyzer = (() => {
  let _cvLoadPromise = null;

  function loadOpenCv() {
    if (typeof cv !== 'undefined' && cv.Mat) return Promise.resolve(true);
    if (_cvLoadPromise) return _cvLoadPromise;

    _cvLoadPromise = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'https://docs.opencv.org/4.9.0/opencv.js';
      script.async = true;
      const timer = setTimeout(() => resolve(false), 12000);
      script.onload = () => {
        if (typeof cv !== 'undefined') {
          if (cv.Mat) {
            clearTimeout(timer);
            resolve(true);
          } else {
            cv['onRuntimeInitialized'] = () => {
              clearTimeout(timer);
              resolve(true);
            };
          }
        } else {
          clearTimeout(timer);
          resolve(false);
        }
      };
      script.onerror = () => {
        clearTimeout(timer);
        resolve(false);
      };
      document.head.appendChild(script);
    });
    return _cvLoadPromise;
  }

  function orderQuadPoints(pts) {
    // pts: [{x, y} x 4] -> [tl, tr, br, bl]
    const sumSorted = [...pts].sort((a, b) => (a.x + a.y) - (b.x + b.y));
    const tl = sumSorted[0];
    const br = sumSorted[3];
    const diffSorted = [...pts].sort((a, b) => (a.y - a.x) - (b.y - b.x));
    const tr = diffSorted[0];
    const bl = diffSorted[3];
    return [tl, tr, br, bl];
  }

  async function analyzeReferenceImage(file) {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = url;
    });

    const maxDim = 1000;
    const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * sc));
    const h = Math.max(1, Math.round(img.height * sc));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    const hasCv = await loadOpenCv();
    let correctedCanvas = canvas;
    let detections = [];
    let method = 'fallback';

    if (hasCv && typeof cv !== 'undefined' && cv.Mat) {
      try {
        const res = analyzeWithOpenCV(canvas);
        correctedCanvas = res.correctedCanvas;
        detections = res.detections;
        method = 'opencv';
      } catch (err) {
        console.warn('OpenCV analysis failed, using fallback:', err);
        detections = analyzeFallback(canvas);
      }
    } else {
      detections = analyzeFallback(canvas);
    }

    return {
      fileName: file.name,
      method,
      previewCanvas: correctedCanvas,
      widthPx: correctedCanvas.width,
      heightPx: correctedCanvas.height,
      detections
    };
  }

  function analyzeWithOpenCV(srcCanvas) {
    const src = cv.imread(srcCanvas);
    const gray = new cv.Mat();
    const blurred = new cv.Mat();
    const edges = new cv.Mat();

    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);
    cv.Canny(blurred, edges, 45, 140);

    // 1. Check for outer sheet quad for perspective correction
    const contours = new cv.MatVector();
    const hierarchy = new cv.Mat();
    cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

    let sheetQuad = null;
    const imgArea = src.rows * src.cols;
    let maxQuadArea = 0;

    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i);
      const area = cv.contourArea(cnt);
      if (area > imgArea * 0.35 && area < imgArea * 0.96) {
        const peri = cv.arcLength(cnt, true);
        const approx = new cv.Mat();
        cv.approxPolyDP(cnt, approx, 0.02 * peri, true);
        if (approx.rows === 4 && area > maxQuadArea) {
          maxQuadArea = area;
          sheetQuad = [];
          for (let r = 0; r < 4; r++) {
            sheetQuad.push({ x: approx.data32S[r * 2], y: approx.data32S[r * 2 + 1] });
          }
        }
        approx.delete();
      }
      cnt.delete();
    }
    contours.delete();
    hierarchy.delete();

    let workMat = src;
    let correctedCanvas = srcCanvas;

    if (sheetQuad) {
      const [tl, tr, br, bl] = orderQuadPoints(sheetQuad);
      const wA = Math.hypot(br.x - bl.x, br.y - bl.y);
      const wB = Math.hypot(tr.x - tl.x, tr.y - tl.y);
      const hA = Math.hypot(tr.x - br.x, tr.y - br.y);
      const hB = Math.hypot(tl.x - bl.x, tl.y - bl.y);
      const dstW = Math.max(100, Math.round(Math.max(wA, wB)));
      const dstH = Math.max(100, Math.round(Math.max(hA, hB)));

      const srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y]);
      const dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, dstW, 0, dstW, dstH, 0, dstH]);
      const M = cv.getPerspectiveTransform(srcTri, dstTri);
      const warped = new cv.Mat();
      cv.warpPerspective(src, warped, M, new cv.Size(dstW, dstH));

      correctedCanvas = document.createElement('canvas');
      correctedCanvas.width = dstW;
      correctedCanvas.height = dstH;
      cv.imshow(correctedCanvas, warped);

      srcTri.delete(); dstTri.delete(); M.delete();
      workMat = warped;
    }

    // 2. Detect frame openings inside workMat
    const wGray = new cv.Mat();
    const wBlur = new cv.Mat();
    const thresh = new cv.Mat();
    cv.cvtColor(workMat, wGray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(wGray, wBlur, new cv.Size(5, 5), 0);
    cv.adaptiveThreshold(wBlur, thresh, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, 15, 4);

    const openContours = new cv.MatVector();
    const openHier = new cv.Mat();
    cv.findContours(thresh, openContours, openHier, cv.RETR_TREE, cv.CHAIN_APPROX_SIMPLE);

    const totalArea = workMat.rows * workMat.cols;
    const rawBoxes = [];

    for (let i = 0; i < openContours.size(); i++) {
      const cnt = openContours.get(i);
      const area = cv.contourArea(cnt);
      if (area > totalArea * 0.015 && area < totalArea * 0.75) {
        const rect = cv.boundingRect(cnt);
        const rectArea = rect.width * rect.height;
        const fillRatio = area / Math.max(1, rectArea);
        const peri = cv.arcLength(cnt, true);
        const circularity = (4 * Math.PI * area) / Math.max(1, peri * peri);
        const approx = new cv.Mat();
        cv.approxPolyDP(cnt, approx, 0.03 * peri, true);

        let shape = 'rect';
        let confidence = 0.85;
        if (circularity > 0.78) {
          shape = Math.abs(rect.width - rect.height) / Math.max(rect.width, rect.height) < 0.12 ? 'circle' : 'oval';
          confidence = Math.min(0.96, circularity + 0.1);
        } else if (approx.rows > 4 && approx.rows <= 12 && fillRatio > 0.75) {
          shape = 'rounded';
          confidence = 0.78;
        } else if (approx.rows === 4 && fillRatio > 0.82) {
          shape = 'rect';
          confidence = 0.92;
        } else {
          confidence = 0.52; // Flagged as low-confidence
        }
        approx.delete();

        rawBoxes.push({
          xNorm: rect.x / workMat.cols,
          yNorm: rect.y / workMat.rows,
          wNorm: rect.width / workMat.cols,
          hNorm: rect.height / workMat.rows,
          shape,
          confidence: Number(confidence.toFixed(2)),
          matMm: 5
        });
      }
      cnt.delete();
    }

    openContours.delete(); openHier.delete();
    wGray.delete(); wBlur.delete(); thresh.delete();
    if (workMat !== src) workMat.delete();
    src.delete(); gray.delete(); blurred.delete(); edges.delete();

    // Deduplicate nested / near-identical boxes
    const filtered = deduplicateBoxes(rawBoxes);
    return { correctedCanvas, detections: filtered };
  }

  function analyzeFallback(canvas) {
    // Simple grid-contrast fallback when OpenCV CDN is offline
    const ctx = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    const data = ctx.getImageData(0, 0, w, h).data;

    // Sample luminance variance to suggest a 2x2 or 1x1 starting box for user refinement
    let sum = 0;
    for (let i = 0; i < data.length; i += 16) {
      sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    const mean = sum / (data.length / 16);
    const conf = mean > 20 && mean < 245 ? 0.55 : 0.45;
    return [
      { xNorm: 0.08, yNorm: 0.08, wNorm: 0.40, hNorm: 0.40, shape: 'rect', confidence: conf, matMm: 5 },
      { xNorm: 0.52, yNorm: 0.08, wNorm: 0.40, hNorm: 0.40, shape: 'rect', confidence: conf, matMm: 5 },
      { xNorm: 0.08, yNorm: 0.52, wNorm: 0.40, hNorm: 0.40, shape: 'rect', confidence: conf, matMm: 5 },
      { xNorm: 0.52, yNorm: 0.52, wNorm: 0.40, hNorm: 0.40, shape: 'rect', confidence: conf, matMm: 5 }
    ];
  }

  function deduplicateBoxes(boxes) {
    const sorted = [...boxes].sort((a, b) => (b.wNorm * b.hNorm) - (a.wNorm * a.hNorm));
    const kept = [];
    for (const b of sorted) {
      const dup = kept.some(k => {
        const dx = Math.abs(k.xNorm - b.xNorm);
        const dy = Math.abs(k.yNorm - b.yNorm);
        const dw = Math.abs(k.wNorm - b.wNorm);
        const dh = Math.abs(k.hNorm - b.hNorm);
        return dx < 0.04 && dy < 0.04 && dw < 0.06 && dh < 0.06;
      });
      if (!dup) kept.push(b);
      if (kept.length >= 24) break;
    }
    return kept;
  }

  function convertDetectionsToSlots(detections, sheetWidthMm, sheetHeightMm) {
    const LE = window.PhotoFrameLayoutEngine;
    return detections.map((d, i) => {
      const xMm = d.xNorm * sheetWidthMm;
      const yMm = d.yNorm * sheetHeightMm;
      const wMm = Math.max(10, d.wNorm * sheetWidthMm);
      const hMm = Math.max(10, d.hNorm * sheetHeightMm);
      return LE.makeSlot(`slot_${i + 1}`, xMm, yMm, wMm, hMm, d.matMm ?? 5, d.shape || 'rect', false, null);
    });
  }

  return {
    loadOpenCv,
    analyzeReferenceImage,
    convertDetectionsToSlots
  };
})();
