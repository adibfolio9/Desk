import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Compass,
  Layers,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCw,
  Save,
  ShoppingBag,
} from 'lucide-react';
import type { HeroAssembleMode } from '../showroom/showroom';
import {
  DEFAULT_MEMORY_PRESETS,
  DESK_SPECS,
  DIMENSION_LABELS,
  TECHNICAL_SPECS,
  type CatalogProduct,
  type ExplorerViewId,
  type MemoryPreset,
  type SceneId,
} from '../content';
import { cmToFeet } from '../showroom/util';
import { CollectionSection } from './CollectionSection';
import { ViewExplorerSection } from './ViewExplorerSection';

interface ScrollSectionsProps {
  heightCm: number;
  targetHeightCm: number;
  presetValues: Record<MemoryPreset['id'], number>;
  activePresetId: MemoryPreset['id'] | null;
  savedNotice: string | null;
  assembleProgress: number;
  assemblePhase: 'exploded' | 'assembling' | 'assembled' | 'disassembling';
  heroAssembleMode: HeroAssembleMode;
  heroRotateEnabled: boolean;
  onChangeHeroAssembleMode: (mode: HeroAssembleMode) => void;
  onToggleHeroRotate: () => void;
  explorerViewId: ExplorerViewId;
  explorerExploded: boolean;
  explorerRotate: boolean;
  viewsSectionActive: boolean;
  onSelectExplorerView: (id: ExplorerViewId) => void;
  onToggleExplorerExploded: () => void;
  onToggleExplorerRotate: () => void;
  onEnterExplore: (sceneId?: SceneId) => void;
  onScrollToSection: (id: SceneId) => void;
  onAdjustHeightDelta: (deltaCm: number) => void;
  onHeightSliderChange: (cm: number) => void;
  onSelectPreset: (id: MemoryPreset['id']) => void;
  onSavePreset: (id: MemoryPreset['id']) => void;
  onCycleMemory: () => void;
  onAddToCart: (qty: number) => void;
  onAddCatalogProduct: (product: CatalogProduct, qty?: number) => void;
  onOpenCart: () => void;
}

export function ScrollSections({
  heightCm,
  targetHeightCm,
  presetValues,
  activePresetId,
  savedNotice,
  assembleProgress,
  assemblePhase,
  heroAssembleMode,
  heroRotateEnabled,
  onChangeHeroAssembleMode,
  onToggleHeroRotate,
  explorerViewId,
  explorerExploded,
  explorerRotate,
  viewsSectionActive,
  onSelectExplorerView,
  onToggleExplorerExploded,
  onToggleExplorerRotate,
  onEnterExplore,
  onScrollToSection,
  onAdjustHeightDelta,
  onHeightSliderChange,
  onSelectPreset,
  onSavePreset,
  onCycleMemory,
  onAddToCart,
  onAddCatalogProduct,
  onOpenCart,
}: ScrollSectionsProps) {
  const displayCm = Math.round(heightCm);
  const displayFt = cmToFeet(heightCm);
  const [orderQty, setOrderQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = () => {
    onAddToCart(orderQty);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 2000);
  };

  return (
    <main className="relative z-10 w-full pointer-events-none">
      {/* 01 — HERO OVERVIEW (Rotating Table Assemble View + minimal editorial lockup) */}
      <section
        id="section-overview"
        data-scene="overview"
        className="relative flex min-h-screen w-full flex-col items-center justify-end px-6 pb-10 pt-24 text-center md:px-14 md:pb-12"
      >
        <div className="pointer-events-auto flex max-w-2xl flex-col items-center space-y-3">
          <p className="font-mono-tech text-[11px] tracking-[0.22em] text-[#b4b7be]">
            {DESK_SPECS.brand} · Rotating Assemble View
          </p>

          <h1
            className="text-[clamp(1.95rem,4.4vw,3.45rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            BUILT TO ELEVATE YOUR GAME.
          </h1>

          {/* Compact Assembly Progress Hairline */}
          <div className="flex w-full max-w-[280px] flex-col items-center gap-1.5 pt-0.5">
            <div className="flex w-full items-center justify-between font-mono-tech text-[10.5px] text-[#b4b7be]">
              <span>
                {assemblePhase === 'exploded'
                  ? 'Exploded View'
                  : assemblePhase === 'assembling'
                    ? 'Assembling'
                    : assemblePhase === 'disassembling'
                      ? 'Exploding'
                      : 'Assembled'}
              </span>
              <span className="text-[#f4f4f2]">{Math.round(assembleProgress * 100)}%</span>
            </div>
            <div className="h-[2px] w-full overflow-hidden bg-white/15">
              <div
                className="h-full bg-[#f4f4f2] transition-[width] duration-75 ease-linear"
                style={{ width: `${Math.round(assembleProgress * 100)}%` }}
              />
            </div>
          </div>

          {/* Interactive Assemble Mode + Rotation Controls */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => onChangeHeroAssembleMode(heroAssembleMode === 'auto' ? 'assembled' : 'auto')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                heroAssembleMode === 'auto'
                  ? 'border-white/70 bg-white text-[#090a0c]'
                  : 'border-white/20 bg-[#0c0d10]/85 text-[#d6d8dd] hover:border-white/45 hover:text-white'
              }`}
            >
              {heroAssembleMode === 'auto' ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
              {heroAssembleMode === 'auto' ? 'Auto Loop' : 'Play Loop'}
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeHeroAssembleMode(heroAssembleMode === 'exploded' ? 'assembled' : 'exploded')
              }
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                heroAssembleMode === 'exploded'
                  ? 'border-white/70 bg-white text-[#090a0c]'
                  : 'border-white/20 bg-[#0c0d10]/85 text-[#d6d8dd] hover:border-white/45 hover:text-white'
              }`}
            >
              <Layers className="h-3 w-3" />
              {heroAssembleMode === 'exploded' ? 'Assemble' : 'Explode'}
            </button>
            <button
              type="button"
              aria-pressed={heroRotateEnabled}
              onClick={onToggleHeroRotate}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                heroRotateEnabled
                  ? 'border-white/40 bg-white/12 text-[#f4f4f2]'
                  : 'border-white/18 bg-[#0c0d10]/85 text-[#9ea2aa] hover:border-white/40 hover:text-white'
              }`}
            >
              <RotateCw className="h-3 w-3" />
              Rotate
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1.5">
            <button
              type="button"
              onClick={() => onEnterExplore('overview')}
              className="inline-flex items-center gap-2 whitespace-nowrap bg-[#f4f4f2] px-5 py-2.5 text-[12.5px] font-medium text-[#090a0c] hover:bg-white transition-colors"
            >
              <Compass className="h-4 w-4" />
              Explore in 3D
            </button>
            <button
              type="button"
              onClick={() => onAddToCart(1)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap border border-white/25 bg-[#0c0d10]/80 px-4 py-2.5 text-[12.5px] font-medium text-[#f4f4f2] hover:border-white/55 hover:bg-white/12 transition-colors"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add to Cart
            </button>
            <button
              type="button"
              onClick={() => onScrollToSection('design')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 text-[12.5px] font-medium text-[#b4b7be] hover:text-white transition-colors"
            >
              Discover
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* CURATED DESK COLLECTION GRID (1 Hero Product + 4 sibling table models) */}
      <CollectionSection
        onAddProduct={onAddCatalogProduct}
        onEnterExplore={onEnterExplore}
        onOpenCart={onOpenCart}
      />

      {/* INTERACTIVE 3D VIEW EXPLORER (Switch between 9 camera angles live inside the page) */}
      <ViewExplorerSection
        activeViewId={explorerViewId}
        exploded={explorerExploded}
        rotateEnabled={explorerRotate}
        dockVisible={viewsSectionActive}
        onSelectView={onSelectExplorerView}
        onToggleExploded={onToggleExplorerExploded}
        onToggleRotate={onToggleExplorerRotate}
        onEnterExplore={onEnterExplore}
      />

      {/* 02 — STEALTH SCULPTED LEGS */}
      <section
        id="section-design"
        data-scene="design"
        className="flex min-h-[96vh] w-full items-center justify-end px-6 py-24 md:px-14"
      >
        <div className="pointer-events-auto max-w-[400px] space-y-4 border border-white/10 bg-[#0b0c0f]/82 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">01. Design & Structure</p>
          <h2
            className="text-[clamp(1.6rem,2.8vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            STEALTH SCULPTED LEGS.
          </h2>
          <p className="text-[14.5px] leading-[1.6] text-[#b8bcc4]">
            Precision-shaped metal supports with a streamlined architectural profile. Concave sculpted
            feet taper smoothly into faceted tips anchored by adjustable floor-leveling pads.
          </p>
          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-[12px] text-[#9ea2aa]">
            <span className="font-mono-tech">Dual telescopic columns</span>
            <button
              type="button"
              onClick={() => onEnterExplore('design')}
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#f4f4f2] hover:underline"
            >
              Inspect legs
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 03 — CARBON FIBRE DESKTOP */}
      <section
        id="section-desktop"
        data-scene="desktop"
        className="flex min-h-[96vh] w-full items-center justify-start px-6 py-24 md:px-14"
      >
        <div className="pointer-events-auto max-w-[410px] space-y-4 border border-white/10 bg-[#0b0c0f]/82 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">02. Ergonomic Surface</p>
          <h2
            className="text-[clamp(1.6rem,2.8vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            ENGINEERED SURFACE.
          </h2>
          <p className="text-[14.5px] leading-[1.6] text-[#b8bcc4]">
            A distinctive carbon-fibre-style finish paired with an asymmetric ergonomic front contour,
            curved cut-out, and refined edge weave built for focused workspace comfort.
          </p>
          <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 font-mono-tech">
            <div>
              <div className="text-[16px] font-medium text-[#f4f4f2]">160 cm</div>
              <div className="text-[10.5px] text-[#8d929b]">Length (A)</div>
            </div>
            <div>
              <div className="text-[16px] font-medium text-[#f4f4f2]">60 cm</div>
              <div className="text-[10.5px] text-[#8d929b]">Depth (B)</div>
            </div>
            <div>
              <div className="text-[16px] font-medium text-[#f4f4f2]">75 cm</div>
              <div className="text-[10.5px] text-[#8d929b]">Wide side (C)</div>
            </div>
          </div>
        </div>
      </section>

      {/* 04 — WIRELESS & USB-A CHARGING */}
      <section
        id="section-charging"
        data-scene="charging"
        className="flex min-h-[96vh] w-full items-center justify-end px-6 py-24 md:px-14"
      >
        <div className="pointer-events-auto max-w-[400px] space-y-4 border border-white/10 bg-[#0b0c0f]/82 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">03. Integrated Power</p>
          <h2
            className="text-[clamp(1.6rem,2.8vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            POWER WITHIN REACH.
          </h2>
          <p className="text-[14.5px] leading-[1.6] text-[#b8bcc4]">
            Flush-mounted wireless charging sits cleanly inside the desktop surface alongside an
            integrated USB-A port to keep compatible devices topped up without clutter.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-4 font-mono-tech text-[11.5px] text-[#d6d8dd]">
            <span>{DESK_SPECS.charging}</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>{DESK_SPECS.usb} connectivity</span>
          </div>
        </div>
      </section>

      {/* 05 — DIGITAL CONTROL PANEL */}
      <section
        id="section-controls"
        data-scene="controls"
        className="flex min-h-[96vh] w-full items-center justify-start px-6 py-24 md:px-14"
      >
        <div className="pointer-events-auto max-w-[420px] space-y-4 border border-white/10 bg-[#0b0c0f]/84 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">04. Digital Controller</p>
          <h2
            className="text-[clamp(1.6rem,2.8vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            PRECISION HEIGHT CONTROL.
          </h2>
          <p className="text-[14.5px] leading-[1.6] text-[#b8bcc4]">
            Mounted discreetly beneath the front-right edge with tactile Up, Down, and Memory buttons
            paired with a live red digital numerical readout.
          </p>

          {/* Live interactive preview buttons synced with the 3D LED display */}
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => onAdjustHeightDelta(3)}
              className="inline-flex items-center gap-1 whitespace-nowrap border border-white/20 bg-white/6 px-3 py-2 text-[12px] font-medium text-[#f4f4f2] hover:bg-white/14 transition-colors"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              Up
            </button>
            <button
              type="button"
              onClick={() => onAdjustHeightDelta(-3)}
              className="inline-flex items-center gap-1 whitespace-nowrap border border-white/20 bg-white/6 px-3 py-2 text-[12px] font-medium text-[#f4f4f2] hover:bg-white/14 transition-colors"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              Down
            </button>
            <button
              type="button"
              onClick={onCycleMemory}
              className="whitespace-nowrap border border-white/20 bg-white/6 px-3 py-2 text-[12px] font-medium text-[#f4f4f2] hover:bg-white/14 transition-colors"
            >
              Memory (M)
            </button>
            <span className="ml-auto font-mono-tech text-[16px] font-medium text-[#ef4444]">
              {displayCm} cm
            </span>
          </div>
        </div>
      </section>

      {/* 06 — INTEGRATED ACCESSORIES */}
      <section
        id="section-accessories"
        data-scene="accessories"
        className="flex min-h-[96vh] w-full items-center justify-end px-6 py-24 md:px-14"
      >
        <div className="pointer-events-auto max-w-[400px] space-y-4 border border-white/10 bg-[#0b0c0f]/82 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">05. Integrated Accessories</p>
          <h2
            className="text-[clamp(1.6rem,2.8vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            YOUR GEAR. WITHIN REACH.
          </h2>
          <p className="text-[14.5px] leading-[1.6] text-[#b8bcc4]">
            A curved ribbed headphone hook and open-grid wraparound cup holder mount cleanly beneath
            the front edge, keeping your desktop clear while keeping essentials close.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-4 font-mono-tech text-[11.5px] text-[#d6d8dd]">
            <span>Headphone hook</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>Cup holder</span>
          </div>
        </div>
      </section>

      {/* 07 — ELECTRIC HEIGHT ADJUSTMENT (Scroll-driven 73 cm -> 118 cm simulation) */}
      <section
        id="section-height"
        data-scene="height"
        className="flex min-h-[118vh] w-full items-center justify-start px-6 py-28 md:px-14"
      >
        <div className="pointer-events-auto max-w-[430px] space-y-5 border border-white/12 bg-[#0b0c0f]/86 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">06. Height Simulation</p>
          <h2
            className="text-[clamp(1.6rem,2.8vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            FIND YOUR PERFECT HEIGHT.
          </h2>
          <p className="text-[14.5px] leading-[1.6] text-[#b8bcc4]">
            Single motor electric elevation moves smoothly from 73 cm to 118 cm (2.4 ft to 3.9 ft) at
            1 ft per 15 seconds, lifting up to 80 kg while keeping both columns perfectly level.
          </p>

          {/* Live Readout + Slider */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-baseline justify-between font-mono-tech">
              <span className="text-[28px] font-medium tracking-tight text-[#f4f4f2]">
                {displayCm} <span className="text-[14px] text-[#9ea2aa]">cm</span>
              </span>
              <span className="text-[12.5px] text-[#9ea2aa]">{displayFt} ft</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono-tech text-[11px] text-[#7e838c]">73</span>
              <input
                type="range"
                aria-label="Adjust desk height"
                min={DESK_SPECS.minHeightCm}
                max={DESK_SPECS.maxHeightCm}
                step={0.5}
                value={targetHeightCm}
                onChange={(e) => onHeightSliderChange(Number(e.target.value))}
                className="desk-slider"
              />
              <span className="font-mono-tech text-[11px] text-[#7e838c]">118</span>
            </div>

            {/* Memory Presets */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {DEFAULT_MEMORY_PRESETS.map((p) => {
                const active = activePresetId === p.id;
                return (
                  <div key={p.id} className="inline-flex items-stretch">
                    <button
                      type="button"
                      onClick={() => onSelectPreset(p.id)}
                      className={`whitespace-nowrap border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                        active
                          ? 'border-white bg-white text-[#090a0c]'
                          : 'border-white/18 bg-transparent text-[#c9cbd1] hover:border-white/40 hover:text-white'
                      }`}
                    >
                      {p.shortLabel}
                      <span className="ml-1.5 font-mono-tech text-[10px] opacity-75">
                        {Math.round(presetValues[p.id])}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Save current height to ${p.label}`}
                      title={`Save ${displayCm} cm to ${p.label}`}
                      onClick={() => onSavePreset(p.id)}
                      className="inline-flex items-center justify-center border border-l-0 border-white/18 px-1.5 text-[#9ea2aa] hover:bg-white/10 hover:text-white transition-colors"
                    >
                      <Save className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
            {savedNotice && (
              <p className="font-mono-tech text-[11px] text-[#d6d8dd]">{savedNotice}</p>
            )}
          </div>
        </div>
      </section>

      {/* ADD TO CART SECTION (in between Height Simulation & Technical Specifications) */}
      <section
        id="section-order"
        data-scene="overview"
        className="flex min-h-[88vh] w-full items-center justify-end px-6 py-24 md:px-14"
      >
        <div className="pointer-events-auto w-full max-w-[440px] space-y-5 border border-white/15 bg-[#0b0c0f]/90 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">Showroom Order</p>

          <div className="space-y-2">
            <h2
              className="text-[clamp(1.65rem,2.8vw,2.2rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
              style={{ textWrap: 'balance' }}
            >
              ADD TO YOUR WORKSPACE.
            </h2>
            <p className="text-[13.5px] leading-[1.55] text-[#b4b7be]">
              {DESK_SPECS.brand} {DESK_SPECS.model}
            </p>
          </div>

          <ul className="space-y-2 border-y border-white/10 py-4 text-[13px] text-[#d6d8dd]">
            <li className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/75" />
              <span>160 × 60/75 cm carbon-fibre-style desktop</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/75" />
              <span>Single motor lift · 73–118 cm · 80 kg capacity</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/75" />
              <span>Integrated wireless charging &amp; USB-A port</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/75" />
              <span>Digital display controller with memory presets</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/75" />
              <span>Headphone hook &amp; cup holder included</span>
            </li>
          </ul>

          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="block font-mono-tech text-[10.5px] text-[#8d929b]">Quantity</span>
              <div className="mt-1 inline-flex items-center border border-white/18">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setOrderQty((q) => Math.max(1, q - 1))}
                  className="inline-flex h-9 w-9 items-center justify-center text-[#d6d8dd] hover:bg-white/10 transition-colors"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[38px] text-center font-mono-tech text-[13px] text-[#f4f4f2]">
                  {orderQty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setOrderQty((q) => Math.min(10, q + 1))}
                  className="inline-flex h-9 w-9 items-center justify-center text-[#d6d8dd] hover:bg-white/10 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-right">
              <span className="block font-mono-tech text-[10.5px] text-[#8d929b]">Availability</span>
              <span className="mt-1 block text-[13px] font-medium text-[#f4f4f2]">
                Price on request
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap bg-[#f4f4f2] px-5 py-3 text-[13px] font-medium text-[#090a0c] hover:bg-white transition-colors"
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4" />
                  Added to Cart
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  Add to Cart
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              className="whitespace-nowrap border border-white/22 bg-transparent px-4 py-3 text-[13px] font-medium text-[#f4f4f2] hover:border-white/50 hover:bg-white/8 transition-colors"
            >
              View Cart
            </button>
          </div>

          <p className="text-[11.5px] text-[#7e838c]">
            Pricing and delivery options are confirmed after submitting your cart request.
          </p>
        </div>
      </section>

      {/* 08 — DIMENSIONS & TECHNICAL SPECIFICATIONS */}
      <section
        id="section-specifications"
        data-scene="specifications"
        className="flex min-h-screen w-full items-center justify-start px-6 py-24 md:px-14"
      >
        <div className="pointer-events-auto w-full max-w-[460px] space-y-5 border border-white/12 bg-[#0b0c0f]/88 p-7 md:p-8">
          <p className="font-mono-tech text-[11px] text-[#9ea2aa]">07. Technical Specifications</p>
          <h2
            className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            ENGINEERED FOR STABILITY.
          </h2>

          {/* Dimension Summary Strip */}
          <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-3.5 sm:grid-cols-4">
            {DIMENSION_LABELS.map((d) => (
              <div key={d.id}>
                <div className="font-mono-tech text-[13px] font-medium text-[#f4f4f2]">
                  {d.id} · {d.label}
                </div>
                <div className="text-[10.5px] text-[#8d929b]">{d.desc}</div>
              </div>
            ))}
          </div>

          <dl className="divide-y divide-white/8 text-[12.5px]">
            {TECHNICAL_SPECS.map((spec) => (
              <div key={spec.label} className="flex items-baseline justify-between gap-4 py-1.5">
                <dt className="text-[#9fa3ab]">{spec.label}</dt>
                <dd className="whitespace-nowrap font-mono-tech text-[#f4f4f2]">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 09 — CLOSING INTERACTIVE CTA & QUIET FOOTER */}
      <section className="relative flex min-h-[58vh] w-full flex-col justify-between bg-gradient-to-t from-[#090a0c] via-[#090a0c]/88 to-transparent px-6 pb-10 pt-24 md:px-14">
        <div className="pointer-events-auto mx-auto flex max-w-2xl flex-col items-center space-y-5 text-center">
          <h2
            className="text-[clamp(1.9rem,4vw,3.1rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[#f4f4f2]"
            style={{ textWrap: 'balance' }}
          >
            Inspect every angle in 360°.
          </h2>
          <p className="max-w-[46ch] text-[15px] leading-[1.6] text-[#b4b7be]">
            Switch into full interactive showroom mode to rotate freely, explore all nine feature
            hotspots, and simulate electric height presets up close.
          </p>
          <button
            type="button"
            onClick={() => onEnterExplore('overview')}
            className="inline-flex items-center gap-2 bg-[#f4f4f2] px-6 py-3 text-[13px] font-medium text-[#090a0c] hover:bg-white transition-colors"
          >
            <Compass className="h-4 w-4" />
            Launch Interactive 3D
          </button>
        </div>

        <footer className="pointer-events-auto mt-20 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-[#8d929b] md:flex-row">
          <div className="font-medium text-[#d6d8dd]">
            {DESK_SPECS.brand} — Interactive Product Showroom
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button type="button" onClick={() => onScrollToSection('overview')} className="hover:text-white">
              Overview
            </button>
            <button type="button" onClick={() => onScrollToSection('desktop')} className="hover:text-white">
              Desktop
            </button>
            <button type="button" onClick={() => onScrollToSection('charging')} className="hover:text-white">
              Charging
            </button>
            <button type="button" onClick={() => onScrollToSection('accessories')} className="hover:text-white">
              Accessories
            </button>
            <button type="button" onClick={() => onScrollToSection('specifications')} className="hover:text-white">
              Specifications
            </button>
          </div>
          <div className="font-mono-tech text-[11px] text-[#72767f]">
            Visual height simulation · 73–118 cm
          </div>
        </footer>
      </section>
    </main>
  );
}
