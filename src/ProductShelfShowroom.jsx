import { useMemo, useRef } from "react";
import "./ProductShelfShowroom.css";

function formatPrice(value) {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0) return "";
  return `৳${price.toLocaleString("bn-BD", { maximumFractionDigits: 0 })}`;
}

function getFallbackIcon(name = "") {
  if (/চাল|ডাল|আটা|ময়দা|ময়দা/.test(name)) return "🌾";
  if (/তেল|ঘি/.test(name)) return "🫒";
  if (/আলু|পেঁয়াজ|পেঁয়াজ|আদা|রসুন|মরিচ|সবজি/.test(name)) return "🥬";
  if (/ফল|আম|কলা|আপেল/.test(name)) return "🍎";
  if (/মাছ|মাংস|মুরগি/.test(name)) return "🐟";
  if (/সাবান|শ্যাম্পু|ডিটারজেন্ট|ক্লিন/.test(name)) return "🧴";
  return "🧺";
}

export default function ProductShelfShowroom({ products = [], onSelectProduct }) {
  const trackRef = useRef(null);
  const displayProducts = useMemo(
    () => products
      .filter((product) => product?.is_active !== false && Number(product?.stock ?? 1) > 0)
      .slice(0, 18),
    [products]
  );

  const moveShelf = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const firstCard = track.querySelector(".bb-shelf-product");
    const step = firstCard ? firstCard.getBoundingClientRect().width + 16 : track.clientWidth * 0.8;
    track.scrollBy({ left: direction * step * 2, behavior: "smooth" });
  };

  if (!displayProducts.length) return null;

  return (
    <section className="bb-shelf-showroom" aria-label="পণ্যের 3D শোরুম">
      <div className="bb-shelf-heading">
        <div>
          <span className="bb-shelf-eyebrow">BAZARBONDHU SHOWROOM</span>
          <h2>আপনার বাজার, এক নজরে</h2>
        </div>
        <div className="bb-shelf-controls" aria-label="পণ্য ব্রাউজ করুন">
          <button type="button" onClick={() => moveShelf(-1)} aria-label="আগের পণ্য">‹</button>
          <button type="button" onClick={() => moveShelf(1)} aria-label="পরের পণ্য">›</button>
        </div>
      </div>

      <div className="bb-shelf-scene">
        <div className="bb-shelf-backdrop" aria-hidden="true" />
        <div className="bb-shelf-track" ref={trackRef} tabIndex={0} aria-label="পণ্য দেখতে আঙুল দিয়ে সোয়াইপ করুন">
          {displayProducts.map((product) => (
            <button
              type="button"
              className="bb-shelf-product"
              key={product.id}
              onClick={() => onSelectProduct?.(product)}
              aria-label={`${product.name} পণ্য দেখুন`}
            >
              <span className="bb-shelf-product-art">
                {product.image_url
                  ? <img src={product.image_url} alt={product.name} loading="lazy" />
                  : <span className="bb-shelf-fallback" aria-hidden="true">{getFallbackIcon(product.name)}</span>}
              </span>
              <span className="bb-shelf-product-name">{product.name}</span>
              {formatPrice(product.price) && <span className="bb-shelf-product-price">{formatPrice(product.price)}</span>}
            </button>
          ))}
        </div>
        <div className="bb-shelf-front-lip" aria-hidden="true" />
      </div>
      <div className="bb-shelf-hint"><span aria-hidden="true">↔</span> আরও পণ্য দেখতে সোয়াইপ করুন</div>
    </section>
  );
}
