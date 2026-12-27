import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_MEMORY_PRESETS,
  DESK_SPECS,
  EXPLORER_VIEWS,
  HERO_DESK_VARIANTS,
  SCENE_CHAPTERS,
  type CatalogProduct,
  type DeskVariant,
  type DeskVariantId,
  type ExplorerViewId,
  type MemoryPreset,
  type SceneId,
} from './content';
import { ShowroomEngine, type HeroAssembleMode, type ProjectedMarker } from './showroom/showroom';
import { clampHeightCm } from './showroom/util';
import { Loader } from './components/Loader';
import { TopBar } from './components/TopBar';
import { FeaturePanel } from './components/FeaturePanel';
import { Hotspots } from './components/Hotspots';
import { DimensionLabels } from './components/DimensionLabels';
import { ControlDock } from './components/ControlDock';
import { ScrollSections } from './components/ScrollSections';
import { CartDrawer, type CartItem } from './components/CartDrawer';
import { signOutUser, subscribeAuthState } from './firebase';
import { PipLoginModal, type AuthUser } from './components/PipLoginModal';

const STORAGE_KEY = 'furnoone-desk-presets-v1';
const CART_STORAGE_KEY = 'furnoone-desk-cart-v1';
const USER_STORAGE_KEY = 'furnoone-user-v1';

function loadSavedUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    // Google sessions are restored live by Firebase onAuthStateChanged
    if (parsed.provider === 'google') return null;
    if (typeof parsed.email === 'string' && typeof parsed.name === 'string') {
      return {
        name: parsed.name,
        email: parsed.email,
        provider: 'demo',
        signedInAt: typeof parsed.signedInAt === 'string' ? parsed.signedInAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

type PresetValueMap = Record<MemoryPreset['id'], number>;

function loadSavedPresets(): PresetValueMap {
  const defaults: PresetValueMap = {
    sitting: 73,
    custom1: 90,
    standing: 118,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PresetValueMap>;
    return {
      sitting: typeof parsed.sitting === 'number' ? clampHeightCm(parsed.sitting) : defaults.sitting,
      custom1: typeof parsed.custom1 === 'number' ? clampHeightCm(parsed.custom1) : defaults.custom1,
      standing: typeof parsed.standing === 'number' ? clampHeightCm(parsed.standing) : defaults.standing,
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ShowroomEngine | null>(null);

  const [loadProgress, setLoadProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [introFinished, setIntroFinished] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Scroll Storytelling mode (default) vs Free 3D Explore mode
  const [interactiveMode, setInteractiveMode] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const [activeSceneId, setActiveSceneId] = useState<SceneId>('overview');
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [heightCm, setHeightCm] = useState<number>(DESK_SPECS.initialHeightCm);
  const [targetHeightCm, setTargetHeightCm] = useState<number>(DESK_SPECS.initialHeightCm);

  const [presetValues, setPresetValues] = useState<PresetValueMap>(loadSavedPresets);
  const [activePresetId, setActivePresetId] = useState<MemoryPreset['id'] | null>('custom1');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [hotspotsEnabled, setHotspotsEnabled] = useState(true);
  const [dimensionsEnabled, setDimensionsEnabled] = useState(false);
  const [autoRotateEnabled, setAutoRotateEnabled] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedMarker[]>([]);
  const [projectedDimensions, setProjectedDimensions] = useState<ProjectedMarker[]>([]);
  const [assembleProgress, setAssembleProgress] = useState(0);
  const [assemblePhase, setAssemblePhase] = useState<'exploded' | 'assembling' | 'assembled' | 'disassembling'>('exploded');
  const [heroAssembleMode, setHeroAssembleMode] = useState<HeroAssembleMode>('auto');
  const [heroRotateEnabled, setHeroRotateEnabled] = useState(true);
  const [activeVariantId, setActiveVariantId] = useState<DeskVariantId>('apex-160');
  const [explorerViewId, setExplorerViewId] = useState<ExplorerViewId>('hero');
  const [explorerExploded, setExplorerExploded] = useState(false);
  const [explorerRotate, setExplorerRotate] = useState(false);
  const [viewsSectionActive, setViewsSectionActive] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(loadSavedCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(loadSavedUser);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginReason, setLoginReason] = useState<string | undefined>(undefined);

  // Sync live Firebase Google authentication sessions
  useEffect(() => {
    const unsubscribe = subscribeAuthState((fbUser) => {
      if (fbUser && fbUser.email) {
        setUser({
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email.split('@')[0] || 'Customer',
          email: fbUser.email,
          photoURL: fbUser.photoURL || undefined,
          provider: 'google',
          signedInAt: fbUser.metadata.lastSignInTime || new Date().toISOString(),
        });
      } else {
        setUser((prev) => (prev?.provider === 'google' ? null : prev));
      }
    });
    return unsubscribe;
  }, []);

  const handleAuthSuccess = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    try {
      if (nextUser.provider === 'demo') {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      } else {
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
    setLoginOpen(false);
    setLoginReason(undefined);
  }, []);

  const handleSignOut = useCallback(() => {
    const wasGoogle = user?.provider === 'google';
    setUser(null);
    try {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
    if (wasGoogle) {
      void signOutUser();
    }
  }, [user]);

  const openLogin = useCallback((reason?: string) => {
    setLoginReason(reason);
    setLoginOpen(true);
  }, []);

  const persistCart = useCallback((next: CartItem[]) => {
    setCartItems(next);
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const handleSelectVariant = useCallback((id: DeskVariantId) => {
    setActiveVariantId(id);
    const variant = HERO_DESK_VARIANTS.find((v) => v.id === id);
    if (variant) {
      engineRef.current?.setDeskVariant(variant.appearance);
    }
  }, []);

  const handleAddToCart = useCallback(
    (qty: number, variant?: DeskVariant) => {
      const targetVariant = variant ?? HERO_DESK_VARIANTS[0];
      const id = `furnoone-${targetVariant.id}`;
      const existing = cartItems.find((item) => item.id === id);
      const next = existing
        ? cartItems.map((item) => (item.id === id ? { ...item, qty: Math.min(20, item.qty + qty) } : item))
        : [
            ...cartItems,
            {
              id,
              name: `${DESK_SPECS.brand} ${targetVariant.name}`,
              variant: `${targetVariant.dimensionsLabel} · ${targetVariant.finish} · ${targetVariant.loadLabel} load`,
              qty,
            },
          ];
      persistCart(next);
      setCartOpen(true);
    },
    [cartItems, persistCart],
  );

  const handleAddCatalogProduct = useCallback(
    (product: CatalogProduct, qty = 1) => {
      const safeQty = Math.max(1, Math.min(20, qty));
      const existing = cartItems.find((item) => item.id === product.id);
      const next = existing
        ? cartItems.map((item) => (item.id === product.id ? { ...item, qty: Math.min(20, item.qty + safeQty) } : item))
        : [
            ...cartItems,
            {
              id: product.id,
              name: product.name,
              variant: product.specs,
              qty: safeQty,
            },
          ];
      persistCart(next);
      setCartOpen(true);
    },
    [cartItems, persistCart],
  );

  const handleUpdateCartQty = useCallback(
    (id: string, delta: number) => {
      const next = cartItems
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0);
      persistCart(next);
    },
    [cartItems, persistCart],
  );

  const handleRemoveCartItem = useCallback(
    (id: string) => {
      persistCart(cartItems.filter((item) => item.id !== id));
    },
    [cartItems, persistCart],
  );

  const handleClearCart = useCallback(() => {
    persistCart([]);
  }, [persistCart]);

  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);

  const targetHeightRef = useRef(targetHeightCm);
  targetHeightRef.current = targetHeightCm;
  const presetValuesRef = useRef(presetValues);
  presetValuesRef.current = presetValues;
  const activePresetRef = useRef(activePresetId);
  activePresetRef.current = activePresetId;
  const interactiveRef = useRef(interactiveMode);
  interactiveRef.current = interactiveMode;
  const explorerViewIdRef = useRef(explorerViewId);
  explorerViewIdRef.current = explorerViewId;
  const explorerExplodedRef = useRef(explorerExploded);
  explorerExplodedRef.current = explorerExploded;
  const explorerRotateRef = useRef(explorerRotate);
  explorerRotateRef.current = explorerRotate;
  const holdActiveRef = useRef(false);
  const manualHeightOverrideRef = useRef(false);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string) => {
    setSavedNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setSavedNotice(null), 1800);
  }, []);

  const applyHeight = useCallback((cm: number, presetId: MemoryPreset['id'] | null = null) => {
    const clamped = clampHeightCm(cm);
    manualHeightOverrideRef.current = true;
    engineRef.current?.notifyManualHeightOverride();
    setTargetHeightCm(clamped);
    setActivePresetId(presetId);
    engineRef.current?.setTargetHeightCm(clamped);
  }, []);

  const cycleMemoryPreset = useCallback(() => {
    const order: MemoryPreset['id'][] = ['sitting', 'custom1', 'standing'];
    const currentIdx = activePresetRef.current ? order.indexOf(activePresetRef.current) : -1;
    const nextId = order[(currentIdx + 1) % order.length];
    const nextCm = presetValuesRef.current[nextId];
    applyHeight(nextCm, nextId);
    engineRef.current?.flashMemoryButton();
  }, [applyHeight]);

  // Computes continuous scroll position across the 8 editorial chapters
  const syncCameraFromScroll = useCallback(() => {
    if (interactiveRef.current || !engineRef.current) return;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const overallProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    setScrollProgress(overallProgress);

    const sections = SCENE_CHAPTERS.map((ch) => ({
      id: ch.id,
      el: document.getElementById(`section-${ch.id}`),
    })).filter((item): item is { id: SceneId; el: HTMLElement } => Boolean(item.el));

    if (sections.length === 0) return;

    const probeY = window.scrollY + window.innerHeight * 0.45;

    // Detect when user is inside the dedicated 3D View Explorer section
    const viewsEl = document.getElementById('section-views');
    if (viewsEl) {
      const vTop = viewsEl.offsetTop;
      const vBot = vTop + viewsEl.offsetHeight;
      const inViews = probeY >= vTop && probeY <= vBot;
      setViewsSectionActive(inViews);
      if (inViews) {
        const viewDef = EXPLORER_VIEWS.find((v) => v.id === explorerViewIdRef.current) ?? EXPLORER_VIEWS[0];
        engineRef.current.setExplorerView(
          true,
          viewDef,
          explorerExplodedRef.current,
          explorerRotateRef.current,
        );
        return;
      }
      engineRef.current.setExplorerView(false);
    }

    const centers = sections.map((s) => ({
      id: s.id,
      top: s.el.offsetTop,
      height: s.el.offsetHeight,
      center: s.el.offsetTop + s.el.offsetHeight * 0.5,
    }));

    let fromIdx = 0;
    let toIdx = 0;
    let blendT = 0;

    if (probeY <= centers[0].center) {
      fromIdx = 0;
      toIdx = 0;
      blendT = 0;
    } else if (probeY >= centers[centers.length - 1].center) {
      fromIdx = centers.length - 1;
      toIdx = centers.length - 1;
      blendT = 0;
    } else {
      for (let i = 0; i < centers.length - 1; i++) {
        if (probeY >= centers[i].center && probeY <= centers[i + 1].center) {
          fromIdx = i;
          toIdx = i + 1;
          blendT = (probeY - centers[i].center) / Math.max(1, centers[i + 1].center - centers[i].center);
          break;
        }
      }
    }

    const dominant = blendT < 0.5 ? centers[fromIdx].id : centers[toIdx].id;
    setActiveSceneId(dominant);

    // Compute progress through the Height Adjustment section to animate legs 73 -> 118 cm on scroll
    const heightSec = centers.find((c) => c.id === 'height');
    let heightProgress: number | undefined;
    if (heightSec) {
      const start = heightSec.top - window.innerHeight * 0.2;
      const end = heightSec.top + heightSec.height - window.innerHeight * 0.55;
      if (window.scrollY >= start && window.scrollY <= end) {
        heightProgress = Math.max(0, Math.min(1, (window.scrollY - start) / Math.max(1, end - start)));
      } else {
        manualHeightOverrideRef.current = false;
      }
    }

    engineRef.current.applyScrollFrame(
      centers[fromIdx].id,
      centers[toIdx].id,
      blendT,
      heightProgress,
      manualHeightOverrideRef.current,
    );
  }, []);

  const handleScrollToSection = useCallback((id: SceneId) => {
    const el = document.getElementById(`section-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleEnterExplore = useCallback((sceneId: SceneId = 'overview') => {
    setInteractiveMode(true);
    setActiveSceneId(sceneId);
    setActiveHotspotId(null);
    const ch = SCENE_CHAPTERS.find((c) => c.id === sceneId);
    setDimensionsEnabled(Boolean(ch?.showDimensions));
    document.body.style.overflow = 'hidden';
    engineRef.current?.setInteractiveMode(true);
    engineRef.current?.goToScene(sceneId, false);
  }, []);

  const handleExitExplore = useCallback(() => {
    setInteractiveMode(false);
    setActiveHotspotId(null);
    document.body.style.overflow = '';
    engineRef.current?.setInteractiveMode(false);
    // Sync camera cleanly to wherever page scroll currently rests
    window.requestAnimationFrame(() => syncCameraFromScroll());
  }, [syncCameraFromScroll]);

  const handleSelectExplorerView = useCallback((id: ExplorerViewId) => {
    setExplorerViewId(id);
    const viewDef = EXPLORER_VIEWS.find((v) => v.id === id) ?? EXPLORER_VIEWS[0];
    engineRef.current?.setExplorerView(
      true,
      viewDef,
      explorerExplodedRef.current,
      explorerRotateRef.current,
    );
  }, []);

  const handleToggleExplorerExploded = useCallback(() => {
    setExplorerExploded((prev) => {
      const next = !prev;
      const viewDef = EXPLORER_VIEWS.find((v) => v.id === explorerViewIdRef.current) ?? EXPLORER_VIEWS[0];
      engineRef.current?.setExplorerView(true, viewDef, next, explorerRotateRef.current);
      return next;
    });
  }, []);

  const handleToggleExplorerRotate = useCallback(() => {
    setExplorerRotate((prev) => {
      const next = !prev;
      const viewDef = EXPLORER_VIEWS.find((v) => v.id === explorerViewIdRef.current) ?? EXPLORER_VIEWS[0];
      engineRef.current?.setExplorerView(true, viewDef, explorerExplodedRef.current, next);
      return next;
    });
  }, []);

  const handleTopNavSelect = useCallback(
    (id: SceneId | 'views') => {
      if (id === 'views') {
        if (interactiveMode) {
          handleExitExplore();
        }
        window.requestAnimationFrame(() => {
          document.getElementById('section-views')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        return;
      }
      if (interactiveMode) {
        setActiveSceneId(id);
        setActiveHotspotId(null);
        const chapter = SCENE_CHAPTERS.find((c) => c.id === id);
        setDimensionsEnabled(Boolean(chapter?.showDimensions));
        engineRef.current?.goToScene(id, false);
      } else {
        handleScrollToSection(id);
      }
    },
    [handleExitExplore, handleScrollToSection, interactiveMode],
  );

  const handleSelectSceneInDock = useCallback((id: SceneId) => {
    setActiveSceneId(id);
    setActiveHotspotId(null);
    const chapter = SCENE_CHAPTERS.find((c) => c.id === id);
    if (chapter) {
      setDimensionsEnabled(Boolean(chapter.showDimensions));
    }
    engineRef.current?.goToScene(id, false);
  }, []);

  const handleStepScene = useCallback(
    (delta: -1 | 1) => {
      const idx = SCENE_CHAPTERS.findIndex((c) => c.id === activeSceneId);
      const next = (idx + delta + SCENE_CHAPTERS.length) % SCENE_CHAPTERS.length;
      const nextId = SCENE_CHAPTERS[next].id;
      if (interactiveMode) {
        handleSelectSceneInDock(nextId);
      } else {
        handleScrollToSection(nextId);
      }
    },
    [activeSceneId, handleScrollToSection, handleSelectSceneInDock, interactiveMode],
  );

  const handleSelectHotspot = useCallback((id: string) => {
    setActiveHotspotId(id);
    engineRef.current?.focusHotspot(id);
  }, []);

  const handleDismissHotspot = useCallback(() => {
    setActiveHotspotId(null);
    engineRef.current?.focusHotspot(null);
  }, []);

  const handleSavePreset = useCallback(
    (id: MemoryPreset['id']) => {
      const val = Math.round(targetHeightRef.current);
      setPresetValues((prev) => {
        const next = { ...prev, [id]: val };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      setActivePresetId(id);
      const preset = DEFAULT_MEMORY_PRESETS.find((p) => p.id === id);
      showNotice(`Saved ${val} cm to ${preset?.shortLabel ?? id}`);
    },
    [showNotice],
  );

  // Initialize Three.js ShowroomEngine once inside isolated fixed viewport container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new ShowroomEngine(mount, {
      onLoadProgress: (pct) => setLoadProgress(pct),
      onReady: () => {
        setIsLoaded(true);
      },
      onIntroComplete: () => {
        setIntroFinished(true);
      },
      onHeightUpdate: (cm) => {
        setHeightCm(cm);
        if (holdActiveRef.current || !interactiveRef.current) {
          setTargetHeightCm(cm);
        }
      },
      onAssembleUpdate: (progress, phase) => {
        setAssembleProgress(progress);
        setAssemblePhase(phase);
      },
      onProjectedHotspots: (markers) => {
        setProjectedHotspots(markers);
      },
      onProjectedDimensions: (labels) => {
        setProjectedDimensions(labels);
      },
      onControllerClick: (action) => {
        if (action === 'up') {
          applyHeight(targetHeightRef.current + 3, null);
        } else if (action === 'down') {
          applyHeight(targetHeightRef.current - 3, null);
        } else if (action === 'm') {
          cycleMemoryPreset();
        }
      },
      onWebGLContextLost: () => setContextLost(true),
      onWebGLContextRestored: () => setContextLost(false),
    });

    engineRef.current = engine;
    // Set straight to hero overview lighting so scrolling works effortlessly right away
    engine.skipIntro();
    setIntroFinished(true);
    syncCameraFromScroll();

    return () => {
      document.body.style.overflow = '';
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [applyHeight, cycleMemoryPreset, syncCameraFromScroll]);

  // Listen to scroll + resize to smoothly choreograph the sticky 3D showroom
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (interactiveRef.current) return;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        syncCameraFromScroll();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [syncCameraFromScroll]);

  // Keyboard shortcuts for interactive 3D mode and the 3D View Explorer section
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!interactiveMode) {
        if (viewsSectionActive && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          const idx = Math.max(0, EXPLORER_VIEWS.findIndex((v) => v.id === explorerViewIdRef.current));
          const delta = e.key === 'ArrowRight' ? 1 : -1;
          const next = EXPLORER_VIEWS[(idx + delta + EXPLORER_VIEWS.length) % EXPLORER_VIEWS.length];
          handleSelectExplorerView(next.id);
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepScene(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepScene(-1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        applyHeight(targetHeightRef.current + 2, null);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        applyHeight(targetHeightRef.current - 2, null);
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (activeHotspotId) handleDismissHotspot();
        else handleExitExplore();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeHotspotId,
    applyHeight,
    handleDismissHotspot,
    handleExitExplore,
    handleSelectExplorerView,
    handleStepScene,
    interactiveMode,
    viewsSectionActive,
  ]);

  return (
    <div className={`relative w-full bg-[#090a0c] ${interactiveMode ? 'h-screen overflow-hidden' : 'min-h-screen'}`}>
      {/* Sticky full-viewport WebGL 3D showroom behind scrollable storytelling chapters */}
      <div
        ref={canvasMountRef}
        className={`fixed inset-0 z-0 h-screen w-screen ${
          interactiveMode ? 'pointer-events-auto touch-none' : 'pointer-events-none'
        }`}
        aria-label="Interactive 3D Furnoone Gaming Desk Showroom"
      />

      {/* Graceful WebGL context-lost fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090a0c]/95 px-6 text-center">
          <div className="max-w-sm space-y-3 border border-white/15 bg-[#121317] p-6">
            <h2 className="text-lg font-semibold text-[#f4f4f2]">3D Display Paused</h2>
            <p className="text-sm text-[#a8abb2]">
              The graphics context was interrupted. Wait a moment or reload to continue exploring.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20"
            >
              Reload Showroom
            </button>
          </div>
        </div>
      )}

      {/* Preloader */}
      <Loader progress={loadProgress} visible={!isLoaded} />

      {/* Sticky 3-zone header with scroll progress line, Cart trigger, and Explore 3D toggle */}
      <TopBar
        activeSceneId={!interactiveMode && viewsSectionActive ? 'views' : activeSceneId}
        visible={introFinished}
        interactiveMode={interactiveMode}
        scrollProgress={scrollProgress}
        cartCount={cartCount}
        user={user}
        onSelectScene={handleTopNavSelect}
        onToggleInteractive={() => {
          if (interactiveMode) handleExitExplore();
          else handleEnterExplore(activeSceneId);
        }}
        onOpenCart={() => setCartOpen(true)}
        onOpenLogin={() => openLogin('Sign in to manage your account and place orders.')}
        onSignOut={handleSignOut}
      />

      {/* Projected 3D technical dimension callout labels (visible on Specs chapter or Dims toggle) */}
      {introFinished && <DimensionLabels labels={projectedDimensions} />}

      {/* SCROLLABLE EDITORIAL WEBSITE FLOW */}
      {!interactiveMode && (
        <ScrollSections
          heightCm={heightCm}
          targetHeightCm={targetHeightCm}
          presetValues={presetValues}
          activePresetId={activePresetId}
          savedNotice={savedNotice}
          assembleProgress={assembleProgress}
          assemblePhase={assemblePhase}
          heroAssembleMode={heroAssembleMode}
          heroRotateEnabled={heroRotateEnabled}
          onChangeHeroAssembleMode={(mode) => {
            setHeroAssembleMode(mode);
            engineRef.current?.setHeroAssembleMode(mode);
          }}
          onToggleHeroRotate={() => {
            setHeroRotateEnabled((prev) => {
              const next = !prev;
              engineRef.current?.setHeroRotate(next);
              return next;
            });
          }}
          explorerViewId={explorerViewId}
          explorerExploded={explorerExploded}
          explorerRotate={explorerRotate}
          viewsSectionActive={viewsSectionActive}
          onSelectExplorerView={handleSelectExplorerView}
          onToggleExplorerExploded={handleToggleExplorerExploded}
          onToggleExplorerRotate={handleToggleExplorerRotate}
          onEnterExplore={handleEnterExplore}
          onScrollToSection={handleScrollToSection}
          onAdjustHeightDelta={(d) => applyHeight(targetHeightRef.current + d, null)}
          onHeightSliderChange={(cm) => applyHeight(cm, null)}
          onSelectPreset={(id) => applyHeight(presetValues[id], id)}
          onSavePreset={handleSavePreset}
          onCycleMemory={cycleMemoryPreset}
          onAddToCart={handleAddToCart}
          onAddCatalogProduct={handleAddCatalogProduct}
          onOpenCart={() => setCartOpen(true)}
          activeVariantId={activeVariantId}
          onSelectVariant={handleSelectVariant}
        />
      )}

      {/* Slide-over Cart Drawer (gated behind Pip Login to place orders) */}
      <CartDrawer
        open={cartOpen}
        items={cartItems}
        user={user}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onRequestLogin={() => openLogin('Sign in to confirm your details and place this order.')}
        onSignOut={handleSignOut}
      />

      {/* Interactive Pip Robot Sign-In Modal */}
      <PipLoginModal
        open={loginOpen}
        reason={loginReason}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      {/* FREE 3D EXPLORE MODE OVERLAYS (360° orbit + Hotspots + Collapsible Dock) */}
      {interactiveMode && introFinished && (
        <>
          <Hotspots
            markers={projectedHotspots}
            activeId={activeHotspotId}
            enabled={hotspotsEnabled}
            onSelect={handleSelectHotspot}
          />

          <FeaturePanel
            sceneId={activeSceneId}
            activeHotspotId={activeHotspotId}
            heightCm={heightCm}
            visible
            onDismissHotspot={handleDismissHotspot}
            onStepScene={handleStepScene}
            onAdjustHeightDelta={(d) => applyHeight(targetHeightRef.current + d, null)}
            onCycleMemory={cycleMemoryPreset}
          />

          <ControlDock
            collapsed={dockCollapsed}
            onToggleCollapsed={() => setDockCollapsed((p) => !p)}
            activeSceneId={activeSceneId}
            onSelectScene={handleSelectSceneInDock}
            heightCm={heightCm}
            targetHeightCm={targetHeightCm}
            onHeightSliderChange={(cm) => applyHeight(cm, null)}
            onHoldDirection={(dir) => {
              holdActiveRef.current = dir !== 0;
              engineRef.current?.setHoldDirection(dir);
              if (dir !== 0) setActivePresetId(null);
            }}
            presets={DEFAULT_MEMORY_PRESETS}
            presetValues={presetValues}
            activePresetId={activePresetId}
            onSelectPreset={(id) => applyHeight(presetValues[id], id)}
            onSavePreset={handleSavePreset}
            hotspotsEnabled={hotspotsEnabled}
            onToggleHotspots={() => setHotspotsEnabled((p) => !p)}
            dimensionsEnabled={dimensionsEnabled}
            onToggleDimensions={() => {
              setDimensionsEnabled((prev) => {
                const next = !prev;
                engineRef.current?.toggleDimensions(next);
                return next;
              });
            }}
            autoRotateEnabled={autoRotateEnabled}
            onToggleAutoRotate={() => {
              setAutoRotateEnabled((prev) => {
                const next = !prev;
                engineRef.current?.toggleAutoRotate(next);
                return next;
              });
            }}
            onZoomIn={() => engineRef.current?.zoomBy(0.78)}
            onZoomOut={() => engineRef.current?.zoomBy(1.26)}
            savedNotice={savedNotice}
          />
        </>
      )}
    </div>
  );
}
