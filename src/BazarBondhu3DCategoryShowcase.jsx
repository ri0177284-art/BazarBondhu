import React, { useMemo, useState } from "react";

const FALLBACK_CATEGORY_ART = {
  vegetables: "🥬", fruits: "🍎", personal: "🧴", grocery: "🛒",
  cleaning: "🧼", dairy: "🥛", meat: "🍗", fish: "🐟", other: "🧺"
};

export default function BazarBondhu3DCategoryShowcase({
  products = [],
  categoryGroups = [],
  getProductCategory,
  getCategoryVisual,
  onChooseCategory,
  onChooseProduct,
}) {
  const [activeCategory, setActiveCategory] = useState(null);
  const [rotation, setRotation] = useState(0);

  const categories = useMemo(() => categoryGroups
    .map((category) => {
      const items = products.filter((product) =>
        product.is_active !== false && getProductCategory(product.name) === category.id
      );
      return { ...category, items, count: items.length, visual: getCategoryVisual(category.name) };
    })
    .filter((category) => category.count > 0), [products, categoryGroups, getProductCategory, getCategoryVisual]);

  const activeProducts = activeCategory
    ? activeCategory.items.slice(0, 10)
    : [];

  function chooseCategory(category) {
    setActiveCategory(category);
    setRotation(0);
    onChooseCategory(category.id);
  }

  function moveRing(direction) {
    setRotation((value) => value + direction * (360 / Math.max(activeProducts.length, 1)));
  }

  return (
    <section className="bb3d-showcase" aria-label="ইন্টারঅ্যাকটিভ 3D পণ্য ক্যাটাগরি">
      <style>{`
        .bb3d-showcase{position:relative;isolation:isolate;overflow:hidden;margin:8px 0 22px;padding:25px 16px 22px;border:1px solid #dcefe2;border-radius:28px;background:radial-gradient(ellipse at 50% 38%,#fafffb 0%,#eff9f1 52%,#e3f2e7 100%);box-shadow:0 16px 42px rgba(13,105,58,.10)}
        .bb3d-showcase:before,.bb3d-showcase:after{content:"";position:absolute;z-index:-1;border-radius:50%;filter:blur(2px);pointer-events:none}
        .bb3d-showcase:before{width:220px;height:220px;top:-130px;right:-60px;background:radial-gradient(circle,#bce8c9aa,transparent 70%)}
        .bb3d-showcase:after{width:260px;height:260px;bottom:-170px;left:-80px;background:radial-gradient(circle,#f7d9a888,transparent 70%)}
        .bb3d-showcase-head{text-align:center;max-width:620px;margin:0 auto 18px}
        .bb3d-showcase-kicker{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:99px;background:#e0f4e6;color:#087f45;font-size:10px;font-weight:900;letter-spacing:1.2px}
        .bb3d-showcase-head h2{margin:10px 0 5px;color:#17452d;font-size:clamp(21px,4vw,29px);font-weight:900;letter-spacing:-.5px}
        .bb3d-showcase-head p{margin:0;color:#668071;font-size:13px;line-height:1.6}
        .bb3d-category-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;max-width:850px;margin:0 auto}
        .bb3d-category-card{position:relative;display:flex;min-height:126px;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:13px 7px;border:1px solid rgba(255,255,255,.9);border-radius:21px;background:linear-gradient(150deg,#fff 0%,#f5fcf6 100%);box-shadow:0 8px 17px rgba(24,92,51,.09),inset 0 1px 0 #fff;cursor:pointer;transition:transform .28s cubic-bezier(.2,.8,.2,1),box-shadow .28s,border-color .28s;animation:bb3d-float 4.5s ease-in-out infinite}
        .bb3d-category-card:nth-child(3n+2){animation-delay:-1.4s}.bb3d-category-card:nth-child(3n){animation-delay:-2.8s}
        .bb3d-category-card:active{transform:translateY(2px) scale(.97)}
        .bb3d-category-card:hover{transform:translateY(-5px) rotateX(5deg);box-shadow:0 15px 25px rgba(24,92,51,.15);border-color:#a8d9b7}
        .bb3d-category-orb{display:grid;place-items:center;width:61px;height:61px;border-radius:50%;font-size:34px;background:radial-gradient(circle at 33% 25%,#fff 0%,#f0faef 45%,#cfead5 100%);box-shadow:inset 0 3px 6px #fff,0 7px 12px #176b3b22,0 0 0 5px #e7f5e9}
        .bb3d-category-card strong{color:#214b32;font-size:13px;text-align:center;line-height:1.3}
        .bb3d-category-card small{color:#7c9082;font-size:10px}
        .bb3d-ring-stage{position:relative;height:310px;max-width:540px;margin:2px auto 0;perspective:900px;display:grid;place-items:center;overflow:hidden}
        .bb3d-ring-glow{position:absolute;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,#b9e8c788 0%,#d8f0dd44 48%,transparent 72%);filter:blur(5px)}
        .bb3d-ring-floor{position:absolute;bottom:30px;width:78%;height:45px;border:1px solid #b4d9bf;border-radius:50%;background:linear-gradient(90deg,#d4edda66,#ffffff99,#d4edda66);box-shadow:0 14px 22px #24683b22;transform:rotateX(72deg)}
        .bb3d-ring{position:relative;width:1px;height:1px;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.2,.75,.25,1)}
        .bb3d-ring-item{position:absolute;left:-62px;top:-83px;width:124px;min-height:158px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:9px 8px;border:1px solid #e0eee3;border-radius:19px;background:linear-gradient(155deg,#fff 0%,#f5fbf6 100%);box-shadow:0 12px 24px #164f2a26;backface-visibility:hidden;cursor:pointer;transition:filter .25s}
        .bb3d-ring-item img{width:100%;height:93px;object-fit:contain;mix-blend-mode:multiply}
        .bb3d-ring-item .bb3d-ring-emoji{height:93px;display:grid;place-items:center;font-size:53px}
        .bb3d-ring-item strong{width:100%;color:#234a32;font-size:11px;text-align:center;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
        .bb3d-ring-item small{color:#087f45;font-weight:800;font-size:10px}
        .bb3d-ring-controls{position:absolute;inset:auto 8px 8px;display:flex;justify-content:space-between;pointer-events:none}
        .bb3d-ring-controls button{pointer-events:auto;width:43px;height:43px;border:1px solid #cce5d2;border-radius:50%;background:#ffffffed;color:#087f45;font-size:23px;box-shadow:0 5px 14px #1c633322}
        .bb3d-ring-hint{text-align:center;margin:2px 0 12px;color:#6c8875;font-size:11px}
        .bb3d-ring-back{display:block;margin:0 auto;padding:9px 17px;border:1px solid #c9e4d0;border-radius:99px;background:#fff;color:#087f45;font-weight:800;font-size:12px}
        @keyframes bb3d-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
        @media(min-width:600px){.bb3d-showcase{padding:30px 24px}.bb3d-category-grid{grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:15px}.bb3d-category-card{min-height:150px}.bb3d-category-orb{width:72px;height:72px;font-size:39px}.bb3d-category-card strong{font-size:14px}.bb3d-ring-stage{height:360px}.bb3d-ring-item{width:145px;left:-72px;top:-91px}.bb3d-ring-item img,.bb3d-ring-item .bb3d-ring-emoji{height:108px}}
        @media(prefers-reduced-motion:reduce){.bb3d-category-card{animation:none;transition:none}.bb3d-ring{transition:none}}
      `}</style>
      <div className="bb3d-showcase-head">
        <span className="bb3d-showcase-kicker">✦ BAZARBONDHU 3D MARKET</span>
        <h2>{activeCategory ? activeCategory.name : "আপনার বাজার, নতুন অভিজ্ঞতায়"}</h2>
        <p>{activeCategory ? "চারপাশে ঘুরিয়ে পণ্য দেখুন, পছন্দের পণ্যে চাপ দিন" : "ক্যাটাগরি বেছে নিন—আপনার প্রয়োজনীয় বাজার এক জায়গায়"}</p>
      </div>

      {!activeCategory ? (
        <div className="bb3d-category-grid">
          {categories.map((category) => (
            <button type="button" key={category.id} className="bb3d-category-card" onClick={() => chooseCategory(category)}>
              <span className="bb3d-category-orb">{category.visual?.icon || FALLBACK_CATEGORY_ART[category.id] || "🧺"}</span>
              <strong>{category.name}</strong>
              <small>{category.count.toLocaleString("bn-BD")} টি পণ্য</small>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="bb3d-ring-stage">
            <div className="bb3d-ring-glow" />
            <div className="bb3d-ring-floor" />
            <div className="bb3d-ring" style={{ transform: `rotateY(${rotation}deg)` }}>
              {activeProducts.map((product, index) => {
                const angle = (360 / activeProducts.length) * index;
                return (
                  <button
                    type="button"
                    key={product.id}
                    className="bb3d-ring-item"
                    style={{ transform: `rotateY(${angle}deg) translateZ(178px) rotateY(${-angle}deg)` }}
                    onClick={() => onChooseProduct(product, activeCategory.id)}
                    aria-label={`${product.name} নির্বাচন করুন`}
                  >
                    {product.image_url ? <img src={product.image_url} alt="" loading="lazy" /> : <span className="bb3d-ring-emoji">{activeCategory.visual?.icon || "🛒"}</span>}
                    <strong>{product.name}</strong>
                    <small>৳{Number(product.price || 0).toLocaleString("bn-BD")}</small>
                  </button>
                );
              })}
            </div>
            <div className="bb3d-ring-controls">
              <button type="button" onClick={() => moveRing(1)} aria-label="পণ্য বামে ঘোরান">‹</button>
              <button type="button" onClick={() => moveRing(-1)} aria-label="পণ্য ডানে ঘোরান">›</button>
            </div>
          </div>
          <p className="bb3d-ring-hint">‹ › বাটনে চাপ দিয়ে অথবা আঙুল দিয়ে সোয়াইপ করে ঘোরান</p>
          <button type="button" className="bb3d-ring-back" onClick={() => setActiveCategory(null)}>← সব ক্যাটাগরিতে ফিরে যান</button>
        </>
      )}
    </section>
  );
}
