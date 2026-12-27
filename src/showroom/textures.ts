import * as THREE from 'three';

export interface CarbonFiberTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  edgeMap: THREE.CanvasTexture;
  edgeRoughnessMap: THREE.CanvasTexture;
}

/**
 * Generates high-contrast 2x2 diagonal twill carbon-fibre PBR maps matching
 * the supplied reference photography (crisp directional diagonal sheen on top,
 * tight diamond/checkerboard weave along the chamfered edge).
 */
export function createCarbonFiberTextures(maxAnisotropy: number): CarbonFiberTextureSet {
  const size = 512;
  const cells = 16; // weave pitch repeats cleanly across tile
  const cellPx = size / cells;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const heightData = new Float32Array(size * size);

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Diagonal 2x2 twill coordinates oriented ~45 deg to match hero photo
      const u = (x / cellPx);
      const v = (y / cellPx);
      const iu = Math.floor(u);
      const iv = Math.floor(v);
      const fu = u - iu;
      const fv = v - iv;

      // 2x2 twill phase shift
      const phase = ((iu + iv) % 4 + 4) % 4;
      const isWarp = phase < 2;

      // Smooth crown curvature across each tow + subtle longitudinal micro-strand sheen
      let crown: number;
      let micro: number;
      let lum: number;
      let rough: number;

      if (isWarp) {
        const edgeDist = Math.abs(fu - 0.5) * 2;
        crown = Math.sqrt(Math.max(0.0, 1.0 - edgeDist * edgeDist * 0.92));
        const lenShade = 0.85 + 0.15 * Math.sin((fv + (phase === 0 ? 0.12 : -0.12)) * Math.PI);
        micro = 0.92 + 0.08 * Math.sin(fu * Math.PI * 10);
        const h = crown * lenShade * micro;
        heightData[y * size + x] = h;
        lum = 22 + Math.pow(h, 1.35) * 52;
        rough = 0.56 - Math.pow(h, 1.2) * 0.34;
      } else {
        const edgeDist = Math.abs(fv - 0.5) * 2;
        crown = Math.sqrt(Math.max(0.0, 1.0 - edgeDist * edgeDist * 0.92));
        const lenShade = 0.82 + 0.18 * Math.sin((fu + (phase === 2 ? 0.12 : -0.12)) * Math.PI);
        micro = 0.92 + 0.08 * Math.sin(fv * Math.PI * 10);
        const h = crown * lenShade * micro * 0.94;
        heightData[y * size + x] = h;
        lum = 12 + Math.pow(h, 1.55) * 26;
        rough = 0.68 - Math.pow(h, 1.3) * 0.24;
      }

      // Darken microscopic inter-tow gaps for unmistakable close-up crispness
      const gap = Math.min(fu, 1 - fu, fv, 1 - fv);
      if (gap < 0.055) {
        const g = gap / 0.055;
        lum *= 0.45 + 0.55 * g;
        heightData[y * size + x] *= 0.25 + 0.75 * g;
        rough = Math.min(0.85, rough + (1 - g) * 0.25);
      }

      const idx = (y * size + x) * 4;
      const c = Math.max(8, Math.min(110, Math.round(lum)));
      aImg.data[idx] = c;
      aImg.data[idx + 1] = c;
      aImg.data[idx + 2] = Math.min(116, c + 2);
      aImg.data[idx + 3] = 255;

      const rv = Math.max(38, Math.min(230, Math.round(rough * 255)));
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Convert height field into tangent-space normal map
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);
  const strength = 2.6;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * strength;
      const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  // Checkerboard carbon edge-band texture (seen clearly in Image 1)
  const edgeSize = 256;
  const edgeCanvas = document.createElement('canvas');
  edgeCanvas.width = edgeSize;
  edgeCanvas.height = edgeSize;
  const eCtx = edgeCanvas.getContext('2d')!;
  const eRoughCanvas = document.createElement('canvas');
  eRoughCanvas.width = edgeSize;
  eRoughCanvas.height = edgeSize;
  const erCtx = eRoughCanvas.getContext('2d')!;

  const sq = edgeSize / 8;
  for (let ry = 0; ry < 8; ry++) {
    for (let rx = 0; rx < 8; rx++) {
      const light = (rx + ry) % 2 === 0;
      const grad = eCtx.createLinearGradient(rx * sq, ry * sq, (rx + 1) * sq, (ry + 1) * sq);
      if (light) {
        grad.addColorStop(0, '#36383d');
        grad.addColorStop(0.5, '#4b4e54');
        grad.addColorStop(1, '#2d2f34');
      } else {
        grad.addColorStop(0, '#111215');
        grad.addColorStop(0.5, '#191a1e');
        grad.addColorStop(1, '#0d0e10');
      }
      eCtx.fillStyle = grad;
      eCtx.fillRect(rx * sq, ry * sq, sq, sq);

      erCtx.fillStyle = light ? '#484848' : '#a8a8a8';
      erCtx.fillRect(rx * sq, ry * sq, sq, sq);
    }
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean, repeatX: number, repeatY: number) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  // World-space UV scaling (ExtrudeGeometry top UVs are in meters!)
  // 18.5 repeats/m produces authentic ~0.55 cm twill rib pitch matching reference photos
  const map = configure(albedoCanvas, true, 18.5, 18.5);
  const normalMap = configure(normalCanvas, false, 18.5, 18.5);
  const roughnessMap = configure(roughCanvas, false, 18.5, 18.5);
  const edgeMap = configure(edgeCanvas, true, 24, 24);
  const edgeRoughnessMap = configure(eRoughCanvas, false, 24, 24);

  return { map, normalMap, roughnessMap, edgeMap, edgeRoughnessMap };
}

/** Creates the circular wireless charging pad decal matching Image 2 (bottom-left). */
export function createWirelessChargerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Dark matte circular disc background
  ctx.fillStyle = '#18191c';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  // Subtle recessed inner ring
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  const cx = size / 2;
  const cy = size * 0.45;

  // Curved wireless wave brackets ( )
  ctx.strokeStyle = '#f2f2f0';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';

  // Left parenthesis arc
  ctx.beginPath();
  ctx.arc(cx - 24, cy, 74, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();

  // Right parenthesis arc
  ctx.beginPath();
  ctx.arc(cx + 24, cy, 74, -Math.PI * 0.28, Math.PI * 0.28);
  ctx.stroke();

  // Inner smaller lightning bolt
  ctx.fillStyle = '#f2f2f0';
  ctx.beginPath();
  ctx.moveTo(cx + 8, cy - 34);
  ctx.lineTo(cx - 22, cy + 5);
  ctx.lineTo(cx - 2, cy + 5);
  ctx.lineTo(cx - 10, cy + 36);
  ctx.lineTo(cx + 23, cy - 6);
  ctx.lineTo(cx + 2, cy - 6);
  ctx.closePath();
  ctx.fill();

  // Crisp small "Wireless Charging" label below icon
  ctx.fillStyle = '#e6e6e4';
  ctx.font = '500 28px "Instrument Sans", -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Wireless Charging', cx, size * 0.695);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a live-updating CanvasTexture for the digital controller faceplate
 * matching Image 1: thin silver border, circle Up/Down/M buttons, and red 7-segment LED.
 */
export interface ControllerDisplayHandle {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  updateHeight: (heightCm: number, activeButton?: 'up' | 'down' | 'm' | null) => void;
  dispose: () => void;
}

const SEVEN_SEG_MAP: Record<string, number[]> = {
  // segments: a(top), b(tr), c(br), d(bot), e(bl), f(tl), g(mid)
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function drawSevenSegmentDigit(
  ctx: CanvasRenderingContext2D,
  digit: string,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  onColor: string,
  offColor: string | null,
) {
  const segs = SEVEN_SEG_MAP[digit] || [0, 0, 0, 0, 0, 0, 0];
  const halfH = h / 2;
  const g = t * 0.25;

  const rects: [number, number, number, number][] = [
    [x + t * 0.7, y, w - t * 1.4, t], // a
    [x + w - t, y + t * 0.7, t, halfH - t * 0.9 - g], // b
    [x + w - t, y + halfH + g, t, halfH - t * 0.9 - g], // c
    [x + t * 0.7, y + h - t, w - t * 1.4, t], // d
    [x, y + halfH + g, t, halfH - t * 0.9 - g], // e
    [x, y + t * 0.7, t, halfH - t * 0.9 - g], // f
    [x + t * 0.7, y + halfH - t / 2, w - t * 1.4, t], // g
  ];

  // Slight authentic italic LED slant
  ctx.save();
  ctx.transform(1, 0, -0.09, 1, (y + h / 2) * 0.09, 0);

  rects.forEach(([rx, ry, rw, rh], i) => {
    const on = segs[i] === 1;
    if (!on && !offColor) return;
    ctx.fillStyle = on ? onColor : offColor!;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, t * 0.35);
    ctx.fill();
  });

  ctx.restore();
}

export function createControllerDisplay(maxAnisotropy: number): ControllerDisplayHandle {
  const width = 1024;
  const height = 256;

  const albedo = document.createElement('canvas');
  albedo.width = width;
  albedo.height = height;
  const aCtx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = width;
  emissive.height = height;
  const eCtx = emissive.getContext('2d')!;

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  let lastValue = -1;
  let lastBtn: string | null | undefined = undefined;

  const renderPanel = (heightCm: number, activeButton?: 'up' | 'down' | 'm' | null) => {
    const rounded = Math.round(heightCm);
    if (rounded === lastValue && activeButton === lastBtn) return;
    lastValue = rounded;
    lastBtn = activeButton;

    // 1. Albedo face
    aCtx.fillStyle = '#17181b';
    aCtx.fillRect(0, 0, width, height);

    // Subtle horizontal brushed-polymer texture lines
    aCtx.fillStyle = 'rgba(255,255,255,0.018)';
    for (let y = 0; y < height; y += 3) {
      aCtx.fillRect(0, y, width, 1);
    }

    // Crisp outer silver/white rounded border matching Image 1
    aCtx.strokeStyle = '#e5e7eb';
    aCtx.lineWidth = 8;
    aCtx.beginPath();
    aCtx.roundRect(14, 14, width - 28, height - 28, 16);
    aCtx.stroke();

    // Inner recessed dark lip
    aCtx.strokeStyle = '#0e0f11';
    aCtx.lineWidth = 4;
    aCtx.beginPath();
    aCtx.roundRect(22, 22, width - 44, height - 44, 12);
    aCtx.stroke();

    // 2. Emissive face (pure black except glowing LED digits + subtle active button halo)
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, width, height);

    const drawButton = (
      cx: number,
      cy: number,
      kind: 'up' | 'down' | 'm',
      isActive: boolean,
    ) => {
      const r = 64;
      aCtx.save();
      if (isActive) {
        aCtx.fillStyle = 'rgba(255,255,255,0.16)';
        aCtx.beginPath();
        aCtx.arc(cx, cy, r, 0, Math.PI * 2);
        aCtx.fill();

        eCtx.strokeStyle = 'rgba(255,255,255,0.45)';
        eCtx.lineWidth = 6;
        eCtx.beginPath();
        eCtx.arc(cx, cy, r, 0, Math.PI * 2);
        eCtx.stroke();
      }

      aCtx.strokeStyle = isActive ? '#ffffff' : '#e6e8ec';
      aCtx.lineWidth = 7;
      aCtx.beginPath();
      aCtx.arc(cx, cy, r, 0, Math.PI * 2);
      aCtx.stroke();

      aCtx.fillStyle = isActive ? '#ffffff' : '#eceef1';
      if (kind === 'up') {
        aCtx.beginPath();
        aCtx.moveTo(cx, cy - 30);
        aCtx.lineTo(cx + 30, cy + 20);
        aCtx.lineTo(cx - 30, cy + 20);
        aCtx.closePath();
        aCtx.fill();
      } else if (kind === 'down') {
        aCtx.beginPath();
        aCtx.moveTo(cx, cy + 30);
        aCtx.lineTo(cx + 30, cy - 20);
        aCtx.lineTo(cx - 30, cy - 20);
        aCtx.closePath();
        aCtx.fill();
      } else {
        aCtx.font = '600 68px "Instrument Sans", sans-serif';
        aCtx.textAlign = 'center';
        aCtx.textBaseline = 'middle';
        aCtx.fillText('M', cx, cy + 4);
      }
      aCtx.restore();
    };

    const cy = height / 2;
    drawButton(138, cy, 'up', activeButton === 'up');
    drawButton(306, cy, 'down', activeButton === 'down');
    drawButton(474, cy, 'm', activeButton === 'm');

    // Dark recessed LED window behind 3-digit readout
    aCtx.fillStyle = '#0f0e0e';
    aCtx.beginPath();
    aCtx.roundRect(610, 48, 355, 160, 10);
    aCtx.fill();

    // Render 3-digit height string (" 73", " 90", "118")
    const str = String(rounded).padStart(3, ' ');
    const digitW = 72;
    const digitH = 122;
    const segT = 13;
    const startX = 648;
    const startY = 67;
    const gap = 104;

    // Soft glow pass on emissive canvas
    eCtx.save();
    eCtx.shadowColor = '#ff2a2a';
    eCtx.shadowBlur = 18;
    for (let i = 0; i < 3; i++) {
      const ch = str[i];
      const dx = startX + i * gap;
      drawSevenSegmentDigit(aCtx, ch, dx, startY, digitW, digitH, segT, '#ff4545', 'rgba(70,18,18,0.22)');
      if (ch !== ' ') {
        drawSevenSegmentDigit(eCtx, ch, dx, startY, digitW, digitH, segT, '#ff3030', null);
      }
    }
    eCtx.restore();

    map.needsUpdate = true;
    emissiveMap.needsUpdate = true;
  };

  renderPanel(90, null);

  return {
    map,
    emissiveMap,
    updateHeight: renderPanel,
    dispose: () => {
      map.dispose();
      emissiveMap.dispose();
    },
  };
}

/** Procedural polished dark architectural concrete/slate floor textures */
export function createFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#181a1f';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#5c5c5c';
  rCtx.fillRect(0, 0, size, size);

  // Subtle deterministic architectural grain & mineral mottling
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 8 + rand() * 38;
    const alpha = 0.025 + rand() * 0.04;
    const bright = rand() > 0.5;
    cCtx.fillStyle = bright ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const rv = bright ? 64 + Math.floor(rand() * 44) : 112 + Math.floor(rand() * 52);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.16)`;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Ultra-fine hairline architectural tile grid
  cCtx.strokeStyle = 'rgba(255,255,255,0.03)';
  cCtx.lineWidth = 1;
  cCtx.strokeRect(0.5, 0.5, size - 1, size - 1);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.anisotropy = maxAnisotropy;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, roughnessMap };
}
