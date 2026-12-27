import { useState } from 'react';
import { ArrowUpRight, Check, Compass, Minus, Plus, ShoppingBag } from 'lucide-react';
import { CATALOG_PRODUCTS, DESK_SPECS, type CatalogProduct, type SceneId } from '../content';

interface CollectionSectionProps {
  onAddProduct: (product: CatalogProduct, qty?: number) => void;
  onEnterExplore: (sceneId?: SceneId) => void;
  onOpenCart: () => void;
}

function ProductImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
}: {
  src: string;
  alt: string;
  aspectClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex ${aspectClass} w-full items-center justify-center bg-gradient-to-br from-[#191b22] to-[#0d0f13] text-center`}
      >
        <span className="font-mono-tech text-[11px] text-[#7e838c]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${aspectClass} h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]`}
    />
  );
}

/** Compact floating e-commerce card styled to match the flagship showroom language. */
export function HeroEcommerceCard({
  onAddProduct,
  onEnterExplore,
}: {
  onAddProduct: (product: CatalogProduct) => void;
  onEnterExplore: (sceneId?: SceneId) => void;
}) {
  const heroProduct = CATALOG_PRODUCTS[0];
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    onAddProduct(heroProduct);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <aside className="pointer-events-auto w-full max-w-[340px] border border-white/15 bg-[#0b0c10]/92 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.55)] md:p-5">
      <div className="flex items-start justify-between gap-3.5">
        <div className="min-w-0">
          <p className="font-mono-tech text-[10px] tracking-[0.14em] text-[#9ea2aa] uppercase">
            01 · Flagship
          </p>
          <h2 className="mt-1.5 text-[18px] leading-[1.15] tracking-[0.01em] text-[#f4f4f2]">
            {heroProduct.name}
          </h2>
        </div>
        <div className="h-14 w-16 shrink-0 overflow-hidden border border-white/12 bg-[#16181e]">
          <img
            src={heroProduct.image}
            alt={heroProduct.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <p className="mt-3.5 border-y border-white/10 py-2.5 font-mono-tech text-[11px] leading-relaxed text-[#c9cbd1]">
        {heroProduct.specs}
      </p>

      <div className="mt-3.5 flex items-center justify-between gap-2.5">
        <span className="font-mono-tech text-[11.5px] text-[#a8abb2]">{heroProduct.priceLabel}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEnterExplore('overview')}
            aria-label="Explore hero desk in 3D"
            className="inline-flex h-8 w-8 items-center justify-center border border-white/18 text-[#d6d8dd] hover:border-white/45 hover:bg-white/8 hover:text-white transition-colors"
            title="Explore in 3D"
          >
            <Compass className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap bg-[#f4f4f2] px-3.5 text-[11.5px] font-medium text-[#090a0c] hover:bg-white transition-colors"
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Added
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}

/**
 * Full curated desk catalog band:
 * Row 1 — Full-width 12-col Flagship Hero E-Commerce Card with studio imagery, spec cells & quantity picker.
 * Row 2 — Balanced 3-column grid (02 Gaming Chair, 03 Office Chair, 04 Additional Desk Accessories).
 */
export function CollectionSection({
  onAddProduct,
  onEnterExplore,
  onOpenCart,
}: CollectionSectionProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [heroQty, setHeroQty] = useState(1);

  const heroProduct = CATALOG_PRODUCTS.find((p) => p.isHero) ?? CATALOG_PRODUCTS[0];
  const siblingProducts = CATALOG_PRODUCTS.filter((p) => p.id !== heroProduct.id);

  const handleAdd = (product: CatalogProduct, qty = 1) => {
    onAddProduct(product, qty);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => setRecentlyAddedId(null), 1700);
  };

  const heroSpecs = [
    { label: 'Desktop', value: `${DESK_SPECS.lengthCm} × ${DESK_SPECS.depthNarrowCm}/${DESK_SPECS.depthWideCm} cm` },
    { label: 'Lift Range', value: `${DESK_SPECS.minHeightCm}–${DESK_SPECS.maxHeightCm} cm` },
    { label: 'Max Load', value: `${DESK_SPECS.maxLoadKg} kg` },
    { label: 'Drive', value: DESK_SPECS.motor },
  ];

  return (
    <section
      id="section-collection"
      data-scene="overview"
      className="pointer-events-auto relative w-full border-y border-white/10 bg-[#090a0c]/94 px-6 py-20 md:px-14 md:py-24"
    >
      <div className="mx-auto max-w-[1320px] space-y-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="font-mono-tech text-[11px] tracking-[0.14em] text-[#9ea2aa] uppercase">
              The Showroom Lineup
            </p>
            <h2
              className="text-[clamp(1.7rem,3.2vw,2.55rem)] leading-[1.08] tracking-[0.01em] text-[#f4f4f2]"
              style={{ textWrap: 'balance' }}
            >
              One flagship 3D desk. Built for a complete setup.
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex w-fit items-center gap-2 whitespace-nowrap border border-white/22 bg-white/[0.03] px-4 py-2 text-[12px] font-medium text-[#f4f4f2] hover:border-white/50 hover:bg-white/10 transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            View Cart
          </button>
        </div>

        {/* ROW 1 — Flagship Hero Product Card (12-column editorial split) */}
        <article className="group grid grid-cols-1 overflow-hidden border border-white/18 bg-[#0d0f14] transition-colors duration-300 hover:border-white/35 lg:grid-cols-12">
          {/* Left: Studio Product Showcase */}
          <div className="relative overflow-hidden bg-[#14171d] lg:col-span-7">
            <ProductImage
              src={heroProduct.image}
              alt={heroProduct.name}
              aspectClass="aspect-[16/10] lg:aspect-auto lg:min-h-[420px]"
            />
            {/* Subtle edge gradient for crisp seam transition */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0f14]/65 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#0d0f14]/70"
            />
            <div className="absolute left-5 top-5 font-mono-tech text-[11px] tracking-[0.14em] text-[#f4f4f2]/90">
              01 / FLAGSHIP 3D
            </div>
            <button
              type="button"
              onClick={() => onEnterExplore('overview')}
              className="absolute bottom-5 left-5 inline-flex items-center gap-1.5 border border-white/25 bg-[#090a0c]/88 px-3 py-1.5 text-[11.5px] font-medium text-[#f4f4f2] hover:border-white/60 hover:bg-[#090a0c] transition-colors"
            >
              <Compass className="h-3.5 w-3.5" />
              Inspect in 3D
              <ArrowUpRight className="h-3.5 w-3.5 text-[#9ea2aa]" />
            </button>
          </div>

          {/* Right: Structured Spec & Purchase Panel */}
          <div className="flex flex-col justify-between p-7 md:p-9 lg:col-span-5">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="font-mono-tech text-[11px] tracking-[0.12em] text-[#9ea2aa] uppercase">
                  {heroProduct.category}
                </p>
                <h3 className="text-[clamp(1.45rem,2.4vw,1.95rem)] leading-[1.12] tracking-[0.01em] text-[#f4f4f2]">
                  {heroProduct.name}
                </h3>
                <p className="text-[13.5px] leading-[1.6] text-[#a8abb2]">
                  Electric standing desk with a carbon-fibre-style ergonomic top, flush wireless &amp;
                  USB-A charging, live LED controller, headphone hook, and cup holder.
                </p>
              </div>

              {/* Clean 2x2 Architectural Spec Grid */}
              <div className="grid grid-cols-2 border-l border-t border-white/10">
                {heroSpecs.map((spec) => (
                  <div
                    key={spec.label}
                    className="border-b border-r border-white/10 px-3.5 py-3"
                  >
                    <div className="font-mono-tech text-[10px] tracking-[0.08em] text-[#7e838c] uppercase">
                      {spec.label}
                    </div>
                    <div className="mt-1 font-mono-tech text-[12.5px] font-medium text-[#f4f4f2]">
                      {spec.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Pricing + Quantity + Action Row */}
            <div className="mt-7 space-y-4 border-t border-white/10 pt-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="block font-mono-tech text-[10px] tracking-[0.1em] text-[#7e838c] uppercase">
                    Availability
                  </span>
                  <span className="mt-0.5 block text-[14px] font-medium text-[#f4f4f2]">
                    {heroProduct.priceLabel}
                  </span>
                </div>

                {/* Compact Quantity Stepper */}
                <div className="inline-flex items-center border border-white/16 bg-white/[0.02]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setHeroQty((q) => Math.max(1, q - 1))}
                    className="inline-flex h-8 w-8 items-center justify-center text-[#c9cbd1] hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="min-w-[30px] text-center font-mono-tech text-[12px] text-[#f4f4f2]">
                    {heroQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setHeroQty((q) => Math.min(10, q + 1))}
                    className="inline-flex h-8 w-8 items-center justify-center text-[#c9cbd1] hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                <button
                  type="button"
                  onClick={() => handleAdd(heroProduct, heroQty)}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap bg-[#f4f4f2] px-5 text-[12.5px] font-medium text-[#090a0c] hover:bg-white transition-colors"
                >
                  {recentlyAddedId === heroProduct.id ? (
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
                  onClick={() => onEnterExplore('overview')}
                  className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap border border-white/22 px-4 text-[12.5px] font-medium text-[#f4f4f2] hover:border-white/55 hover:bg-white/8 transition-colors"
                >
                  <Compass className="h-3.5 w-3.5" />
                  3D View
                </button>
              </div>
            </div>
          </div>
        </article>

        {/* ROW 2 — Balanced 3-Column Companion Lineup (02, 03, 04) */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {siblingProducts.map((product, index) => {
            const isAdded = recentlyAddedId === product.id;
            const indexLabel = String(index + 2).padStart(2, '0');

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden border border-white/10 bg-[#0d0f14] transition-all duration-300 hover:border-white/30 hover:bg-[#11141a]"
              >
                {/* Studio Photo Container */}
                <div className="relative overflow-hidden border-b border-white/8 bg-[#151820]">
                  <ProductImage src={product.image} alt={product.name} aspectClass="aspect-[4/3]" />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0d0f14]/55 to-transparent"
                  />
                  <span className="absolute left-3.5 top-3 font-mono-tech text-[10.5px] tracking-[0.12em] text-white/85">
                    {indexLabel}
                  </span>
                </div>

                {/* Card Copy */}
                <div className="flex flex-1 flex-col p-5">
                  <p className="font-mono-tech text-[10px] tracking-[0.1em] text-[#8d929b] uppercase">
                    {product.category}
                  </p>
                  <h3 className="mt-1.5 text-[18px] leading-[1.18] tracking-[0.01em] text-[#f4f4f2]">
                    {product.name}
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-[1.55] text-[#9ea2aa]">
                    {product.specs}
                  </p>

                  {/* Datum-Aligned Bottom Purchase Strip */}
                  <div className="mt-auto pt-5">
                    <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                      <span className="font-mono-tech text-[11px] text-[#9a9fa8]">
                        {product.priceLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdd(product, 1)}
                        className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border px-3 text-[11.5px] font-medium transition-colors ${
                          isAdded
                            ? 'border-[#f4f4f2] bg-[#f4f4f2] text-[#090a0c]'
                            : 'border-white/20 bg-white/[0.03] text-[#f4f4f2] hover:border-white hover:bg-[#f4f4f2] hover:text-[#090a0c]'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3 w-3" />
                            Added
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="h-3 w-3" />
                            Add
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
