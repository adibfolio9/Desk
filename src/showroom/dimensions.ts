import * as THREE from 'three';
import { DESK_GEOMETRY } from '../content';

export interface DimensionOverlay {
  group: THREE.Group;
  setVisible: (visible: boolean) => void;
  updateHeight: (heightM: number) => void;
  getAnchors: (heightM: number) => {
    id: 'A' | 'B' | 'C' | 'D';
    label: string;
    world: THREE.Vector3;
  }[];
  dispose: () => void;
}

function makeLine(points: THREE.Vector3[], material: THREE.LineBasicMaterial): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geo, material);
}

/**
 * Crisp white hairline 3D technical measurement indicators matching the product
 * dimensions: A (160 cm length), B (60 cm narrow depth), C (75 cm wide depth),
 * and D (live vertical height 73–118 cm updating continuously).
 */
export function createDimensionOverlay(): DimensionOverlay {
  const group = new THREE.Group();
  group.name = 'dimensionsOverlay';
  group.visible = false;

  const lineMat = new THREE.LineBasicMaterial({
    color: 0xf4f4f2,
    transparent: true,
    opacity: 0.78,
  });

  const tickMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
  });

  const hw = DESK_GEOMETRY.halfWidth; // 0.80
  const rz = DESK_GEOMETRY.rearZ; // -0.30
  const nfz = DESK_GEOMETRY.narrowFrontZ; // +0.30
  const wfz = DESK_GEOMETRY.wideFrontZ; // +0.45

  // Dynamic group that moves up with desktop top height (A, B, C)
  const topLines = new THREE.Group();
  group.add(topLines);

  // A — Desktop Length (160 cm) along rear edge offset cleanly behind desk
  const aZ = rz - 0.14;
  topLines.add(makeLine([new THREE.Vector3(-hw, 0, aZ), new THREE.Vector3(hw, 0, aZ)], lineMat));
  // Ticks & extension lines
  topLines.add(makeLine([new THREE.Vector3(-hw, 0, rz - 0.02), new THREE.Vector3(-hw, 0, aZ - 0.03)], tickMat));
  topLines.add(makeLine([new THREE.Vector3(hw, 0, rz - 0.02), new THREE.Vector3(hw, 0, aZ - 0.03)], tickMat));

  // B — Narrow right section depth (60 cm) offset right of desk
  const bX = hw + 0.14;
  topLines.add(makeLine([new THREE.Vector3(bX, 0, rz), new THREE.Vector3(bX, 0, nfz)], lineMat));
  topLines.add(makeLine([new THREE.Vector3(hw + 0.02, 0, rz), new THREE.Vector3(bX + 0.03, 0, rz)], tickMat));
  topLines.add(makeLine([new THREE.Vector3(hw + 0.02, 0, nfz), new THREE.Vector3(bX + 0.03, 0, nfz)], tickMat));

  // C — Wide left section depth (75 cm) offset left of desk
  const cX = -hw - 0.14;
  topLines.add(makeLine([new THREE.Vector3(cX, 0, rz), new THREE.Vector3(cX, 0, wfz)], lineMat));
  topLines.add(makeLine([new THREE.Vector3(-hw - 0.02, 0, rz), new THREE.Vector3(cX - 0.03, 0, rz)], tickMat));
  topLines.add(makeLine([new THREE.Vector3(-hw - 0.02, 0, wfz), new THREE.Vector3(cX - 0.03, 0, wfz)], tickMat));

  // D — Adjustable Vertical Height (floor y=0 -> current desktopTopY)
  const dX = hw + 0.16;
  const dZ = nfz + 0.02;
  const dPositions = new Float32Array([dX, 0, dZ, dX, DESK_GEOMETRY.initialHeightM, dZ]);
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPositions, 3));
  const dLine = new THREE.Line(dGeo, lineMat);
  group.add(dLine);

  // Bottom fixed floor tick for D
  group.add(makeLine([new THREE.Vector3(dX - 0.04, 0.002, dZ), new THREE.Vector3(dX + 0.04, 0.002, dZ)], tickMat));
  // Top moving tick for D
  const dTopTick = makeLine(
    [new THREE.Vector3(hw + 0.02, 0, dZ), new THREE.Vector3(dX + 0.04, 0, dZ)],
    tickMat,
  );
  group.add(dTopTick);

  const anchorA = new THREE.Vector3();
  const anchorB = new THREE.Vector3();
  const anchorC = new THREE.Vector3();
  const anchorD = new THREE.Vector3();

  const updateHeight = (heightM: number) => {
    const y = heightM + 0.012;
    topLines.position.y = y;

    const attr = dGeo.getAttribute('position') as THREE.BufferAttribute;
    attr.setXYZ(1, dX, heightM, dZ);
    attr.needsUpdate = true;

    dTopTick.position.y = heightM;
  };

  updateHeight(DESK_GEOMETRY.initialHeightM);

  return {
    group,
    setVisible: (visible: boolean) => {
      group.visible = visible;
    },
    updateHeight,
    getAnchors: (heightM: number) => {
      const y = heightM + 0.018;
      anchorA.set(0, y, aZ - 0.02);
      anchorB.set(bX + 0.04, y, (rz + nfz) / 2);
      anchorC.set(cX - 0.04, y, (rz + wfz) / 2);
      anchorD.set(dX + 0.05, heightM * 0.5, dZ);
      return [
        { id: 'A', label: 'A · 160 cm', world: anchorA },
        { id: 'B', label: 'B · 60 cm', world: anchorB },
        { id: 'C', label: 'C · 75 cm', world: anchorC },
        { id: 'D', label: `D · ${Math.round(heightM * 100)} cm`, world: anchorD },
      ];
    },
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Line) {
          obj.geometry?.dispose();
        }
      });
      lineMat.dispose();
      tickMat.dispose();
    },
  };
}
