/**
 * Exterior flood-fill background keyer & atlas cell slicer for cartoon-gothic sprites.
 * Supports BOTH:
 * - 'black' mode: removes ONLY connected dark exterior pixels (strict ceiling so dark armor/ink stays intact)
 * - 'white' mode: removes pure solid white (#FFFFFF) exterior backgrounds (plus optional enclosed pure-white
 *   cutouts like cape tears, strap loops, or chain gaps) and defringes JPEG anti-aliased edge halos into crisp
 *   dark comic ink so 100% of obsidian armor, black capes, and vibrant colors remain completely intact!
 */

export type SpriteKeyMode = 'black' | 'white';
export type WhiteHoleMode = false | 'lower' | 'all';

export interface SpriteKeyOptions {
  threshold?: number;
  adaptiveNeutralBg?: boolean;
  keyMode?: SpriteKeyMode;
  whiteHoles?: WhiteHoleMode;
}

function keyCanvasWhiteExterior(
  source: HTMLCanvasElement,
  threshold = 226,
  whiteHoles: WhiteHoleMode = false,
): HTMLCanvasElement {
  const cw = source.width;
  const ch = source.height;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx || cw === 0 || ch === 0) return source;

  const imgData = ctx.getImageData(0, 0, cw, ch);
  const px = imgData.data;
  const total = cw * ch;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isWhiteBgPixel = (idx: number): boolean => {
    const o = idx * 4;
    const r = px[o];
    const g = px[o + 1];
    const b = px[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    if (minC >= threshold && sat <= 24) return true;
    if (r + g + b >= threshold * 3 + 18 && sat <= 30) return true;
    return false;
  };

  const enqueue = (x: number, y: number) => {
    const idx = y * cw + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isWhiteBgPixel(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cw; x += 1) {
    enqueue(x, 0);
    enqueue(x, ch - 1);
  }
  for (let y = 0; y < ch; y += 1) {
    enqueue(0, y);
    enqueue(cw - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % cw;
    const y = (cur - x) / cw;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < cw) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < ch) enqueue(x, y + 1);
  }

  // Optional cleanup for enclosed pure-#FFFFFF cutouts (e.g. tattered cape tears, strap loops, chain gaps)
  if (whiteHoles) {
    const minY = whiteHoles === 'lower' ? Math.floor(ch * 0.44) : 0;
    const holeVisited = new Uint8Array(total);
    const compQueue = new Int32Array(total);

    for (let y = minY; y < ch; y += 1) {
      for (let x = 0; x < cw; x += 1) {
        const startIdx = y * cw + x;
        if (isBg[startIdx] || holeVisited[startIdx]) continue;
        const o = startIdx * 4;
        const r = px[o];
        const g = px[o + 1];
        const b = px[o + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        // Strictly pure studio white core to seed an enclosed cutout
        if (minC < 245 || maxC - minC > 10) continue;

        let cHead = 0;
        let cTail = 0;
        holeVisited[startIdx] = 1;
        compQueue[cTail++] = startIdx;

        while (cHead < cTail) {
          const cur = compQueue[cHead++];
          const cx = cur % cw;
          const cy = (cur - cx) / cw;
          const tryNbr = (nx: number, ny: number) => {
            if (ny < minY) return;
            const nIdx = ny * cw + nx;
            if (isBg[nIdx] || holeVisited[nIdx]) return;
            if (!isWhiteBgPixel(nIdx)) return;
            holeVisited[nIdx] = 1;
            compQueue[cTail++] = nIdx;
          };
          if (cx > 0) tryNbr(cx - 1, cy);
          if (cx + 1 < cw) tryNbr(cx + 1, cy);
          if (cy > minY) tryNbr(cx, cy - 1);
          if (cy + 1 < ch) tryNbr(cx, cy + 1);
        }

        // Only clear genuine cutout holes (>= 5px) so tiny 1-3px specular eye/metal glints stay intact
        if (cTail >= 5) {
          for (let k = 0; k < cTail; k += 1) {
            isBg[compQueue[k]] = 1;
          }
        }
      }
    }
  }

  // First pass: zero alpha on background pixels & identify 1-2px anti-aliased fringe pixels
  const fringeDist = new Uint8Array(total); // 1 = direct neighbor of bg, 2 = 2nd ring from bg
  for (let i = 0; i < total; i += 1) {
    if (isBg[i]) {
      px[i * 4 + 3] = 0;
    } else {
      const x = i % cw;
      const y = (i - x) / cw;
      const touchesBg =
        (x > 0 && isBg[i - 1]) ||
        (x + 1 < cw && isBg[i + 1]) ||
        (y > 0 && isBg[i - cw]) ||
        (y + 1 < ch && isBg[i + cw]);
      if (touchesBg) {
        fringeDist[i] = 1;
      }
    }
  }

  for (let i = 0; i < total; i += 1) {
    if (isBg[i] || fringeDist[i] !== 0) continue;
    const x = i % cw;
    const y = (i - x) / cw;
    const touchesRing1 =
      (x > 0 && fringeDist[i - 1] === 1) ||
      (x + 1 < cw && fringeDist[i + 1] === 1) ||
      (y > 0 && fringeDist[i - cw] === 1) ||
      (y + 1 < ch && fringeDist[i + cw] === 1);
    if (touchesRing1) {
      fringeDist[i] = 2;
    }
  }

  // Defringe 1-2px border pixels blended with white so comic ink outlines sit razor-sharp on dark crypts
  for (let i = 0; i < total; i += 1) {
    const dist = fringeDist[i];
    if (dist === 0) continue;
    const o = i * 4;
    const r = px[o];
    const g = px[o + 1];
    const b = px[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const lum = (r + g + b) / 3;

    if (dist === 1) {
      if (sat <= 38 && lum >= 86) {
        // Bright neutral edge pixel: black comic ink anti-aliased against #FFFFFF.
        // Recover true ink opacity and replace whitened RGB with clean dark comic ink.
        const inkAlpha = Math.max(0.06, Math.min(1, (240 - lum) / 154));
        px[o] = 14;
        px[o + 1] = 11;
        px[o + 2] = 20;
        px[o + 3] = Math.round(px[o + 3] * inkAlpha);
      } else if (lum >= 204 && sat <= 54) {
        const edgeAlpha = Math.max(0.12, Math.min(1, (246 - lum) / 48));
        px[o + 3] = Math.round(px[o + 3] * edgeAlpha);
      } else if (lum >= 175 && sat > 38) {
        // Colored pixel with slight white-matte bleed: gently pull luminance down to strip pale halo
        const pull = Math.min(0.24, (lum - 175) / 320);
        px[o] = Math.max(0, Math.round(r * (1 - pull)));
        px[o + 1] = Math.max(0, Math.round(g * (1 - pull)));
        px[o + 2] = Math.max(0, Math.round(b * (1 - pull)));
      }
    } else if (dist === 2) {
      // 2nd-pixel JPEG ringing / residual white halo cleanup
      if (sat <= 30 && lum >= 158) {
        const mix = Math.min(0.85, (lum - 150) / 96);
        px[o] = Math.round(r * (1 - mix) + 14 * mix);
        px[o + 1] = Math.round(g * (1 - mix) + 11 * mix);
        px[o + 2] = Math.round(b * (1 - mix) + 20 * mix);
        if (lum >= 218) {
          const edgeAlpha = Math.max(0.35, Math.min(1, (250 - lum) / 36));
          px[o + 3] = Math.round(px[o + 3] * edgeAlpha);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return source;
}

function keyCanvasExterior(
  source: HTMLCanvasElement,
  threshold = 28,
  adaptiveNeutralBg = false,
  keyMode: SpriteKeyMode = 'black',
  whiteHoles: WhiteHoleMode = false,
): HTMLCanvasElement {
  if (keyMode === 'white') {
    return keyCanvasWhiteExterior(source, threshold > 120 ? threshold : 226, whiteHoles);
  }

  const cw = source.width;
  const ch = source.height;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx || cw === 0 || ch === 0) return source;

  const imgData = ctx.getImageData(0, 0, cw, ch);
  const px = imgData.data;

  // Sample exterior border color (average of 4 corners + edge midpoints) for strict dark-studio removal
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  if (adaptiveNeutralBg) {
    const sampleCoords = [
      [0, 0],
      [cw - 1, 0],
      [0, ch - 1],
      [cw - 1, ch - 1],
      [Math.floor(cw / 2), 0],
      [Math.floor(cw / 2), ch - 1],
      [0, Math.floor(ch / 2)],
      [cw - 1, Math.floor(ch / 2)],
    ];
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (const [sx, sy] of sampleCoords) {
      const o = (sy * cw + sx) * 4;
      sr += px[o];
      sg += px[o + 1];
      sb += px[o + 2];
    }
    bgR = sr / sampleCoords.length;
    bgG = sg / sampleCoords.length;
    bgB = sb / sampleCoords.length;
  }

  const total = cw * ch;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBackgroundPixel = (idx: number): boolean => {
    const o = idx * 4;
    const r = px[o];
    const g = px[o + 1];
    const b = px[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    if (maxC <= threshold && r + g + b <= threshold * 2.25) return true;
    if (adaptiveNeutralBg) {
      // Strictly clamped dark-studio tolerance so dark armor, black hair, and comic ink are NEVER eroded
      if (sat <= 10 && maxC <= 28) {
        const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        if (dist <= 36) return true;
      }
    }
    return false;
  };

  const enqueue = (x: number, y: number) => {
    const idx = y * cw + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isBackgroundPixel(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cw; x += 1) {
    enqueue(x, 0);
    enqueue(x, ch - 1);
  }
  for (let y = 0; y < ch; y += 1) {
    enqueue(0, y);
    enqueue(cw - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % cw;
    const y = (cur - x) / cw;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < cw) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < ch) enqueue(x, y + 1);
  }

  const fringeDist = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (isBg[i]) {
      px[i * 4 + 3] = 0;
    } else {
      const x = i % cw;
      const y = (i - x) / cw;
      const touchesBg =
        (x > 0 && isBg[i - 1]) ||
        (x + 1 < cw && isBg[i + 1]) ||
        (y > 0 && isBg[i - cw]) ||
        (y + 1 < ch && isBg[i + cw]);
      if (touchesBg) {
        fringeDist[i] = 1;
      }
    }
  }

  for (let i = 0; i < total; i += 1) {
    if (isBg[i] || fringeDist[i] !== 0) continue;
    const x = i % cw;
    const y = (i - x) / cw;
    const touchesRing1 =
      (x > 0 && fringeDist[i - 1] === 1) ||
      (x + 1 < cw && fringeDist[i + 1] === 1) ||
      (y > 0 && fringeDist[i - cw] === 1) ||
      (y + 1 < ch && fringeDist[i + cw] === 1);
    if (touchesRing1) {
      fringeDist[i] = 2;
    }
  }

  // 1-2px dark-halo defringe for black-matte sprites
  for (let i = 0; i < total; i += 1) {
    const dist = fringeDist[i];
    if (dist === 0) continue;
    const o = i * 4;
    const mx = Math.max(px[o], px[o + 1], px[o + 2]);
    const mn = Math.min(px[o], px[o + 1], px[o + 2]);
    const sat = mx - mn;
    if (dist === 1) {
      const edgeCeiling = threshold + 22;
      if (mx < edgeCeiling && sat < 20) {
        const t = Math.max(0.14, (mx - threshold) / Math.max(12, edgeCeiling - threshold));
        px[o + 3] = Math.round(px[o + 3] * t);
      }
    } else if (dist === 2) {
      const edgeCeiling = threshold + 12;
      if (mx < edgeCeiling && sat < 14) {
        const t = Math.max(0.42, (mx - threshold) / Math.max(10, edgeCeiling - threshold));
        px[o + 3] = Math.round(px[o + 3] * t);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return source;
}

function downscaleCanvasIfNeeded(source: HTMLCanvasElement, maxDim: number): HTMLCanvasElement {
  const sw = source.width;
  const sh = source.height;
  const maxSide = Math.max(sw, sh);
  if (maxSide <= maxDim || sw <= 0 || sh <= 0) return source;

  const scale = maxDim / maxSide;
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));
  const out = document.createElement('canvas');
  out.width = dw;
  out.height = dh;
  const octx = out.getContext('2d');
  if (!octx) return source;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(source, 0, 0, sw, sh, 0, 0, dw, dh);
  return out;
}

function trimTransparentBounds(source: HTMLCanvasElement, pad = 4): HTMLCanvasElement {
  const cw = source.width;
  const ch = source.height;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;
  const px = ctx.getImageData(0, 0, cw, ch).data;

  let minX = cw;
  let minY = ch;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (px[(y * cw + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) return source;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(cw - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(ch - sy, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = Math.max(1, sw);
  out.height = Math.max(1, sh);
  const octx = out.getContext('2d');
  if (!octx) return source;
  octx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  return out;
}

export function floodFillKeyBlackBackground(
  img: HTMLImageElement,
  threshold = 28,
  adaptiveNeutralBg = false,
  keyMode: SpriteKeyMode = 'black',
  whiteHoles: WhiteHoleMode = false,
  maxDim = 340,
): HTMLCanvasElement | null {
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w === 0 || h === 0) return null;

    // Key at full native resolution BEFORE downscaling so bilinear filtering never blends white/black bg into edges
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);

    keyCanvasExterior(off, threshold, adaptiveNeutralBg, keyMode, whiteHoles);
    const trimmed = trimTransparentBounds(off, 4);
    if (trimmed !== off) {
      off.width = 0;
      off.height = 0;
    }

    const finalCanvas = downscaleCanvasIfNeeded(trimmed, maxDim);
    if (finalCanvas !== trimmed) {
      trimmed.width = 0;
      trimmed.height = 0;
    }
    return finalCanvas;
  } catch {
    return null;
  }
}

export function extractKeyedSpriteCell(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  col: number,
  row: number,
  threshold = 30,
  adaptiveNeutralBg = false,
  maxCellDim = 260,
  keyMode: SpriteKeyMode = 'black',
  whiteHoles: WhiteHoleMode = false,
  cellInsetFrac = 0,
): HTMLCanvasElement | null {
  try {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (iw === 0 || ih === 0) return null;

    const cellW = iw / cols;
    const cellH = ih / rows;
    const insetX = Math.floor(cellW * Math.max(0, Math.min(0.15, cellInsetFrac)));
    const insetY = Math.floor(cellH * Math.max(0, Math.min(0.15, cellInsetFrac)));
    const sx = Math.floor(col * cellW) + insetX;
    const sy = Math.floor(row * cellH) + insetY;
    const sw = Math.max(1, Math.floor(cellW) - insetX * 2);
    const sh = Math.max(1, Math.floor(cellH) - insetY * 2);

    // Key cell at native resolution BEFORE downscaling to prevent white/dark anti-aliased edge halos
    const off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    keyCanvasExterior(off, threshold, adaptiveNeutralBg, keyMode, whiteHoles);
    const trimmed = trimTransparentBounds(off, 4);
    if (trimmed !== off) {
      off.width = 0;
      off.height = 0;
    }

    const finalCanvas = downscaleCanvasIfNeeded(trimmed, maxCellDim);
    if (finalCanvas !== trimmed) {
      trimmed.width = 0;
      trimmed.height = 0;
    }
    return finalCanvas;
  } catch {
    return null;
  }
}
