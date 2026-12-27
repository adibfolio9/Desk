export const DESK_SPECS = {
  brand: 'Furnoone',
  model: 'Height-Adjustable Electric Gaming Desk',
  minHeightCm: 73,
  maxHeightCm: 118,
  initialHeightCm: 90,
  minHeightFt: 2.4,
  maxHeightFt: 3.9,
  lengthCm: 160,
  depthNarrowCm: 60,
  depthWideCm: 75,
  motor: 'Single motor',
  maxLoadKg: 80,
  speedLabel: '1 ft / 15 seconds',
  charging: 'Wireless charging',
  usb: 'USB-A',
  controller: 'Digital display',
  memory: 'Memory presets',
  accessories: 'Headphone hook and cup holder',
} as const;

export type DeskVariantId = 'apex-160' | 'compact-120' | 'studio-180' | 'heritage-160';

export interface DeskVariantAppearance {
  scaleX: number;
  scaleZ: number;
  topTintHex: number;
  edgeTintHex: number;
  frameHex: number;
  footHex: number;
  topRoughness: number;
  topClearcoat: number;
  frameMetalness: number;
}

export interface DeskVariant {
  id: DeskVariantId;
  code: string;
  name: string;
  seriesLabel: string;
  headline: string;
  description: string;
  finish: string;
  swatchHex: string;
  dimensionsLabel: string;
  dimensionsSub: string;
  heightRangeLabel: string;
  loadLabel: string;
  powerLabel: string;
  powerSub: string;
  appearance: DeskVariantAppearance;
}

export const HERO_DESK_VARIANTS: DeskVariant[] = [
  {
    id: 'apex-160',
    code: '01',
    name: 'Apex Pro 160',
    seriesLabel: 'Flagship Series',
    headline: 'Built to elevate your game.',
    description:
      'Asymmetric carbon-fibre desktop with precision electric lift, sculpted steel legs, and flush wireless charging.',
    finish: 'Carbon Black',
    swatchHex: '#1f2329',
    dimensionsLabel: '160 × 75 cm',
    dimensionsSub: 'Ergonomic carbon-fibre top',
    heightRangeLabel: '73–118 cm',
    loadLabel: '80 kg',
    powerLabel: 'Wireless + USB-A',
    powerSub: 'Flush desktop module',
    appearance: {
      scaleX: 1.0,
      scaleZ: 1.0,
      topTintHex: 0xffffff,
      edgeTintHex: 0xffffff,
      frameHex: 0x16171a,
      footHex: 0x18191d,
      topRoughness: 0.72,
      topClearcoat: 0.42,
      frameMetalness: 0.68,
    },
  },
  {
    id: 'compact-120',
    code: '02',
    name: 'Stealth 120',
    seriesLabel: 'Compact Series',
    headline: 'Focused footprint, full lift.',
    description:
      'Streamlined desk proportions engineered for smaller rooms without sacrificing electric height presets or stability.',
    finish: 'Matte Slate',
    swatchHex: '#4f5b6d',
    dimensionsLabel: '120 × 60 cm',
    dimensionsSub: 'Compact matte slate surface',
    heightRangeLabel: '73–118 cm',
    loadLabel: '70 kg',
    powerLabel: 'Wireless + USB-A',
    powerSub: 'Low-profile edge power',
    appearance: {
      scaleX: 0.78,
      scaleZ: 0.88,
      topTintHex: 0xc2cde0,
      edgeTintHex: 0xaab7cc,
      frameHex: 0x262c38,
      footHex: 0x2b3341,
      topRoughness: 0.84,
      topClearcoat: 0.16,
      frameMetalness: 0.6,
    },
  },
  {
    id: 'studio-180',
    code: '03',
    name: 'Studio Wide 180',
    seriesLabel: 'Extended Series',
    headline: 'Room for every screen.',
    description:
      'Extended dual-monitor span paired with brushed silver steel columns and reinforced 95 kg lifting hardware.',
    finish: 'Brushed Silver',
    swatchHex: '#c4cbd6',
    dimensionsLabel: '180 × 75 cm',
    dimensionsSub: 'Wide studio surface',
    heightRangeLabel: '72–120 cm',
    loadLabel: '95 kg',
    powerLabel: 'Wireless + USB-A',
    powerSub: 'Dual-device ready',
    appearance: {
      scaleX: 1.12,
      scaleZ: 1.05,
      topTintHex: 0xe6ecf5,
      edgeTintHex: 0xd0d7e2,
      frameHex: 0x8e96a3,
      footHex: 0xa0a8b5,
      topRoughness: 0.64,
      topClearcoat: 0.36,
      frameMetalness: 0.86,
    },
  },
  {
    id: 'heritage-160',
    code: '04',
    name: 'Atelier 160',
    seriesLabel: 'Warm Edition',
    headline: 'Crafted warmth, quiet motion.',
    description:
      'Smoked walnut-toned finish paired with matte charcoal steel architecture for creator studios and home offices.',
    finish: 'Smoked Walnut',
    swatchHex: '#8d684a',
    dimensionsLabel: '160 × 75 cm',
    dimensionsSub: 'Smoked walnut finish',
    heightRangeLabel: '73–118 cm',
    loadLabel: '80 kg',
    powerLabel: 'Wireless + USB-A',
    powerSub: 'Concealed surface pad',
    appearance: {
      scaleX: 1.0,
      scaleZ: 1.0,
      topTintHex: 0xd8aa82,
      edgeTintHex: 0x9e7453,
      frameHex: 0x1d1a18,
      footHex: 0x24201c,
      topRoughness: 0.78,
      topClearcoat: 0.24,
      frameMetalness: 0.62,
    },
  },
];

export const TECHNICAL_SPECS = [
  { label: 'Motor', value: 'Single motor' },
  { label: 'Maximum lifting capacity', value: '80 kg' },
  { label: 'Adjustment speed', value: '1 ft / 15 seconds' },
  { label: 'Height adjustment', value: '73–118 cm (2.4–3.9 ft)' },
  { label: 'Desktop length (A)', value: '160 cm' },
  { label: 'Desktop depth (B)', value: '60 cm' },
  { label: 'Wider section depth (C)', value: '75 cm' },
  { label: 'Charging', value: 'Wireless charging' },
  { label: 'USB connectivity', value: 'USB-A' },
  { label: 'Controller', value: 'Digital display' },
  { label: 'Memory', value: 'Memory presets' },
  { label: 'Accessories', value: 'Headphone hook and cup holder' },
] as const;

export type SceneId =
  | 'overview'
  | 'design'
  | 'desktop'
  | 'charging'
  | 'controls'
  | 'accessories'
  | 'height'
  | 'specifications';

export interface CameraPose {
  /** Camera position relative to desk reference (height offset applied dynamically) */
  position: [number, number, number];
  /** Camera look-at target relative to desk reference */
  target: [number, number, number];
  /** Fraction (0..1) of desktop height delta (currentY - 0.90) added to camera Y and target Y */
  trackHeight: number;
  fov?: number;
}

export interface SceneChapter {
  id: SceneId;
  label: string;
  shortLabel: string;
  headline: string;
  description: string;
  camera: CameraPose;
  /** Optional target height when jumping to this scene */
  preferredHeightCm?: number;
  /** Shows the 3D technical dimension overlay */
  showDimensions?: boolean;
  /** Highlights charging glow gently */
  highlightCharging?: boolean;
  /** Activates subtle dual-height comparison preview */
  compareHeight?: boolean;
  /** Shows the specifications readout panel */
  showSpecsPanel?: boolean;
  /** Whether idle turntable gently runs on this view */
  allowIdleRotate?: boolean;
  /** Hotspot ID paired if relevant */
  focusHotspot?: string;
}

export const SCENE_CHAPTERS: SceneChapter[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    headline: 'BUILT TO ELEVATE YOUR GAME.',
    description: 'One desk. Multiple possibilities. A workspace designed around you.',
    camera: {
      position: [-2.72, 1.56, 3.32],
      target: [0.0, 0.48, 0.02],
      trackHeight: 0.35,
      fov: 38,
    },
    allowIdleRotate: true,
  },
  {
    id: 'design',
    label: 'Design',
    shortLabel: 'Design',
    headline: 'STEALTH SCULPTED LEGS.',
    description: 'Precision-shaped metal supports with a streamlined architectural profile.',
    camera: {
      position: [-1.42, 0.42, 0.78],
      target: [-0.61, 0.17, 0.0],
      trackHeight: 0.15,
      fov: 35,
    },
  },
  {
    id: 'desktop',
    label: 'Desktop',
    shortLabel: 'Desktop',
    headline: 'ENGINEERED SURFACE.',
    description: 'A distinctive carbon-fibre-style finish with an ergonomic desktop profile.',
    camera: {
      position: [-0.95, 1.55, 1.18],
      target: [-0.14, 0.88, 0.06],
      trackHeight: 1.0,
      fov: 35,
    },
  },
  {
    id: 'charging',
    label: 'Charging',
    shortLabel: 'Charging',
    headline: 'POWER WITHIN REACH.',
    description: 'Integrated wireless charging and convenient USB-A connectivity.',
    camera: {
      position: [0.54, 1.24, 0.22],
      target: [0.34, 0.90, -0.16],
      trackHeight: 1.0,
      fov: 32,
    },
    highlightCharging: true,
  },
  {
    id: 'controls',
    label: 'Controls',
    shortLabel: 'Controls',
    headline: 'PRECISION HEIGHT CONTROL.',
    description: 'Adjust your desk height with an intuitive digital control panel.',
    camera: {
      position: [0.64, 0.79, 0.68],
      target: [0.58, 0.855, 0.31],
      trackHeight: 1.0,
      fov: 32,
    },
  },
  {
    id: 'accessories',
    label: 'Accessories',
    shortLabel: 'Accessories',
    headline: 'YOUR GEAR. WITHIN REACH.',
    description: 'Integrated headphone hook and cup holder mounted beneath the front edge.',
    camera: {
      position: [-0.54, 0.66, 1.02],
      target: [-0.36, 0.80, 0.42],
      trackHeight: 1.0,
      fov: 34,
    },
  },
  {
    id: 'height',
    label: 'Height Adjustment',
    shortLabel: 'Height',
    headline: 'FIND YOUR PERFECT HEIGHT.',
    description: 'Adjustable from 73 cm to 118 cm with memory presets and dual telescopic columns.',
    camera: {
      position: [1.85, 1.28, 2.38],
      target: [0.0, 0.64, 0.02],
      trackHeight: 0.45,
      fov: 38,
    },
    compareHeight: true,
  },
  {
    id: 'specifications',
    label: 'Specifications',
    shortLabel: 'Specs',
    headline: 'ENGINEERED FOR STABILITY.',
    description: 'Single motor system with a stated lifting capacity of up to 80 kg.',
    camera: {
      position: [-2.35, 1.72, 2.72],
      target: [0.04, 0.54, 0.04],
      trackHeight: 0.3,
      fov: 38,
    },
    showDimensions: true,
    showSpecsPanel: true,
    allowIdleRotate: false,
  },
];

export type ExplorerViewId =
  | 'hero'
  | 'front'
  | 'top'
  | 'side'
  | 'rear'
  | 'legs'
  | 'charging'
  | 'controls'
  | 'accessories';

export interface ExplorerViewDef {
  id: ExplorerViewId;
  label: string;
  caption: string;
  camera: CameraPose;
  sceneLink: SceneId;
  highlightCharging?: boolean;
  undersideBoost?: number;
  allowRotate?: boolean;
}

export const EXPLORER_VIEWS: ExplorerViewDef[] = [
  {
    id: 'hero',
    label: '3/4 Hero',
    caption: 'Complete silhouette showing the asymmetric desktop, dual columns, and sculpted feet.',
    camera: {
      position: [-2.35, 1.48, 2.75],
      target: [0.0, 0.50, 0.02],
      trackHeight: 0.35,
      fov: 38,
    },
    sceneLink: 'overview',
    allowRotate: true,
  },
  {
    id: 'front',
    label: 'Front',
    caption: 'Straight-on elevation highlighting leg symmetry, crossbar clearance, and front-edge controls.',
    camera: {
      position: [0.0, 1.02, 2.88],
      target: [0.0, 0.52, 0.0],
      trackHeight: 0.35,
      fov: 38,
    },
    sceneLink: 'overview',
    undersideBoost: 0.25,
  },
  {
    id: 'top',
    label: 'Top-Down',
    caption: 'Overhead plan of the 160 × 60/75 cm carbon-fibre-style top, curved contour, grommet, and charger.',
    camera: {
      position: [0.0, 2.92, 0.32],
      target: [0.0, 0.88, 0.05],
      trackHeight: 1.0,
      fov: 38,
    },
    sceneLink: 'desktop',
  },
  {
    id: 'side',
    label: 'Side',
    caption: 'Profile view of the telescopic steel column, rounded wing bracket, and sculpted foot.',
    camera: {
      position: [2.62, 0.96, 0.06],
      target: [0.0, 0.50, 0.02],
      trackHeight: 0.35,
      fov: 37,
    },
    sceneLink: 'height',
  },
  {
    id: 'rear',
    label: 'Rear',
    caption: 'Clean underside view of the single motor housing, hex drive rod, and horizontal lifting crossbar.',
    camera: {
      position: [1.62, 1.18, -2.55],
      target: [0.0, 0.54, -0.02],
      trackHeight: 0.45,
      fov: 38,
    },
    sceneLink: 'overview',
    undersideBoost: 0.85,
  },
  {
    id: 'legs',
    label: 'Sculpted Legs',
    caption: 'Low architectural angle showing the concave tapered steel feet and adjustable leveling pads.',
    camera: {
      position: [-1.34, 0.35, 0.72],
      target: [-0.61, 0.14, 0.0],
      trackHeight: 0.1,
      fov: 34,
    },
    sceneLink: 'design',
    undersideBoost: 0.35,
  },
  {
    id: 'charging',
    label: 'Charging',
    caption: 'Close-up on the flush wireless charging pad and integrated front-edge USB-A port.',
    camera: {
      position: [0.52, 1.22, 0.20],
      target: [0.34, 0.90, -0.16],
      trackHeight: 1.0,
      fov: 31,
    },
    sceneLink: 'charging',
    highlightCharging: true,
  },
  {
    id: 'controls',
    label: 'Controller',
    caption: 'Angled front-right panel featuring Up, Down, Memory buttons, and live red digital readout.',
    camera: {
      position: [0.64, 0.79, 0.66],
      target: [0.58, 0.855, 0.31],
      trackHeight: 1.0,
      fov: 31,
    },
    sceneLink: 'controls',
    undersideBoost: 0.95,
  },
  {
    id: 'accessories',
    label: 'Accessories',
    caption: 'Integrated ribbed headphone hook and open-grid cup holder mounted beneath the front edge.',
    camera: {
      position: [-0.54, 0.66, 0.98],
      target: [-0.36, 0.80, 0.42],
      trackHeight: 1.0,
      fov: 33,
    },
    sceneLink: 'accessories',
    undersideBoost: 0.95,
  },
];

export interface HotspotDef {
  id: string;
  number: string;
  label: string;
  headline: string;
  description: string;
  /** Local anchor position relative to desk.y (trackHeight tells how Y responds to height changes) */
  anchor: [number, number, number];
  trackHeight: number;
  camera: CameraPose;
  /** Special visual cue on selection */
  cue?: 'charging' | 'usb' | 'controller' | 'height' | 'frame';
}

export const HOTSPOTS: HotspotDef[] = [
  {
    id: 'carbon-desktop',
    number: '01',
    label: 'Carbon Fibre Desktop',
    headline: 'ENGINEERED SURFACE.',
    description: 'A distinctive carbon-fibre-style finish with an ergonomic desktop profile.',
    anchor: [-0.34, 0.915, 0.08],
    trackHeight: 1.0,
    camera: {
      position: [-0.82, 1.48, 1.12],
      target: [-0.20, 0.89, 0.08],
      trackHeight: 1.0,
      fov: 34,
    },
  },
  {
    id: 'wireless-charging',
    number: '02',
    label: 'Wireless Charging',
    headline: 'POWER WITHIN REACH.',
    description: 'Integrated wireless charging for compatible devices.',
    anchor: [0.34, 0.92, -0.175],
    trackHeight: 1.0,
    camera: {
      position: [0.46, 1.18, 0.14],
      target: [0.34, 0.90, -0.17],
      trackHeight: 1.0,
      fov: 30,
    },
    cue: 'charging',
  },
  {
    id: 'usb-a',
    number: '03',
    label: 'USB-A Charging',
    headline: 'CONNECTED WORKSPACE.',
    description: 'Convenient USB-A charging integrated into the desktop.',
    anchor: [0.34, 0.915, -0.125],
    trackHeight: 1.0,
    camera: {
      position: [0.41, 1.08, 0.06],
      target: [0.34, 0.90, -0.128],
      trackHeight: 1.0,
      fov: 28,
    },
    cue: 'usb',
  },
  {
    id: 'controller',
    number: '04',
    label: 'Digital Control Panel',
    headline: 'PRECISION HEIGHT CONTROL.',
    description: 'Adjust your desk height with an intuitive digital control panel.',
    anchor: [0.58, 0.855, 0.345],
    trackHeight: 1.0,
    camera: {
      position: [0.62, 0.80, 0.63],
      target: [0.58, 0.852, 0.312],
      trackHeight: 1.0,
      fov: 30,
    },
    cue: 'controller',
  },
  {
    id: 'headphone-hook',
    number: '05',
    label: 'Headphone Hook',
    headline: 'YOUR GEAR. WITHIN REACH.',
    description: 'An integrated headphone hook keeps your workspace organised.',
    anchor: [-0.24, 0.80, 0.445],
    trackHeight: 1.0,
    camera: {
      position: [-0.02, 0.72, 0.82],
      target: [-0.24, 0.81, 0.44],
      trackHeight: 1.0,
      fov: 31,
    },
  },
  {
    id: 'cup-holder',
    number: '06',
    label: 'Cup Holder',
    headline: 'DESIGNED FOR CONVENIENCE.',
    description: 'An integrated cup holder keeps your essentials close.',
    anchor: [-0.46, 0.79, 0.465],
    trackHeight: 1.0,
    camera: {
      position: [-0.82, 0.72, 0.90],
      target: [-0.45, 0.79, 0.45],
      trackHeight: 1.0,
      fov: 31,
    },
  },
  {
    id: 'sculpted-legs',
    number: '07',
    label: 'Stealth Sculpted Legs',
    headline: 'STEALTH SCULPTED LEGS.',
    description: 'Precision-shaped metal supports with a streamlined architectural profile.',
    anchor: [-0.61, 0.08, 0.14],
    trackHeight: 0.0,
    camera: {
      position: [-1.28, 0.34, 0.64],
      target: [-0.61, 0.12, 0.0],
      trackHeight: 0.0,
      fov: 33,
    },
  },
  {
    id: 'height-adjustment',
    number: '08',
    label: 'Electric Height Adjustment',
    headline: 'FIND YOUR PERFECT HEIGHT.',
    description: 'Adjustable from 73 cm to 118 cm.',
    anchor: [0.61, 0.50, 0.02],
    trackHeight: 0.5,
    camera: {
      position: [1.65, 1.05, 1.92],
      target: [0.12, 0.56, 0.02],
      trackHeight: 0.4,
      fov: 38,
    },
    cue: 'height',
  },
  {
    id: 'lifting-capacity',
    number: '09',
    label: 'Lifting Capacity',
    headline: 'ENGINEERED FOR STABILITY.',
    description: 'Single motor system with a stated lifting capacity of up to 80 kg.',
    anchor: [0.0, 0.80, -0.02],
    trackHeight: 1.0,
    camera: {
      position: [-0.92, 0.48, -1.78],
      target: [0.0, 0.64, -0.02],
      trackHeight: 0.65,
      fov: 37,
    },
    cue: 'frame',
  },
];

export interface MemoryPreset {
  id: 'sitting' | 'custom1' | 'standing';
  label: string;
  shortLabel: string;
  defaultHeightCm: number;
}

export const DEFAULT_MEMORY_PRESETS: MemoryPreset[] = [
  { id: 'sitting', label: 'Sitting Position', shortLabel: 'Sitting', defaultHeightCm: 73 },
  { id: 'custom1', label: 'Custom Position 1', shortLabel: 'Custom 1', defaultHeightCm: 90 },
  { id: 'standing', label: 'Standing Position', shortLabel: 'Standing', defaultHeightCm: 118 },
];

export const DIMENSION_LABELS = [
  { id: 'A', label: '160 cm', desc: 'Desktop length' },
  { id: 'B', label: '60 cm', desc: 'Desktop depth' },
  { id: 'C', label: '75 cm', desc: 'Wider section depth' },
  { id: 'D', label: '73–118 cm', desc: 'Adjustable height' },
] as const;

export const DESK_GEOMETRY = {
  /** Total desktop width (meters) */
  width: 1.6,
  halfWidth: 0.8,
  /** Rear edge Z */
  rearZ: -0.3,
  /** Narrow right wing front Z (60 cm depth) */
  narrowFrontZ: 0.3,
  /** Wide left wing front Z (75 cm depth) */
  wideFrontZ: 0.45,
  /** Desktop slab thickness (22 mm) */
  thickness: 0.022,
  /** Column X offsets */
  legX: 0.61,
  /** Column Z center offset */
  legZ: -0.015,
  /** Foot length front-to-back */
  footLength: 0.62,
  /** Height bounds in meters */
  minHeightM: 0.73,
  maxHeightM: 1.18,
  initialHeightM: 0.9,
} as const;

export interface CatalogProduct {
  id: string;
  name: string;
  category: string;
  specs: string;
  image: string;
  isHero?: boolean;
  priceLabel: string;
  actionLabel: string;
}

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    id: 'furnoone-electric-desk-160',
    name: 'Furnoone Electric Gaming Desk',
    category: 'Hero Product · Interactive 3D',
    specs: '160 × 60/75 cm · 73–118 cm lift · 80 kg capacity',
    image: '/assets/aistudio/image_5786aba2.png',
    isHero: true,
    priceLabel: 'Price on request',
    actionLabel: 'Add to Cart',
  },
  {
    id: 'furnoone-gaming-chair',
    name: 'Gaming Chair',
    category: 'Ergonomic Seating',
    specs: 'Carbon-texture bolsters · 4D armrests · Reclining steel base',
    image: '/src/assets/images/gaming_chair_studio_1798379188987.jpg',
    priceLabel: 'Price on request',
    actionLabel: 'Add to Cart',
  },
  {
    id: 'furnoone-office-chair',
    name: 'Office Chair',
    category: 'Task Seating',
    specs: 'Breathable mesh back · Adaptive lumbar · Aluminum base',
    image: '/src/assets/images/office_chair_studio_1798379190221.jpg',
    priceLabel: 'Price on request',
    actionLabel: 'Add to Cart',
  },
  {
    id: 'furnoone-desk-accessories',
    name: 'Additional Desk Accessories',
    category: 'Main Table Add-Ons',
    specs: 'Monitor arm · Cable tray · Headphone hook & cup holder',
    image: '/src/assets/images/desk_accessories_studio_1798379190189.jpg',
    priceLabel: 'Price on request',
    actionLabel: 'Add to Cart',
  },
];
