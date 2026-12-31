/**
 * Pure-JS PDF Standard Security Handler (Revision 3, RC4-128, PDF 1.4+)
 * Encrypts PDF documents with User & Owner passwords and permission flags
 * with zero external dependencies.
 */
'use strict';

window.StudioPdfCrypto = (() => {
  const PDF_PADDING = new Uint8Array([
    0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41,
    0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08,
    0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80,
    0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A
  ]);

  /* ── RFC 1321 MD5 ─────────────────────────────────────────── */
  const MD5_S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  const MD5_K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
  }

  function md5(input) {
    const src = input instanceof Uint8Array ? input : new Uint8Array(input);
    const len = src.length;
    const bitLen = len * 8;
    const paddedLen = Math.ceil((len + 9) / 64) * 64;
    const msg = new Uint8Array(paddedLen);
    msg.set(src);
    msg[len] = 0x80;
    const dv = new DataView(msg.buffer);
    dv.setUint32(paddedLen - 8, bitLen >>> 0, true);
    dv.setUint32(paddedLen - 4, Math.floor(bitLen / 4294967296) >>> 0, true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;

    for (let offset = 0; offset < paddedLen; offset += 64) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) {
          F = (B & C) | ((~B) & D);
          g = i;
        } else if (i < 32) {
          F = (D & B) | ((~D) & C);
          g = (5 * i + 1) % 16;
        } else if (i < 48) {
          F = B ^ C ^ D;
          g = (3 * i + 5) % 16;
        } else {
          F = C ^ (B | (~D));
          g = (7 * i) % 16;
        }
        const M = dv.getUint32(offset + g * 4, true);
        const sum = (A + F + MD5_K[i] + M) >>> 0;
        const rot = ((sum << MD5_S[i]) | (sum >>> (32 - MD5_S[i]))) >>> 0;
        A = D;
        D = C;
        C = B;
        B = (B + rot) >>> 0;
      }
      a0 = (a0 + A) >>> 0;
      b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0;
      d0 = (d0 + D) >>> 0;
    }

    const out = new Uint8Array(16);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, a0, true);
    outView.setUint32(4, b0, true);
    outView.setUint32(8, c0, true);
    outView.setUint32(12, d0, true);
    return out;
  }

  /* ── RC4 ──────────────────────────────────────────────────── */
  function rc4(key, data) {
    const S = new Uint8Array(256);
    for (let i = 0; i < 256; i++) S[i] = i;
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + S[i] + key[i % key.length]) & 0xff;
      const t = S[i]; S[i] = S[j]; S[j] = t;
    }
    const out = new Uint8Array(data.length);
    let i = 0;
    j = 0;
    for (let k = 0; k < data.length; k++) {
      i = (i + 1) & 0xff;
      j = (j + S[i]) & 0xff;
      const t = S[i]; S[i] = S[j]; S[j] = t;
      out[k] = data[k] ^ S[(S[i] + S[j]) & 0xff];
    }
    return out;
  }

  function padPassword(pwd) {
    const raw = new TextEncoder().encode(pwd || '');
    const out = new Uint8Array(32);
    const copyLen = Math.min(raw.length, 32);
    out.set(raw.subarray(0, copyLen), 0);
    if (copyLen < 32) {
      out.set(PDF_PADDING.subarray(0, 32 - copyLen), copyLen);
    }
    return out;
  }

  function toHex(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) {
      s += bytes[i].toString(16).padStart(2, '0');
    }
    return s;
  }

  function fromHex(hex) {
    const clean = hex.replace(/\s+/g, '');
    const len = Math.ceil(clean.length / 2);
    const out = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      const pair = clean.substr(i * 2, 2).padEnd(2, '0');
      out[i] = parseInt(pair, 16) & 0xff;
    }
    return out;
  }

  function computeOwnerEntry(ownerPwd, userPwd) {
    const paddedOwner = padPassword(ownerPwd || userPwd);
    let hash = md5(paddedOwner);
    for (let i = 0; i < 50; i++) {
      hash = md5(hash);
    }
    let res = rc4(hash.subarray(0, 16), padPassword(userPwd));
    for (let i = 1; i <= 19; i++) {
      const k = new Uint8Array(16);
      for (let b = 0; b < 16; b++) k[b] = hash[b] ^ i;
      res = rc4(k, res);
    }
    return res;
  }

  function computeFileKey(userPwd, oBytes, pInt32, idBytes) {
    const paddedUser = padPassword(userPwd);
    const pBuf = new Uint8Array(4);
    new DataView(pBuf.buffer).setInt32(0, pInt32, true);

    const buf = new Uint8Array(32 + 32 + 4 + idBytes.length);
    buf.set(paddedUser, 0);
    buf.set(oBytes, 32);
    buf.set(pBuf, 64);
    buf.set(idBytes, 68);

    let hash = md5(buf);
    for (let i = 0; i < 50; i++) {
      hash = md5(hash.subarray(0, 16));
    }
    return hash.subarray(0, 16);
  }

  function computeUserEntry(fileKey, idBytes) {
    const buf = new Uint8Array(32 + idBytes.length);
    buf.set(PDF_PADDING, 0);
    buf.set(idBytes, 32);
    let res = rc4(fileKey, md5(buf));
    for (let i = 1; i <= 19; i++) {
      const k = new Uint8Array(16);
      for (let b = 0; b < 16; b++) k[b] = fileKey[b] ^ i;
      res = rc4(k, res);
    }
    const out = new Uint8Array(32);
    out.set(res, 0);
    return out;
  }

  function computeObjectKey(fileKey, objNum, genNum) {
    const input = new Uint8Array(fileKey.length + 5);
    input.set(fileKey, 0);
    input[fileKey.length] = objNum & 0xff;
    input[fileKey.length + 1] = (objNum >> 8) & 0xff;
    input[fileKey.length + 2] = (objNum >> 16) & 0xff;
    input[fileKey.length + 3] = genNum & 0xff;
    input[fileKey.length + 4] = (genNum >> 8) & 0xff;
    return md5(input); // 16 bytes for 128-bit key
  }

  /* ── Binary PDF Object & String Encryptor ─────────────────── */
  function indexOfBytes(haystack, needle, start = 0) {
    outer: for (let i = start; i <= haystack.length - needle.length; i++) {
      for (let j = 0; j < needle.length; j++) {
        if (haystack[i + j] !== needle[j]) continue outer;
      }
      return i;
    }
    return -1;
  }

  function unescapePdfLiteral(bytes) {
    const out = [];
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b !== 0x5c) { // '\'
        out.push(b);
        continue;
      }
      i++;
      if (i >= bytes.length) break;
      const n = bytes[i];
      if (n === 0x6e) out.push(0x0a); // \n
      else if (n === 0x72) out.push(0x0d); // \r
      else if (n === 0x74) out.push(0x09); // \t
      else if (n === 0x62) out.push(0x08); // \b
      else if (n === 0x66) out.push(0x0c); // \f
      else if (n === 0x0d) { if (bytes[i + 1] === 0x0a) i++; }
      else if (n === 0x0a) { /* line continuation */ }
      else if (n >= 0x30 && n <= 0x37) {
        let oct = n - 0x30;
        if (i + 1 < bytes.length && bytes[i + 1] >= 0x30 && bytes[i + 1] <= 0x37) {
          oct = (oct << 3) | (bytes[++i] - 0x30);
          if (i + 1 < bytes.length && bytes[i + 1] >= 0x30 && bytes[i + 1] <= 0x37) {
            oct = (oct << 3) | (bytes[++i] - 0x30);
          }
        }
        out.push(oct & 0xff);
      } else {
        out.push(n);
      }
    }
    return new Uint8Array(out);
  }

  function encryptPdfDictAndStrings(bodyBytes, objKey) {
    const enc = new TextEncoder();
    const out = [];
    let i = 0;
    while (i < bodyBytes.length) {
      const b = bodyBytes[i];
      // Skip comments
      if (b === 0x25) { // '%'
        while (i < bodyBytes.length && bodyBytes[i] !== 0x0a && bodyBytes[i] !== 0x0d) {
          out.push(bodyBytes[i++]);
        }
        continue;
      }
      // Dict delimiters << or >>
      if (b === 0x3c && bodyBytes[i + 1] === 0x3c) {
        out.push(0x3c, 0x3c);
        i += 2;
        continue;
      }
      if (b === 0x3e && bodyBytes[i + 1] === 0x3e) {
        out.push(0x3e, 0x3e);
        i += 2;
        continue;
      }
      // Hex string <...>
      if (b === 0x3c) {
        let end = i + 1;
        while (end < bodyBytes.length && bodyBytes[end] !== 0x3e) end++;
        const hexStr = new TextDecoder('latin1').decode(bodyBytes.subarray(i + 1, end));
        const raw = fromHex(hexStr);
        const cipher = rc4(objKey, raw);
        const hexOut = enc.encode(`<${toHex(cipher)}>`);
        for (let k = 0; k < hexOut.length; k++) out.push(hexOut[k]);
        i = end + 1;
        continue;
      }
      // Literal string (...)
      if (b === 0x28) {
        let depth = 1;
        let end = i + 1;
        while (end < bodyBytes.length && depth > 0) {
          if (bodyBytes[end] === 0x5c) {
            end += 2;
            continue;
          }
          if (bodyBytes[end] === 0x28) depth++;
          else if (bodyBytes[end] === 0x29) depth--;
          if (depth > 0) end++;
        }
        const raw = unescapePdfLiteral(bodyBytes.subarray(i + 1, end));
        const cipher = rc4(objKey, raw);
        const hexOut = enc.encode(`<${toHex(cipher)}>`);
        for (let k = 0; k < hexOut.length; k++) out.push(hexOut[k]);
        i = end + 1;
        continue;
      }
      out.push(b);
      i++;
    }
    return new Uint8Array(out);
  }

  function encryptObjectBody(bodyBytes, objKey) {
    const STREAM_TOKEN = new TextEncoder().encode('stream');
    const ENDSTREAM_TOKEN = new TextEncoder().encode('endstream');
    const sIdx = indexOfBytes(bodyBytes, STREAM_TOKEN, 0);
    if (sIdx === -1) {
      return encryptPdfDictAndStrings(bodyBytes, objKey);
    }
    // Verify 'stream' is followed by \r\n or \n
    let dataStart = sIdx + 6;
    if (bodyBytes[dataStart] === 0x0d && bodyBytes[dataStart + 1] === 0x0a) dataStart += 2;
    else if (bodyBytes[dataStart] === 0x0a || bodyBytes[dataStart] === 0x0d) dataStart += 1;
    else return encryptPdfDictAndStrings(bodyBytes, objKey);

    const eIdx = indexOfBytes(bodyBytes, ENDSTREAM_TOKEN, dataStart);
    if (eIdx === -1) return encryptPdfDictAndStrings(bodyBytes, objKey);

    let dataEnd = eIdx;
    if (dataEnd >= 2 && bodyBytes[dataEnd - 2] === 0x0d && bodyBytes[dataEnd - 1] === 0x0a) dataEnd -= 2;
    else if (dataEnd >= 1 && (bodyBytes[dataEnd - 1] === 0x0a || bodyBytes[dataEnd - 1] === 0x0d)) dataEnd -= 1;

    const dictPart = encryptPdfDictAndStrings(bodyBytes.subarray(0, sIdx), objKey);
    const streamRaw = bodyBytes.subarray(dataStart, dataEnd);
    const streamEnc = rc4(objKey, streamRaw);
    const prefix = new TextEncoder().encode('stream\n');
    const suffix = new TextEncoder().encode('\nendstream');

    const combined = new Uint8Array(dictPart.length + prefix.length + streamEnc.length + suffix.length);
    let pos = 0;
    combined.set(dictPart, pos); pos += dictPart.length;
    combined.set(prefix, pos); pos += prefix.length;
    combined.set(streamEnc, pos); pos += streamEnc.length;
    combined.set(suffix, pos);
    return combined;
  }

  /**
   * Encrypt an unencrypted PDF byte array using Standard Security Handler (Rev 3, RC4-128).
   */
  async function encryptPdfBytes(pdfBytes, options = {}) {
    if (typeof PDFLib === 'undefined') {
      throw new Error('pdf-lib is not loaded yet.');
    }
    const {
      userPassword = '',
      ownerPassword = '',
      allowPrint = true,
      allowCopy = true,
      allowModify = false
    } = options;

    if (!userPassword && !ownerPassword) {
      throw new Error('Please enter at least a User Password or Owner Password.');
    }

    // Normalize via pdf-lib without Object Streams so we get clean classic indirect objects
    const srcDoc = await PDFLib.PDFDocument.load(pdfBytes);
    const cleanBytes = await srcDoc.save({ useObjectStreams: false });
    const latin = new TextDecoder('latin1').decode(cleanBytes);

    // Extract /Root and /Info refs from original trailer
    const trailerIdx = latin.lastIndexOf('trailer');
    if (trailerIdx === -1) throw new Error('Could not locate PDF trailer.');
    const trailerSlice = latin.slice(trailerIdx);
    const rootMatch = trailerSlice.match(/\/Root\s+(\d+\s+\d+\s+R)/);
    const infoMatch = trailerSlice.match(/\/Info\s+(\d+\s+\d+\s+R)/);
    if (!rootMatch) throw new Error('Could not locate PDF /Root reference.');

    // Parse all indirect objects: "<num> <gen> obj ... endobj"
    const objRegex = /(\d+)\s+(\d+)\s+obj\b/g;
    const objects = [];
    let match;
    const endObjBytes = new TextEncoder().encode('endobj');
    const STREAM_BYTES = new TextEncoder().encode('stream');
    const ENDSTREAM_BYTES = new TextEncoder().encode('endstream');
    while ((match = objRegex.exec(latin)) !== null) {
      const objNum = parseInt(match[1], 10);
      const genNum = parseInt(match[2], 10);
      const bodyStart = match.index + match[0].length;
      if (match.index > trailerIdx) break;
      let searchFrom = bodyStart;
      let bodyEnd = indexOfBytes(cleanBytes, endObjBytes, searchFrom);
      const streamCheck = indexOfBytes(cleanBytes, STREAM_BYTES, bodyStart);
      if (streamCheck !== -1 && (bodyEnd === -1 || streamCheck < bodyEnd)) {
        const esIdx = indexOfBytes(cleanBytes, ENDSTREAM_BYTES, streamCheck + 6);
        if (esIdx !== -1) {
          bodyEnd = indexOfBytes(cleanBytes, endObjBytes, esIdx + 9);
        }
      }
      if (bodyEnd === -1) continue;
      objects.push({
        objNum,
        genNum,
        body: cleanBytes.subarray(bodyStart, bodyEnd)
      });
      objRegex.lastIndex = bodyEnd + 6;
    }

    // Compute permissions P (signed 32-bit int per PDF spec Table 22)
    // Base bits: -3904 (0xFFFFF0C0: bits 7-8=0, 12-32=1, 1-2=0)
    let pVal = -3904;
    if (allowPrint) pVal |= 0x04 | 0x800; // Print + High-res print
    if (allowModify) pVal |= 0x08 | 0x20 | 0x100 | 0x400; // Modify, annotations, form, assemble
    if (allowCopy) pVal |= 0x10 | 0x200; // Copy + accessibility
    pVal = pVal | 0;

    // Random 16-byte document ID
    const idBytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(idBytes);
    } else {
      for (let i = 0; i < 16; i++) idBytes[i] = Math.floor(Math.random() * 256);
    }

    const effOwner = ownerPassword || (userPassword + '_owner');
    const oBytes = computeOwnerEntry(effOwner, userPassword);
    const fileKey = computeFileKey(userPassword, oBytes, pVal, idBytes);
    const uBytes = computeUserEntry(fileKey, idBytes);

    // Rebuild PDF with encrypted objects + /Encrypt dictionary
    const enc = new TextEncoder();
    const chunks = [];
    let offset = 0;
    const pushBytes = (arr) => {
      chunks.push(arr);
      offset += arr.length;
    };

    pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const xrefEntries = new Map();
    let maxObjNum = 0;

    for (const obj of objects) {
      if (obj.objNum > maxObjNum) maxObjNum = obj.objNum;
      xrefEntries.set(obj.objNum, { offset, gen: obj.genNum });
      const objKey = computeObjectKey(fileKey, obj.objNum, obj.genNum);
      const encBody = encryptObjectBody(obj.body, objKey);
      pushBytes(enc.encode(`${obj.objNum} ${obj.genNum} obj`));
      pushBytes(encBody);
      pushBytes(enc.encode('\nendobj\n'));
    }

    const encObjNum = maxObjNum + 1;
    xrefEntries.set(encObjNum, { offset, gen: 0 });
    const encDictStr = `${encObjNum} 0 obj\n<<\n/Filter /Standard\n/V 2\n/R 3\n/Length 128\n/P ${pVal}\n/O <${toHex(oBytes)}>\n/U <${toHex(uBytes)}>\n>>\nendobj\n`;
    pushBytes(enc.encode(encDictStr));

    const xrefOffset = offset;
    const size = encObjNum + 1;
    let xrefStr = `xref\n0 ${size}\n0000000000 65535 f \n`;
    for (let n = 1; n < size; n++) {
      const entry = xrefEntries.get(n);
      if (entry) {
        xrefStr += `${String(entry.offset).padStart(10, '0')} ${String(entry.gen).padStart(5, '0')} n \n`;
      } else {
        xrefStr += `0000000000 65535 f \n`;
      }
    }
    const idHex = toHex(idBytes);
    xrefStr += `trailer\n<<\n/Size ${size}\n/Root ${rootMatch[1]}\n${infoMatch ? `/Info ${infoMatch[1]}\n` : ''}/Encrypt ${encObjNum} 0 R\n/ID [<${idHex}> <${idHex}>]\n>>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    pushBytes(enc.encode(xrefStr));

    const total = new Uint8Array(offset);
    let pos = 0;
    for (const c of chunks) {
      total.set(c, pos);
      pos += c.length;
    }
    return total;
  }

  function extractPdfStringBytes(dictStr, keyName) {
    const hexRe = new RegExp(`\\/${keyName}\\s*<([0-9A-Fa-f\\s]+)>`);
    const hm = dictStr.match(hexRe);
    if (hm) return fromHex(hm[1]);
    const litRe = new RegExp(`\\/${keyName}\\s*\\(([^)]*)\\)`);
    const lm = dictStr.match(litRe);
    if (lm) {
      const raw = new TextEncoder().encode(lm[1]);
      return unescapePdfLiteral(raw);
    }
    return null;
  }

  function bytesEqual(a, b, len) {
    if (!a || !b || a.length < len || b.length < len) return false;
    for (let i = 0; i < len; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  /**
   * Attempt 100% lossless vector decryption of an RC4-40/128 (V=1/2, R=2/3) PDF.
   * Returns { pdfBytes, method: 'lossless-vector' } or { unsupported: true } or throws on wrong password.
   */
  function decryptPdfBytes(pdfBytes, password) {
    const latin = new TextDecoder('latin1').decode(pdfBytes);
    const trailerIdx = latin.lastIndexOf('trailer');
    if (trailerIdx === -1) return { unsupported: true };

    const trailerSlice = latin.slice(trailerIdx);
    const encRefMatch = trailerSlice.match(/\/Encrypt\s+(\d+)\s+(\d+)\s+R/);
    if (!encRefMatch) return { unsupported: true };

    const encObjNum = parseInt(encRefMatch[1], 10);
    const rootMatch = trailerSlice.match(/\/Root\s+(\d+\s+\d+\s+R)/);
    const infoMatch = trailerSlice.match(/\/Info\s+(\d+\s+\d+\s+R)/);
    const idMatch = trailerSlice.match(/\/ID\s*\[\s*<([0-9A-Fa-f]+)>/);
    if (!rootMatch || !idMatch) return { unsupported: true };
    const idBytes = fromHex(idMatch[1]);

    // Locate /Encrypt object body
    const encHdrRe = new RegExp(`\\b${encObjNum}\\s+0\\s+obj\\b`);
    const encHdr = encHdrRe.exec(latin);
    if (!encHdr) return { unsupported: true };
    const encEnd = latin.indexOf('endobj', encHdr.index);
    const encBody = latin.slice(encHdr.index, encEnd);

    const vMatch = encBody.match(/\/V\s+(\d+)/);
    const rMatch = encBody.match(/\/R\s+(\d+)/);
    const lenMatch = encBody.match(/\/Length\s+(\d+)/);
    const pMatch = encBody.match(/\/P\s+(-?\d+)/);
    const v = vMatch ? parseInt(vMatch[1], 10) : 1;
    const rev = rMatch ? parseInt(rMatch[1], 10) : 2;
    const keyBits = lenMatch ? parseInt(lenMatch[1], 10) : (v === 1 ? 40 : 128);
    const keyLen = Math.max(5, Math.min(16, Math.floor(keyBits / 8)));
    if ((v !== 1 && v !== 2) || (rev !== 2 && rev !== 3) || !pMatch) {
      return { unsupported: true };
    }
    const pVal = parseInt(pMatch[1], 10);
    const oBytes = extractPdfStringBytes(encBody, 'O');
    const uBytes = extractPdfStringBytes(encBody, 'U');
    if (!oBytes || !uBytes) return { unsupported: true };

    const checkUserKey = (pwdBytesOrStr, isRawBytes = false) => {
      const padded = isRawBytes ? pwdBytesOrStr : padPassword(pwdBytesOrStr);
      const pBuf = new Uint8Array(4);
      new DataView(pBuf.buffer).setInt32(0, pVal, true);
      const buf = new Uint8Array(32 + 32 + 4 + idBytes.length);
      buf.set(padded.subarray(0, 32), 0);
      buf.set(oBytes.subarray(0, 32), 32);
      buf.set(pBuf, 64);
      buf.set(idBytes, 68);
      let h = md5(buf);
      if (rev === 3) {
        for (let i = 0; i < 50; i++) h = md5(h.subarray(0, keyLen));
      }
      const fk = h.subarray(0, keyLen);
      if (rev === 2) {
        const expectedU = rc4(fk, PDF_PADDING);
        return bytesEqual(expectedU, uBytes, 32) ? fk : null;
      } else {
        const uBuf = new Uint8Array(32 + idBytes.length);
        uBuf.set(PDF_PADDING, 0);
        uBuf.set(idBytes, 32);
        let res = rc4(fk, md5(uBuf));
        for (let i = 1; i <= 19; i++) {
          const k = new Uint8Array(keyLen);
          for (let b = 0; b < keyLen; b++) k[b] = fk[b] ^ i;
          res = rc4(k, res);
        }
        return bytesEqual(res, uBytes, 16) ? fk : null;
      }
    };

    let fileKey = checkUserKey(password, false);
    if (!fileKey) {
      // Try as Owner Password
      let oh = md5(padPassword(password));
      if (rev === 3) {
        for (let i = 0; i < 50; i++) oh = md5(oh.subarray(0, keyLen));
      }
      let recoveredUser = oBytes.subarray(0, 32);
      if (rev === 2) {
        recoveredUser = rc4(oh.subarray(0, keyLen), recoveredUser);
      } else {
        for (let i = 19; i >= 0; i--) {
          const k = new Uint8Array(keyLen);
          for (let b = 0; b < keyLen; b++) k[b] = oh[b] ^ i;
          recoveredUser = rc4(k, recoveredUser);
        }
      }
      fileKey = checkUserKey(recoveredUser, true);
    }

    if (!fileKey) {
      throw new Error('Incorrect password. Please check the password and try again.');
    }

    // Parse all objects and decrypt them (excluding encObjNum)
    const objRegex = /(\d+)\s+(\d+)\s+obj\b/g;
    const objects = [];
    let match;
    const endObjBytes = new TextEncoder().encode('endobj');
    const STREAM_BYTES = new TextEncoder().encode('stream');
    const ENDSTREAM_BYTES = new TextEncoder().encode('endstream');
    while ((match = objRegex.exec(latin)) !== null) {
      if (match.index > trailerIdx) break;
      const objNum = parseInt(match[1], 10);
      const genNum = parseInt(match[2], 10);
      const bodyStart = match.index + match[0].length;
      let bodyEnd = indexOfBytes(pdfBytes, endObjBytes, bodyStart);
      const streamCheck = indexOfBytes(pdfBytes, STREAM_BYTES, bodyStart);
      if (streamCheck !== -1 && (bodyEnd === -1 || streamCheck < bodyEnd)) {
        const esIdx = indexOfBytes(pdfBytes, ENDSTREAM_BYTES, streamCheck + 6);
        if (esIdx !== -1) bodyEnd = indexOfBytes(pdfBytes, endObjBytes, esIdx + 9);
      }
      if (bodyEnd === -1) continue;
      objRegex.lastIndex = bodyEnd + 6;
      if (objNum === encObjNum) continue;
      objects.push({ objNum, genNum, body: pdfBytes.subarray(bodyStart, bodyEnd) });
    }

    const enc = new TextEncoder();
    const chunks = [];
    let offset = 0;
    const pushBytes = (arr) => { chunks.push(arr); offset += arr.length; };
    pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const xrefEntries = new Map();
    let maxObjNum = 0;
    for (const obj of objects) {
      if (obj.objNum > maxObjNum) maxObjNum = obj.objNum;
      xrefEntries.set(obj.objNum, { offset, gen: obj.genNum });
      const objKey = computeObjectKey(fileKey, obj.objNum, obj.genNum).subarray(0, Math.min(16, keyLen + 5));
      const decBody = encryptObjectBody(obj.body, objKey);
      pushBytes(enc.encode(`${obj.objNum} ${obj.genNum} obj`));
      pushBytes(decBody);
      pushBytes(enc.encode('\nendobj\n'));
    }

    const xrefOffset = offset;
    const size = maxObjNum + 1;
    let xrefStr = `xref\n0 ${size}\n0000000000 65535 f \n`;
    for (let n = 1; n < size; n++) {
      const entry = xrefEntries.get(n);
      xrefStr += entry
        ? `${String(entry.offset).padStart(10, '0')} ${String(entry.gen).padStart(5, '0')} n \n`
        : `0000000000 65535 f \n`;
    }
    const idHex = toHex(idBytes);
    xrefStr += `trailer\n<<\n/Size ${size}\n/Root ${rootMatch[1]}\n${infoMatch ? `/Info ${infoMatch[1]}\n` : ''}/ID [<${idHex}> <${idHex}>]\n>>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    pushBytes(enc.encode(xrefStr));

    const total = new Uint8Array(offset);
    let pos = 0;
    for (const c of chunks) { total.set(c, pos); pos += c.length; }
    return { pdfBytes: total, method: 'lossless-vector' };
  }

  return {
    md5,
    rc4,
    toHex,
    encryptPdfBytes,
    decryptPdfBytes
  };
})();
