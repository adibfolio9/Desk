import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  DESK_GEOMETRY,
  HOTSPOTS,
  SCENE_CHAPTERS,
  type DeskVariantAppearance,
  type ExplorerViewDef,
  type SceneId,
} from '../content';
import { createGamingDesk, type DeskRig } from './desk';
import { createShowroomHall, type ShowroomHall } from './hall';
import { createShowroomLighting, createStudioEnvironment, type ShowroomLighting } from './lighting';
import { createDimensionOverlay, type DimensionOverlay } from './dimensions';
import { INTRO_DURATION_SEC, resolvePose, sampleIntro, type IntroSample } from './camera';
import { clampHeightCm, damp, detectSoftwareWebGL, prefersReducedMotion } from './util';

export interface ProjectedMarker {
  id: string;
  x: number;
  y: number;
  visible: boolean;
  label?: string;
}

export type HeroAssembleMode = 'auto' | 'assembled' | 'exploded';

export interface ShowroomCallbacks {
  onLoadProgress: (percent: number) => void;
  onReady: () => void;
  onIntroComplete: () => void;
  onHeightUpdate: (heightCm: number) => void;
  onAssembleUpdate?: (progress: number, phase: 'exploded' | 'assembling' | 'assembled' | 'disassembling') => void;
  onProjectedHotspots: (markers: ProjectedMarker[]) => void;
  onProjectedDimensions: (labels: ProjectedMarker[]) => void;
  onControllerClick: (action: 'up' | 'down' | 'm') => void;
  onUserInteraction?: () => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
}

export class ShowroomEngine {
  private container: HTMLElement;
  private callbacks: ShowroomCallbacks;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private envMap: THREE.Texture;
  private hall: ShowroomHall;
  private desk: DeskRig;
  private lighting: ShowroomLighting;
  private dimensions: DimensionOverlay;

  private rafId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsedTime = 0;

  // Intro state
  private introActive = false;
  private introElapsed = 0;
  private introDone = false;
  private revealFactor = 0.0;
  private introSample: IntroSample = {
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
    fov: 38,
    lightFactor: 0.25,
    undersideBoost: 0,
  };

  // Camera transition state
  private transitionActive = false;
  private camGoalPos = new THREE.Vector3();
  private camGoalTarget = new THREE.Vector3();
  private camGoalFov = 38;
  private undersideBoostTarget = 0;
  private undersideBoost = 0;

  // Height simulation state (meters)
  private currentHeightM: number = DESK_GEOMETRY.initialHeightM;
  private targetHeightM: number = DESK_GEOMETRY.initialHeightM;
  private holdDir: -1 | 0 | 1 = 0;
  private activeControllerBtn: 'up' | 'down' | 'm' | null = null;
  private btnFlashTimer = 0;
  private lastReportedHeightCm = -1;

  // Active scene & hotspot visual states
  private activeSceneId: SceneId = 'overview';
  private activeHotspotId: string | null = null;
  private showDimensionsFlag = false;
  private compareHeightFlag = false;
  private chargingGlowTarget = 0;
  private usbGlowTarget = 0;
  private autoRotateEnabled = true;
  private lastUserInteractionTime = 0;
  private idleTurntableActive = false;
  private interactiveMode = false;
  private scrollHeightOverrideTimer = 0;
  private scrollGoalPos = new THREE.Vector3();
  private scrollGoalTarget = new THREE.Vector3();
  private scrollGoalFov = 38;
  private scrollCamActive = false;

  // Hero rotating assemble view state
  private heroAssembleEnabled = true;
  private heroAssembleMode: HeroAssembleMode = 'auto';
  private heroRotateEnabled = true;
  private heroAutoElapsed = 0;
  private assembleProgress = 0.0;
  private assembleTimer = 0;
  private lastReportedAssemble = -1;
  private lastReportedPhase: 'exploded' | 'assembling' | 'assembled' | 'disassembling' = 'exploded';

  // Dedicated 3D View Explorer section state
  private explorerViewActive = false;
  private explorerExploded = false;
  private explorerRotate = false;

  // Multi-variant smooth scale targets (Y stays strictly 1.0 so feet stay grounded)
  private targetScaleX = 1.0;
  private targetScaleZ = 1.0;

  // Pointer & raycast helpers
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private projVec = new THREE.Vector3();
  private markerTimer = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: ShowroomCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.reducedMotion = prefersReducedMotion();

    // 1. Renderer configured for physical ACES Filmic color pipeline
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    // Context loss safety
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    // 2. Scene & horizon-matched subtle depth fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161b24);
    this.scene.fog = new THREE.FogExp2(0x181e28, 0.03);

    // 3. Camera
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, width / Math.max(1, height), 0.05, 45);
    this.camera.position.set(-2.15, 1.52, 2.55);

    // 4. OrbitControls with safe constraints
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.42;
    this.controls.maxDistance = 5.4;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.56; // allows gentle underside inspection without going deep below floor
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.enabled = false; // starts in scrollable storytelling mode; unlocked in Explore 3D mode
    this.controls.target.set(0.02, 0.56, 0.04);

    this.controls.addEventListener('start', this.handleControlStart);

    // 5. Async-paced preload progression for silky loading experience
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.callbacks.onLoadProgress(18);
    this.envMap = createStudioEnvironment(this.renderer);
    this.scene.environment = this.envMap;

    this.callbacks.onLoadProgress(42);
    this.hall = createShowroomHall(maxAniso);
    this.scene.add(this.hall.root);

    this.callbacks.onLoadProgress(68);
    this.desk = createGamingDesk(maxAniso);
    this.scene.add(this.desk.root);

    this.callbacks.onLoadProgress(82);
    this.lighting = createShowroomLighting(this.isSoftwareGl);
    this.scene.add(this.lighting.group);

    this.dimensions = createDimensionOverlay();
    this.scene.add(this.dimensions.group);

    // 6. Post-processing (Bloom only for luminous halo + red LED digits; skipped on software WebGL)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.26, // restrained strength
        0.34, // crisp radius
        0.92, // high threshold -> ONLY LEDs & halo diffuser bloom
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // 7. Pre-compile shaders before starting the opening cinematic
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 8. Listeners
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointermove', this.handlePointerMove);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);

    // Start in dark showroom before intro reveal kicks off
    this.hall.setRevealIntensity(0.25);
    this.lighting.setRevealIntensity(0.25);
    this.assembleProgress = this.reducedMotion ? 1.0 : 0.0;
    this.desk.setAssembleProgress(this.assembleProgress);
    this.desk.setHeightMeters(this.currentHeightM, null);

    // Frame initial camera at intro beat 0
    if (this.reducedMotion) {
      this.revealFactor = 1.0;
      this.hall.setRevealIntensity(1.0);
      this.lighting.setRevealIntensity(1.0);
      this.applyHeroInstant();
    } else {
      sampleIntro(0, this.introSample);
      this.camera.position.copy(this.introSample.pos);
      this.controls.target.copy(this.introSample.target);
      this.camera.fov = this.introSample.fov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
    }

    this.callbacks.onLoadProgress(100);
    this.callbacks.onReady();

    this.lastTime = performance.now();
    this.lastUserInteractionTime = this.lastTime;
    this.renderSingleFrame();
    this.scheduleNextFrame();
  }

  public startIntro(): void {
    if (this.disposed) return;
    if (this.reducedMotion) {
      this.skipIntro();
      return;
    }
    this.introActive = true;
    this.introDone = false;
    this.introElapsed = 0;
    this.transitionActive = false;
    this.lastUserInteractionTime = performance.now();
  }

  public skipIntro(): void {
    if (this.disposed) return;
    this.introActive = false;
    this.introDone = true;
    this.revealFactor = 1.0;
    this.hall.setRevealIntensity(1.0);
    this.lighting.setRevealIntensity(1.0);
    this.undersideBoostTarget = 0.0;
    this.goToScene('overview', true);
    this.callbacks.onIntroComplete();
  }

  private applyHeroInstant(): void {
    const hero = SCENE_CHAPTERS[0];
    const aspect = this.camera.aspect;
    const fov = resolvePose(hero.camera, this.currentHeightM, aspect, this.camGoalPos, this.camGoalTarget);
    this.camera.position.copy(this.camGoalPos);
    this.controls.target.copy(this.camGoalTarget);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.controls.update();
  }

  public goToScene(id: SceneId, immediate = false): void {
    const chapter = SCENE_CHAPTERS.find((c) => c.id === id);
    if (!chapter) return;

    this.activeSceneId = id;
    this.activeHotspotId = null;
    this.introActive = false;
    this.introDone = true;
    this.revealFactor = 1.0;
    this.hall.setRevealIntensity(1.0);
    this.lighting.setRevealIntensity(1.0);

    this.showDimensionsFlag = Boolean(chapter.showDimensions);
    this.dimensions.setVisible(this.showDimensionsFlag);

    this.compareHeightFlag = Boolean(chapter.compareHeight);
    this.updateCompareGhost();

    this.chargingGlowTarget = chapter.highlightCharging ? 0.68 : 0.0;
    this.usbGlowTarget = chapter.highlightCharging ? 0.75 : 0.0;
    this.undersideBoostTarget = id === 'controls' || id === 'accessories' ? 0.92 : id === 'design' ? 0.35 : 0.0;

    const fov = resolvePose(
      chapter.camera,
      this.targetHeightM,
      this.camera.aspect,
      this.camGoalPos,
      this.camGoalTarget,
    );
    this.camGoalFov = fov;

    if (immediate) {
      this.camera.position.copy(this.camGoalPos);
      this.controls.target.copy(this.camGoalTarget);
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      this.transitionActive = false;
    } else {
      this.transitionActive = true;
    }

    this.lastUserInteractionTime = performance.now();
    this.idleTurntableActive = false;
  }

  public focusHotspot(id: string | null): void {
    if (!id) {
      this.activeHotspotId = null;
      this.chargingGlowTarget = this.activeSceneId === 'charging' ? 0.68 : 0;
      this.usbGlowTarget = this.activeSceneId === 'charging' ? 0.75 : 0;
      this.compareHeightFlag = this.activeSceneId === 'height';
      this.updateCompareGhost();
      return;
    }
    const hs = HOTSPOTS.find((h) => h.id === id);
    if (!hs) return;

    this.activeHotspotId = id;
    this.introActive = false;
    this.introDone = true;
    this.revealFactor = 1.0;

    this.chargingGlowTarget = hs.cue === 'charging' ? 0.85 : 0.0;
    this.usbGlowTarget = hs.cue === 'usb' ? 1.65 : hs.cue === 'charging' ? 0.5 : 0.0;
    this.compareHeightFlag = hs.cue === 'height';
    this.updateCompareGhost();

    this.undersideBoostTarget =
      id === 'headphone-hook' || id === 'cup-holder' || id === 'controller' || id === 'lifting-capacity'
        ? 0.95
        : id === 'sculpted-legs'
          ? 0.42
          : 0.0;

    const fov = resolvePose(
      hs.camera,
      this.targetHeightM,
      this.camera.aspect,
      this.camGoalPos,
      this.camGoalTarget,
    );
    this.camGoalFov = fov;
    this.transitionActive = true;
    this.lastUserInteractionTime = performance.now();
    this.idleTurntableActive = false;
  }

  public setTargetHeightCm(cm: number): void {
    const clamped = clampHeightCm(cm);
    this.targetHeightM = clamped / 100;
    this.lastUserInteractionTime = performance.now();
    this.updateCompareGhost();
  }

  public setHoldDirection(dir: -1 | 0 | 1): void {
    this.holdDir = dir;
    if (dir === 1) this.activeControllerBtn = 'up';
    else if (dir === -1) this.activeControllerBtn = 'down';
    else if (this.btnFlashTimer <= 0) this.activeControllerBtn = null;
    this.lastUserInteractionTime = performance.now();
  }

  public flashMemoryButton(): void {
    this.activeControllerBtn = 'm';
    this.btnFlashTimer = 0.45;
  }

  public toggleDimensions(show: boolean): void {
    this.showDimensionsFlag = show;
    this.dimensions.setVisible(show);
  }

  public toggleAutoRotate(enabled: boolean): void {
    this.autoRotateEnabled = enabled;
    if (!enabled) this.idleTurntableActive = false;
  }

  public zoomBy(factor: number): void {
    this.introActive = false;
    this.transitionActive = false;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextLen = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    offset.setLength(nextLen);
    this.camGoalPos.copy(this.controls.target).add(offset);
    this.camGoalTarget.copy(this.controls.target);
    this.camGoalFov = this.camera.fov;
    this.transitionActive = true;
    this.lastUserInteractionTime = performance.now();
    this.idleTurntableActive = false;
  }

  public resetView(): void {
    this.goToScene('overview', false);
  }

  /** Toggles between Scroll Storytelling mode (pointer passes through) and Free 3D Explore mode. */
  public setInteractiveMode(enabled: boolean): void {
    this.interactiveMode = enabled;
    this.controls.enabled = enabled;
    this.renderer.domElement.style.cursor = enabled ? 'grab' : 'default';
    if (enabled) {
      this.introActive = false;
      this.introDone = true;
      this.scrollCamActive = false;
      this.explorerViewActive = false;
      this.revealFactor = 1.0;
      this.hall.setRevealIntensity(1.0);
      this.lighting.setRevealIntensity(1.0);
      this.lastUserInteractionTime = performance.now();
    } else {
      this.activeHotspotId = null;
      this.idleTurntableActive = false;
      this.transitionActive = false;
      this.scrollCamActive = true;
    }
  }

  /** Smoothly choreographs the 3D camera, lighting, height & overlays from page scroll progress. */
  public applyScrollFrame(
    fromSceneId: SceneId,
    toSceneId: SceneId,
    blendT: number,
    heightSectionProgress?: number,
    userOverrodeHeight?: boolean,
  ): void {
    if (this.interactiveMode || this.explorerViewActive) return;
    const fromCh = SCENE_CHAPTERS.find((c) => c.id === fromSceneId) ?? SCENE_CHAPTERS[0];
    const toCh = SCENE_CHAPTERS.find((c) => c.id === toSceneId) ?? fromCh;

    this.introActive = false;
    this.introDone = true;
    this.revealFactor = 1.0;
    this.transitionActive = false;
    this.scrollCamActive = true;

    const dominant = blendT < 0.5 ? fromCh : toCh;
    this.activeSceneId = dominant.id;
    // Enable hero rotating assemble view only when user is viewing the top Hero Overview chapter
    this.heroAssembleEnabled = fromCh.id === 'overview' && blendT < 0.35;

    // Smoothly interpolate height during the Height Adjustment scroll chapter (73 cm -> 118 cm)
    if (heightSectionProgress !== undefined && !userOverrodeHeight && this.scrollHeightOverrideTimer <= 0) {
      const targetH = THREE.MathUtils.lerp(
        DESK_GEOMETRY.minHeightM,
        DESK_GEOMETRY.maxHeightM,
        Math.max(0, Math.min(1, heightSectionProgress)),
      );
      this.targetHeightM = targetH;
    }

    const posA = new THREE.Vector3();
    const tgtA = new THREE.Vector3();
    const posB = new THREE.Vector3();
    const tgtB = new THREE.Vector3();
    const fovA = resolvePose(fromCh.camera, this.targetHeightM, this.camera.aspect, posA, tgtA);
    const fovB = resolvePose(toCh.camera, this.targetHeightM, this.camera.aspect, posB, tgtB);

    // Smooth cubic ease between adjacent chapter poses
    const s = blendT * blendT * (3 - 2 * blendT);
    this.scrollGoalPos.lerpVectors(posA, posB, s);
    this.scrollGoalTarget.lerpVectors(tgtA, tgtB, s);
    this.scrollGoalFov = THREE.MathUtils.lerp(fovA, fovB, s);

    // Subtle horizontal screen-space offset on desktop so text & 3D desk breathe side by side
    if (this.camera.aspect >= 1.1) {
      const sideBias: Record<SceneId, number> = {
        overview: 0.0,
        design: -0.22,
        desktop: 0.16,
        charging: -0.1,
        controls: 0.08,
        accessories: -0.12,
        height: 0.25,
        specifications: 0.28,
      };
      const offsetX = THREE.MathUtils.lerp(sideBias[fromCh.id], sideBias[toCh.id], s);
      // Shift target horizontally along camera right axis
      const forward = this.scrollGoalTarget.clone().sub(this.scrollGoalPos).normalize();
      const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
      this.scrollGoalTarget.addScaledVector(right, offsetX);
      this.scrollGoalPos.addScaledVector(right, offsetX * 0.45);
    }

    this.showDimensionsFlag = Boolean(dominant.showDimensions);
    this.dimensions.setVisible(this.showDimensionsFlag);

    this.compareHeightFlag = Boolean(dominant.compareHeight);
    this.updateCompareGhost();

    this.chargingGlowTarget = dominant.highlightCharging ? 0.72 : 0.0;
    this.usbGlowTarget = dominant.highlightCharging ? 0.85 : 0.0;
    this.undersideBoostTarget =
      dominant.id === 'controls' || dominant.id === 'accessories'
        ? 0.95
        : dominant.id === 'design'
          ? 0.35
          : 0.0;
  }

  public notifyManualHeightOverride(): void {
    this.scrollHeightOverrideTimer = 6.0;
  }

  public setHeroAssembleMode(mode: HeroAssembleMode): void {
    this.heroAssembleMode = mode;
    if (mode === 'auto') {
      // Restart smoothly from exploded when switching back to auto loop
      this.heroAutoElapsed = 0;
    }
  }

  public setHeroRotate(enabled: boolean): void {
    this.heroRotateEnabled = enabled;
  }

  /** Activates or updates the in-page 3D View Explorer section camera pose & lighting cues. */
  public setExplorerView(
    active: boolean,
    view?: ExplorerViewDef,
    exploded = false,
    rotate = false,
  ): void {
    this.explorerViewActive = active;
    if (!active) return;

    this.introActive = false;
    this.introDone = true;
    this.revealFactor = 1.0;
    this.transitionActive = false;
    this.scrollCamActive = true;
    this.heroAssembleEnabled = false;
    this.explorerExploded = exploded;
    this.explorerRotate = rotate;

    if (view) {
      this.scrollGoalFov = resolvePose(
        view.camera,
        this.targetHeightM,
        this.camera.aspect,
        this.scrollGoalPos,
        this.scrollGoalTarget,
      );
      this.showDimensionsFlag = false;
      this.dimensions.setVisible(false);
      this.compareHeightFlag = false;
      this.updateCompareGhost();
      this.chargingGlowTarget = view.highlightCharging ? 0.85 : 0.0;
      this.usbGlowTarget = view.highlightCharging ? 1.1 : 0.0;
      this.undersideBoostTarget = view.undersideBoost ?? 0.0;
    }
  }

  private updateCompareGhost(): void {
    if (!this.compareHeightFlag) {
      this.desk.setCompareGhostVisible(false);
      return;
    }
    // Compare against opposite extreme so the full 73–118 cm travel range reads unmistakably
    const currentCm = this.targetHeightM * 100;
    const ghostM = currentCm < 95 ? DESK_GEOMETRY.maxHeightM : DESK_GEOMETRY.minHeightM;
    this.desk.setCompareGhostVisible(true, ghostM);
  }

  private handleControlStart = () => {
    this.lastUserInteractionTime = performance.now();
    this.idleTurntableActive = false;
    if (this.transitionActive) {
      this.transitionActive = false;
    }
    if (this.introActive) {
      this.skipIntro();
    }
    this.callbacks.onUserInteraction?.();
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
    this.lastUserInteractionTime = performance.now();
    this.idleTurntableActive = false;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.interactiveMode) {
      this.renderer.domElement.style.cursor = 'default';
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.desk.controllerHitTargets, false);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // ignore drags

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.desk.controllerHitTargets, false);
    if (hits.length > 0) {
      const action = hits[0].object.userData?.controllerAction as string;
      if (action === 'upButton') {
        this.activeControllerBtn = 'up';
        this.btnFlashTimer = 0.35;
        this.callbacks.onControllerClick('up');
      } else if (action === 'downButton') {
        this.activeControllerBtn = 'down';
        this.btnFlashTimer = 0.35;
        this.callbacks.onControllerClick('down');
      } else if (action === 'memoryButton') {
        this.flashMemoryButton();
        this.callbacks.onControllerClick('m');
      }
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  private handleContextRestored = () => {
    this.callbacks.onWebGLContextRestored?.();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.rafId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          this.rafId = window.setTimeout(this.tick, 80);
        }
      };
      this.rafId = window.setTimeout(poll, 5);
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private renderSingleFrame(): void {
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.064, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;

    // 1. Hold-to-adjust height button simulation
    if (this.holdDir !== 0) {
      // Smooth responsive electric travel speed (~14 cm/s for interactive feel)
      const speedM = 0.14;
      this.targetHeightM = THREE.MathUtils.clamp(
        this.targetHeightM + this.holdDir * speedM * dt,
        DESK_GEOMETRY.minHeightM,
        DESK_GEOMETRY.maxHeightM,
      );
      this.updateCompareGhost();
    }

    if (this.btnFlashTimer > 0) {
      this.btnFlashTimer -= dt;
      if (this.btnFlashTimer <= 0 && this.holdDir === 0) {
        this.activeControllerBtn = null;
      }
    }

    // 2. Smooth physically-believable telescopic column movement
    const prevY = this.currentHeightM;
    this.currentHeightM = damp(this.currentHeightM, this.targetHeightM, 7.5, dt);
    if (Math.abs(this.currentHeightM - this.targetHeightM) < 0.0003) {
      this.currentHeightM = this.targetHeightM;
    }
    this.desk.setHeightMeters(this.currentHeightM, this.activeControllerBtn);
    if (this.showDimensionsFlag) {
      this.dimensions.updateHeight(this.currentHeightM);
    }

    const cmRounded = Math.round(this.currentHeightM * 100);
    if (cmRounded !== this.lastReportedHeightCm || Math.abs(this.currentHeightM - prevY) > 0.0008) {
      this.lastReportedHeightCm = cmRounded;
      this.callbacks.onHeightUpdate(this.currentHeightM * 100);
    }

    // 3. Opening cinematic choreography
    if (this.introActive) {
      this.introElapsed += dt;
      const p = Math.min(1, this.introElapsed / INTRO_DURATION_SEC);
      sampleIntro(p, this.introSample);

      this.camera.position.copy(this.introSample.pos);
      this.controls.target.copy(this.introSample.target);
      this.camera.fov = this.introSample.fov;
      this.camera.updateProjectionMatrix();

      this.revealFactor = this.introSample.lightFactor;
      this.hall.setRevealIntensity(this.revealFactor);
      this.lighting.setRevealIntensity(this.revealFactor);
      this.undersideBoost = this.introSample.undersideBoost;
      this.lighting.setUndersideBoost(this.undersideBoost);

      if (p >= 1) {
        this.introActive = false;
        this.introDone = true;
        this.revealFactor = 1.0;
        this.hall.setRevealIntensity(1.0);
        this.lighting.setRevealIntensity(1.0);
        this.lastUserInteractionTime = now;
        this.callbacks.onIntroComplete();
      }
    } else {
      // Smooth lighting ramp
      this.revealFactor = damp(this.revealFactor, 1.0, 4.0, dt);
      this.hall.setRevealIntensity(this.revealFactor);
      this.lighting.setRevealIntensity(this.revealFactor);

      this.undersideBoost = damp(this.undersideBoost, this.undersideBoostTarget, 4.5, dt);
      this.lighting.setUndersideBoost(this.undersideBoost);

      if (this.scrollHeightOverrideTimer > 0) {
        this.scrollHeightOverrideTimer = Math.max(0, this.scrollHeightOverrideTimer - dt);
      }

      // Smooth camera transition to feature/chapter target OR continuous scroll goal
      if (!this.interactiveMode && this.scrollCamActive) {
        this.camera.position.x = damp(this.camera.position.x, this.scrollGoalPos.x, 5.2, dt);
        this.camera.position.y = damp(this.camera.position.y, this.scrollGoalPos.y, 5.2, dt);
        this.camera.position.z = damp(this.camera.position.z, this.scrollGoalPos.z, 5.2, dt);

        this.controls.target.x = damp(this.controls.target.x, this.scrollGoalTarget.x, 5.6, dt);
        this.controls.target.y = damp(this.controls.target.y, this.scrollGoalTarget.y, 5.6, dt);
        this.controls.target.z = damp(this.controls.target.z, this.scrollGoalTarget.z, 5.6, dt);

        const nextFov = damp(this.camera.fov, this.scrollGoalFov, 5.2, dt);
        if (Math.abs(nextFov - this.camera.fov) > 0.01) {
          this.camera.fov = nextFov;
          this.camera.updateProjectionMatrix();
        }
      } else if (this.transitionActive) {
        this.camera.position.x = damp(this.camera.position.x, this.camGoalPos.x, 4.8, dt);
        this.camera.position.y = damp(this.camera.position.y, this.camGoalPos.y, 4.8, dt);
        this.camera.position.z = damp(this.camera.position.z, this.camGoalPos.z, 4.8, dt);

        this.controls.target.x = damp(this.controls.target.x, this.camGoalTarget.x, 5.2, dt);
        this.controls.target.y = damp(this.controls.target.y, this.camGoalTarget.y, 5.2, dt);
        this.controls.target.z = damp(this.controls.target.z, this.camGoalTarget.z, 5.2, dt);

        const nextFov = damp(this.camera.fov, this.camGoalFov, 4.8, dt);
        if (Math.abs(nextFov - this.camera.fov) > 0.01) {
          this.camera.fov = nextFov;
          this.camera.updateProjectionMatrix();
        }

        const dist =
          this.camera.position.distanceTo(this.camGoalPos) +
          this.controls.target.distanceTo(this.camGoalTarget);
        if (dist < 0.008) {
          this.transitionActive = false;
        }
      }

      // Subtle idle turntable rotation after 4.5 s of inactivity in interactive Overview
      const chapter = SCENE_CHAPTERS.find((c) => c.id === this.activeSceneId);
      const allowIdle =
        this.interactiveMode &&
        this.autoRotateEnabled &&
        !this.reducedMotion &&
        this.introDone &&
        !this.activeHotspotId &&
        Boolean(chapter?.allowIdleRotate);

      if (allowIdle && now - this.lastUserInteractionTime > 4500 && !this.transitionActive) {
        this.idleTurntableActive = true;
      } else if (!allowIdle) {
        this.idleTurntableActive = false;
      }

      this.controls.autoRotate = this.idleTurntableActive;
      this.controls.autoRotateSpeed = 0.42;
    }

    // 3b. Hero Rotating Table Assemble & View Explorer choreography
    const inExplorerView = !this.interactiveMode && this.explorerViewActive && !this.introActive;
    const inHeroView =
      !this.interactiveMode &&
      !this.explorerViewActive &&
      this.heroAssembleEnabled &&
      this.activeSceneId === 'overview' &&
      !this.introActive;

    let assembleTarget = 1.0;
    let currentPhase: 'exploded' | 'assembling' | 'assembled' | 'disassembling' = 'assembled';

    if (inExplorerView) {
      assembleTarget = this.explorerExploded && !this.reducedMotion ? 0.0 : 1.0;
      this.assembleProgress = damp(this.assembleProgress, assembleTarget, 4.4, dt);
      if (Math.abs(assembleTarget - this.assembleProgress) < 0.002) {
        this.assembleProgress = assembleTarget;
      }
      currentPhase = this.explorerExploded ? 'exploded' : 'assembled';

      if (this.explorerRotate && !this.reducedMotion) {
        this.desk.root.rotation.y += dt * 0.34;
        if (this.desk.root.rotation.y > Math.PI) {
          this.desk.root.rotation.y -= Math.PI * 2;
        }
      } else {
        const rot = this.desk.root.rotation.y;
        if (Math.abs(rot) > 0.001) {
          const nextRot = damp(rot, 0, 5.8, dt);
          this.desk.root.rotation.y = Math.abs(nextRot) < 0.001 ? 0 : nextRot;
        }
      }
    } else if (inHeroView && !this.reducedMotion) {
      if (this.heroAssembleMode === 'exploded') {
        assembleTarget = 0.0;
        currentPhase = this.assembleProgress < 0.08 ? 'exploded' : 'disassembling';
      } else if (this.heroAssembleMode === 'assembled') {
        assembleTarget = 1.0;
        currentPhase = this.assembleProgress > 0.92 ? 'assembled' : 'assembling';
      } else {
        // Continuous polished cycle: assemble (0..3.4s) -> admire (3.4..6.4s) -> disassemble (6.4..8.2s) -> hold exploded (8.2..9.2s)
        const cycle = 9.2;
        this.heroAutoElapsed = (this.heroAutoElapsed + dt) % cycle;
        const t = this.heroAutoElapsed;
        if (t < 3.4) {
          const u = t / 3.4;
          assembleTarget = u * u * (3 - 2 * u);
          currentPhase = u < 0.98 ? 'assembling' : 'assembled';
        } else if (t < 6.4) {
          assembleTarget = 1.0;
          currentPhase = 'assembled';
        } else if (t < 8.2) {
          const u = (t - 6.4) / 1.8;
          assembleTarget = 1.0 - u * u * (3 - 2 * u);
          currentPhase = u < 0.98 ? 'disassembling' : 'exploded';
        } else {
          assembleTarget = 0.0;
          currentPhase = 'exploded';
        }
      }

      this.assembleProgress = damp(
        this.assembleProgress,
        assembleTarget,
        this.heroAssembleMode === 'auto' ? 7.0 : 3.8,
        dt,
      );

      if (this.heroRotateEnabled) {
        this.desk.root.rotation.y += dt * 0.34;
        // Keep angle bounded in [-PI, PI] for shortest-path return when leaving Hero
        if (this.desk.root.rotation.y > Math.PI) {
          this.desk.root.rotation.y -= Math.PI * 2;
        }
      }
    } else {
      // Smoothly lock fully assembled & return desk rotation shortest-way to 0 when leaving Hero or exploring 3D
      this.assembleProgress = damp(this.assembleProgress, 1.0, 6.2, dt);
      if (Math.abs(1.0 - this.assembleProgress) < 0.002) {
        this.assembleProgress = 1.0;
      }
      currentPhase = 'assembled';

      const rot = this.desk.root.rotation.y;
      if (Math.abs(rot) > 0.001) {
        const nextRot = damp(rot, 0, 5.5, dt);
        this.desk.root.rotation.y = Math.abs(nextRot) < 0.001 ? 0 : nextRot;
      }
    }

    this.desk.setAssembleProgress(this.assembleProgress);

    // Smoothly morph table footprint when user switches variants in the Hero
    const sx = this.desk.root.scale.x;
    const sz = this.desk.root.scale.z;
    if (Math.abs(sx - this.targetScaleX) > 0.001 || Math.abs(sz - this.targetScaleZ) > 0.001) {
      this.desk.root.scale.set(
        damp(sx, this.targetScaleX, 6.5, dt),
        1.0,
        damp(sz, this.targetScaleZ, 6.5, dt),
      );
    }

    this.assembleTimer += dt;
    if (this.callbacks.onAssembleUpdate && this.assembleTimer >= 0.06) {
      this.assembleTimer = 0;
      const quantized = Math.round(this.assembleProgress * 100) / 100;
      if (quantized !== this.lastReportedAssemble || currentPhase !== this.lastReportedPhase) {
        this.lastReportedAssemble = quantized;
        this.lastReportedPhase = currentPhase;
        this.callbacks.onAssembleUpdate(this.assembleProgress, currentPhase);
      }
    }

    // 4. Charging glow gentle breath animation (only when charging/USB highlighted)
    const breath = 0.65 + 0.35 * Math.sin(this.elapsedTime * 3.1);
    this.desk.setWirelessGlow(this.chargingGlowTarget * breath);
    this.desk.setUsbGlow(this.usbGlowTarget * (0.75 + 0.25 * Math.sin(this.elapsedTime * 4.0)));

    this.controls.update();
    this.renderSingleFrame();

    // 5. Project hotspot & dimension markers cleanly (~30-60 Hz throttle)
    this.markerTimer += dt;
    if (this.markerTimer >= (this.isSoftwareGl ? 0.12 : 0.02)) {
      this.markerTimer = 0;
      this.emitProjections();
    }

    this.scheduleNextFrame();
  };

  private emitProjections(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const deltaY = this.currentHeightM - DESK_GEOMETRY.initialHeightM;

    const hotspotMarkers: ProjectedMarker[] = HOTSPOTS.map((hs) => {
      this.projVec.set(hs.anchor[0], hs.anchor[1] + deltaY * hs.trackHeight, hs.anchor[2]);
      this.projVec.project(this.camera);
      const inFront = this.projVec.z >= -1 && this.projVec.z <= 1;
      const sx = (this.projVec.x * 0.5 + 0.5) * w;
      const sy = (-this.projVec.y * 0.5 + 0.5) * h;
      const onScreen = sx > 24 && sx < w - 24 && sy > 60 && sy < h - 80;
      return {
        id: hs.id,
        x: Math.round(sx * 10) / 10,
        y: Math.round(sy * 10) / 10,
        visible: this.introDone && inFront && onScreen,
      };
    });
    this.callbacks.onProjectedHotspots(hotspotMarkers);

    if (this.showDimensionsFlag) {
      const dimAnchors = this.dimensions.getAnchors(this.currentHeightM);
      const dimMarkers: ProjectedMarker[] = dimAnchors.map((d) => {
        this.projVec.copy(d.world).project(this.camera);
        const inFront = this.projVec.z >= -1 && this.projVec.z <= 1;
        return {
          id: d.id,
          label: d.label,
          x: Math.round((this.projVec.x * 0.5 + 0.5) * w * 10) / 10,
          y: Math.round((-this.projVec.y * 0.5 + 0.5) * h * 10) / 10,
          visible: inFront,
        };
      });
      this.callbacks.onProjectedDimensions(dimMarkers);
    } else {
      this.callbacks.onProjectedDimensions([]);
    }
  }

  public setDeskVariant(appearance: DeskVariantAppearance): void {
    this.targetScaleX = appearance.scaleX;
    this.targetScaleZ = appearance.scaleZ;
    this.desk.setVariantAppearance(appearance);
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);
    this.resizeObserver.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.controls.dispose();
    this.desk.dispose();
    this.hall.dispose();
    this.lighting.dispose();
    this.dimensions.dispose();
    this.envMap.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    canvas.remove();
  }
}
