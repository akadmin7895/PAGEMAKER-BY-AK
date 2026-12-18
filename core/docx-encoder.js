/**
 * Pure-JS PDF-to-DOCX (Editable Text) Converter
 * Extracts structured text lines & paragraphs via pdf.js and packages
 * a valid Office Open XML (.docx) file using StudioZipEncoder.
 */
'use strict';

window.StudioDocxEncoder = (() => {
  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }

  /**
   * Group pdf.js text items on one page into ordered lines and paragraphs.
   */
  function extractPageParagraphs(textContent) {
    const items = (textContent.items || []).filter(it => it.str && it.str.length > 0);
    if (!items.length) return [];

    // Sort top-to-bottom (PDF Y is bottom-up), then left-to-right
    const positioned = items.map(it => {
      const tx = it.transform[4];
      const ty = it.transform[5];
      const fontSize = Math.max(8, Math.round(Math.hypot(it.transform[0], it.transform[1]) || it.height || 11));
      const fontName = (it.fontName || '').toLowerCase();
      return {
        str: it.str,
        x: tx,
        y: ty,
        fontSize,
        bold: fontName.includes('bold') || fontName.includes('black') || fontName.includes('heavy'),
        italic: fontName.includes('italic') || fontName.includes('oblique')
      };
    }).sort((a, b) => (Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x));

    // Cluster into lines
    const lines = [];
    let curLine = null;
    for (const item of positioned) {
      if (!curLine || Math.abs(curLine.y - item.y) > Math.max(3, item.fontSize * 0.45)) {
        curLine = { y: item.y, fontSize: item.fontSize, runs: [item] };
        lines.push(curLine);
      } else {
        curLine.runs.push(item);
      }
    }

    // Group lines into paragraphs based on vertical gap
    const paragraphs = [];
    let curPara = null;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      line.runs.sort((a, b) => a.x - b.x);
      const prevLine = i > 0 ? lines[i - 1] : null;
      const gap = prevLine ? (prevLine.y - line.y) : 0;
      const isNewPara = !curPara || gap > line.fontSize * 1.65;

      if (isNewPara) {
        curPara = { fontSize: line.fontSize, runs: [] };
        paragraphs.push(curPara);
      } else if (curPara.runs.length) {
        curPara.runs.push({ str: ' ', bold: false, italic: false, fontSize: line.fontSize });
      }

      for (let r = 0; r < line.runs.length; r++) {
        const run = line.runs[r];
        if (r > 0 && (run.x - (line.runs[r - 1].x + line.runs[r - 1].str.length * (run.fontSize * 0.4))) > run.fontSize * 0.35) {
          curPara.runs.push({ str: ' ', bold: run.bold, italic: run.italic, fontSize: run.fontSize });
        }
        curPara.runs.push(run);
      }
    }
    return paragraphs;
  }

  function buildParagraphXml(para) {
    const runsXml = para.runs.map(r => {
      const szHalfPt = Math.max(16, Math.min(96, Math.round((r.fontSize || 11) * 2)));
      const rPr = `<w:rPr>${r.bold ? '<w:b/>' : ''}${r.italic ? '<w:i/>' : ''}<w:sz w:val="${szHalfPt}"/><w:szCs w:val="${szHalfPt}"/></w:rPr>`;
      return `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(r.str)}</w:t></w:r>`;
    }).join('');
    return `<w:p><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr>${runsXml}</w:p>`;
  }

  async function pdfToDocxBlob(pdfBytes, onProgress) {
    if (typeof pdfjsLib === 'undefined') {
      throw new Error('PDF.js is required to extract text from PDF.');
    }
    if (window.StudioPdfUtils) window.StudioPdfUtils.initPdfJsWorker();

    const pdf = await pdfjsLib.getDocument({ data: pdfBytes.slice() }).promise;
    const total = pdf.numPages;
    const bodyParts = [];

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      const paras = extractPageParagraphs(tc);

      if (paras.length === 0) {
        bodyParts.push(buildParagraphXml({
          runs: [{ str: `[Page ${i}: No selectable text found — scanned/image PDF]`, italic: true, fontSize: 10 }]
        }));
      } else {
        paras.forEach(p => bodyParts.push(buildParagraphXml(p)));
      }

      if (i < total) {
        bodyParts.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
      }
      if (onProgress) onProgress(i, total);
    }

    return buildDocxFromBodyXml(bodyParts.join('\n'));
  }

  async function buildDocxFromBodyXml(bodyXml) {
    const enc = new TextEncoder();
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    return window.StudioZipEncoder.createZipBlob([
      { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
      { name: '_rels/.rels', data: enc.encode(rels) },
      { name: 'word/document.xml', data: enc.encode(documentXml) }
    ]);
  }

  return {
    extractPageParagraphs,
    buildParagraphXml,
    buildDocxFromBodyXml,
    pdfToDocxBlob
  };
})();
