// Fastest Top-10 Word Frequency Sprint in Node
// Single byte pass over the input Buffer, zero per-occurrence allocation:
//  - words of 1-3 letters: base-27 code indexes a direct count array
//  - words of 4-11 letters: base-27 code (exact in a double, < 27^11 < 2^53)
//    is the key of an open-addressing hash table over typed arrays
//  - words over 11 letters: separate open-addressing table keyed by a rolling
//    hash of the tail bytes, always verified by exact byte comparison
// Top-10 selection compares counts first and breaks ties with a numeric
// lexicographic key (code left-aligned in 11 base-27 digits), so word strings
// are only materialised for the final answer (and long-word candidates).
const fs = require('node:fs');

const inDir = '/input';
const name = fs.readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;

// direct counts for len<=3 (codes < 27^3)
const direct = new Int32Array(19683);
const dTouched = [];

// hash table for len 4..11
let size = 262144;
let mask = size - 1;
let keys = new Float64Array(size);
let cnts = new Int32Array(size);
let touched = [];

// hash table for len>11
let lSize = 8192;
let lMask = lSize - 1;
let lHash = new Int32Array(lSize);
let lStart = new Int32Array(lSize);
let lLen = new Int32Array(lSize);
let lCnt = new Int32Array(lSize);
let lTouched = [];

function growMain() {
  const oK = keys, oC = cnts, oT = touched;
  size *= 2; mask = size - 1;
  keys = new Float64Array(size); cnts = new Int32Array(size); touched = [];
  for (let i = 0; i < oT.length; i++) {
    const code = oK[oT[i]];
    let s = (Math.imul((code | 0) ^ ((code / 4294967296) | 0), 2654435761) >>> 0) & mask;
    while (keys[s] !== 0) s = (s + 1) & mask;
    keys[s] = code; cnts[s] = oC[oT[i]]; touched.push(s);
  }
}

function insertLong(h, start, len) {
  let s = (h >>> 0) & lMask;
  for (;;) {
    if (lCnt[s] === 0) {
      lHash[s] = h; lStart[s] = start; lLen[s] = len; lCnt[s] = 1; lTouched.push(s);
      if (lTouched.length * 5 > lSize * 3) {
        const oH = lHash, oS = lStart, oL = lLen, oC = lCnt, oT = lTouched;
        lSize *= 2; lMask = lSize - 1;
        lHash = new Int32Array(lSize); lStart = new Int32Array(lSize);
        lLen = new Int32Array(lSize); lCnt = new Int32Array(lSize); lTouched = [];
        for (let i = 0; i < oT.length; i++) {
          const os = oT[i];
          let ns = (oH[os] >>> 0) & lMask;
          while (lCnt[ns] !== 0) ns = (ns + 1) & lMask;
          lHash[ns] = oH[os]; lStart[ns] = oS[os]; lLen[ns] = oL[os]; lCnt[ns] = oC[os];
          lTouched.push(ns);
        }
      }
      return;
    }
    if (lHash[s] === h && lLen[s] === len) {
      const os = lStart[s];
      let eq = true;
      // compare from the end: long-word families share long prefixes
      for (let j = len - 1; j >= 0; j--) {
        if (buf[os + j] !== buf[start + j]) { eq = false; break; }
      }
      if (eq) { lCnt[s]++; return; }
    }
    s = (s + 1) & lMask;
  }
}

let i = 0;
while (i < n) {
  while (i < n) {
    const c = buf[i];
    if (c >= 97 && c <= 122) break;
    i++;
  }
  if (i >= n) break;
  const start = i;
  let code = 0;
  let len = 0;
  while (i < n && len < 11) {
    const c = buf[i];
    if (c < 97 || c > 122) break;
    code = code * 27 + (c - 96);
    len++;
    i++;
  }
  if (i < n && buf[i] >= 97 && buf[i] <= 122) {
    // long word: rolling hash over the remaining bytes
    let h = Math.imul((code | 0) ^ ((code / 4294967296) | 0), 2654435761);
    while (i < n) {
      const c = buf[i];
      if (c < 97 || c > 122) break;
      h = Math.imul(h ^ c, 16777619);
      i++;
    }
    insertLong(h ^ (i - start), start, i - start);
  } else if (len <= 3) {
    if (direct[code] === 0) dTouched.push(code);
    direct[code]++;
  } else {
    let s = (Math.imul((code | 0) ^ ((code / 4294967296) | 0), 2654435761) >>> 0) & mask;
    for (;;) {
      const k = keys[s];
      if (k === code) { cnts[s]++; break; }
      if (k === 0) {
        keys[s] = code; cnts[s] = 1; touched.push(s);
        if (touched.length * 10 > size * 7) growMain();
        break;
      }
      s = (s + 1) & mask;
    }
  }
}

// ---- top-10 selection ----
const POW27 = [1, 27, 729, 19683, 531441, 14348907, 387420489, 10460353203,
  282429536481, 7629397484987, 205891132094649];
function lexkey(code) {
  let len = 1;
  if (code >= 205891132094649) len = 11;
  else if (code >= 7629397484987) len = 10;
  else if (code >= 282429536481) len = 9;
  else if (code >= 10460353203) len = 8;
  else if (code >= 387420489) len = 7;
  else if (code >= 14348907) len = 6;
  else if (code >= 531441) len = 5;
  else if (code >= 19683) len = 4;
  else if (code >= 729) len = 3;
  else if (code >= 27) len = 2;
  return code * POW27[11 - len];
}
function decode(code) {
  let s = '';
  while (code > 0) {
    const d = code % 27;
    s = String.fromCharCode(96 + d) + s;
    code = (code - d) / 27;
  }
  return s;
}
// top entries: [count, lexkey, code, wordOrNull], best first
const top = [];
function consider(count, code, word) {
  if (top.length === 10 && count < top[9][0]) return;
  const lk = word !== null ? -1 : lexkey(code);
  if (top.length === 10 && count === top[9][0]) {
    if (word !== null) { if (top[9][3] !== null && word > top[9][3]) return; }
    else if (top[9][3] === null && lk > top[9][1]) return;
  }
  let j = top.length - 1;
  while (j >= 0) {
    const t = top[j];
    if (t[0] > count) break;
    if (t[0] === count) {
      let tSmaller;
      if (t[3] !== null && word !== null) tSmaller = t[3] < word;
      else if (t[3] === null && word === null) tSmaller = t[1] < lk;
      else if (t[3] !== null) tSmaller = t[3] < decode(code);
      else tSmaller = decode(t[2]) < word;
      if (tSmaller) break;
    }
    j--;
  }
  top.splice(j + 1, 0, [count, lk, code, word]);
  if (top.length > 10) top.pop();
}
for (let k = 0; k < dTouched.length; k++) {
  const code = dTouched[k];
  consider(direct[code], code, null);
}
for (let k = 0; k < touched.length; k++) {
  const s = touched[k];
  consider(cnts[s], keys[s], null);
}
for (let k = 0; k < lTouched.length; k++) {
  const s = lTouched[k];
  if (top.length === 10 && lCnt[s] < top[9][0]) continue;
  consider(lCnt[s], 0, buf.toString('latin1', lStart[s], lStart[s] + lLen[s]));
}

let out = '';
for (let k = 0; k < top.length; k++) {
  out += (top[k][3] !== null ? top[k][3] : decode(top[k][2])) + ' ' + top[k][0] + '\n';
}
fs.writeFileSync('/output/' + name.slice(0, -3) + '.out', out);
// skip Node teardown; the answer is already flushed synchronously
process.exit(0);
