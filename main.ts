import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

// Open-addressing counter over the raw bytes. A word of at most ten
// letters is packed exactly into a base-27 number (27^10 < 2^53), so a
// repeat is recognised by that number alone; a longer word is compared
// byte for byte against the first occurrence kept in the table. The
// hash only chooses the slot, it never decides equality by itself.
let cap = 1024;
while (cap < n / 12 && cap < 65536) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap);
let lens = new Uint32Array(cap);
let cnts = new Uint32Array(cap);
let hashes = new Uint32Array(cap);
let codes = new Float64Array(cap);
let used = 0;

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const start = i;
  let h = 2166136261;
  let code = 0;
  while (i < n) {
    c = buf[i];
    if (c < 97 || c > 122) break;
    h = Math.imul(h ^ c, 16777651);
    code = code * 27 + (c - 96);
    i++;
  }
  const len = i - start;
  h ^= len;
  h = Math.imul(h, 2654435761);
  h ^= h >>> 15;
  h >>>= 0;
  let idx = h & mask;
  for (;;) {
    if (lens[idx] === 0) {
      starts[idx] = start;
      lens[idx] = len;
      cnts[idx] = 1;
      hashes[idx] = h;
      codes[idx] = code;
      used++;
      if (used > cap * 0.7) {
        const oStarts = starts, oLens = lens, oCnts = cnts;
        const oHashes = hashes, oCodes = codes;
        cap <<= 1;
        mask = cap - 1;
        starts = new Int32Array(cap);
        lens = new Uint32Array(cap);
        cnts = new Uint32Array(cap);
        hashes = new Uint32Array(cap);
        codes = new Float64Array(cap);
        for (let j = 0; j < oLens.length; j++) {
          if (oLens[j] === 0) continue;
          let t = oHashes[j] & mask;
          while (lens[t] !== 0) t = (t + 1) & mask;
          starts[t] = oStarts[j];
          lens[t] = oLens[j];
          cnts[t] = oCnts[j];
          hashes[t] = oHashes[j];
          codes[t] = oCodes[j];
        }
      }
      break;
    }
    if (hashes[idx] === h && lens[idx] === len) {
      if (len <= 10) {
        if (codes[idx] === code) { cnts[idx]++; break; }
      } else {
        const st = starts[idx];
        let eq = true;
        for (let k = 0; k < len; k++) {
          if (buf[st + k] !== buf[start + k]) { eq = false; break; }
        }
        if (eq) { cnts[idx]++; break; }
      }
    }
    idx = (idx + 1) & mask;
  }
}

// Keep the best ten: count descending, then word ascending. Lowercase
// ASCII compares the same as bytes, so plain string order is right.
// A word is only turned into a string when its count can place.
const topWords = [];
const topCounts = [];
for (let slot = 0; slot < cap; slot++) {
  if (lens[slot] === 0) continue;
  const count = cnts[slot];
  const size = topWords.length;
  if (size === 10 && count < topCounts[9]) continue;
  const word = buf.toString('latin1', starts[slot], starts[slot] + lens[slot]);
  if (size === 10 && count === topCounts[9] && word > topWords[9]) continue;
  let pos = size < 10 ? size : 9;
  while (pos > 0) {
    const pc = topCounts[pos - 1];
    if (pc > count) break;
    if (pc === count && topWords[pos - 1] < word) break;
    if (pos < 10) {
      topWords[pos] = topWords[pos - 1];
      topCounts[pos] = pc;
    }
    pos--;
  }
  topWords[pos] = word;
  topCounts[pos] = count;
}

let out = '';
for (let k = 0; k < topWords.length; k++) {
  out += topWords[k] + ' ' + topCounts[k] + '\n';
}
try { mkdirSync(outDir); } catch {}
const outPath = outDir + '/' + name.slice(0, -3) + '.out';
writeFileSync(outPath, out);
if (readFileSync(outPath, 'latin1') !== out) throw new Error('readback mismatch');
