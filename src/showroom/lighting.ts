import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export interface ShowroomLighting {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  heroSpot: THREE.SpotLight;
  underLight: THREE.PointLight;
  softboxes: THREE.RectAreaLight[];
  setRevealIntensity: (factor: number) => void;
  setUndersideBoost: (factor: number) => void;
  dispose: () => void;
}

/**
 * Generates an automotive-grade procedural studio HDR environment via PMREMGenerator
 * featuring an overhead circular softbox ring, warm key panel, and cool rim strips
 * for elongated metallic highlights on the sculpted legs and carbon-fibre weave.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b222e);

  // Overhead luminous ring softbox (mirrors the showroom halo!)
  const ringGeo = new THREE.TorusGeometry(6.2, 0.35, 16, 64);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 4.0, 3.7) });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 6.5;
  envScene.add(ring);

  // Warm key softbox strip (left-front-high)
  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 2.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4.6, 4.3, 3.9), side: THREE.DoubleSide }),
  );
  keyPanel.position.set(-7.5, 4.8, 5.5);
  keyPanel.lookAt(0, 0.8, 0);
  envScene.add(keyPanel);

  // Cool elongated rim strip (rear-right)
  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 1.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.8, 3.5), side: THREE.DoubleSide }),
  );
  rimPanel.position.set(7.5, 3.5, -7.2);
  rimPanel.lookAt(0, 0.6, 0);
  envScene.add(rimPanel);

  // Low subtle floor bounce plane to sculpt underside & foot bevels
  const groundBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.56, 0.60), side: THREE.DoubleSide }),
  );
  groundBounce.rotation.x = -Math.PI / 2;
  groundBounce.position.y = -2.2;
  envScene.add(groundBounce);

  // Gentle side grazing strip to carve the sculpted foot concave arc
  const grazePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 1.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 3.0, 3.1), side: THREE.DoubleSide }),
  );
  grazePanel.position.set(-8.0, 1.1, 1.4);
  grazePanel.lookAt(0, 0.25, 0);
  envScene.add(grazePanel);

  const envRT = pmrem.fromScene(envScene, 0.03);
  const envMap = envRT.texture;

  envScene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();

  return envMap;
}

/**
 * Balanced cinematic 3-point + softbox lighting rig tuned for dark carbon-fibre
 * and matte-satin black powder-coated metal (warm key, cool fill, crisp rim).
 */
export function createShowroomLighting(isSoftwareGl: boolean): ShowroomLighting {
  const group = new THREE.Group();
  group.name = 'showroomLighting';

  // Warm-cool architectural hemisphere fill (prevents crushed blacks against slate cyclorama)
  const hemiLight = new THREE.HemisphereLight(0xe4ebf6, 0x323947, 1.05);
  hemiLight.position.set(0, 8, 0);
  group.add(hemiLight);

  // Primary warm-neutral directional key light (casts soft shadows)
  const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.35);
  keyLight.position.set(-3.8, 5.2, 3.6);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 16;
  const d = 2.4;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 4;
  group.add(keyLight);

  // Cool architectural rim light sculpting desktop edge and leg profiles
  const rimLight = new THREE.DirectionalLight(0xd9e8fb, 2.15);
  rimLight.position.set(3.6, 3.4, -3.8);
  group.add(rimLight);

  // Soft side fill revealing the ergonomic cut-out and foot concave arc
  const fillLight = new THREE.DirectionalLight(0xebeef2, 0.88);
  fillLight.position.set(3.2, 1.6, 2.8);
  group.add(fillLight);

  // Focused overhead showroom spotlight pooling softly on the desk and plinth
  const heroSpot = new THREE.SpotLight(0xfff9f0, 14.0, 14, Math.PI * 0.34, 0.68, 1.6);
  heroSpot.position.set(0, 4.6, 0.3);
  heroSpot.target.position.set(0, 0.4, 0);
  group.add(heroSpot);
  group.add(heroSpot.target);

  // Soft low under-desk bounce light (ramps up when inspecting hook, cup holder, or controller)
  const underLight = new THREE.PointLight(0xeef1f5, 0.65, 4.5, 1.8);
  underLight.position.set(-0.15, 0.36, 0.92);
  group.add(underLight);

  // Studio RectAreaLight softboxes for elongated highlights on GPU devices
  const softboxes: THREE.RectAreaLight[] = [];
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const overheadPanel = new THREE.RectAreaLight(0xfff8ee, 2.8, 3.2, 0.9);
    overheadPanel.position.set(-0.6, 2.65, 0.95);
    overheadPanel.lookAt(0, 0.85, 0);
    group.add(overheadPanel);
    softboxes.push(overheadPanel);

    const legGrazingPanel = new THREE.RectAreaLight(0xe4eaf4, 3.4, 1.8, 0.55);
    legGrazingPanel.position.set(-1.9, 0.55, 1.15);
    legGrazingPanel.lookAt(-0.61, 0.14, 0);
    group.add(legGrazingPanel);
    softboxes.push(legGrazingPanel);
  }

  return {
    group,
    keyLight,
    rimLight,
    fillLight,
    hemiLight,
    heroSpot,
    underLight,
    softboxes,
    setRevealIntensity: (factor: number) => {
      const f = Math.max(0.0, Math.min(1.0, factor));
      hemiLight.intensity = 0.25 + f * 0.67;
      keyLight.intensity = 0.55 + f * 1.8;
      rimLight.intensity = 0.6 + f * 1.25;
      fillLight.intensity = 0.2 + f * 0.68;
      heroSpot.intensity = 3.0 + f * 11.0;
    },
    setUndersideBoost: (factor: number) => {
      underLight.intensity = 0.65 + Math.max(0, Math.min(1, factor)) * 2.25;
    },
    dispose: () => {
      keyLight.shadow.map?.dispose();
    },
  };
}
