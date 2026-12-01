import { useMemo, useState } from "react";
import "./SmartFamilyMarket.css";

const money = (value) => Number(value || 0).toLocaleString("bn-BD", { maximumFractionDigits: 0 });

const MARKET_GROUPS = [
  { id: "food", title: "খাদ্যপণ্য", icon: "🥬", categories: [
    { label: "চাল", match: /চাল|rice/i, quantity: [12, 20, 28], priority: 10 },
    { label: "ডাল", match: /ডাল|lentil/i, quantity: [2, 3, 4], priority: 8 },
    { label: "তেল", match: /তেল|oil/i, quantity: [2, 3, 4], priority: 9 },
    { label: "আটা", match: /আটা|ময়দা|ময়দা|flour/i, quantity: [3, 5, 7], priority: 7 },
    { label: "আলু", match: /আলু|potato/i, quantity: [3, 5, 7], priority: 7 },
    { label: "পেঁয়াজ", match: /পেঁয়াজ|পেঁয়াজ|onion/i, quantity: [2, 3, 4], priority: 7 },
    { label: "সবজি", match: /সবজি|শাক|vegetable/i, quantity: [5, 8, 12], priority: 8 },
    { label: "ডিম", match: /ডিম|egg/i, quantity: [18, 30, 42], priority: 8 },
    { label: "মাছ", match: /মাছ|fish/i, quantity: [1, 2, 3], priority: 6 },
    { label: "মুরগি", match: /মুরগি|চিকেন|chicken/i, quantity: [1, 2, 3], priority: 6 },
    { label: "দুধ", match: /দুধ|milk/i, quantity: [2, 4, 6], priority: 5 },
    { label: "লবণ", match: /লবণ|salt/i, quantity: [1, 1, 2], priority: 4 },
    { label: "মসলা", match: /মসলা|হলুদ|মরিচ|জিরা|spice/i, quantity: [1, 2, 3], priority: 5 },
  ]},
  { id: "care", title: "ব্যক্তিগত পরিচর্যা ও ঘর পরিষ্কার", icon: "🧴", categories: [
    { label: "সাবান", match: /সাবান|soap/i, quantity: [3, 5, 7], priority: 4 },
    { label: "শ্যাম্পু", match: /শ্যাম্পু|shampoo/i, quantity: [1, 2, 3], priority: 3 },
    { label: "টুথপেস্ট", match: /টুথপেস্ট|toothpaste/i, quantity: [1, 2, 3], priority: 3 },
    { label: "ডিটারজেন্ট", match: /ডিটারজেন্ট|ওয়াশিং পাউডার|washing powder|detergent/i, quantity: [1, 2, 3], priority: 4 },
    { label: "ডিশওয়াশ", match: /ডিশওয়াশ|বাসন মাজার|dishwash/i, quantity: [1, 1, 2], priority: 2 },
    { label: "টিস্যু", match: /টিস্যু|tissue/i, quantity: [1, 2, 3], priority: 2 },
  ]},
];

export default function SmartFamilyMarket({ products = [], onCheckout }) {
  const [members, setMembers] = useState(2);
  const [budgetInput, setBudgetInput] = useState("5000");
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [showPicker, setShowPicker] = useState(false);

  const availableProducts = useMemo(() => products.filter((p) =>
    p.is_active !== false && Number(p.stock) > 0 && Number(p.price) > 0
  ), [products]);
  const total = items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
  const budget = Math.max(0, Number(budgetInput) || 0);
  const remaining = budget - total;
  const filtered = availableProducts.filter((p) =>
    [p.name, p.brand, p.variant].filter(Boolean).join(" ").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  ).slice(0, 50);

  function generateMarket() {
    if (budget < 1) {
      setMessage("আগে একটি সঠিক মাসিক বাজেট লিখুন।");
      return;
    }

    const memberIndex = members === 2 ? 0 : members === 4 ? 1 : 2;
    const candidates = [];
    MARKET_GROUPS.forEach((group) => group.categories.forEach((category) => {
      const matches = availableProducts.filter((product) =>
        category.match.test([product.name, product.brand, product.variant].filter(Boolean).join(" "))
      );
      if (!matches.length) return;
      const product = [...matches].sort((a, b) => Number(a.price) - Number(b.price))[0];
      const baseQuantity = Math.min(Number(product.stock), category.quantity[memberIndex]);
      if (baseQuantity > 0) candidates.push({
        product,
        quantity: baseQuantity,
        baseQuantity,
        maxQuantity: Math.min(Number(product.stock), Math.ceil(baseQuantity * 3)),
        priority: category.priority,
        group: group.id,
        category: category.label,
      });
    }));

    if (!candidates.length) {
      setItems([]);
      setMessage("আপনার বর্তমান পণ্যের তালিকায় প্রয়োজনীয় পণ্যের নাম মেলেনি। অ্যাডমিন প্যানেলে পণ্যের নাম, দাম ও স্টক যাচাই করুন, অথবা নিজে পণ্য যোগ করুন।");
      return;
    }

    let estimate = candidates.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
    if (estimate > budget) {
      const minimum = candidates.reduce((sum, item) => sum + Number(item.product.price), 0);
      if (minimum > budget) {
        setItems(candidates.map((item) => ({ ...item, quantity: 1 })));
        setMessage("বর্তমান পণ্যের দামে সব ধরনের পণ্যের ন্যূনতম ১ এককও বাজেটের বেশি। তালিকাটি দেখে প্রয়োজনমতো পণ্য কমান বা বাজেট বাড়ান।");
        return;
      }
      candidates.forEach((item) => { item.quantity = 1; });
      estimate = candidates.reduce((sum, item) => sum + Number(item.product.price), 0);
    }

    // Budget-sensitive expansion: increase useful household quantities, never exceed stock or 3x the family baseline.
    const expansionFactor = Math.min(3, Math.max(1, Math.sqrt(budget / Math.max(estimate, 1)) * 1.65));
    candidates.forEach((item) => {
      item.maxQuantity = Math.min(
        Number(item.product.stock),
        Math.max(item.quantity, Math.ceil(item.baseQuantity * expansionFactor))
      );
    });

    let safety = 0;
    while (estimate < budget * 0.985 && safety < 12000) {
      safety += 1;
      const nextChoices = candidates
        .filter((item) => item.quantity < item.maxQuantity)
        .map((item) => ({
          item,
          cost: Number(item.product.price),
          score: item.priority / (1 + (item.quantity - item.baseQuantity) / Math.max(item.baseQuantity, 1)),
        }))
        .filter((choice) => choice.cost > 0 && estimate + choice.cost <= budget)
        .sort((a, b) => b.score - a.score || a.cost - b.cost);
      if (!nextChoices.length) break;
      const chosen = nextChoices[0];
      chosen.item.quantity += 1;
      estimate += chosen.cost;
    }

    const nextItems = candidates.map(({ maxQuantity, priority, ...item }) => item);
    setItems(nextItems);
    const usedPercent = Math.round((estimate / budget) * 100);
    const unavailableCategories = MARKET_GROUPS.flatMap((group) => group.categories)
      .filter((category) => !candidates.some((item) => item.category === category.label))
      .map((category) => category.label);
    const missingNote = unavailableCategories.length
      ? ` ক্যাটালগে ${unavailableCategories.slice(0, 5).join("、")}${unavailableCategories.length > 5 ? "সহ আরও কিছু" : ""} পাওয়া যায়নি।`
      : "";
    const budgetNote = estimate >= budget * 0.95
      ? ` নির্ধারিত বাজেটের ${usedPercent}% ব্যবহার হয়েছে।`
      : ` স্টক, পণ্যের দাম ও যুক্তিসংগত পরিমাণের সীমার কারণে ${usedPercent}% ব্যবহার করা গেছে; বাকি টাকা জোর করে অপ্রয়োজনীয় পণ্যে খরচ করা হয়নি।`;
    setMessage(`${members} জনের পরিবারের জন্য ${nextItems.length} ধরনের পণ্য দিয়ে মাসিক বাজারের খসড়া তৈরি হয়েছে.${budgetNote}${missingNote} পণ্যের দাম ও পরিমাণ অর্ডারের আগে যাচাই করুন।`);
  }

  function changeQuantity(productId, delta) {
    setItems((current) => current.map((item) => item.product.id === productId
      ? { ...item, quantity: Math.max(1, Math.min(Number(item.product.stock), item.quantity + delta)) }
      : item));
  }

  function addProduct(product) {
    setItems((current) => {
      const found = current.find((item) => item.product.id === product.id);
      if (found) return current.map((item) => item.product.id === product.id
        ? { ...item, quantity: Math.min(Number(product.stock), item.quantity + 1) } : item);
      return [...current, { product, quantity: 1, group: /সাবান|শ্যাম্পু|টুথপেস্ট|ডিটারজেন্ট|ডিশওয়াশ|টিস্যু|soap|shampoo|toothpaste|detergent|dishwash|tissue/i.test(product.name) ? "care" : "food", category: "নিজে যোগ করেছেন" }];
    });
    setMessage(`${product.name} তালিকায় যোগ হয়েছে।`);
  }

  function proceedToCheckout() {
    if (!items.length) {
      setMessage("অর্ডারের আগে বাজারের তালিকা তৈরি করুন বা পণ্য যোগ করুন।");
      return;
    }
    if (total > budget) {
      setMessage("আপনার তালিকার মোট খরচ বাজেট ছাড়িয়েছে। পরিমাণ কমিয়ে নিন।");
      return;
    }
    onCheckout?.(items.map((item) => ({ product_id: item.product.id, quantity: item.quantity })), "family-monthly", null);
  }

  return (
    <main className="bb-sfm-page">
      <header className="bb-sfm-header">
        <div className="bb-sfm-header-icon">🧺</div>
        <div><span>BAZARBONDHU SMART MARKET</span><h1>স্মার্ট ফ্যামিলি বাজার</h1><p>পরিবারের প্রয়োজন অনুযায়ী মাসের বাজার পরিকল্পনা করুন</p></div>
      </header>

      <section className="bb-sfm-setup">
        <div className="bb-sfm-section-title"><span>01</span><div><h2>আপনার পরিবারের তথ্য</h2><p>পরিবারের সদস্য ও মাসিক বাজেট নির্বাচন করুন</p></div></div>
        <fieldset className="bb-sfm-members"><legend>পরিবারে কতজন সদস্য?</legend>
          {[2, 4, 6].map((count) => <button type="button" key={count} className={members === count ? "is-active" : ""} onClick={() => setMembers(count)} aria-pressed={members === count}><strong>{count}</strong><small>জন</small></button>)}
        </fieldset>
        <label className="bb-sfm-budget"><span>মাসিক বাজারের বাজেট</span><div><b>৳</b><input type="number" min="1" step="500" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} /></div></label>
        <button type="button" className="bb-sfm-generate" onClick={generateMarket}>✨ আমার মাসিক বাজার সাজিয়ে দিন</button>
      </section>

      <section className="bb-sfm-list">
        <div className="bb-sfm-section-title"><span>02</span><div><h2>আপনার মাসিক বাজারের তালিকা</h2><p>পণ্য ও পরিমাণ নিজের প্রয়োজনমতো পরিবর্তন করুন</p></div></div>
        <div className="bb-sfm-summary">
          <div><small>নির্ধারিত বাজেট</small><strong>৳{money(budget)}</strong></div>
          <div><small>মোট বাজার</small><strong>৳{money(total)}</strong></div>
          <div className={remaining < 0 ? "is-over" : ""}><small>বাকি বাজেট</small><strong>৳{money(remaining)}</strong></div>
        </div>
        {MARKET_GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group.id);
          return <section className="bb-sfm-group" key={group.id}><h3>{group.icon} {group.title}</h3>
            {groupItems.length ? groupItems.map((item) => <article className="bb-sfm-item" key={item.product.id}>
              <div className="bb-sfm-image">{item.product.image_url ? <img src={item.product.image_url} alt={item.product.name} /> : <span>🛍️</span>}</div>
              <div className="bb-sfm-product"><strong>{item.product.name}</strong><small>৳{money(item.product.price)} / {item.product.unit || "একক"}</small></div>
              <div className="bb-sfm-quantity"><button type="button" onClick={() => changeQuantity(item.product.id, -1)} aria-label="পরিমাণ কমান">−</button><b>{item.quantity}</b><button type="button" disabled={item.quantity >= Number(item.product.stock)} onClick={() => changeQuantity(item.product.id, 1)} aria-label="পরিমাণ বাড়ান">+</button></div>
              <strong className="bb-sfm-subtotal">৳{money(Number(item.product.price) * item.quantity)}</strong>
              <button type="button" className="bb-sfm-remove" onClick={() => setItems((current) => current.filter((entry) => entry.product.id !== item.product.id))} aria-label="পণ্য বাদ দিন">×</button>
            </article>) : <p className="bb-sfm-empty-group">এখনো কোনো পণ্য যোগ হয়নি</p>}
          </section>;
        })}
        <button type="button" className="bb-sfm-add-toggle" onClick={() => setShowPicker((value) => !value)}>{showPicker ? "− পণ্য বাছাই বন্ধ করুন" : "+ নিজের পছন্দের পণ্য যোগ করুন"}</button>
        {showPicker && <div className="bb-sfm-picker"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="পণ্যের নাম, ব্র্যান্ড বা ভ্যারিয়েন্ট খুঁজুন" />
          <div>{filtered.map((product) => <button type="button" key={product.id} onClick={() => addProduct(product)}><span>{product.image_url ? <img src={product.image_url} alt="" /> : "🛍️"}</span><b>{product.name}</b><small>৳{money(product.price)}</small><strong>+ যোগ করুন</strong></button>)}</div>
        </div>}
        {message && <p className="bb-sfm-message" role="status">{message}</p>}
        <button type="button" className="bb-sfm-checkout" disabled={!items.length || total > budget} onClick={proceedToCheckout}>তালিকা ঠিক আছে — অর্ডার করতে এগিয়ে যান</button>
        <p className="bb-sfm-disclaimer">এই তালিকা একটি প্রাথমিক প্রস্তাবনা। পণ্যের দাম ও স্টক পরিবর্তন হতে পারে। অর্ডারের আগে তালিকা যাচাই করুন।</p>
      </section>
    </main>
  );
}
