import { useState } from 'react';
import { Check, Compass, ShoppingBag } from 'lucide-react';
import { CATALOG_PRODUCTS, type CatalogProduct, type SceneId } from '../content';

interface CollectionSectionProps {
  onAddProduct: (product: CatalogProduct) => void;
  onEnterExplore: (sceneId?: SceneId) => void;
  onOpenCart: () => void;
}

function ProductImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-[#1b1d24] to-[#0e1014] text-center">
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
      className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
    />
  );
}

/** Compact floating e-commerce card anchored cleanly in the bottom-right of the Hero Overview frame. */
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
    <aside className="pointer-events-auto w-full max-w-[330px] border border-white/14 bg-[#0b0c0f]/90 p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono-tech text-[10px] tracking-[0.12em] text-[#a8abb2]">
            {heroProduct.category}
          </p>
          <h2 className="mt-1 text-[15px] font-semibold leading-snug text-[#f4f4f2]">
            {heroProduct.name}
          </h2>
        </div>
        <img
          src={heroProduct.image}
          alt={heroProduct.name}
          referrerPolicy="no-referrer"
          className="h-14 w-16 shrink-0 border border-white/10 object-cover bg-[#181a1f]"
        />
      </div>

      <p className="mt-3 border-y border-white/10 py-2.5 font-mono-tech text-[11px] text-[#c9cbd1]">
        {heroProduct.specs}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[12px] text-[#a8abb2]">{heroProduct.priceLabel}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEnterExplore('overview')}
            aria-label="Explore hero desk in 3D"
            className="inline-flex h-8 w-8 items-center justify-center border border-white/18 text-[#d6d8dd] hover:border-white/45 hover:text-white transition-colors"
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

/** Full curated desk catalog band showcasing 1 Hero 3D Product alongside sibling table models. */
export function CollectionSection({
  onAddProduct,
  onEnterExplore,
  onOpenCart,
}: CollectionSectionProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const handleAdd = (product: CatalogProduct) => {
    onAddProduct(product);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => setRecentlyAddedId(null), 1600);
  };

  return (
    <section
      id="section-collection"
      data-scene="overview"
      className="pointer-events-auto relative w-full border-y border-white/10 bg-[#090a0c]/92 px-6 py-20 md:px-14 md:py-24"
    >
      <div className="mx-auto max-w-[1320px] space-y-10">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="font-mono-tech text-[11px] text-[#9ea2aa]">The Showroom Lineup</p>
            <h2
              className="text-[clamp(1.65rem,3vw,2.4rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4f4f2]"
              style={{ textWrap: 'balance' }}
            >
              One flagship 3D desk. A full collection.
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex w-fit items-center gap-2 whitespace-nowrap border border-white/20 px-4 py-2 text-[12px] font-medium text-[#f4f4f2] hover:border-white/45 hover:bg-white/8 transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Open Cart
          </button>
        </div>

        {/* Asymmetric Bento Grid: Hero Product featured prominently + 4 sibling table cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATALOG_PRODUCTS.map((product) => {
            const isAdded = recentlyAddedId === product.id;

            if (product.isHero) {
              return (
                <article
                  key={product.id}
                  className="group flex flex-col justify-between overflow-hidden border border-white/22 bg-[#101216] sm:col-span-2 lg:col-span-2 lg:flex-row"
                >
                  <div className="relative overflow-hidden bg-[#1a1c20] lg:w-[54%]">
                    <ProductImage src={product.image} alt={product.name} />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div className="space-y-2.5">
                      <p className="font-mono-tech text-[11px] text-[#c9cbd1]">
                        {product.category}
                      </p>
                      <h3 className="text-[20px] font-semibold leading-tight text-[#f4f4f2]">
                        {product.name}
                      </h3>
                      <p className="text-[13px] leading-[1.55] text-[#a8abb2]">
                        {product.specs}
                      </p>
                    </div>

                    <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
                      <div className="font-mono-tech text-[11.5px] text-[#a8abb2]">
                        {product.priceLabel}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap bg-[#f4f4f2] px-4 py-2.5 text-[12px] font-medium text-[#090a0c] hover:bg-white transition-colors"
                        >
                          {isAdded ? (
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
                        <button
                          type="button"
                          onClick={() => onEnterExplore('overview')}
                          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-white/22 px-3.5 py-2.5 text-[12px] font-medium text-[#f4f4f2] hover:border-white/50 hover:bg-white/8 transition-colors"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          Explore 3D
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={product.id}
                className="group flex flex-col justify-between overflow-hidden border border-white/10 bg-[#0e1014] hover:border-white/26 transition-colors"
              >
                <div className="overflow-hidden bg-[#16181d]">
                  <ProductImage src={product.image} alt={product.name} />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div className="space-y-1.5">
                    <p className="font-mono-tech text-[10.5px] text-[#8d929b]">
                      {product.category}
                    </p>
                    <h3 className="text-[15.5px] font-semibold text-[#f4f4f2]">
                      {product.name}
                    </h3>
                    <p className="text-[12.5px] leading-[1.5] text-[#9ea2aa]">
                      {product.specs}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                    <span className="font-mono-tech text-[11px] text-[#8d929b]">
                      {product.priceLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdd(product)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap border border-white/20 px-3 py-1.5 text-[11.5px] font-medium text-[#f4f4f2] hover:bg-white hover:text-[#090a0c] transition-colors"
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
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
