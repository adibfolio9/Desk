import * as THREE from 'three';
import { DESK_GEOMETRY, type DeskVariantAppearance } from '../content';
import {
  createCarbonFiberTextures,
  createControllerDisplay,
  createWirelessChargerTexture,
  type ControllerDisplayHandle,
} from './textures';

export interface DeskRig {
  root: THREE.Group;
  desktopGroup: THREE.Group;
  frameMovingGroup: THREE.Group;
  frameFixedGroup: THREE.Group;
  controllerGroup: THREE.Group;
  accessoriesGroup: THREE.Group;
  comparisonGhost: THREE.Group;
  wirelessGlowRing: THREE.Mesh;
  usbGlowStrip: THREE.Mesh;
  controllerHitTargets: THREE.Mesh[];
  controllerDisplay: ControllerDisplayHandle;
  setHeightMeters: (heightM: number, activeButton?: 'up' | 'down' | 'm' | null) => void;
  setAssembleProgress: (progress01: number) => void;
  setVariantAppearance: (appearance: DeskVariantAppearance) => void;
  setWirelessGlow: (intensity: number) => void;
  setUsbGlow: (intensity: number) => void;
  setCompareGhostVisible: (visible: boolean, targetHeightM?: number) => void;
  dispose: () => void;
}

/** Helper to map world (x, z) into Shape (x, y) prior to rotateX(-PI/2) */
function toShape(x: number, z: number): [number, number] {
  return [x, -z];
}

/** Builds the exact asymmetric ergonomic desktop outline (160 cm x 60 cm / 75 cm). */
function createDesktopShape(): THREE.Shape {
  const s = new THREE.Shape();
  const hw = DESK_GEOMETRY.halfWidth; // 0.80
  const rz = DESK_GEOMETRY.rearZ; // -0.30
  const nfz = DESK_GEOMETRY.narrowFrontZ; // +0.30
  const wfz = DESK_GEOMETRY.wideFrontZ; // +0.45

  const rRear = 0.04;
  const rFrontRight = 0.045;
  const rFrontLeft = 0.055;

  // Start rear-left edge moving clockwise in (x, z)
  s.moveTo(...toShape(-hw + rRear, rz));
  // Straight rear edge
  s.lineTo(...toShape(hw - rRear, rz));
  // Rear-right rounded corner
  s.quadraticCurveTo(...toShape(hw, rz), ...toShape(hw, rz + rRear));
  // Right side edge (60 cm narrow wing)
  s.lineTo(...toShape(hw, nfz - rFrontRight));
  // Front-right rounded corner
  s.quadraticCurveTo(...toShape(hw, nfz), ...toShape(hw - rFrontRight, nfz));
  // Straight front-right edge
  s.lineTo(...toShape(0.18, nfz));
  // Iconic smooth ergonomic concave S-curve transitioning 60 cm -> 75 cm depth
  s.bezierCurveTo(
    ...toShape(0.02, nfz),
    ...toShape(-0.02, wfz),
    ...toShape(-0.18, wfz),
  );
  // Straight front-left wing edge (75 cm deep)
  s.lineTo(...toShape(-hw + rFrontLeft, wfz));
  // Front-left rounded corner
  s.quadraticCurveTo(...toShape(-hw, wfz), ...toShape(-hw, wfz - rFrontLeft));
  // Left side edge
  s.lineTo(...toShape(-hw, rz + rRear));
  // Rear-left rounded corner
  s.quadraticCurveTo(...toShape(-hw, rz), ...toShape(-hw + rRear, rz));

  return s;
}

/**
 * Generates the iconic Stealth Sculpted Foot matching reference Image 3:
 * wide flat central deck with recessed column socket, tapered arms with concave
 * swept triangular facets, sharp central ridge spine, and faceted pyramidal tips.
 */
function createSculptedFootGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
  ) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    pushTri(a, b, c);
    pushTri(a, c, d);
  };

  // Profile stations from center (z = 0) toward tip (+Z), mirrored to -Z
  const halfLen = DESK_GEOMETRY.footLength / 2; // 0.31
  const baseY = 0.017;
  const centerTopY = 0.056;
  const tipTopY = 0.044;
  const waistHalfW = 0.056; // 11.2 cm at waist
  const centerTopHalfW = 0.044;
  const tipHalfW = 0.023;
  const tipApexZ = halfLen + 0.008;

  // Center deck zone: z in [-0.072, +0.072]
  const cz = 0.072;
  const cTopDeck: [number, number, number][] = [
    [-centerTopHalfW, centerTopY, -cz],
    [centerTopHalfW, centerTopY, -cz],
    [centerTopHalfW, centerTopY, cz],
    [-centerTopHalfW, centerTopY, cz],
  ];
  const cBotDeck: [number, number, number][] = [
    [-waistHalfW, baseY, -cz],
    [waistHalfW, baseY, -cz],
    [waistHalfW, baseY, cz],
    [-waistHalfW, baseY, cz],
  ];
  // Top deck (flat)
  pushQuad(cTopDeck[0], cTopDeck[3], cTopDeck[2], cTopDeck[1]);
  // Bottom deck
  pushQuad(cBotDeck[0], cBotDeck[1], cBotDeck[2], cBotDeck[3]);
  // Side skirts of central section
  pushQuad(cTopDeck[0], cBotDeck[0], cBotDeck[3], cTopDeck[3]);
  pushQuad(cTopDeck[1], cTopDeck[2], cBotDeck[2], cBotDeck[1]);

  // Build swept sculpted arm for dir = +1 (front) and dir = -1 (rear)
  const segments = 14;
  for (const dir of [1, -1]) {
    const sampleArm = (t: number) => {
      const z = dir * (cz + (halfLen - cz) * t);
      // Slight graceful outward waist flare then smooth taper
      const flare = Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
      const botW = THREE.MathUtils.lerp(waistHalfW, tipHalfW, Math.pow(t, 0.88)) * (1 + 0.05 * (1 - t) * flare);
      // Top ridge tapers cleanly to a sharp central blade ridge (Image 3!)
      const topY = THREE.MathUtils.lerp(centerTopY, tipTopY, t) - 0.0028 * Math.sin(t * Math.PI);
      const topW = THREE.MathUtils.lerp(centerTopHalfW, 0.004, Math.pow(t, 0.62));
      // Concave mid-flank scoop creates the signature "subtle concave arc" reflection
      const midW = THREE.MathUtils.lerp(botW, topW, 0.45) - 0.009 * Math.sin(Math.pow(t, 0.72) * Math.PI);
      const midY = THREE.MathUtils.lerp(baseY, topY, 0.52) - 0.003 * Math.sin(t * Math.PI);

      // Shoulder crease height for crisp horizontal bevel skirt
      const skirtY = baseY + 0.009 * (1 - t * 0.35);

      return { z, botW, topW, topY, midW, midY, skirtY };
    };

    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const a = sampleArm(t0);
      const b = sampleArm(t1);

      const orient = (
        p0: [number, number, number],
        p1: [number, number, number],
        p2: [number, number, number],
        p3: [number, number, number],
      ) => {
        if (dir === 1) {
          pushQuad(p0, p1, p2, p3);
        } else {
          pushQuad(p0, p3, p2, p1);
        }
      };

      // Top ridge plateau
      orient([-a.topW, a.topY, a.z], [-b.topW, b.topY, b.z], [b.topW, b.topY, b.z], [a.topW, a.topY, a.z]);

      // Upper concave side slope (left)
      orient([-a.midW, a.midY, a.z], [-b.midW, b.midY, b.z], [-b.topW, b.topY, b.z], [-a.topW, a.topY, a.z]);
      // Lower concave side slope (left)
      orient([-a.botW, a.skirtY, a.z], [-b.botW, b.skirtY, b.z], [-b.midW, b.midY, b.z], [-a.midW, a.midY, a.z]);
      // Vertical foot skirt (left)
      orient([-a.botW, baseY, a.z], [-b.botW, baseY, b.z], [-b.botW, b.skirtY, b.z], [-a.botW, a.skirtY, a.z]);

      // Upper concave side slope (right)
      orient([a.topW, a.topY, a.z], [b.topW, b.topY, b.z], [b.midW, b.midY, b.z], [a.midW, a.midY, a.z]);
      // Lower concave side slope (right)
      orient([a.midW, a.midY, a.z], [b.midW, b.midY, b.z], [b.botW, b.skirtY, b.z], [a.botW, a.skirtY, a.z]);
      // Vertical foot skirt (right)
      orient([a.botW, a.skirtY, a.z], [b.botW, b.skirtY, b.z], [b.botW, baseY, b.z], [a.botW, baseY, a.z]);

      // Bottom cap
      orient([a.botW, baseY, a.z], [b.botW, baseY, b.z], [-b.botW, baseY, b.z], [-a.botW, baseY, a.z]);
    }

    // Crisp faceted pyramidal end cap matching Image 3 nose profile
    const end = sampleArm(1);
    const tipZ = dir * tipApexZ;
    const tipApex: [number, number, number] = [0, baseY + 0.015, tipZ];
    const tL: [number, number, number] = [-end.topW, end.topY, end.z];
    const tR: [number, number, number] = [end.topW, end.topY, end.z];
    const sL: [number, number, number] = [-end.botW, end.skirtY, end.z];
    const sR: [number, number, number] = [end.botW, end.skirtY, end.z];
    const bL: [number, number, number] = [-end.botW, baseY, end.z];
    const bR: [number, number, number] = [end.botW, baseY, end.z];
    const tipBot: [number, number, number] = [0, baseY, tipZ - dir * 0.004];

    const triDir = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
    ) => {
      if (dir === 1) pushTri(p0, p1, p2);
      else pushTri(p0, p2, p1);
    };

    triDir(tL, tipApex, tR);
    triDir(sL, tipApex, tL);
    triDir(tR, tipApex, sR);
    triDir(bL, tipBot, sL);
    triDir(sL, tipBot, tipApex);
    triDir(tipApex, tipBot, sR);
    triDir(sR, tipBot, bR);
    triDir(bR, tipBot, bL);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Creates a stepped conical floor-leveling rubber pad seated flush at y = 0. */
function createLevelingPadGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.036, 0.0), // broad floor grip base
    new THREE.Vector2(0.036, 0.003),
    new THREE.Vector2(0.032, 0.007),
    new THREE.Vector2(0.029, 0.012),
    new THREE.Vector2(0.023, 0.018),
    new THREE.Vector2(0.021, 0.021),
    new THREE.Vector2(0.0, 0.021),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

/** Creates a rounded rectangular steel tube geometry extruded vertically. */
function createRoundedTubeGeometry(w: number, d: number, h: number, r: number): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const g = new THREE.ExtrudeGeometry(s, {
    depth: h,
    bevelEnabled: false,
    curveSegments: 6,
  });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Builds the ribbed curved headphone hook matching Image 2 (top-left). */
function createHeadphoneHook(matMetal: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.name = 'headphoneHook';

  // Mounting plate tucked under front desk edge
  const mountPlate = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.004, 0.042), matMetal);
  mountPlate.position.set(0, -0.002, -0.018);
  mountPlate.castShadow = true;
  group.add(mountPlate);

  // Curved J-hook rib profile (3 parallel sleek straps with upturned cradle lip)
  const ribShape = new THREE.Shape();
  ribShape.moveTo(0, 0);
  ribShape.lineTo(0.0055, 0);
  ribShape.lineTo(0.0055, -0.022);
  ribShape.quadraticCurveTo(0.0055, -0.042, 0.024, -0.048);
  ribShape.lineTo(0.072, -0.056);
  ribShape.quadraticCurveTo(0.088, -0.058, 0.095, -0.044);
  ribShape.lineTo(0.090, -0.041);
  ribShape.quadraticCurveTo(0.083, -0.052, 0.070, -0.050);
  ribShape.lineTo(0.022, -0.042);
  ribShape.quadraticCurveTo(0.0, -0.036, 0, -0.020);
  ribShape.closePath();

  const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
    depth: 0.0065,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  // Rotate so profile extends forward along +Z
  ribGeo.rotateY(-Math.PI / 2);

  for (const xOffset of [-0.0155, 0.0, 0.0155]) {
    const rib = new THREE.Mesh(ribGeo, matMetal);
    rib.position.set(xOffset + 0.00325, 0, -0.002);
    rib.castShadow = true;
    rib.receiveShadow = true;
    group.add(rib);
  }

  // Front lip transverse bar linking the three ribs
  const lipBar = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.008), matMetal);
  lipBar.position.set(0, -0.043, 0.091);
  lipBar.rotation.x = -0.35;
  lipBar.castShadow = true;
  group.add(lipBar);

  // Mid cross-brace
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.039, 0.0055, 0.007), matMetal);
  midBar.position.set(0, -0.048, 0.045);
  midBar.rotation.x = 0.14;
  group.add(midBar);

  // Rear upper cross-brace
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.039, 0.007, 0.006), matMetal);
  backBar.position.set(0, -0.022, 0.0);
  group.add(backBar);

  return group;
}

/** Builds the integrated open-grid cup holder matching Image 2 (top-right). */
function createCupHolder(matMetal: THREE.Material, matBracket: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.name = 'cupHolder';

  // Rear top flange mounted under desk edge
  const topFlange = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.0045, 0.042), matBracket);
  topFlange.position.set(0, -0.0022, -0.018);
  topFlange.castShadow = true;
  group.add(topFlange);

  // Vertical back mounting spine connecting upper ring and bottom grid
  const spineShape = new THREE.Shape();
  spineShape.moveTo(-0.028, 0);
  spineShape.lineTo(0.028, 0);
  spineShape.lineTo(0.026, -0.112);
  spineShape.quadraticCurveTo(0.026, -0.122, 0.016, -0.122);
  spineShape.lineTo(-0.016, -0.122);
  spineShape.quadraticCurveTo(-0.026, -0.122, -0.026, -0.112);
  spineShape.closePath();

  const spineGeo = new THREE.ExtrudeGeometry(spineShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
  });
  const spine = new THREE.Mesh(spineGeo, matBracket);
  spine.position.set(0, 0, -0.004);
  spine.castShadow = true;
  spine.receiveShadow = true;
  group.add(spine);

  // Side reinforcement gussets on vertical spine
  for (const sx of [-0.022, 0.022]) {
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.112, 0.014), matBracket);
    gusset.position.set(sx, -0.056, 0.006);
    group.add(gusset);
  }

  // Open-grid bottom basket tray (center at z = 0.052, y = -0.118)
  const basketY = -0.118;
  const basketZ = 0.054;
  const basketW = 0.092;
  const basketD = 0.092;
  const br = 0.024;

  const outerShape = new THREE.Shape();
  const bx = basketW / 2;
  const bz = basketD / 2;
  outerShape.moveTo(-bx + br, -bz);
  outerShape.lineTo(bx - br, -bz);
  outerShape.quadraticCurveTo(bx, -bz, bx, -bz + br);
  outerShape.lineTo(bx, bz - br);
  outerShape.quadraticCurveTo(bx, bz, bx - br, bz);
  outerShape.lineTo(-bx + br, bz);
  outerShape.quadraticCurveTo(-bx, bz, -bx, bz - br);
  outerShape.lineTo(-bx, -bz + br);
  outerShape.quadraticCurveTo(-bx, -bz, -bx + br, -bz);

  const hole = new THREE.Path();
  const t = 0.0055;
  const hr = br - t;
  hole.moveTo(-bx + t + hr, -bz + t);
  hole.lineTo(bx - t - hr, -bz + t);
  hole.quadraticCurveTo(bx - t, -bz + t, bx - t, -bz + t + hr);
  hole.lineTo(bx - t, bz - t - hr);
  hole.quadraticCurveTo(bx - t, bz - t, bx - t - hr, bz - t);
  hole.lineTo(-bx + t + hr, bz - t);
  hole.quadraticCurveTo(-bx + t, bz - t, -bx + t, bz - t - hr);
  hole.lineTo(-bx + t, -bz + t + hr);
  hole.quadraticCurveTo(-bx + t, -bz + t, -bx + t + hr, -bz + t);
  outerShape.holes.push(hole);

  const rimGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.0055,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0006,
    bevelSegments: 2,
    curveSegments: 16,
  });
  rimGeo.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, matMetal);
  rim.position.set(0, basketY, basketZ);
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  // Lattice crossbars inside the bottom tray (3 front-to-back, 3 side-to-side)
  for (const x of [-0.021, 0, 0.021]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.0042, basketD - 0.009), matMetal);
    rib.position.set(x, basketY + 0.0028, basketZ);
    rib.castShadow = true;
    group.add(rib);
  }
  for (const zOff of [-0.021, 0, 0.021]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(basketW - 0.009, 0.0042, 0.0038), matMetal);
    rib.position.set(0, basketY + 0.0028, basketZ + zOff);
    rib.castShadow = true;
    group.add(rib);
  }

  // Sculpted C-shaped wraparound upper ring with front gap for mug handles!
  const ringR = 0.049;
  const ringH = 0.028;
  const wallT = 0.0055;
  const arcSpan = Math.PI * 1.7; // leaves front cutout opening
  const startAngle = -Math.PI / 2 + (Math.PI * 2 - arcSpan) / 2;

  const segs = 36;
  const ringPos: number[] = [];
  const pushQ = (a: number[], b: number[], c: number[], d: number[]) => {
    ringPos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };

  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const ang0 = startAngle + arcSpan * t0;
    const ang1 = startAngle + arcSpan * t1;

    // Gentle wave flair higher near front tips and rear center (matches Image 2!)
    const hMod = (tt: number) => {
      const wave = 0.007 * Math.sin(tt * Math.PI * 2) ** 2;
      const tipTaper = 1.0 - 0.12 * Math.pow(Math.abs(tt - 0.5) * 2, 4);
      return (ringH + wave) * tipTaper;
    };
    const h0 = hMod(t0);
    const h1 = hMod(t1);

    const cx0 = Math.cos(ang0);
    const cz0 = -Math.sin(ang0);
    const cx1 = Math.cos(ang1);
    const cz1 = -Math.sin(ang1);

    const yBot = -0.056;

    // Outer & inner corners
    const o0b = [cx0 * (ringR + wallT), yBot, basketZ + cz0 * (ringR + wallT)];
    const o0t = [cx0 * (ringR + wallT), yBot + h0, basketZ + cz0 * (ringR + wallT)];
    const o1b = [cx1 * (ringR + wallT), yBot, basketZ + cz1 * (ringR + wallT)];
    const o1t = [cx1 * (ringR + wallT), yBot + h1, basketZ + cz1 * (ringR + wallT)];

    const i0b = [cx0 * ringR, yBot, basketZ + cz0 * ringR];
    const i0t = [cx0 * ringR, yBot + h0, basketZ + cz0 * ringR];
    const i1b = [cx1 * ringR, yBot, basketZ + cz1 * ringR];
    const i1t = [cx1 * ringR, yBot + h1, basketZ + cz1 * ringR];

    pushQ(o0b, o1b, o1t, o0t); // outer wall
    pushQ(i1b, i0b, i0t, i1t); // inner wall
    pushQ(o0t, o1t, i1t, i0t); // top edge
    pushQ(i0b, i1b, o1b, o0b); // bottom edge

    if (i === 0) pushQ(i0b, o0b, o0t, i0t);
    if (i === segs - 1) pushQ(o1b, i1b, i1t, o1t);
  }

  const cRingGeo = new THREE.BufferGeometry();
  cRingGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPos, 3));
  cRingGeo.computeVertexNormals();
  const cRing = new THREE.Mesh(cRingGeo, matMetal);
  cRing.castShadow = true;
  cRing.receiveShadow = true;
  group.add(cRing);

  return group;
}

/** Builds a subtle architectural wireframe silhouette desk for height comparison mode. */
function createComparisonGhost(desktopShape: THREE.Shape): THREE.Group {
  const ghost = new THREE.Group();
  ghost.name = 'comparisonGhost';
  ghost.visible = false;

  const lineMat = new THREE.LineBasicMaterial({
    color: 0xd9dce2,
    transparent: true,
    opacity: 0.28,
  });

  const slabGeo = new THREE.ExtrudeGeometry(desktopShape, {
    depth: DESK_GEOMETRY.thickness,
    bevelEnabled: false,
    curveSegments: 24,
  });
  slabGeo.rotateX(-Math.PI / 2);

  const edgeGeo = new THREE.EdgesGeometry(slabGeo, 24);
  slabGeo.dispose();
  const slabLines = new THREE.LineSegments(edgeGeo, lineMat);
  slabLines.position.y = -DESK_GEOMETRY.thickness;
  ghost.add(slabLines);

  // Ghost faint translucent deck plane
  const fillGeo = new THREE.ShapeGeometry(desktopShape, 24);
  fillGeo.rotateX(-Math.PI / 2);
  const fillMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.045,
    depthWrite: false,
  });
  const fill = new THREE.Mesh(fillGeo, fillMat);
  fill.position.y = 0.001;
  ghost.add(fill);

  // Short reference collar markers on both sides
  for (const sx of [-DESK_GEOMETRY.legX, DESK_GEOMETRY.legX]) {
    const colBox = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.074, 0.025, 0.058));
    const colLines = new THREE.LineSegments(colBox, lineMat);
    colLines.position.set(sx, -DESK_GEOMETRY.thickness - 0.015, DESK_GEOMETRY.legZ);
    ghost.add(colLines);
  }

  return ghost;
}

export function createGamingDesk(maxAnisotropy: number): DeskRig {
  const root = new THREE.Group();
  root.name = 'gamingDesk';

  const carbon = createCarbonFiberTextures(maxAnisotropy);
  const chargerTex = createWirelessChargerTexture(maxAnisotropy);
  const controllerDisplay = createControllerDisplay(maxAnisotropy);

  // Calibrated PBR materials matching reference images
  const matCarbonTop = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: carbon.map,
    normalMap: carbon.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: carbon.roughnessMap,
    roughness: 0.72, // modulated by roughnessMap (0.22..0.68)
    metalness: 0.16,
    clearcoat: 0.42,
    clearcoatRoughness: 0.34,
    envMapIntensity: 1.45,
  });

  const matCarbonEdge = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: carbon.edgeMap,
    roughnessMap: carbon.edgeRoughnessMap,
    roughness: 0.78,
    metalness: 0.18,
    clearcoat: 0.28,
    clearcoatRoughness: 0.4,
    envMapIntensity: 1.2,
  });

  const matMetalFrame = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.42,
    metalness: 0.68,
    envMapIntensity: 1.15,
  });

  const matSculptedFoot = new THREE.MeshPhysicalMaterial({
    color: 0x18191d,
    roughness: 0.32,
    metalness: 0.74,
    clearcoat: 0.28,
    clearcoatRoughness: 0.38,
    envMapIntensity: 1.45,
  });

  const matRubberPad = new THREE.MeshStandardMaterial({
    color: 0x141518,
    roughness: 0.84,
    metalness: 0.06,
    envMapIntensity: 0.65,
  });

  const matControllerBody = new THREE.MeshPhysicalMaterial({
    color: 0x18191d,
    roughness: 0.38,
    metalness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
    envMapIntensity: 1.1,
  });

  const matControllerTrim = new THREE.MeshStandardMaterial({
    color: 0x8b8f97,
    roughness: 0.28,
    metalness: 0.85,
    envMapIntensity: 1.35,
  });

  const matAccessory = new THREE.MeshStandardMaterial({
    color: 0x151619,
    roughness: 0.46,
    metalness: 0.38,
    envMapIntensity: 1.0,
  });

  // ─────────────────────────────────────────────
  // 1. Desktop Group (moves strictly with height)
  // ─────────────────────────────────────────────
  const desktopGroup = new THREE.Group();
  desktopGroup.name = 'desktop';

  const desktopShape = createDesktopShape();
  const thickness = DESK_GEOMETRY.thickness;
  const bevel = 0.0022;

  const desktopGeo = new THREE.ExtrudeGeometry(desktopShape, {
    depth: thickness - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 36,
  });
  desktopGeo.rotateX(-Math.PI / 2);
  // Compute accurate planar top UVs in meters so carbon twill weave never stretches
  desktopGeo.computeBoundingBox();
  const desktopMesh = new THREE.Mesh(desktopGeo, [matCarbonTop, matCarbonEdge]);
  desktopMesh.name = 'desktopSurface';
  desktopMesh.position.y = -thickness + bevel;
  desktopMesh.castShadow = true;
  desktopMesh.receiveShadow = true;
  desktopGroup.add(desktopMesh);

  // Subtle central hairline desktop seam matching reference Image 4 & Image 2 (bottom-right)
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x0a0b0d,
    roughness: 0.85,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const seamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.001, 0.672), seamMat);
  seamMesh.name = 'desktopSeam';
  seamMesh.position.set(0, 0.0003, 0.036);
  desktopGroup.add(seamMesh);

  // Rear-left circular cable grommet cover (clearly visible in Image 4)
  const grommetGroup = new THREE.Group();
  grommetGroup.name = 'cableGrommet';
  const grommetOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.036, 0.0028, 36), matAccessory);
  grommetOuter.position.y = 0.001;
  grommetGroup.add(grommetOuter);
  const grommetCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.029, 0.029, 0.0032, 36),
    new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.45, metalness: 0.25 }),
  );
  grommetCap.position.y = 0.0012;
  grommetGroup.add(grommetCap);
  grommetGroup.position.set(-0.46, 0, -0.185);
  desktopGroup.add(grommetGroup);

  // Integrated Wireless Charger + USB-A Port (exact match to Image 2 bottom-left & Image 4)
  const chargerGroup = new THREE.Group();
  chargerGroup.name = 'wirelessCharger';
  chargerGroup.position.set(0.34, 0, -0.17);

  const bezelShape = new THREE.Shape();
  const bs = 0.048; // 96 mm rounded square bezel
  const br = 0.011;
  bezelShape.moveTo(-bs + br, -bs);
  bezelShape.lineTo(bs - br, -bs);
  bezelShape.quadraticCurveTo(bs, -bs, bs, -bs + br);
  bezelShape.lineTo(bs, bs - br);
  bezelShape.quadraticCurveTo(bs, bs, bs - br, bs);
  bezelShape.lineTo(-bs + br, bs);
  bezelShape.quadraticCurveTo(-bs, bs, -bs, bs - br);
  bezelShape.lineTo(-bs, -bs + br);
  bezelShape.quadraticCurveTo(-bs, -bs, -bs + br, -bs);

  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.0022,
    bevelEnabled: true,
    bevelThickness: 0.0009,
    bevelSize: 0.0012,
    bevelSegments: 2,
    curveSegments: 12,
  });
  bezelGeo.rotateX(-Math.PI / 2);
  const bezelMesh = new THREE.Mesh(
    bezelGeo,
    new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.42, metalness: 0.25 }),
  );
  bezelMesh.position.y = 0.0002;
  bezelMesh.receiveShadow = true;
  chargerGroup.add(bezelMesh);

  // Outer circular recessed groove ring
  const grooveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.0365, 0.0392, 48),
    new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.7, metalness: 0.2 }),
  );
  grooveRing.rotation.x = -Math.PI / 2;
  grooveRing.position.y = 0.0033;
  chargerGroup.add(grooveRing);

  // Inner circular charging pad with exact reference artwork
  const padMat = new THREE.MeshStandardMaterial({
    map: chargerTex,
    roughness: 0.56,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const padDisc = new THREE.Mesh(new THREE.CircleGeometry(0.0362, 48), padMat);
  padDisc.rotation.x = -Math.PI / 2;
  padDisc.position.y = 0.0034;
  chargerGroup.add(padDisc);

  // Subtle animated wireless charging halo ring (neutral white, restrained, activates on Charging view)
  const glowRingMat = new THREE.MeshBasicMaterial({
    color: 0xeef2f7,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const wirelessGlowRing = new THREE.Mesh(new THREE.RingGeometry(0.0348, 0.038, 64), glowRingMat);
  wirelessGlowRing.rotation.x = -Math.PI / 2;
  wirelessGlowRing.position.y = 0.0039;
  chargerGroup.add(wirelessGlowRing);

  // Integrated USB-A Port nestled into front (+Z) edge of the circular ring (Image 2 bottom-left)
  const usbGroup = new THREE.Group();
  usbGroup.name = 'usbPort';
  usbGroup.position.set(0, 0.0029, 0.0395);

  const usbFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.0205, 0.0026, 0.0095),
    new THREE.MeshStandardMaterial({ color: 0xb8bec8, roughness: 0.3, metalness: 0.85 }),
  );
  usbGroup.add(usbFrame);

  const usbCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.0175, 0.003, 0.0068),
    new THREE.MeshStandardMaterial({ color: 0x090a0d, roughness: 0.75, metalness: 0.2 }),
  );
  usbCavity.position.y = 0.0002;
  usbGroup.add(usbCavity);

  const usbTongueMat = new THREE.MeshStandardMaterial({
    color: 0xc8d4e3,
    emissive: 0xc8e1ff,
    emissiveIntensity: 0.0,
    roughness: 0.35,
    metalness: 0.3,
  });
  const usbGlowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.0145, 0.0018, 0.0025), usbTongueMat);
  usbGlowStrip.position.set(0, 0.0011, -0.0013);
  usbGroup.add(usbGlowStrip);

  chargerGroup.add(usbGroup);
  desktopGroup.add(chargerGroup);

  // ──────────────────────────────────────────────────────────────
  // 2. Digital Control Panel (under front-right edge — Image 1)
  // ──────────────────────────────────────────────────────────────
  const controllerGroup = new THREE.Group();
  controllerGroup.name = 'controller';
  controllerGroup.position.set(0.58, -thickness, DESK_GEOMETRY.narrowFrontZ - 0.012);

  // Wedge-shaped outer housing matching Image 1
  const ctrlW = 0.132;
  const housingShape = new THREE.Shape();
  housingShape.moveTo(0, 0); // top rear under desk
  housingShape.lineTo(0.022, 0); // top forward flush under desk lip
  housingShape.quadraticCurveTo(0.032, 0, 0.038, -0.008); // smooth chrome-catching top bevel
  housingShape.lineTo(0.056, -0.044); // angled front faceplate slope
  housingShape.quadraticCurveTo(0.058, -0.050, 0.050, -0.050); // bottom rounded chin
  housingShape.lineTo(0.0, -0.050);
  housingShape.quadraticCurveTo(-0.016, -0.048, -0.020, -0.032);
  housingShape.lineTo(-0.020, 0);
  housingShape.closePath();

  const housingGeo = new THREE.ExtrudeGeometry(housingShape, {
    depth: ctrlW,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Rotate so X = width, Z = forward, Y = vertical
  housingGeo.rotateY(-Math.PI / 2);
  housingGeo.translate(ctrlW / 2, 0, 0);

  const housingMesh = new THREE.Mesh(housingGeo, matControllerBody);
  housingMesh.name = 'controllerBody';
  housingMesh.castShadow = true;
  housingMesh.receiveShadow = true;
  controllerGroup.add(housingMesh);

  // Top metallic catch-light bevel strip visible in Image 1
  const topHighlightStrip = new THREE.Mesh(
    new THREE.BoxGeometry(ctrlW - 0.006, 0.0028, 0.008),
    matControllerTrim,
  );
  topHighlightStrip.position.set(0, -0.002, 0.030);
  topHighlightStrip.rotation.x = 0.55;
  controllerGroup.add(topHighlightStrip);

  // Angled faceplate displaying live 7-segment LED height + Up/Down/M buttons
  const faceAngle = -Math.atan2(0.018, 0.036); // matches slope from (0.038, -0.008) to (0.056, -0.044)
  const faceMat = new THREE.MeshStandardMaterial({
    map: controllerDisplay.map,
    emissive: 0xffffff,
    emissiveMap: controllerDisplay.emissiveMap,
    emissiveIntensity: 1.55,
    roughness: 0.3,
    metalness: 0.12,
  });
  const faceW = 0.106;
  const faceH = 0.0265;
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(faceW, faceH), faceMat);
  facePlane.name = 'display';
  facePlane.position.set(0, -0.0265, 0.0485);
  facePlane.rotation.x = faceAngle;
  controllerGroup.add(facePlane);

  // Interactive invisible raycast hit boxes directly over the 3D ▲, ▼, M buttons
  const controllerHitTargets: THREE.Mesh[] = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const btnConfigs: { name: string; xOffset: number }[] = [
    { name: 'upButton', xOffset: -0.0385 },
    { name: 'downButton', xOffset: -0.0212 },
    { name: 'memoryButton', xOffset: -0.0038 },
  ];
  for (const cfg of btnConfigs) {
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.022), hitMat);
    hit.name = cfg.name;
    hit.userData = { controllerAction: cfg.name };
    hit.position.set(cfg.xOffset, -0.0265, 0.051);
    hit.rotation.x = faceAngle;
    controllerGroup.add(hit);
    controllerHitTargets.push(hit);
  }

  desktopGroup.add(controllerGroup);

  // ──────────────────────────────────────────────────────────────────
  // 3. Integrated Accessories (Headphone Hook + Cup Holder — Image 2)
  // ──────────────────────────────────────────────────────────────────
  const accessoriesGroup = new THREE.Group();
  accessoriesGroup.name = 'accessories';

  const headphoneHook = createHeadphoneHook(matAccessory);
  headphoneHook.position.set(-0.24, -thickness, DESK_GEOMETRY.wideFrontZ - 0.012);
  accessoriesGroup.add(headphoneHook);

  const cupHolder = createCupHolder(matAccessory, matMetalFrame);
  cupHolder.position.set(-0.46, -thickness, DESK_GEOMETRY.wideFrontZ - 0.012);
  accessoriesGroup.add(cupHolder);

  desktopGroup.add(accessoriesGroup);

  // ──────────────────────────────────────────────────────────────
  // 4. Moving Upper Frame & Outer Telescopic Sleeves
  // ──────────────────────────────────────────────────────────────
  const frameMovingGroup = new THREE.Group();
  frameMovingGroup.name = 'upperFrame';

  // Horizontal steel lifting crossbar linking both columns beneath the desktop
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.034, 0.052), matMetalFrame);
  crossbar.position.set(0, -thickness - 0.018, DESK_GEOMETRY.legZ);
  crossbar.castShadow = true;
  crossbar.receiveShadow = true;
  frameMovingGroup.add(crossbar);

  // Twin rear/front side support wing brackets bolted under the desktop
  for (const side of [-1, 1]) {
    const sx = side * DESK_GEOMETRY.legX;
    const bracketLen = side === -1 ? 0.56 : 0.48;
    const bracketZ = side === -1 ? 0.04 : -0.01;
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, bracketLen), matMetalFrame);
    bracket.position.set(sx, -thickness - 0.009, bracketZ);
    bracket.castShadow = true;
    frameMovingGroup.add(bracket);

    // Flared mounting gusset collar connecting bracket to upper telescopic column
    const headCollar = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.082), matMetalFrame);
    headCollar.position.set(sx, -thickness - 0.022, DESK_GEOMETRY.legZ);
    headCollar.castShadow = true;
    frameMovingGroup.add(headCollar);
  }

  // Single Motor drive housing mounted cleanly underneath right side of crossbar (matches spec)
  const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.044, 0.072), matMetalFrame);
  motorBox.name = 'singleMotorHousing';
  motorBox.position.set(0.32, -thickness - 0.036, DESK_GEOMETRY.legZ - 0.016);
  motorBox.castShadow = true;
  frameMovingGroup.add(motorBox);

  const motorCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.085, 24), matAccessory);
  motorCylinder.rotation.z = Math.PI / 2;
  motorCylinder.position.set(0.225, -thickness - 0.036, DESK_GEOMETRY.legZ - 0.016);
  frameMovingGroup.add(motorCylinder);

  // Subtle horizontal hex drive rod running inside frame behind crossbar
  const driveRod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.18, 12), matControllerTrim);
  driveRod.rotation.z = Math.PI / 2;
  driveRod.position.set(0, -thickness - 0.036, DESK_GEOMETRY.legZ - 0.016);
  frameMovingGroup.add(driveRod);

  // Outer upper telescopic sleeves (attach to desktop bracket, extend DOWN over inner tubes)
  // Length calibrated mathematically for 73 cm – 118 cm:
  //   minBracketY = 0.73 - 0.046 = 0.684   -> sleeve bottom = 0.684 - 0.56 = 0.124 (shows ~7cm inner!)
  //   maxBracketY = 1.18 - 0.046 = 1.134   -> sleeve bottom = 1.134 - 0.56 = 0.574 (9.6cm overlap!)
  const outerSleeveLen = 0.56;
  const outerSleeveGeo = createRoundedTubeGeometry(0.072, 0.056, outerSleeveLen, 0.005);
  const sleeveTrimGeo = createRoundedTubeGeometry(0.075, 0.059, 0.006, 0.005);

  for (const side of [-1, 1]) {
    const sx = side * DESK_GEOMETRY.legX;
    const sleeve = new THREE.Mesh(outerSleeveGeo, matMetalFrame);
    sleeve.name = side === -1 ? 'leftTelescopicOuter' : 'rightTelescopicOuter';
    sleeve.position.set(sx, -thickness - 0.024 - outerSleeveLen, DESK_GEOMETRY.legZ);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    frameMovingGroup.add(sleeve);

    // Subtle bottom guide collar bezel where inner tube emerges
    const collar = new THREE.Mesh(sleeveTrimGeo, matAccessory);
    collar.position.set(sx, -thickness - 0.024 - outerSleeveLen, DESK_GEOMETRY.legZ);
    frameMovingGroup.add(collar);
  }

  // ──────────────────────────────────────────────────────────────
  // 5. Fixed Lower Inner Columns & Sculpted Feet (seated at y = 0)
  // ──────────────────────────────────────────────────────────────
  const frameFixedGroup = new THREE.Group();
  frameFixedGroup.name = 'fixedFrame';

  const footGeo = createSculptedFootGeometry();
  const padGeo = createLevelingPadGeometry();
  const innerTubeLen = 0.63; // rises from y = 0.040 to y = 0.670 (< minBracketY 0.684!)
  const innerTubeGeo = createRoundedTubeGeometry(0.057, 0.043, innerTubeLen, 0.004);
  const footCollarGeo = createRoundedTubeGeometry(0.068, 0.054, 0.014, 0.004);

  const leftLegAssemblies: {
    side: number;
    legRoot: THREE.Group;
    footMesh: THREE.Mesh;
    footCollar: THREE.Mesh;
    innerCol: THREE.Mesh;
    pads: THREE.Mesh[];
  }[] = [];

  for (const side of [-1, 1]) {
    const sx = side * DESK_GEOMETRY.legX;
    const legRoot = new THREE.Group();
    legRoot.name = side === -1 ? 'leftSupport' : 'rightSupport';
    legRoot.position.set(sx, 0, DESK_GEOMETRY.legZ);

    // Iconic sculpted steel foot
    const footMesh = new THREE.Mesh(footGeo, matSculptedFoot);
    footMesh.name = side === -1 ? 'leftFoot' : 'rightFoot';
    footMesh.castShadow = true;
    footMesh.receiveShadow = true;
    legRoot.add(footMesh);

    // Recessed mounting socket collar at top center of foot
    const footCollar = new THREE.Mesh(footCollarGeo, matAccessory);
    footCollar.position.set(0, 0.048, 0);
    legRoot.add(footCollar);

    // Inner telescopic column rising cleanly out of foot socket
    const innerCol = new THREE.Mesh(innerTubeGeo, matMetalFrame);
    innerCol.name = side === -1 ? 'leftTelescopicInner' : 'rightTelescopicInner';
    innerCol.position.set(0, 0.040, 0);
    innerCol.castShadow = true;
    innerCol.receiveShadow = true;
    legRoot.add(innerCol);

    // Two conical floor-leveling pads resting flush on y = 0.000
    const pads: THREE.Mesh[] = [];
    for (const pz of [-0.268, 0.268]) {
      const pad = new THREE.Mesh(padGeo, matRubberPad);
      pad.position.set(0, 0, pz);
      pad.castShadow = true;
      pad.receiveShadow = true;
      legRoot.add(pad);
      pads.push(pad);
    }

    leftLegAssemblies.push({ side, legRoot, footMesh, footCollar, innerCol, pads });
    frameFixedGroup.add(legRoot);
  }

  // Soft floor contact shadows strictly underneath each sculpted foot
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 128, 10, 64, 128, 118);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 256);
  const contactTex = new THREE.CanvasTexture(shadowCanvas);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  for (const side of [-1, 1]) {
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.86), contactMat);
    cs.rotation.x = -Math.PI / 2;
    cs.position.set(side * DESK_GEOMETRY.legX, 0.001, DESK_GEOMETRY.legZ);
    frameFixedGroup.add(cs);
  }

  // Center under-desk soft ambient occlusion shadow
  const mainAoCanvas = document.createElement('canvas');
  mainAoCanvas.width = 256;
  mainAoCanvas.height = 128;
  const maCtx = mainAoCanvas.getContext('2d')!;
  const mGrad = maCtx.createRadialGradient(128, 64, 16, 128, 64, 122);
  mGrad.addColorStop(0, 'rgba(0,0,0,0.34)');
  mGrad.addColorStop(1, 'rgba(0,0,0,0)');
  maCtx.fillStyle = mGrad;
  maCtx.fillRect(0, 0, 256, 128);
  const mainAoTex = new THREE.CanvasTexture(mainAoCanvas);
  const mainAoMat = new THREE.MeshBasicMaterial({
    map: mainAoTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const mainAo = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.35), mainAoMat);
  mainAo.rotation.x = -Math.PI / 2;
  mainAo.position.set(0, 0.0005, 0.05);
  frameFixedGroup.add(mainAo);

  // Subtle comparison wireframe ghost desktop for Height Adjustment scene
  const comparisonGhost = createComparisonGhost(desktopShape);
  comparisonGhost.position.y = DESK_GEOMETRY.minHeightM;

  root.add(frameFixedGroup);
  root.add(frameMovingGroup);
  root.add(desktopGroup);
  root.add(comparisonGhost);

  // Captured rest positions for crisp staggered exploded-to-assembled animation
  const restGrommetPos = grommetGroup.position.clone();
  const restChargerPos = chargerGroup.position.clone();
  const restControllerPos = controllerGroup.position.clone();
  const restHookPos = headphoneHook.position.clone();
  const restCupPos = cupHolder.position.clone();
  const restMotorBoxPos = motorBox.position.clone();
  const restMotorCylPos = motorCylinder.position.clone();
  const restDriveRodPos = driveRod.position.clone();

  let currentHeightM: number = DESK_GEOMETRY.initialHeightM;
  let currentAssemble = 1.0;

  const smoothRange = (p: number, start: number, end: number): number => {
    const t = Math.max(0, Math.min(1, (p - start) / Math.max(0.0001, end - start)));
    // Cubic ease-out for crisp mechanical seating
    return 1 - Math.pow(1 - t, 3);
  };

  const applyTransforms = () => {
    const p = currentAssemble;

    // Staggered bottom-to-top seating factors (0 = exploded, 1 = seated)
    const feetSeat = smoothRange(p, 0.0, 0.38);
    const innerColSeat = smoothRange(p, 0.08, 0.48);
    const frameSeat = smoothRange(p, 0.16, 0.58);
    const motorSeat = smoothRange(p, 0.22, 0.64);
    const desktopSeat = smoothRange(p, 0.32, 0.78);
    const topInsertsSeat = smoothRange(p, 0.55, 0.94);
    const edgePartsSeat = smoothRange(p, 0.60, 1.0);

    // 1. Legs & leveling pads (pads remain grounded on plinth y = 0; no clipping)
    for (const leg of leftLegAssemblies) {
      const eFoot = 1 - feetSeat;
      const eCol = 1 - innerColSeat;
      leg.legRoot.position.x = leg.side * (DESK_GEOMETRY.legX + 0.16 * eFoot);
      leg.footMesh.position.y = 0.075 * eFoot;
      leg.footCollar.position.y = 0.048 + 0.095 * eFoot;
      leg.innerCol.position.y = 0.040 + 0.075 * eFoot + 0.125 * eCol;
      leg.pads.forEach((pad) => {
        pad.position.y = 0;
      });
    }

    // 2. Moving upper frame + outer telescopic sleeves
    const eFrame = 1 - frameSeat;
    frameMovingGroup.position.y = currentHeightM + 0.18 * eFrame;

    // Single motor housing & drive rod slide into crossbar rear pocket
    const eMotor = 1 - motorSeat;
    motorBox.position.set(restMotorBoxPos.x, restMotorBoxPos.y - 0.075 * eMotor, restMotorBoxPos.z - 0.15 * eMotor);
    motorCylinder.position.set(restMotorCylPos.x, restMotorCylPos.y - 0.075 * eMotor, restMotorCylPos.z - 0.15 * eMotor);
    driveRod.position.set(restDriveRodPos.x, restDriveRodPos.y - 0.05 * eMotor, restDriveRodPos.z - 0.11 * eMotor);

    // 3. Desktop slab lifts cleanly above upper wing brackets
    const eDesk = 1 - desktopSeat;
    desktopGroup.position.y = currentHeightM + 0.36 * eDesk;

    // 4. Flush desktop inserts drop vertically into cutouts
    const eTop = 1 - topInsertsSeat;
    grommetGroup.position.set(restGrommetPos.x, restGrommetPos.y + 0.21 * eTop, restGrommetPos.z);
    chargerGroup.position.set(restChargerPos.x, restChargerPos.y + 0.24 * eTop, restChargerPos.z);

    // 5. Front-edge mounted controller, headphone hook & cup holder dock forward/up
    const eEdge = 1 - edgePartsSeat;
    controllerGroup.position.set(
      restControllerPos.x,
      restControllerPos.y - 0.12 * eEdge,
      restControllerPos.z + 0.19 * eEdge,
    );
    headphoneHook.position.set(
      restHookPos.x,
      restHookPos.y - 0.13 * eEdge,
      restHookPos.z + 0.18 * eEdge,
    );
    cupHolder.position.set(
      restCupPos.x,
      restCupPos.y - 0.16 * eEdge,
      restCupPos.z + 0.21 * eEdge,
    );

    // Deepen ground shadows smoothly as components lock down
    contactMat.opacity = 0.24 + 0.48 * feetSeat;
    mainAoMat.opacity = 0.18 + 0.47 * desktopSeat;
  };

  const setHeightMeters = (heightM: number, activeButton?: 'up' | 'down' | 'm' | null) => {
    const clamped = Math.max(DESK_GEOMETRY.minHeightM, Math.min(DESK_GEOMETRY.maxHeightM, heightM));
    currentHeightM = clamped;
    applyTransforms();
    controllerDisplay.updateHeight(clamped * 100, activeButton);
  };

  const setAssembleProgress = (progress01: number) => {
    currentAssemble = Math.max(0, Math.min(1, progress01));
    applyTransforms();
  };

  const setVariantAppearance = (appearance: DeskVariantAppearance) => {
    matCarbonTop.color.setHex(appearance.topTintHex);
    matCarbonTop.roughness = appearance.topRoughness;
    matCarbonTop.clearcoat = appearance.topClearcoat;
    matCarbonEdge.color.setHex(appearance.edgeTintHex);
    matMetalFrame.color.setHex(appearance.frameHex);
    matMetalFrame.metalness = appearance.frameMetalness;
    matSculptedFoot.color.setHex(appearance.footHex);
    matSculptedFoot.metalness = Math.min(0.92, appearance.frameMetalness + 0.06);
  };

  setHeightMeters(DESK_GEOMETRY.initialHeightM, null);

  return {
    root,
    desktopGroup,
    frameMovingGroup,
    frameFixedGroup,
    controllerGroup,
    accessoriesGroup,
    comparisonGhost,
    wirelessGlowRing,
    usbGlowStrip,
    controllerHitTargets,
    controllerDisplay,
    setHeightMeters,
    setAssembleProgress,
    setVariantAppearance,
    setWirelessGlow: (intensity: number) => {
      glowRingMat.opacity = Math.max(0, Math.min(0.85, intensity));
    },
    setUsbGlow: (intensity: number) => {
      usbTongueMat.emissiveIntensity = Math.max(0, Math.min(2.2, intensity));
    },
    setCompareGhostVisible: (visible: boolean, targetHeightM?: number) => {
      comparisonGhost.visible = visible;
      if (targetHeightM !== undefined) {
        comparisonGhost.position.y = targetHeightM;
      }
    },
    dispose: () => {
      carbon.map.dispose();
      carbon.normalMap.dispose();
      carbon.roughnessMap.dispose();
      carbon.edgeMap.dispose();
      carbon.edgeRoughnessMap.dispose();
      chargerTex.dispose();
      contactTex.dispose();
      mainAoTex.dispose();
      controllerDisplay.dispose();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    },
  };
}
