import * as THREE from 'three';
import { createFloorTextures } from './textures';

export interface ShowroomHall {
  root: THREE.Group;
  haloDiffuserMat: THREE.MeshStandardMaterial;
  plinthRingMat: THREE.MeshStandardMaterial;
  archAccentMat: THREE.MeshStandardMaterial;
  setRevealIntensity: (factor: number) => void;
  dispose: () => void;
}

/**
 * Builds the circular cinematic automotive-inspired architectural showroom:
 * - Large rotunda hall (R = 11.2 m) with 8 grand architectural arches
 * - 64 vertical dark ribbed acoustic wall slats (InstancedMesh)
 * - Central circular satin slate plinth (top strictly at y = 0.000) with perimeter light ring
 * - Suspended overhead circular halo luminaire with aircraft suspension cables
 * - Polished dark architectural floor with subtle mineral grain
 */
export function createShowroomHall(maxAnisotropy: number): ShowroomHall {
  const root = new THREE.Group();
  root.name = 'architecturalHall';

  const floorTex = createFloorTextures(maxAnisotropy);
  const hallRadius = 11.2;
  const hallHeight = 8.4;

  // 1. Main polished dark showroom floor (y = -0.06 below central plinth)
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x363d49,
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.4,
    metalness: 0.28,
    envMapIntensity: 1.0,
  });
  const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(hallRadius + 0.5, 96), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -0.06;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Subtle concentric architectural floor inlays
  const inlayMat = new THREE.MeshStandardMaterial({
    color: 0x353942,
    roughness: 0.35,
    metalness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (const r of [4.2, 6.8, 9.2]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.012, r + 0.012, 96), inlayMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.059;
    root.add(ring);
  }

  // 2. Central circular product platform (top strictly flush at y = 0.000)
  const plinthRadius = 2.68;
  const plinthHeight = 0.06;

  const plinthTopMat = new THREE.MeshStandardMaterial({
    color: 0x2d333e,
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.46,
    metalness: 0.24,
    envMapIntensity: 1.0,
  });
  const plinthSideMat = new THREE.MeshStandardMaterial({
    color: 0x1b2029,
    roughness: 0.36,
    metalness: 0.62,
    envMapIntensity: 1.05,
  });

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(plinthRadius, plinthRadius + 0.05, plinthHeight, 96),
    [plinthSideMat, plinthTopMat, plinthSideMat],
  );
  plinth.position.y = -plinthHeight / 2;
  plinth.receiveShadow = true;
  plinth.name = 'productPlatform';
  root.add(plinth);

  // Brushed dark aluminum bevel ring around top rim of plinth
  const rimTrim = new THREE.Mesh(
    new THREE.TorusGeometry(plinthRadius - 0.004, 0.008, 12, 96),
    new THREE.MeshStandardMaterial({ color: 0x3b4049, roughness: 0.28, metalness: 0.85 }),
  );
  rimTrim.rotation.x = Math.PI / 2;
  rimTrim.position.y = -0.003;
  root.add(rimTrim);

  // Subtle recessed Furnoone sage perimeter glow ring beneath plinth edge
  const plinthRingMat = new THREE.MeshStandardMaterial({
    color: 0x24332d,
    emissive: new THREE.Color(0x8ff0c2),
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.1,
    toneMapped: false,
  });
  const plinthLightRing = new THREE.Mesh(
    new THREE.TorusGeometry(plinthRadius + 0.045, 0.009, 10, 96),
    plinthRingMat,
  );
  plinthLightRing.rotation.x = Math.PI / 2;
  plinthLightRing.position.y = -0.052;
  root.add(plinthLightRing);

  // 3. Outer circular rotunda enclosure wall (luminous studio cyclorama gradient)
  const wallMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: true,
    uniforms: {
      uBottomColor: { value: new THREE.Color(0x181e28) },
      uHorizonColor: { value: new THREE.Color(0x374154) },
      uTopColor: { value: new THREE.Color(0x11151d) },
      uAccentColor: { value: new THREE.Color(0x28453d) },
      uHeight: { value: hallHeight },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBottomColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uTopColor;
      uniform vec3 uAccentColor;
      uniform float uHeight;
      varying vec3 vLocalPos;
      void main() {
        float h = clamp((vLocalPos.y + uHeight * 0.5) / uHeight, 0.0, 1.0);
        // Smooth studio glow band slightly below eye level so the dark desk pops cleanly
        float horizonGlow = exp(-pow((h - 0.28) * 3.1, 2.0));
        vec3 baseGrad = mix(uBottomColor, uTopColor, smoothstep(0.18, 0.92, h));
        vec3 col = mix(baseGrad, uHorizonColor, horizonGlow * 0.92);
        // Very restrained sage-emerald ambient wash behind the hero arch axis
        float ang = atan(vLocalPos.x, vLocalPos.z);
        float backGlow = pow(0.5 + 0.5 * cos(ang + 2.4), 3.0) * horizonGlow;
        col += uAccentColor * backGlow * 0.42;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const rotundaWall = new THREE.Mesh(
    new THREE.CylinderGeometry(hallRadius, hallRadius, hallHeight, 64, 1, true),
    wallMat,
  );
  rotundaWall.position.y = hallHeight / 2 - 0.06;
  root.add(rotundaWall);

  // Ceiling slab
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x11151d,
    roughness: 0.92,
    metalness: 0.06,
  });
  const ceiling = new THREE.Mesh(new THREE.CircleGeometry(hallRadius + 0.2, 64), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = hallHeight - 0.06;
  root.add(ceiling);

  // 4. 64 vertical dark ribbed architectural wall slats (InstancedMesh)
  const ribCount = 64;
  const ribGeo = new THREE.BoxGeometry(0.14, hallHeight - 0.2, 0.22);
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x242a35,
    roughness: 0.68,
    metalness: 0.22,
    envMapIntensity: 0.72,
  });
  const ribs = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const ang = (i / ribCount) * Math.PI * 2;
    const r = hallRadius - 0.14;
    dummy.position.set(Math.cos(ang) * r, hallHeight / 2 - 0.06, Math.sin(ang) * r);
    dummy.rotation.set(0, -ang + Math.PI / 2, 0);
    dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true;
  ribs.computeBoundingSphere();
  root.add(ribs);

  // 5. Eight grand surrounding architectural arches
  const archCount = 8;
  const archRadius = 9.45;
  const bayWidth = (2 * Math.PI * archRadius) / archCount;
  const halfBay = bayWidth * 0.5;
  const openingHalfW = halfBay * 0.62;
  const openingStraightH = 3.6;

  const archShape = new THREE.Shape();
  archShape.moveTo(-halfBay, 0);
  archShape.lineTo(halfBay, 0);
  archShape.lineTo(halfBay, hallHeight);
  archShape.lineTo(-halfBay, hallHeight);
  archShape.closePath();

  const archHole = new THREE.Path();
  archHole.moveTo(-openingHalfW, 0);
  archHole.lineTo(-openingHalfW, openingStraightH);
  archHole.absarc(0, openingStraightH, openingHalfW, Math.PI, 0, true);
  archHole.lineTo(openingHalfW, 0);
  archHole.closePath();
  archShape.holes.push(archHole);

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 28,
  });

  const archMat = new THREE.MeshStandardMaterial({
    color: 0x242a36,
    roughness: 0.64,
    metalness: 0.2,
    envMapIntensity: 0.78,
  });

  // Subtle recessed architectural cove strips lighting each arch niche with refined Furnoone sage
  const archAccentMat = new THREE.MeshStandardMaterial({
    color: 0x2a3b36,
    emissive: new THREE.Color(0x8ff0c2),
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.1,
  });

  const archGroup = new THREE.Group();
  archGroup.name = 'architecturalArches';
  for (let i = 0; i < archCount; i++) {
    const ang = (i / archCount) * Math.PI * 2 + Math.PI / archCount;
    const bay = new THREE.Group();
    const archMesh = new THREE.Mesh(archGeo, archMat);
    archMesh.position.set(0, -0.06, -0.36);
    archMesh.receiveShadow = true;
    bay.add(archMesh);

    // Thin vertical edge light strip tucked behind each arch pier
    const stripGeo = new THREE.BoxGeometry(0.035, 3.2, 0.035);
    const sL = new THREE.Mesh(stripGeo, archAccentMat);
    sL.position.set(-openingHalfW - 0.02, 1.8, -0.45);
    bay.add(sL);
    const sR = new THREE.Mesh(stripGeo, archAccentMat);
    sR.position.set(openingHalfW + 0.02, 1.8, -0.45);
    bay.add(sR);

    bay.position.set(Math.sin(ang) * archRadius, 0, Math.cos(ang) * archRadius);
    bay.rotation.y = ang + Math.PI;
    archGroup.add(bay);
  }
  root.add(archGroup);

  // Upper cornice ring tying the eight arches cleanly to the ceiling
  const cornice = new THREE.Mesh(
    new THREE.TorusGeometry(archRadius - 0.25, 0.18, 12, 96),
    archMat,
  );
  cornice.rotation.x = Math.PI / 2;
  cornice.position.y = hallHeight - 0.65;
  root.add(cornice);

  // 6. Suspended Circular Halo Luminaire directly above the desk
  const haloGroup = new THREE.Group();
  haloGroup.name = 'haloLight';
  const haloY = 3.55;
  const haloR = 2.38;

  const haloHousingMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    roughness: 0.34,
    metalness: 0.82,
    envMapIntensity: 1.2,
  });

  const haloHousing = new THREE.Mesh(
    new THREE.TorusGeometry(haloR, 0.072, 18, 96),
    haloHousingMat,
  );
  haloHousing.rotation.x = Math.PI / 2;
  haloHousing.position.y = haloY;
  haloGroup.add(haloHousing);

  const haloDiffuserMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xf6f4ee),
    emissiveIntensity: 1.35,
    roughness: 0.15,
    metalness: 0.0,
    toneMapped: false,
  });
  const haloDiffuser = new THREE.Mesh(
    new THREE.TorusGeometry(haloR, 0.036, 12, 96),
    haloDiffuserMat,
  );
  haloDiffuser.rotation.x = Math.PI / 2;
  haloDiffuser.position.y = haloY - 0.056;
  haloGroup.add(haloDiffuser);

  // 4 thin steel suspension cables attaching the halo ring to the ceiling
  const cableLen = hallHeight - 0.06 - haloY;
  const cableGeo = new THREE.CylinderGeometry(0.004, 0.004, cableLen, 6);
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x353942, roughness: 0.4, metalness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cable = new THREE.Mesh(cableGeo, cableMat);
    cable.position.set(Math.cos(a) * haloR, haloY + cableLen / 2, Math.sin(a) * haloR);
    haloGroup.add(cable);
  }
  root.add(haloGroup);

  return {
    root,
    haloDiffuserMat,
    plinthRingMat,
    archAccentMat,
    setRevealIntensity: (factor: number) => {
      const f = Math.max(0.0, Math.min(1.0, factor));
      haloDiffuserMat.emissiveIntensity = 0.08 + f * 1.28;
      plinthRingMat.emissiveIntensity = 0.05 + f * 0.52;
      archAccentMat.emissiveIntensity = 0.04 + f * 0.36;
    },
    dispose: () => {
      floorTex.map.dispose();
      floorTex.roughnessMap.dispose();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    },
  };
}
