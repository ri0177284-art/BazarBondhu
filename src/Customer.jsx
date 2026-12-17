import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import Sidebar from "./Sidebar";
import "./Customer.css";
import FamilyAssistantDashboard from "./FamilyAssistant";

const FAMILY_PACKAGES = [
  { id: "family-monthly", label: "মাসিক পরিবার", detail: "মাসের বাজার একসাথে" },
  { id: "weekly-family", label: "সাপ্তাহিক বাজার", detail: "সপ্তাহ ধরে পরিকল্পনা" },
];

const FAMILY_PACKAGE_MINIMUMS = {
  "weekly-family": 500,
  "family-monthly": 500,
};
const BUDGET_SMART_MINIMUM = 500;

const CATEGORY_GROUPS = [
  { id: "grains", name: "চাল, ডাল ও আটা", match: /চাল|ডাল|আটা|ময়দা|ময়দা|বেসন|সুজি|চিঁড়া|চিড়া/ },
  { id: "oils", name: "তেল ও ঘি", match: /তেল|ঘি/ },
  { id: "vegetables", name: "শাকসবজি", match: /আলু|পেঁয়াজ|পেঁয়াজ|আদা|রসুন|কাঁচামরিচ|টমেটো|ধনেপাতা|সবজি|শাক|বেগুন|শসা|গাজর|মুলা|ঢেঁড়স|পটল|করলা|বরবটি|শিম|লাউ|মিষ্টি কুমড়া|চালকুমড়া|ঝিঙা|চিচিঙ্গা|ধুন্দুল|কাকরোল|ফুলকপি|বাঁধাকপি|ওলকপি|ব্রকলি|কাঁচা পেঁপে|কাঁচকলা|কচু|কচুর লতি|সজনে ডাঁটা|মটরশুঁটি|পেঁয়াজ পাতা|পুদিনা পাতা|কাঁচা হলুদ|ক্যাপসিকাম|লেটুস|মাশরুম/ },
  { id: "fruits", name: "ফলমূল", match: /ফল|লেবু|আম|কলা|আপেল/ },
  { id: "dairy", name: "দুধ, ডিম ও দুগ্ধজাত", match: /দুধ|ডিম|দই|পনির|মাখন/ },
  { id: "protein", name: "মাছ, মাংস ও মুরগি", match: /মাছ|মাংস|মুরগি|গরু|খাসি/ },
  { id: "spices", name: "মসলা, লবণ ও চিনি", match: /মসলা|মরিচ গুঁড়া|হলুদ|জিরা|ধনে গুঁড়া|লবণ|চিনি|সোডা|ভিনেগার/ },
  { id: "snacks", name: "বিস্কুট ও স্ন্যাকস", match: /বিস্কুট|নুডলস|মুড়ি|মুড়ি|বাদাম|চিঁড়া|চিড়া/ },
  { id: "bakery", name: "নাশতা ও বেকারি", match: /পাউরুটি|সেমাই|মধু/ },
  { id: "personal-care", name: "পার্সোনাল কেয়ার", match: /সাবান|শ্যাম্পু|টুথপেস্ট|টুথব্রাশ|ফেসওয়াশ|ফেসওয়াশ|ময়েশ্চারাইজার|ময়েশ্চারাইজার|চিরুনি|রেজর|ন্যাপকিন|হ্যান্ডওয়াশ|হ্যান্ডওয়াশ/ },
  { id: "cleaning", name: "ঘর পরিষ্কার ও ডিটারজেন্ট", match: /ডিটারজেন্ট|ডিশওয়াশ|ডিশওয়াশ|ক্লিনার|ঝাড়ু|ঝাড়ু|স্ক্রাবার|মেঝে মোছার|মশার কয়েল|মশার কয়েল/ },
  { id: "household", name: "টিস্যু ও গৃহস্থালি", match: /টিস্যু|ময়লার ব্যাগ|ব্যাটারি|দিয়াশলাই|মোমবাতি/ },
  { id: "beverages", name: "চা, কফি ও পানীয়", match: /চা পাতা|কফি|পানীয়|পানীয়|জুস/ },
  { id: "baby-care", name: "বেবি কেয়ার", match: /বেবি|ডায়াপার|ডায়াপার/ },
  { id: "other", name: "অন্যান্য পণ্য", match: /.*/ },
];

function getProductCategory(productName = "") {
  const name = String(productName).trim().toLowerCase();
  // চালকুমড়া একটি সবজি; নামের শুরুতে "চাল" থাকায় যেন শস্য ক্যাটাগরিতে না যায়।
  if (/চাল\s*কুমড়া|চাল\s*কুমড়া/.test(name)) return "vegetables";
  return CATEGORY_GROUPS.find((category) => category.id !== "other" && category.match.test(name))?.id || "other";
}

function getFamilyPackageMinimum(packageId) {
  return FAMILY_PACKAGE_MINIMUMS[packageId] || 0;
}

function normalizeBengaliSearchText(value = "") {
  return String(value)
    .normalize("NFKC")
    .toLocaleLowerCase("bn-BD")
    .replace(/[\u200B-\u200F\uFEFF]/g, "")
    .replace(/\u09DF/g, "\u09AF\u09BC")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

function getProductUnit(product = {}) {
  const unit = String(product.unit || "").trim().toLowerCase();
  if (unit === "kg" || unit === "কেজি") return "কেজি";
  return String(product.unit || "").trim() || "টি";
}

const WEIGHTED_PRODUCE_NAMES = new Set(["আদা", "আলু", "কাঁচামরিচ", "বেগুন", "শসা", "গাজর", "মুলা", "ঢেঁড়স", "পটল", "করলা", "বরবটি", "শিম", "লাউ", "মিষ্টি কুমড়া", "চালকুমড়া", "ঝিঙা", "চিচিঙ্গা", "ধুন্দুল", "কাকরোল", "ফুলকপি", "বাঁধাকপি", "ওলকপি", "ব্রকলি", "লালশাক", "পালংশাক", "পুঁইশাক", "কলমিশাক", "পাটশাক", "ডাঁটাশাক", "কাঁচা পেঁপে", "কাঁচকলা", "কচু", "কচুর লতি", "সজনে ডাঁটা", "মটরশুঁটি", "পেঁয়াজ পাতা", "পুদিনা পাতা", "কাঁচা হলুদ", "ক্যাপসিকাম", "লেটুস", "মাশরুম"]);
function getWeightConfig(product = {}) {
  const name = String(product.name || "").trim();
  const unit = String(product.unit || "").trim().toLowerCase();
  if (unit !== "kg" && unit !== "কেজি") return null;
  if (name === "আদা") return { min: 0.1, step: 0.1 };
  if (name === "আলু" || name === "কাঁচামরিচ") return { min: 0.5, step: 0.5 };
  if (name === "চাল") return { min: 1, step: 1 };
  return { min: 0.5, step: 0.5 };
}
function getDefaultProductQuantity(product = {}) {
  const config = getWeightConfig(product);
  if (String(product.name || "").trim() === "চাল" && config) {
    const stock = Number(product.stock) || 0;
    return Math.min(25, Math.max(config.min, stock));
  }
  return config?.min || 1;
}
function formatProductQuantity(product = {}, quantity = 1) {
  const config = getWeightConfig(product);
  const amount = Number(quantity) || 0;
  if (config && amount < 1) return Math.round(amount * 1000) + " গ্রাম";
  return (Number.isInteger(amount) ? amount : amount.toFixed(1)) + " " + getProductUnit(product);
}

const DEFAULT_FAMILY_PREFERENCES = {
  familyMembers: 4,
  monthlyBudget: 5000,
  packageId: "family-monthly",
};

function normalizeFamilyPreferences(value = {}) {
  const familyMembers = Number(value.familyMembers);
  const monthlyBudget = Number(value.monthlyBudget);
  const packageId = FAMILY_PACKAGES.some((item) => item.id === value.packageId)
    ? value.packageId
    : DEFAULT_FAMILY_PREFERENCES.packageId;

  return {
    familyMembers: Number.isInteger(familyMembers) && familyMembers >= 1 && familyMembers <= 30
      ? familyMembers
      : DEFAULT_FAMILY_PREFERENCES.familyMembers,
    monthlyBudget: Number.isFinite(monthlyBudget) && monthlyBudget >= 0
      ? Math.min(monthlyBudget, 100000)
      : DEFAULT_FAMILY_PREFERENCES.monthlyBudget,
    packageId,
  };
}

function normalizeShoppingList(value = []) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item?.productId && Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0)
    .map((item) => ({ productId: String(item.productId), quantity: Math.min(10000, Number(item.quantity)) }));
}

function normalizeCustomShoppingItems(value = []) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item?.name === "string" && item.name.trim().length >= 2
    && Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0)
    .slice(0, 30).map((item, index) => ({
      id: String(item.id || `custom-${index}-${item.name}`),
      name: item.name.trim().slice(0, 100),
      quantity: Math.min(1000, Number(item.quantity)),
    }));
}

function getPackageCycleEnd(confirmedAt, packageId) {
  if (!confirmedAt) return null;
  const endDate = new Date(confirmedAt);
  if (Number.isNaN(endDate.getTime())) return null;

  if (packageId === "weekly-family") {
    endDate.setDate(endDate.getDate() + 7);
    return endDate;
  }

  const startDay = endDate.getDate();
  endDate.setDate(1);
  endDate.setMonth(endDate.getMonth() + 1);
  const lastDayOfNextMonth = new Date(endDate.getFullYear(), endDate.getMonth() + 1, 0).getDate();
  endDate.setDate(Math.min(startDay, lastDayOfNextMonth));
  return endDate;
}

function suggestBudgetFill(selectedProducts, budget, currentTotal) {
  const remaining = Number(budget) - Number(currentTotal);
  if (remaining < 0) return { error: "আপনার তালিকার খরচ বাজেট ছাড়িয়েছে। আগে পরিমাণ কমিয়ে নিন।" };
  const limit = Math.floor(remaining);
  if (limit === 0) return { additions: new Map(), total: Number(currentTotal) };

  const chunks = [];
  selectedProducts.forEach(({ product, item }, itemIndex) => {
    const stockLeft = Math.max(0, Math.floor(Number(product.stock) - Number(item.quantity)));
    const unitPrice = Number(product.price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0 || stockLeft === 0) return;
    let remainingStock = stockLeft;
    let batch = 1;
    while (remainingStock > 0) {
      const quantity = Math.min(batch, remainingStock);
      const cost = Math.ceil(unitPrice) * quantity;
      if (cost <= limit) chunks.push({ itemIndex, quantity, cost });
      remainingStock -= quantity;
      batch *= 2;
    }
  });

  const reachable = new Uint8Array(limit + 1);
  const previousAmount = new Int32Array(limit + 1);
  const previousChunk = new Int32Array(limit + 1);
  previousAmount.fill(-1);
  previousChunk.fill(-1);
  reachable[0] = 1;

  chunks.forEach((chunk, chunkIndex) => {
    for (let amount = limit; amount >= chunk.cost; amount -= 1) {
      if (!reachable[amount] && reachable[amount - chunk.cost]) {
        reachable[amount] = 1;
        previousAmount[amount] = amount - chunk.cost;
        previousChunk[amount] = chunkIndex;
      }
    }
  });

  let best = limit;
  while (best > 0 && !reachable[best]) best -= 1;
  const additions = new Map();
  let amount = best;
  while (amount > 0 && previousChunk[amount] >= 0) {
    const chunk = chunks[previousChunk[amount]];
    const productId = selectedProducts[chunk.itemIndex].product.id;
    additions.set(productId, (additions.get(productId) || 0) + chunk.quantity);
    amount = previousAmount[amount];
  }

  let total = selectedProducts.reduce((sum, { product, item }) => {
    return sum + Number(product.price) * (Number(item.quantity) + (additions.get(product.id) || 0));
  }, 0);
  let available = Number(budget) - total;
  selectedProducts
    .filter(({ product }) => Number(product.price) > 0)
    .slice()
    .sort((a, b) => Number(a.product.price) - Number(b.product.price))
    .forEach(({ product, item }) => {
      const room = Math.max(0, Math.floor(Number(product.stock) - Number(item.quantity) - (additions.get(product.id) || 0)));
      const extra = Math.min(room, Math.floor((available + 0.000001) / Number(product.price)));
      if (extra > 0) {
        additions.set(product.id, (additions.get(product.id) || 0) + extra);
        const cost = extra * Number(product.price);
        total += cost;
        available -= cost;
      }
    });

  return { additions, total };
}

function getCategoryVisual(categoryName = "") {
  const name = String(categoryName).toLowerCase();
  if (/চাল|rice|ডাল|lentil|আটা|flour/.test(name)) return { icon: "🌾", tone: "bb-category-grain" };
  if (/তেল|oil|ঘি|ghee/.test(name)) return { icon: "🫒", tone: "bb-category-oil" };
  if (/সবজি|vegetable|শাক|আলু|পেঁয়াজ/.test(name)) return { icon: "🥬", tone: "bb-category-vegetable" };
  if (/ফল|fruit|আম|কলা|আপেল/.test(name)) return { icon: "🍎", tone: "bb-category-fruit" };
  if (/মাছ|মাংস|মুরগি|fish|meat|chicken/.test(name)) return { icon: "🐟", tone: "bb-category-protein" };
  if (/দুধ|ডিম|দুগ্ধ|milk|egg|dairy/.test(name)) return { icon: "🥚", tone: "bb-category-dairy" };
  if (/মসলা|লবণ|চিনি|spice|salt|sugar/.test(name)) return { icon: "🧂", tone: "bb-category-spice" };
  if (/বিস্কুট|স্ন্যাক|snack|chips|noodle/.test(name)) return { icon: "🍪", tone: "bb-category-snack" };
  if (/নাশতা|বেকারি|bread|bakery|breakfast/.test(name)) return { icon: "🥐", tone: "bb-category-bakery" };
  if (/পার্সোনাল|কেয়ার|soap|shampoo|personal/.test(name)) return { icon: "🧴", tone: "bb-category-care" };
  if (/পরিষ্কার|ডিটারজেন্ট|clean|detergent/.test(name)) return { icon: "🧼", tone: "bb-category-clean" };
  if (/টিস্যু|গৃহস্থালি|tissue|household/.test(name)) return { icon: "🧻", tone: "bb-category-home" };
  if (/চা|কফি|পানীয়|tea|coffee|drink|beverage/.test(name)) return { icon: "☕", tone: "bb-category-drink" };
  if (/বেবি|baby|diaper/.test(name)) return { icon: "🍼", tone: "bb-category-baby" };
  return { icon: "🧺", tone: "bb-category-default" };
}


function RoseWelcome({ tapCount, bloomComplete, onTouch, onBloomComplete }) {
  const outerAngles = [-90, -45, 0, 45, 90, 135, 180, 225];
  const middleAngles = [-67.5, -22.5, 22.5, 67.5, 112.5, 157.5, 202.5, 247.5];
  return (
    <main className={`bb-rose-welcome ${bloomComplete ? "is-bloomed" : ""}`}>
      <div className="bb-rose-starfield" aria-hidden="true" />
      <div className="bb-rose-aura" aria-hidden="true" />
      <div className="bb-rose-scene">
        <svg className="bb-lotus-flower" viewBox="0 0 420 560" role="img" aria-label="ধীরে ধীরে ফুটে ওঠা আলোকিত বেগুনি পদ্মফুল" onAnimationEnd={(event) => { if (event.animationName === "bb-lotus-bloom-open") onBloomComplete(); }}>
          <defs>
            <linearGradient id="bbLotusPetal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff4ff" /><stop offset=".22" stopColor="#d9b5ff" />
              <stop offset=".58" stopColor="#9874e8" /><stop offset="1" stopColor="#41317f" />
            </linearGradient>
            <linearGradient id="bbLotusPetalBack" x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0" stopColor="#c8f5ff" /><stop offset=".35" stopColor="#8d8ce8" /><stop offset="1" stopColor="#3d427f" />
            </linearGradient>
            <radialGradient id="bbLotusHeart"><stop offset="0" stopColor="#fff9cb" /><stop offset=".42" stopColor="#ffd88a" /><stop offset="1" stopColor="#e89b67" /></radialGradient>
            <linearGradient id="bbLotusStem" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#173e39" /><stop offset=".5" stopColor="#6cba91" /><stop offset="1" stopColor="#163b36" /></linearGradient>
            <filter id="bbLotusGlow"><feGaussianBlur stdDeviation="9" /></filter>
          </defs>
          <ellipse cx="210" cy="500" rx="94" ry="13" fill="#5bd8d0" opacity=".24" filter="url(#bbLotusGlow)" />
          <path d="M210 270 C206 355 218 422 210 500" fill="none" stroke="url(#bbLotusStem)" strokeWidth="9" strokeLinecap="round" />
          <path d="M210 408 C135 342 84 366 67 421 C123 454 175 446 210 408Z" fill="#245d50" stroke="#7ed4a4" strokeOpacity=".55" strokeWidth="2" />
          <path d="M210 408 Q138 403 77 421 M144 397 Q153 420 178 433" fill="none" stroke="#a8e9bd" strokeOpacity=".5" strokeWidth="2" />
          <path d="M210 453 C277 382 333 393 352 446 C300 485 250 480 210 453Z" fill="#1d5148" stroke="#7ed4a4" strokeOpacity=".5" strokeWidth="2" />
          <path d="M215 453 Q283 435 345 446 M282 427 Q269 451 246 466" fill="none" stroke="#a8e9bd" strokeOpacity=".45" strokeWidth="2" />
          <g className={`bb-lotus-outer ${tapCount >= 1 ? "is-shedding" : ""}`}>
            {outerAngles.map((angle) => <ellipse key={angle} cx="210" cy="205" rx="34" ry="112" transform={`rotate(${angle} 210 250)`} fill="url(#bbLotusPetalBack)" stroke="#d9d5ff" strokeOpacity=".72" strokeWidth="2" />)}
          </g>
          <g className={`bb-lotus-middle ${tapCount >= 2 ? "is-shedding" : ""}`}>
            {middleAngles.map((angle) => <ellipse key={angle} cx="210" cy="218" rx="29" ry="91" transform={`rotate(${angle} 210 250)`} fill="url(#bbLotusPetal)" stroke="#f0dfff" strokeOpacity=".82" strokeWidth="2" />)}
          </g>
          <g className={`bb-lotus-inner ${tapCount >= 3 ? "is-shedding" : ""}`}>
            {[-54, -27, 0, 27, 54].map((angle) => <ellipse key={angle} cx="210" cy="222" rx="23" ry="68" transform={`rotate(${angle} 210 250)`} fill="url(#bbLotusPetal)" stroke="#fff0ff" strokeOpacity=".9" strokeWidth="2" />)}
          </g>
          <g className="bb-lotus-center">
            <circle cx="210" cy="255" r="39" fill="url(#bbLotusHeart)" />
            {Array.from({length:18},(_,i)=><circle key={i} cx={210+Math.cos(i*Math.PI/9)*27} cy={255+Math.sin(i*Math.PI/9)*27} r="2.5" fill="#fff5c8" />)}
            <circle cx="210" cy="255" r="11" fill="#fff2bc" />
          </g>
          <g className="bb-rose-falling-petals" aria-hidden="true">
            {Array.from({ length: tapCount }, (_, burst) => {
              const petals = [
                { x: 133, y: 196, angle: -34, drift: -76, spin: -115 },
                { x: 166, y: 145, angle: -18, drift: -42, spin: 95 },
                { x: 210, y: 130, angle: 0, drift: 18, spin: 150 },
                { x: 254, y: 150, angle: 22, drift: 62, spin: -130 },
                { x: 286, y: 199, angle: 38, drift: 88, spin: 115 },
              ];
              return petals.map((petal, index) => (
                <g
                  key={`burst-${burst}-petal-${index}`}
                  className="bb-rose-falling-petal"
                  transform={`translate(${petal.x} ${petal.y})`}
                  style={{
                    "--petal-delay": `${index * 65}ms`,
                    "--petal-drift": `${petal.drift + (burst - 1) * 12}px`,
                    "--petal-spin": `${petal.spin}deg`,
                  }}
                >
                  <ellipse cx="0" cy="0" rx="10" ry="24" transform={`rotate(${petal.angle})`} fill={index % 2 ? "url(#bbLotusPetal)" : "url(#bbLotusPetalBack)"} stroke="#f2e4ff" strokeOpacity=".8" strokeWidth="1.5" />
                </g>
              ));
            })}
          </g>
          <g fill="#c9f8ff" opacity=".9">
            <circle cx="89" cy="180" r="3" /><circle cx="333" cy="146" r="2.5" /><circle cx="300" cy="310" r="2" /><circle cx="119" cy="300" r="2.5" /><circle cx="270" cy="96" r="2" />
          </g>
        </svg>
      </div>
      <div className="bb-rose-welcome-copy">
        <span className="bb-rose-kicker">A NEW BEGINNING</span>
        <strong>BazarBondhu-তে স্বাগতম</strong>
        <small>{bloomComplete ? "ফোটা ফুলটিতে আলতো করে ৩ বার স্পর্শ করুন" : "আপনার নতুন যাত্রার সঙ্গে ফুটে উঠছে একটি ফুল…"}</small>
        {bloomComplete && <span className="bb-rose-tap-count">{tapCount}/৩</span>}
      </div>
      {bloomComplete && (
        <button type="button" className="bb-rose-touch-target" onClick={onTouch} aria-label={`ফুলে স্পর্শ করুন, ${3-tapCount} বার বাকি`}>
          <span className="bb-rose-touch-hint">স্পর্শ করুন</span>
        </button>
      )}
    </main>
  );
}

function BrandDropdown({ value, options = [], onChange, ariaLabel }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const selectedOption = options.find((option) => String(option.value) === String(value));
  const selectedLabel = selectedOption?.label || "নির্বাচন করুন";

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setIsOpen(false);
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <div className="bb-custom-dropdown" ref={dropdownRef}>
      <button
        type="button"
        className={`bb-custom-dropdown-trigger ${isOpen ? "is-open" : ""}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span>{selectedLabel}</span>
        <span className="bb-custom-dropdown-chevron" aria-hidden="true">⌄</span>
      </button>
      {isOpen && (
        <div className="bb-custom-dropdown-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((option) => {
            const isSelected = String(option.value) === String(value);
            return (
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`bb-custom-dropdown-option ${isSelected ? "is-selected" : ""}`}
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                {isSelected && <span className="bb-custom-dropdown-check" aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SoapBrandDropdown({ value, brandOptions, colorOptions, selectedColor, onBrandChange, onColorChange, ariaLabel }) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedBrand, setExpandedBrand] = useState("");
  const dropdownRef = useRef(null);
  const selectedLabel = value || "ব্র্যান্ড নির্বাচন করুন";

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setExpandedBrand("");
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setExpandedBrand("");
      }
    };
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <div className="bb-custom-dropdown" ref={dropdownRef}>
      <button
        type="button"
        className={`bb-custom-dropdown-trigger ${isOpen ? "is-open" : ""}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((open) => {
            if (open) setExpandedBrand("");
            return !open;
          });
        }}
      >
        <span>{selectedLabel}</span>
        <span className="bb-custom-dropdown-chevron" aria-hidden="true">⌄</span>
      </button>
      {isOpen && (
        <div className="bb-custom-dropdown-menu" role="listbox" aria-label={ariaLabel}>
          {brandOptions.map((brandName) => {
            const isSelected = brandName === value;
            const isExpanded = expandedBrand === brandName;
            return (
              <div key={brandName}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-expanded={isExpanded}
                  className={`bb-custom-dropdown-option ${isSelected ? "is-selected" : ""}`}
                  onClick={() => {
                    if (!isSelected) {
                      onBrandChange(brandName);
                      setExpandedBrand("");
                    } else {
                      setExpandedBrand((current) => current === brandName ? "" : brandName);
                    }
                  }}
                >
                  <span>{brandName}</span>
                  <span className="bb-custom-dropdown-check" aria-hidden="true">{isSelected ? (isExpanded ? "⌃" : "✓") : ""}</span>
                </button>
                {isSelected && isExpanded && (
                  <div className="bb-custom-dropdown-menu" role="listbox" aria-label={brandName + " কালার বা ধরন"} style={{ position: "static", boxShadow: "none", border: "0", padding: "2px 8px 8px 14px", margin: 0 }}>
                    {colorOptions.length > 0 ? colorOptions.map((colorName) => (
                      <button
                        type="button"
                        key={colorName}
                        role="option"
                        aria-selected={colorName === selectedColor}
                        className={`bb-custom-dropdown-option ${colorName === selectedColor ? "is-selected" : ""}`}
                        onClick={() => {
                          onColorChange(colorName);
                          setIsOpen(false);
                          setExpandedBrand("");
                        }}
                      >
                        <span>{colorName}</span>
                        {colorName === selectedColor && <span className="bb-custom-dropdown-check" aria-hidden="true">✓</span>}
                      </button>
                    )) : (
                      <small style={{ display: "block", padding: "8px 10px", color: "#718076" }}>এই ব্র্যান্ডের ধরন এখনো যোগ করা হয়নি</small>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Customer() {
  const [products, setProducts] = useState([]);
  const [productCardSelectionIds, setProductCardSelectionIds] = useState({});
  const [productQuantities, setProductQuantities] = useState({});
  const [selectedCategory, setSelectedCategory] = useState("সব");
  const [search, setSearch] = useState("");
  const [showSearchBar, setShowSearchBar] = useState(false);
  const searchBarRef = useRef(null);
  const searchInputRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PRODUCTS_PER_PAGE = 20;
  const [cart, setCart] = useState([]);
  const [vegetablePackages, setVegetablePackages] = useState([]);
  const [vegetablePackageMessage, setVegetablePackageMessage] = useState("");
  const [cartPackageId, setCartPackageId] = useState(null);
  const [isBazarBondhuVegetablePackage, setIsBazarBondhuVegetablePackage] = useState(false);
  const [packageScheduleCount, setPackageScheduleCount] = useState(1);
  const [packageScheduleDays, setPackageScheduleDays] = useState(["saturday"]);
  const [packageScheduleDates, setPackageScheduleDates] = useState([5]);

  useEffect(() => {
    let mounted = true;
    supabase.from("vegetable_packages").select("*").eq("is_active", true).order("sort_order").order("created_at").then(({ data }) => { if (mounted) setVegetablePackages(data || []); });
    return () => { mounted = false; };
  }, []);
  const [serviceCharge, setServiceCharge] = useState(0);
  const [deliveryFee, setDeliveryFee] = useState(0);

  const [user, setUser] = useState(null);
  const [showRegister, setShowRegister] = useState(false);
  const [lampLit, setLampLit] = useState(false);
  const [lampPulling, setLampPulling] = useState(false);
  const [showRoseWelcome, setShowRoseWelcome] = useState(false);
  const [rosePetalCount, setRosePetalCount] = useState(0);
  const [roseBloomComplete, setRoseBloomComplete] = useState(false);
  const [roseNeedsEmailVerification, setRoseNeedsEmailVerification] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
const [familyCheckoutFamilyId, setFamilyCheckoutFamilyId] = useState(null);
const [deliveryAddress, setDeliveryAddress] = useState("");
const [buildingName, setBuildingName] = useState("");
const [flatNumber, setFlatNumber] = useState("");
const [roadBlock, setRoadBlock] = useState("");
const [paymentMethod, setPaymentMethod] = useState("cod");
const [transactionId, setTransactionId] = useState("");
const [placingOrder, setPlacingOrder] = useState(false);
const [myOrders, setMyOrders] = useState([]);
const [showMyOrders, setShowMyOrders] = useState(false);
const [expandedOrderId, setExpandedOrderId] = useState(null);
const [cancelOrderId, setCancelOrderId] = useState(null);
const [cancelReason, setCancelReason] = useState("");
const [cancellingOrder, setCancellingOrder] = useState(false);
const [showProfile, setShowProfile] = useState(false);
const [showRewards, setShowRewards] = useState(false);
const [rewardSummary, setRewardSummary] = useState(null);
const [loadingRewards, setLoadingRewards] = useState(false);
const [rewardPointsToUse, setRewardPointsToUse] = useState(0);
const [activeMenu, setActiveMenu] = useState("home");
const [customerName, setCustomerName] = useState("");
const [customerPhone, setCustomerPhone] = useState("");
const [familyPreferences, setFamilyPreferences] = useState(DEFAULT_FAMILY_PREFERENCES);
const [familyPreferencesDraft, setFamilyPreferencesDraft] = useState(DEFAULT_FAMILY_PREFERENCES);
const [editingFamilyPreferences, setEditingFamilyPreferences] = useState(false);
const [savingFamilyPreferences, setSavingFamilyPreferences] = useState(false);
const [familyPreferencesMessage, setFamilyPreferencesMessage] = useState("");
const [monthlySpend, setMonthlySpend] = useState(0);
const [monthlyProductCount, setMonthlyProductCount] = useState(0);
const [deliveredOrdersCount, setDeliveredOrdersCount] = useState(0);
const [previousMonthSpend, setPreviousMonthSpend] = useState(0);
const [latestConfirmedAt, setLatestConfirmedAt] = useState(null);

const [showFamilyShopping, setShowFamilyShopping] = useState(false);
const [shoppingList, setShoppingList] = useState([]);
const [customShoppingItems, setCustomShoppingItems] = useState([]);
const [customProductName, setCustomProductName] = useState("");
const [customProductQuantity, setCustomProductQuantity] = useState("1");
const [pendingCustomItems, setPendingCustomItems] = useState([]);
const [customQuotePaymentMethod, setCustomQuotePaymentMethod] = useState("cod");
const [customQuoteTransactionId, setCustomQuoteTransactionId] = useState("");
const [productSearch, setProductSearch] = useState("");
const [productPickerPage, setProductPickerPage] = useState(1);
const [productPickerSelectionIds, setProductPickerSelectionIds] = useState({});
const [shoppingRiceQuantities, setShoppingRiceQuantities] = useState({});
const [shoppingPickerQuantities, setShoppingPickerQuantities] = useState({});
const [showProductPicker, setShowProductPicker] = useState(false);
const [savingShoppingList, setSavingShoppingList] = useState(false);
const [loadingPreviousPackageList, setLoadingPreviousPackageList] = useState(false);
const [shoppingListMessage, setShoppingListMessage] = useState("");
const [smartBudgetDays, setSmartBudgetDays] = useState(7);
const [showMonthlyInsight, setShowMonthlyInsight] = useState(false);
  const [campaignSlide, setCampaignSlide] = useState(0);
  const campaignTouchStartX = useRef(null);

  useEffect(() => {
    if (!showRoseWelcome || rosePetalCount < 3) return undefined;
    const timer = window.setTimeout(() => {
      setShowRoseWelcome(false);
      setRosePetalCount(0);
      if (roseNeedsEmailVerification) {
        alert("অ্যাকাউন্ট তৈরি হয়েছে। ইমেইলে পাঠানো লিংক দিয়ে যাচাই করে তারপর লগইন করুন।");
        setShowRegister(false);
        setRoseNeedsEmailVerification(false);
      }
    }, 1850);
    return () => window.clearTimeout(timer);
  }, [showRoseWelcome, rosePetalCount, roseNeedsEmailVerification]);

  useEffect(() => {
    if (!showRoseWelcome) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [showRoseWelcome]);

  useEffect(() => {
    if (showFamilyShopping) return undefined;
    const slideTimer = window.setInterval(() => {
      setCampaignSlide((current) => (current + 1) % 5);
    }, 4800);
    return () => window.clearInterval(slideTimer);
  }, [showFamilyShopping]);

  // My Market is a true full-screen app view: lock the page behind it and
  // allow the hardware Escape key to return to the storefront.
  useEffect(() => {
    if (!showFamilyShopping || editingFamilyPreferences) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    const handleEscape = (event) => {
      if (event.key === "Escape") setShowFamilyShopping(false);
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showFamilyShopping, editingFamilyPreferences]);

  useEffect(() => {
    if (!showMonthlyInsight) return;
    document.getElementById("bb-monthly-insight")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [showMonthlyInsight]);

  useEffect(() => {
    if (cart.length === 0) {
      setCartPackageId(null);
      setIsBazarBondhuVegetablePackage(false);
    }
  }, [cart.length]);

  useEffect(() => {
    if (cartPackageId === "weekly-family") {
      setPackageScheduleCount(1);
      setPackageScheduleDays(["saturday"]);
    } else if (cartPackageId === "family-monthly") {
      setPackageScheduleCount(1);
      setPackageScheduleDates([5]);
    }
  }, [cartPackageId]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, search]);

  useEffect(() => {
    setProductPickerPage(1);
  }, [productSearch]);

  // Load products
  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("name");

      if (error) {
        console.log("Product loading error:", error.message);
        return;
      }

      setProducts(data || []);
    }

    loadProducts();
  }, []);

  // Load Service Charge and Delivery Fee
  useEffect(() => {
    async function loadAppSettings() {
      const { data, error } = await supabase
        .from("app_settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (error) {
        console.log("Settings loading error:", error.message);
        return;
      }

      setServiceCharge(Number(data.service_charge || 0));
      setDeliveryFee(Number(data.delivery_fee || 0));
    }

    loadAppSettings();
  }, []);

  // Check existing login session
  useEffect(() => {
    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setUser(data.session.user);
      }
    }

    checkSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
  async function loadProfile() {
    if (!user) return;

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const profileName = data?.full_name || user.user_metadata?.full_name || "";
    const profilePhone = data?.phone || user.user_metadata?.phone || "";
    setFullName(profileName);
    setPhone(profilePhone);
    setCustomerName(profileName);
    setCustomerPhone(profilePhone);

    setDeliveryAddress(data?.address || "");

    if (error) {
      console.log("Profile load error:", error.message);
    }
  }

  loadProfile();
}, [user]);

  useEffect(() => {
    if (!user) { setRewardSummary(null); return; }
    void loadRewards();
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const preferences = normalizeFamilyPreferences(user.user_metadata?.family_preferences);
    setFamilyPreferences(preferences);
    setFamilyPreferencesDraft(preferences);
    const savedSmartDays = Number(user.user_metadata?.family_preferences?.smartBudgetDays);
    setSmartBudgetDays([7, 15, 30].includes(savedSmartDays) ? savedSmartDays : 7);
    setShoppingList(normalizeShoppingList(user.user_metadata?.family_preferences?.shoppingList));
    setCustomShoppingItems(normalizeCustomShoppingItems(user.user_metadata?.family_preferences?.customShoppingItems));
  }, [user?.id, user?.user_metadata?.family_preferences]);

  useEffect(() => {
    if (!user) {
      setMonthlySpend(0);
      setMonthlyProductCount(0);
      setDeliveredOrdersCount(0);
      setPreviousMonthSpend(0);
      setLatestConfirmedAt(null);
      return;
    }
    loadMonthlySpend();
  }, [user?.id, familyPreferences.packageId, smartBudgetDays]);

  async function loadMonthlySpend() {
    if (!user) return;

    const now = new Date();
    let currentPeriodStart;
    let currentPeriodEnd;
    let previousPeriodStart;
    let previousPeriodEnd;

    if (familyPreferences.packageId === "weekly-family") {
      currentPeriodStart = new Date(now);
      currentPeriodStart.setHours(0, 0, 0, 0);
      currentPeriodStart.setDate(currentPeriodStart.getDate() - ((currentPeriodStart.getDay() + 6) % 7));
      currentPeriodEnd = new Date(currentPeriodStart);
      currentPeriodEnd.setDate(currentPeriodEnd.getDate() + 7);
      previousPeriodEnd = new Date(currentPeriodStart);
      previousPeriodStart = new Date(previousPeriodEnd);
      previousPeriodStart.setDate(previousPeriodStart.getDate() - 7);
    } else if (familyPreferences.packageId === "budget-smart") {
      const periodDays = [7, 15, 30].includes(Number(smartBudgetDays)) ? Number(smartBudgetDays) : 7;
      currentPeriodEnd = new Date(now);
      currentPeriodStart = new Date(currentPeriodEnd.getTime() - periodDays * 86400000);
      previousPeriodEnd = new Date(currentPeriodStart);
      previousPeriodStart = new Date(previousPeriodEnd.getTime() - periodDays * 86400000);
    } else {
      currentPeriodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      currentPeriodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      previousPeriodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      previousPeriodEnd = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const { data, error } = await supabase
      .from("orders")
      .select("subtotal, order_status, payment_status, created_at, order_items(quantity)")
      .eq("user_id", user.id)
      .eq("package_id", familyPreferences.packageId)
      .gte("created_at", previousPeriodStart.toISOString())
      .lt("created_at", currentPeriodEnd.toISOString());

    if (error) {
      console.warn("Package spend could not be loaded:", error.message);
      return;
    }

    const isCountableOrder = (order) => {
      const status = String(order.order_status || "").toLowerCase();
      const paymentStatus = String(order.payment_status || "").toLowerCase();
      return !["cancelled", "canceled", "বাতিল"].includes(status)
        && !["rejected", "refunded"].includes(paymentStatus);
    };
    const currentOrders = (data || []).filter((order) => {
      const createdAt = new Date(order.created_at);
      return createdAt >= currentPeriodStart && createdAt < currentPeriodEnd && isCountableOrder(order);
    });
    const previousOrders = (data || []).filter((order) => {
      const createdAt = new Date(order.created_at);
      return createdAt >= previousPeriodStart && createdAt < previousPeriodEnd && isCountableOrder(order);
    });
    const sumProductSubtotals = (orders) => orders.reduce((sum, order) => sum + Math.max(0, Number(order.subtotal) || 0), 0);

    setMonthlySpend(sumProductSubtotals(currentOrders));
    setMonthlyProductCount(currentOrders.reduce((sum, order) => sum + (order.order_items || []).reduce((quantity, item) => quantity + Math.max(0, Number(item.quantity) || 0), 0), 0));
    setDeliveredOrdersCount(currentOrders.filter((order) => order.order_status === "delivered").length);
    setPreviousMonthSpend(sumProductSubtotals(previousOrders));

    const { data: latestPackageOrder, error: confirmationError } = await supabase
      .from("orders")
      .select("confirmed_at")
      .eq("user_id", user.id)
      .eq("package_id", familyPreferences.packageId)
      .not("confirmed_at", "is", null)
      .neq("order_status", "cancelled")
      .order("confirmed_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (confirmationError) {
      console.warn("Latest package confirmation could not be loaded:", confirmationError.message);
      return;
    }
    setLatestConfirmedAt(latestPackageOrder?.confirmed_at || null);
  }

  async function saveFamilyPreferences() {
    if (!user) return;

    const monthlyBudget = Number(familyPreferencesDraft.monthlyBudget);
    if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) {
      setFamilyPreferencesMessage("মাসিক বাজেট ০ বা তার বেশি লিখুন।");
      return;
    }

    const preferences = normalizeFamilyPreferences({
      ...familyPreferencesDraft,
      monthlyBudget,
    });
    setSavingFamilyPreferences(true);
    setFamilyPreferencesMessage("");
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          ...user.user_metadata,
          family_preferences: {
            ...user.user_metadata?.family_preferences,
            ...preferences,
            shoppingList,
            customShoppingItems,
            smartBudgetDays,
          },
        },
      });
      if (error) throw error;

      setFamilyPreferences(preferences);
      setFamilyPreferencesDraft(preferences);
      setEditingFamilyPreferences(false);
      setFamilyPreferencesMessage("পরিবারের পছন্দ সেভ হয়েছে।");
      if (data.user) setUser(data.user);
    } catch {
      setFamilyPreferencesMessage("সেটিংস সেভ হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setSavingFamilyPreferences(false);
    }
  }

  async function saveShoppingList() {
    if (!user) return;
    setSavingShoppingList(true);
    setShoppingListMessage("");
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          ...user.user_metadata,
          family_preferences: {
            ...user.user_metadata?.family_preferences,
            ...familyPreferences,
            shoppingList,
            customShoppingItems,
            smartBudgetDays,
          },
        },
      });
      if (error) throw error;
      setShoppingListMessage("আপনার বাজারের তালিকা সেভ হয়েছে।");
      if (data.user) setUser(data.user);
    } catch {
      setShoppingListMessage("তালিকা সেভ হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setSavingShoppingList(false);
    }
  }

  async function loadPreviousPackageShoppingList() {
    if (!user || loadingPreviousPackageList) return;

    if (shoppingList.length > 0 && !window.confirm("বর্তমান তালিকাটি আগের প্যাকেজ অর্ডারের তালিকা দিয়ে বদলে যাবে। এগোবেন?")) {
      return;
    }

    setLoadingPreviousPackageList(true);
    setShoppingListMessage("");
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("id, created_at, confirmed_at, order_status, payment_status, order_items(product_id, quantity)")
        .eq("user_id", user.id)
        .eq("package_id", familyPreferences.packageId)
        .not("confirmed_at", "is", null)
        .order("confirmed_at", { ascending: false })
        .limit(30);

      if (error) throw error;

      const previousOrder = (data || []).find((order) => {
        const orderStatus = String(order.order_status || "").toLowerCase();
        const paymentStatus = String(order.payment_status || "").toLowerCase();
        return !["cancelled", "canceled", "বাতিল"].includes(orderStatus)
          && !["rejected", "refunded"].includes(paymentStatus)
          && Array.isArray(order.order_items)
          && order.order_items.length > 0;
      });

      if (!previousOrder) {
        setShoppingListMessage("এই প্যাকেজে আগে কোনো কনফার্ম হওয়া অর্ডার পাওয়া যায়নি। প্রথমে বাজারের তালিকা তৈরি করে সেভ করুন।");
        return;
      }

      const availableProducts = new Map(
        products
          .filter((product) => product.is_active !== false && Number(product.stock) > 0)
          .map((product) => [String(product.id), product])
      );
      const restoredQuantities = new Map();
      let skippedCount = 0;
      let adjustedCount = 0;

      previousOrder.order_items.forEach((orderItem) => {
        const productId = String(orderItem.product_id || "");
        const product = availableProducts.get(productId);
        if (!product) {
          skippedCount += 1;
          return;
        }

        const requestedQuantity = Math.max(1, Math.ceil(Number(orderItem.quantity) || 1));
        const currentQuantity = restoredQuantities.get(productId) || 0;
        const remainingStock = Math.max(0, Math.floor(Number(product.stock)) - currentQuantity);
        const quantity = Math.min(requestedQuantity, remainingStock);
        if (quantity < requestedQuantity) adjustedCount += 1;
        if (quantity <= 0) {
          skippedCount += 1;
          return;
        }
        restoredQuantities.set(productId, currentQuantity + quantity);
      });

      const restoredList = Array.from(restoredQuantities, ([productId, quantity]) => ({
        productId,
        quantity,
      }));

      if (restoredList.length === 0) {
        setShoppingListMessage("আগের অর্ডারের কোনো পণ্য বর্তমানে সক্রিয় স্টকে পাওয়া যায়নি। নতুন পণ্য বেছে নিন।");
        return;
      }

      setShoppingList(restoredList);
      setShowProductPicker(false);
      const orderDate = new Date(previousOrder.confirmed_at || previousOrder.created_at)
        .toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" });
      const adjustmentNote = [
        adjustedCount ? `${adjustedCount}টি পণ্যের পরিমাণ বর্তমান স্টক অনুযায়ী কমানো হয়েছে` : "",
        skippedCount ? `${skippedCount}টি পণ্য স্টক/সক্রিয়তা না থাকায় বাদ গেছে` : "",
      ].filter(Boolean).join("। ");
      setShoppingListMessage(
        `আগের ${FAMILY_PACKAGES.find((item) => item.id === familyPreferences.packageId)?.label || "প্যাকেজ"} অর্ডার (${orderDate}) থেকে ${restoredList.length} ধরনের পণ্য তালিকায় আনা হয়েছে। ${adjustmentNote ? adjustmentNote + "। " : ""}পরিমাণ যাচাই করে “তালিকা সেভ করুন” চাপুন।`
      );
    } catch (error) {
      console.error("Previous package list could not be loaded:", error);
      setShoppingListMessage("আগের অর্ডারের তালিকা আনা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setLoadingPreviousPackageList(false);
    }
  }

  async function changeSmartBudgetDays(days) {
    if (![7, 15, 30].includes(Number(days))) return;
    setSmartBudgetDays(Number(days));
    setShoppingListMessage("");
    if (!user) return;

    const { data, error } = await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        family_preferences: {
          ...user.user_metadata?.family_preferences,
          smartBudgetDays: Number(days),
        },
      },
    });
    if (error) {
      setShoppingListMessage("সময়কাল সেভ হয়নি। আবার চেষ্টা করুন।");
      return;
    }
    if (data.user) setUser(data.user);
  }

  function addCustomShoppingItem() {
    const name = customProductName.trim();
    const quantity = Number(customProductQuantity);
    if (name.length < 2 || name.length > 100) {
      setShoppingListMessage("পণ্যের নাম ২ থেকে ১০০ অক্ষরের মধ্যে লিখুন।");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      setShoppingListMessage("পরিমাণ ১ থেকে ১০০০-এর মধ্যে লিখুন।");
      return;
    }
    const existing = customShoppingItems.find((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase());
    if (existing) {
      setCustomShoppingItems((items) => items.map((item) => item.id === existing.id ? { ...item, quantity: Math.min(1000, item.quantity + quantity) } : item));
    } else if (customShoppingItems.length >= 30) {
      setShoppingListMessage("সর্বোচ্চ ৩০টি নিজের পছন্দের পণ্য যোগ করা যাবে।");
      return;
    } else {
      setCustomShoppingItems((items) => [...items, { id: `custom-${Date.now()}`, name, quantity }]);
    }
    setCustomProductName("");
    setCustomProductQuantity("1");
    setShoppingListMessage("নিজের পছন্দের পণ্য তালিকায় যোগ হয়েছে। Admin দাম ও প্রাপ্যতা নিশ্চিত করবেন।");
  }

  function changeCustomShoppingQuantity(itemId, change) {
    setCustomShoppingItems((items) => items.map((item) => item.id === itemId
      ? { ...item, quantity: Math.max(0, Math.min(1000, item.quantity + change)) } : item).filter((item) => item.quantity > 0));
  }

  async function approveCustomQuote(orderId) {
    if (customQuotePaymentMethod !== "cod" && !customQuoteTransactionId.trim()) {
      alert("পেমেন্ট করার পর Transaction ID লিখুন।");
      return;
    }
    const { error } = await supabase.rpc("approve_custom_package_quote", {
      p_order_id: orderId,
      p_payment_method: customQuotePaymentMethod,
      p_transaction_id: customQuoteTransactionId.trim() || null,
    });
    if (error) { alert("অর্ডার অনুমোদন করা যায়নি: " + error.message); return; }
    alert("আপনার সম্মতি গ্রহণ করা হয়েছে। অর্ডার কনফার্ম হয়েছে।");
    setCustomQuoteTransactionId("");
    await loadMyOrders();
  }

  function changeShoppingQuantity(product, change) {
    const step = getWeightConfig(product)?.step || 1;
    setShoppingList((current) => current
      .map((item) => item.productId !== product.id
        ? item
        : { ...item, quantity: Math.min(Number(product.stock), Math.max(0, Math.round((Number(item.quantity) + (change * step)) * 1000) / 1000)) })
      .filter((item) => item.quantity > 0));
    setShoppingListMessage("");
  }

  function addProductToShoppingList(product, requestedQuantity = 1) {
    const current = shoppingList.find((item) => item.productId === product.id);
    if (current) {
      setShoppingList((items) => items.filter((item) => item.productId !== product.id));
      setShoppingListMessage(product.name + " তালিকা থেকে সরানো হয়েছে।");
      return;
    }
    const quantity = Math.max(getWeightConfig(product)?.min || 1, Math.min(Number(product.stock) || 1, Number(requestedQuantity) || 1));
    setShoppingList((items) => [...items, { productId: product.id, quantity }]);
    setShoppingListMessage(product.name + (product.brand ? " — " + product.brand : "") + (product.variant ? " " + product.variant : "") + " তালিকায় যোগ হয়েছে।");
  }

  function autoFillShoppingBudget(selectedProducts, currentTotal) {
    if (!selectedProducts.length) {
      setShoppingListMessage("বাজেট সাজাতে আগে তালিকায় কিছু পণ্য যোগ করুন।");
      return;
    }
    const budgetLimit = familyPreferences.packageId === "budget-smart"
      ? Number(familyPreferences.monthlyBudget) * smartBudgetDays / 30
      : Number(familyPreferences.monthlyBudget);
    const result = suggestBudgetFill(selectedProducts, budgetLimit, currentTotal);
    if (result.error) {
      setShoppingListMessage(result.error);
      return;
    }
    const additions = result.additions;
    setShoppingList((items) => items.map((item) => ({
      ...item,
      quantity: item.quantity + (additions.get(item.productId) || 0),
    })));
    const filled = Math.round(result.total);
    setShoppingListMessage(filled > currentTotal
      ? `বাজেট অনুযায়ী পরিমাণ সাজানো হয়েছে — ${filled.toLocaleString("en-IN")} টাকার বাজার।`
      : "নির্বাচিত পণ্যের স্টক অনুযায়ী তালিকাটি বাজেটের সবচেয়ে কাছাকাছি আছে।");
  }

  function generateSmartBudgetSuggestion() {
    const monthlyBudget = Number(familyPreferences.monthlyBudget) || 0;
    const budget = familyPreferences.packageId === "budget-smart"
      ? monthlyBudget * smartBudgetDays / 30
      : monthlyBudget;
    const members = Math.max(1, Number(familyPreferences.familyMembers) || 1);
    const days = Math.max(7, Number(smartBudgetDays) || 7);
    if (budget <= 0) {
      setShoppingListMessage("আগে আপনার বাজারের বাজেট নির্ধারণ করে পছন্দ সেভ করুন।");
      return;
    }

    const essentials = [
      { pattern: /^(মিনিকেট চাল|নাজিরশাইল চাল|আতপ চাল|চাল)$/i, weeklyPerPerson: 1.2 },
      { pattern: /^মসুর ডাল$/i, weeklyPerPerson: 0.16 },
      { pattern: /^সয়াবিন তেল$/i, weeklyPerPerson: 0.18 },
      { pattern: /^আলু$/i, weeklyPerPerson: 0.35 },
      { pattern: /^পেঁয়াজ$/i, weeklyPerPerson: 0.2 },
      { pattern: /^লবণ$/i, weeklyPerPerson: 0.04 },
      { pattern: /^ডিম$/i, weeklyPerPerson: 2 },
      { pattern: /^মৌসুমি সবজি$/i, weeklyPerPerson: 0.35 },
    ];

    const existing = new Map(shoppingList.map((item) => [item.productId, Math.max(0, Number(item.quantity) || 0)]));
    let existingTotal = shoppingList.reduce((sum, item) => {
      const product = products.find((entry) => entry.id === item.productId);
      return sum + (product ? Number(product.price || 0) * Number(item.quantity || 0) : 0);
    }, 0);
    if (existingTotal > budget) {
      setShoppingListMessage("আপনার বর্তমান তালিকার খরচ বাজেট ছাড়িয়েছে। আগে কিছু পণ্যের পরিমাণ কমিয়ে নিন।");
      return;
    }

    const candidates = essentials.map(({ pattern, weeklyPerPerson }) => {
      const product = products.find((entry) =>
        entry.is_active !== false &&
        Number(entry.stock) > 0 &&
        pattern.test(String(entry.name || "").trim())
      );
      if (!product || existing.has(product.id)) return null;
      const unitPrice = Number(product.price) || 0;
      if (unitPrice <= 0) return null;
      const suggested = Math.min(
        Math.floor(Number(product.stock) || 0),
        Math.max(1, Math.ceil(weeklyPerPerson * members * days / 7))
      );
      return suggested > 0 ? { product, suggested, unitPrice } : null;
    }).filter(Boolean);

    const availableBudget = Math.max(0, budget - existingTotal);
    const plannedTotal = candidates.reduce((sum, item) => sum + item.suggested * item.unitPrice, 0);
    const scale = plannedTotal > availableBudget && plannedTotal > 0
      ? availableBudget / plannedTotal
      : 1;
    const additions = candidates.map((item) => ({
      ...item,
      quantity: Math.min(item.suggested, Math.floor(item.suggested * scale)),
    })).filter((item) => item.quantity > 0);

    let addedTotal = additions.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    // Keep the recommendation within budget even after rounding quantities.
    for (let index = additions.length - 1; addedTotal > availableBudget && index >= 0; index -= 1) {
      const item = additions[index];
      while (item.quantity > 0 && addedTotal > availableBudget) {
        item.quantity -= 1;
        addedTotal -= item.unitPrice;
      }
    }

    additions.filter((item) => item.quantity > 0).forEach(({ product, quantity }) => {
      existing.set(product.id, quantity);
    });
    const nextList = Array.from(existing, ([productId, quantity]) => ({ productId, quantity }));
    setShoppingList(nextList);
    const addedCount = additions.filter((item) => item.quantity > 0).length;
    setShoppingListMessage(addedCount
      ? `আপনার ${members} জনের ${days} দিনের জন্য বর্তমান দাম, স্টক ও বাজেট অনুযায়ী ${addedCount} ধরনের প্রয়োজনীয় পণ্য সাজানো হয়েছে। এটি প্রস্তাবিত তালিকা—নিজের প্রয়োজনমতো পণ্য ও পরিমাণ বদলে নিন।`
      : "আপনার বর্তমান তালিকা বজায় রাখা হয়েছে। অবশিষ্ট বাজেটে নতুন পণ্য যোগ করার মতো পর্যাপ্ত টাকা বা স্টক পাওয়া যায়নি।");
  }

  function addShoppingListToCart(selectedProducts) {
    if (!selectedProducts.length) return;
    setCart((current) => {
      const next = [...current];
      selectedProducts.forEach(({ product, item }) => {
        const index = next.findIndex((cartItem) => cartItem.id === product.id);
        if (index >= 0) {
          next[index] = {
            ...next[index],
            quantity: Math.min(Number(product.stock), Number(next[index].quantity || 0) + Number(item.quantity)),
          };
        } else {
          next.push({ ...product, quantity: Number(item.quantity) });
        }
      });
      return next;
    });
    setCartPackageId(familyPreferences.packageId);
    setIsBazarBondhuVegetablePackage(false);
    setShoppingListMessage("নির্বাচিত পণ্যগুলো কার্টে যোগ হয়েছে।");
    handleMenuClick("cart");
  }

  function checkoutFamilyShoppingList(selectedProducts, subtotal, customItems = customShoppingItems) {
    const packageId = familyPreferences.packageId;
    const minimum = packageId === "budget-smart" ? BUDGET_SMART_MINIMUM : getFamilyPackageMinimum(packageId);
    const packageLabel = FAMILY_PACKAGES.find((item) => item.id === packageId)?.label || "এই প্যাকেজ";

    if (!selectedProducts.length && !customItems.length) {
      setShoppingListMessage("Checkout করতে আগে বাজারের তালিকায় পণ্য যোগ করুন।");
      return;
    }
    if (!customItems.length && subtotal < minimum) {
      setShoppingListMessage(packageLabel + " থেকে Checkout করতে পণ্যের মোট মূল্য কমপক্ষে ৳" + minimum.toLocaleString("en-IN") + " হতে হবে। আরও ৳" + (minimum - subtotal).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + " টাকার পণ্য যোগ করুন।");
      return;
    }
    const unavailable = selectedProducts.find(({ product, item }) =>
      Number(product.stock) < Number(item.quantity) || Number(product.stock) <= 0
    );
    if (unavailable) {
      setShoppingListMessage(unavailable.product.name + " পণ্যের পর্যাপ্ত স্টক নেই। পরিমাণ কমিয়ে আবার চেষ্টা করুন।");
      return;
    }
    if (packageId === "weekly-family" || packageId === "family-monthly") {
      const selectedCount = packageId === "weekly-family" ? packageScheduleDays.length : packageScheduleDates.length;
      if (selectedCount !== packageScheduleCount) {
        setShoppingListMessage("Checkout-এর আগে আপনার নির্বাচিত সংখ্যক বাজারের দিন/তারিখ সম্পূর্ণ করুন।");
        return;
      }
    }
    setCart((current) => {
      const next = [...current];
      selectedProducts.forEach(({ product, item }) => {
        const index = next.findIndex((cartItem) => cartItem.id === product.id);
        if (index >= 0) {
          next[index] = {
            ...next[index],
            quantity: Math.min(Number(product.stock), Number(next[index].quantity || 0) + Number(item.quantity)),
          };
        } else {
          next.push({ ...product, quantity: Number(item.quantity) });
        }
      });
      return next;
    });
    setCartPackageId(packageId);
    setIsBazarBondhuVegetablePackage(false);
    setPendingCustomItems(normalizeCustomShoppingItems(customItems));
    setShoppingListMessage("");
    setShowCheckout(true);
  }

  function checkoutFromFamilyAssistant(sharedItems, packageId, familyId) {
    const selectedProducts = (sharedItems || []).filter((item) => item.product_id).map((item) => ({
      item,
      product: products.find((product) => String(product.id) === String(item.product_id))
    }));
    if (!selectedProducts.length) {
      alert("Checkout করার আগে পরিবারের তালিকায় পণ্য যোগ করুন।");
      return;
    }
    const missingProduct = selectedProducts.find(({ product }) => !product || product.is_active === false);
    if (missingProduct) {
      alert("তালিকার একটি পণ্য এখন পাওয়া যাচ্ছে না। তালিকা থেকে সেটি সরিয়ে আবার চেষ্টা করুন।");
      return;
    }
    const unavailable = selectedProducts.find(({ product, item }) =>
      Number(product.stock) < Number(item.quantity) || Number(product.stock) <= 0
    );
    if (unavailable) {
      alert(unavailable.product.name + " পণ্যের পর্যাপ্ত স্টক নেই। পরিমাণ কমিয়ে আবার চেষ্টা করুন।");
      return;
    }
    setCart((current) => {
      const next = [...current];
      selectedProducts.forEach(({ product, item }) => {
        const index = next.findIndex((cartItem) => String(cartItem.id) === String(product.id));
        if (index >= 0) next[index] = { ...next[index], quantity: Math.min(Number(product.stock), Number(next[index].quantity || 0) + Number(item.quantity)) };
        else next.push({ ...product, quantity: Number(item.quantity) });
      });
      return next;
    });
    setCartPackageId(packageId || "family-monthly");
    setIsBazarBondhuVegetablePackage(false);
    setPendingCustomItems([]);
    setFamilyCheckoutFamilyId(familyId || null);
    setShowMyOrders(false);
    setShowProfile(false);
    setShowRewards(false);
    setActiveMenu("cart");
    setShowCheckout(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Login and Registration
  async function handleAuth(e) {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      alert("ইমেইল ও পাসওয়ার্ড দিন");
      return;
    }

    if (showRegister && (!fullName.trim() || !phone.trim())) {
      alert("আপনার নাম ও মোবাইল নম্বর দিন");
      return;
    }

    setAuthLoading(true);

    let result;

    if (showRegister) {
      result = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            welcome_rose_completed: true
          }
        }
      });
    } else {
      result = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });
    }

    setAuthLoading(false);

    if (result.error) {
      alert(result.error.message);
      return;
    }

    if (showRegister && !result.data.session) {
      setRoseNeedsEmailVerification(true);
      setRosePetalCount(0);
      setRoseBloomComplete(false);
      setShowRoseWelcome(true);
      return;
    }
const authUser = result.data.user;
const metadata = authUser.user_metadata || {};

const { data: oldProfile } = await supabase
  .from("profiles")
  .select("full_name, phone")
  .eq("id", authUser.id)
  .maybeSingle();

const { error: profileError } = await supabase
  .from("profiles")
  .upsert({
    id: authUser.id,
    full_name: oldProfile?.full_name || metadata.full_name || fullName.trim(),
    phone: oldProfile?.phone || metadata.phone || phone.trim()
  }, {
    onConflict: "id"
  });

if (profileError) {
  alert("প্রোফাইল সেভ হয়নি: " + profileError.message);
  console.log(profileError);
}
    setUser(result.data.user);
    if (showRegister) {
      setShowRegister(false);
      setRoseNeedsEmailVerification(false);
      setRosePetalCount(0);
      setRoseBloomComplete(false);
      setShowRoseWelcome(true);
    } else {
      alert("লগইন সফল হয়েছে!");
    }
  }
// Place Order
async function placeOrder() {
  if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim() || !buildingName.trim() || !flatNumber.trim()) {
    alert("নাম, মোবাইল নম্বর, ভবনের নাম, ফ্ল্যাট নম্বর ও ঠিকানা পূরণ করুন");
    return;
  }

  if (cart.length === 0 && pendingCustomItems.length === 0) {
    alert("আপনার কার্ট বা নিজের পণ্যের তালিকা খালি!");
    return;
  }
if (
    pendingCustomItems.length === 0 &&
    (paymentMethod === "bkash" || paymentMethod === "nagad") &&
    !transactionId.trim()
  ) {
    alert("দয়া করে Transaction ID লিখুন");
    return;  }

  const pointsToRedeem = pendingCustomItems.length ? 0 : (Number(rewardPointsToUse) || 0);
  if (pointsToRedeem > 0 && (pointsToRedeem < 100 || pointsToRedeem % 10 !== 0)) {
    alert("কমপক্ষে ১০০ পয়েন্ট এবং ১০-এর গুণিতক ব্যবহার করতে হবে।");
    return;
  }
  if (pointsToRedeem > Number(rewardSummary?.balance || 0)) {
    alert("আপনার Reward পয়েন্ট ব্যালেন্সের চেয়ে বেশি ব্যবহার করা যাবে না।");
    return;
  }
  if (pointsToRedeem > Math.floor(cartTotal * 0.1) * 10) {
    alert("একটি অর্ডারে পণ্যমূল্যের সর্বোচ্চ ১০% পর্যন্ত Reward ব্যবহার করা যাবে।");
    return;
  }

  const isScheduledFamilyPackage = cartPackageId === "weekly-family" || cartPackageId === "family-monthly";
  if (isScheduledFamilyPackage) {
    const selectedCount = cartPackageId === "weekly-family" ? packageScheduleDays.length : packageScheduleDates.length;
    if (selectedCount !== packageScheduleCount) {
      alert("আপনার নির্বাচিত সংখ্যক বাজারের দিন/তারিখ ঠিকমতো বেছে নিন।");
      return;
    }
  }

  const packageMinimum = getFamilyPackageMinimum(cartPackageId);
  const budgetSmartMinimum = cartPackageId === "budget-smart" ? BUDGET_SMART_MINIMUM : 0;
  if (pendingCustomItems.length === 0 && budgetSmartMinimum > 0 && cartTotal < budgetSmartMinimum) {
    const remaining = budgetSmartMinimum - cartTotal;
    alert(`Budget Smart থেকে অর্ডার করতে পণ্যের মূল্য কমপক্ষে ৳${budgetSmartMinimum.toLocaleString("en-IN")} হতে হবে। ডেলিভারি ও সার্ভিস চার্জ বাদে আরও ৳${remaining.toLocaleString("en-IN", { maximumFractionDigits: 2 })} টাকার পণ্য যোগ করুন।`);
    return;
  }
  if (packageMinimum > 0 && cartTotal < packageMinimum) {
    const remaining = packageMinimum - cartTotal;
    const packageLabel = FAMILY_PACKAGES.find((item) => item.id === cartPackageId)?.label || "প্যাকেজ";
    alert(
      `${packageLabel} অর্ডার করতে পণ্যের মূল্য কমপক্ষে ৳${packageMinimum.toLocaleString("en-IN")} হতে হবে। ডেলিভারি ও সার্ভিস চার্জ বাদে আরও ৳${remaining.toLocaleString("en-IN", { maximumFractionDigits: 2 })} টাকার পণ্য যোগ করুন।`
    );
    return;
  }

  setPlacingOrder(true);

  try {
    const { data: settings, error: settingsError } = await supabase
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .single();

    if (settingsError) throw settingsError;

    const baseServiceCharge = Number(settings.service_charge || 0);
    const baseDeliveryFee = Number(settings.delivery_fee || 0);
    // Check latest product stock before placing order
    for (const item of cart) {
      const { data: latestProduct, error: stockError } = await supabase
        .from("products")
        .select("id, stock")
        .eq("id", item.id)
        .single();

      if (stockError) throw stockError;

      const availableStock = Number(latestProduct.stock) || 0;
      const requestedQuantity = Number(item.quantity) || 1;

      if (availableStock < requestedQuantity) {
        alert(
          item.name + " এর পর্যাপ্ত স্টক নেই। বর্তমানে স্টক: " +
          availableStock + " " + getProductUnit(item)
        );
        return;
      }
    }

    const orderRpcName = pendingCustomItems.length ? "create_custom_package_order" : "create_order_with_payment_atomic";
    const orderRpcArgs = pendingCustomItems.length ? {
      p_customer_name: customerName.trim(),
      p_phone: customerPhone.trim(),
      p_delivery_address: deliveryAddress.trim(),
      p_package_id: cartPackageId,
      p_building_name: buildingName.trim(),
      p_flat_number: flatNumber.trim(),
      p_road_block: roadBlock.trim() || null,
      p_catalog_items: cart.map(item => ({ product_id: item.id, quantity: Number(item.quantity) || 1 })),
      p_custom_items: pendingCustomItems.map(item => ({ product_name: item.name, quantity: item.quantity })),
    } : {
    p_customer_name: customerName.trim(),
    p_phone: customerPhone.trim(),
    p_delivery_address: deliveryAddress.trim(),
    p_payment_method: paymentMethod,
    p_building_name: buildingName.trim(),
    p_flat_number: flatNumber.trim(),
    p_road_block: roadBlock.trim() || null,
    p_service_charge: monthlySpecialCharges || weeklySpecialCharges ? checkoutServiceCharge : baseServiceCharge,
    p_delivery_fee: isBazarBondhuVegetablePackage ? 0 : monthlySpecialCharges || weeklySpecialCharges ? checkoutDeliveryFee : baseDeliveryFee,
    p_items: cart.map(item => ({
      product_id: item.id,
      product_name: item.name,
      quantity: Number(item.quantity) || 1,
      unit_price: Number(item.price)
    })),
    p_transaction_id: transactionId.trim() || null,
     p_package_id: cartPackageId,
     p_reward_points: Number(rewardPointsToUse) || 0
    };
    const { data: createdOrderId, error: orderError } = await supabase.rpc(orderRpcName, orderRpcArgs);
    if (orderError) throw orderError;

    if (isScheduledFamilyPackage && createdOrderId) {
      const shoppingSchedule = cartPackageId === "weekly-family"
        ? { period: "weekly", frequency: packageScheduleCount, days: packageScheduleDays }
        : { period: "monthly", frequency: packageScheduleCount, dates: packageScheduleDates };
      const { error: scheduleError } = await supabase.rpc("save_order_shopping_schedule", {
        p_order_id: createdOrderId,
        p_schedule: shoppingSchedule,
      });
      if (scheduleError) throw new Error("অর্ডার তৈরি হয়েছে, কিন্তু বাজারের সময়সূচি সংরক্ষণ হয়নি। অনুগ্রহ করে অর্ডারটি আবার না দিয়ে BazarBondhu-তে যোগাযোগ করুন। " + scheduleError.message);
    }

    await loadMonthlySpend();

    alert(pendingCustomItems.length
      ? "আপনার নিজের পণ্যের অর্ডার অনুরোধ পাঠানো হয়েছে। Admin দাম ও প্রাপ্যতা নিশ্চিত করলে My Orders-এ চূড়ান্ত বিল দেখতে পাবেন।"
      : "আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে!");

    if (familyCheckoutFamilyId) {
      const { error: clearFamilyListError } = await supabase.from("family_shopping_items").delete().eq("family_id", familyCheckoutFamilyId);
      if (clearFamilyListError) console.error("Family list cleanup after order failed:", clearFamilyListError.message);
    }
    setFamilyCheckoutFamilyId(null);
    setCart([]);
    setCartPackageId(null);
    setShowCheckout(false);
    setCustomerName("");
    setCustomerPhone("");
    setDeliveryAddress("");
    setBuildingName("");
    setFlatNumber("");
    setRoadBlock("");
    setTransactionId("");
    setRewardPointsToUse(0);
    setPendingCustomItems([]);
    if (pendingCustomItems.length) {
      setCustomShoppingItems([]);
      const { data: refreshedUser } = await supabase.auth.updateUser({
        data: { ...user.user_metadata, family_preferences: { ...user.user_metadata?.family_preferences, customShoppingItems: [] } }
      });
      if (refreshedUser?.user) setUser(refreshedUser.user);
    }
    await loadRewards();
  } catch (error) {
    console.error("Order error:", error);
    alert("অর্ডার করা যায়নি: " + error.message);
  } finally {
    setPlacingOrder(false);
  }
}
// Load My Orders
async function loadMyOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*, products(unit))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    alert("অর্ডার লোড করা যায়নি: " + error.message);
    return;
  }

  setMyOrders(data || []);
}
async function loadRewards() {
  if (!user) return;
  setLoadingRewards(true);
  const { data, error } = await supabase.rpc("rewards_get_my_summary");
  setLoadingRewards(false);
  if (error) {
    console.error("Rewards loading error:", error.message);
    alert("Rewards তথ্য লোড করা যায়নি: " + error.message);
    return;
  }
  setRewardSummary(data || null);
}
// Open the in-app order cancellation dialog
function cancelOrder(orderId) {
  setCancelOrderId(orderId);
  setCancelReason("");
}

// Confirm order cancellation
async function confirmOrderCancellation() {
  if (!cancelOrderId || cancellingOrder) return;

  if (!cancelReason.trim()) {
    alert("দয়া করে বাতিলের কারণ লিখুন।");
    return;
  }

  setCancellingOrder(true);
  try {
    const { error } = await supabase.rpc(
      "cancel_order_atomic",
      {
        p_order_id: cancelOrderId,
        p_cancel_reason: cancelReason.trim()
      }
    );

    if (error) throw error;

    await loadMonthlySpend();
    await loadMyOrders();
    setCancelOrderId(null);
    setCancelReason("");
    alert("অর্ডার বাতিল হয়েছে এবং পণ্যের স্টক ফেরত এসেছে!");
  } catch (error) {
    alert("অর্ডার বাতিল করা যায়নি: " + (error?.message || "আবার চেষ্টা করুন।"));
  } finally {
    setCancellingOrder(false);
  }
}
// Bottom Navigation Menu
const menuItems = [
  { id: "home", label: "Home", icon: "🏠" },
  { id: "categories", label: "Categories", icon: "📦" },
  { id: "cart", label: "Cart", icon: "🛒" },
  { id: "orders", label: "My Orders", icon: "📋" },
  { id: "family-assistant", label: "Family Shared Shopping", icon: "👨‍👩‍👧‍👦" },
  { id: "rewards", label: "Rewards", icon: "🎁" },
  { id: "profile", label: "Profile", icon: "👤" }
];
// Bottom Navigation Actions
function handleMenuClick(menuId) {
  // Tapping an already-open header/menu screen again returns to Home.
  const isCurrentScreenOpen =
    (menuId === "profile" && showProfile) ||
    (menuId === "rewards" && showRewards) ||
    (menuId === "orders" && showMyOrders);

  if (isCurrentScreenOpen) {
    setShowProfile(false);
    setShowMyOrders(false);
    setShowCheckout(false);
    setShowRewards(false);
    setShowSearchBar(false);
    setActiveMenu("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  setShowSearchBar(false);
  setActiveMenu(menuId);
  setShowRewards(menuId === "rewards");
  if (menuId === "rewards") loadRewards();

  if (menuId === "home") {
    setShowMyOrders(false);
    setShowProfile(false);
    setShowCheckout(false);
  }

  if (menuId === "orders") {
    setShowProfile(false);
    setShowCheckout(false);
    setShowMyOrders(true);
    loadMyOrders();
  }

  if (menuId === "profile") {
    setShowMyOrders(false);
    setShowCheckout(false);
    setShowProfile(true);
  }

  if (menuId === "cart") {
    setShowMyOrders(false);
    setShowProfile(false);
    setShowCheckout(false);
  }

  if (menuId === "categories" || menuId === "family-assistant") {
    setShowMyOrders(false);
    setShowProfile(false);
    setShowCheckout(false);
  }


  // Home / Categories / Cart live on the same page: scroll to the right place
  const scrollTargets = {
    home: null,
    categories: "bb-category-section",
    cart: "cart-section"
  };
  if (menuId in scrollTargets) {
    window.setTimeout(() => {
      const targetId = scrollTargets[menuId];
      const el = targetId ? document.getElementById(targetId) : null;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 60);
  }
}

function openFamilyPlanner() {
  setEditingFamilyPreferences(false);
  setShowFamilyShopping(true);
  handleMenuClick("home");
  window.setTimeout(() => {
    document.getElementById("bb-family-shopping")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 180);
}

function openFamilySettings() {
  setFamilyPreferencesDraft(familyPreferences);
  setFamilyPreferencesMessage("");
  setEditingFamilyPreferences(true);
  setShowFamilyShopping(true);
  handleMenuClick("home");
  window.setTimeout(() => {
    document.getElementById("bb-family-package")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 180);
}

// Focus and reveal the search field only after the mobile SEARCH tab is tapped.
useEffect(() => {
  if (!showSearchBar) return;
  searchBarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  searchInputRef.current?.focus();
}, [showSearchBar]);

function handleSearchToggle() {
  // Search is part of the storefront, so first return from any other screen.
  if (showRewards || showProfile || showMyOrders || showCheckout || activeMenu === "family-assistant") {
    setShowRewards(false);
    setShowProfile(false);
    setShowMyOrders(false);
    setShowCheckout(false);
    setActiveMenu("home");
    setShowSearchBar(true);
    return;
  }

  setShowSearchBar((current) => !current);
}

// Sidebar layout wrapper for every logged-in screen
const cartCount = cart.reduce((n, item) => n + (item.quantity || 1), 0);
const activeNow = showRewards
  ? "rewards"
  : showProfile
  ? "profile"
  : showMyOrders
  ? "orders"
  : showCheckout
  ? "cart"
  : activeMenu === "family-assistant"
  ? "family-assistant"
  : activeMenu === "categories" || activeMenu === "cart"
  ? activeMenu
  : "home";

const withSidebar = (content) => (
  <Sidebar
    items={menuItems}
    active={activeNow}
    onSelect={handleMenuClick}
    cartCount={cartCount}
    notificationCount={myOrders.filter((order) => order.order_status === "pending").length}
    userName={customerName || user?.email || ""}
    onLogout={handleLogout}
    onSearchClick={handleSearchToggle}
    searchOpen={showSearchBar}
  >
    {content}
  </Sidebar>
);
  // Logout
  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    setUser(null);
    setCart([]);
    alert("লগআউট সফল হয়েছে");
  }

  // First-registration rose welcome takes over the full screen.
  if (showRoseWelcome) {
    return (
      <RoseWelcome
        tapCount={rosePetalCount}
        bloomComplete={roseBloomComplete}
        onBloomComplete={() => setRoseBloomComplete(true)}
        onTouch={() => {
          if (roseBloomComplete) setRosePetalCount((count) => Math.min(3, count + 1));
        }}
      />
    );
  }

  // Login / Registration Page
  if (!user) {
    return (
      <main className={`bb-lamp-login ${lampLit ? "is-lit" : ""}`}>
        <div className="bb-lamp-login-atmosphere" aria-hidden="true" />
        <div className="bb-lamp-login-layout">
          <section className="bb-lamp-scene" aria-label="ল্যাম্পের আলো জ্বালান">
            <div className="bb-lamp-brand">
              <span className="bb-lamp-brand-mark" aria-hidden="true">🛒</span>
              <span><strong>Bazar<span>Bondhu</span></strong></span>
            </div>
            <div className="bb-lamp-art">
              <svg className="bb-lamp-svg" viewBox="0 0 440 520" role="img" aria-label="সোনালি ধাতব টেবিল ল্যাম্প">
                <defs>
                  <linearGradient id="bbLampBrass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#fff0bd"/><stop offset=".16" stopColor="#d9ad61"/><stop offset=".38" stopColor="#69451f"/><stop offset=".58" stopColor="#f3d18a"/><stop offset=".8" stopColor="#8b5c28"/><stop offset="1" stopColor="#f4d99d"/>
                  </linearGradient>
                  <linearGradient id="bbLampShade" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#f8e4b7"/><stop offset=".2" stopColor="#bd914f"/><stop offset=".5" stopColor="#493019"/><stop offset=".78" stopColor="#17120c"/><stop offset="1" stopColor="#b98a46"/>
                  </linearGradient>
                  <linearGradient id="bbLampInner" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#fff3cb"/><stop offset="1" stopColor="#a56a24"/>
                  </linearGradient>
                  <radialGradient id="bbLampGlow"><stop offset="0" stopColor="#ffe49a" stopOpacity=".8"/><stop offset=".45" stopColor="#ffc14d" stopOpacity=".28"/><stop offset="1" stopColor="#ffb52b" stopOpacity="0"/></radialGradient>
                  <filter id="bbLampBlur"><feGaussianBlur stdDeviation="22"/></filter>
                  <filter id="bbLampMetalShadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
                </defs>
                <ellipse className="bb-lamp-light-pool" cx="225" cy="344" rx="205" ry="164" fill="url(#bbLampGlow)" filter="url(#bbLampBlur)"/>
                <ellipse cx="220" cy="475" rx="151" ry="17" fill="#000" opacity=".55" filter="url(#bbLampMetalShadow)"/>
                <path d="M107 446 Q220 426 333 446 L360 466 Q365 475 351 481 H89 Q75 475 80 466Z" fill="url(#bbLampBrass)" stroke="#f2d18b" strokeWidth="2"/>
                <ellipse cx="220" cy="447" rx="113" ry="13" fill="#21180d" stroke="#e5bd75" strokeWidth="3"/>
                <path d="M214 445 C212 383 221 315 221 254" fill="none" stroke="#20170d" strokeWidth="26" strokeLinecap="round"/>
                <path d="M214 445 C212 383 221 315 221 254" fill="none" stroke="url(#bbLampBrass)" strokeWidth="19" strokeLinecap="round"/>
                <path d="M221 260 C222 220 194 194 160 177" fill="none" stroke="#20170d" strokeWidth="25" strokeLinecap="round"/>
                <path d="M221 260 C222 220 194 194 160 177" fill="none" stroke="url(#bbLampBrass)" strokeWidth="18" strokeLinecap="round"/>
                <circle cx="160" cy="177" r="14" fill="url(#bbLampBrass)" stroke="#f5d99f" strokeWidth="2"/>
                <path d="M88 78 Q220 15 352 78 L299 218 Q220 248 141 218Z" fill="url(#bbLampShade)" stroke="#d8b477" strokeWidth="4"/>
                <path d="M98 83 Q220 34 342 83" fill="none" stroke="#fff0c8" strokeWidth="4" opacity=".48"/>
                <path d="M141 218 Q220 247 299 218" fill="none" stroke="#f3d28f" strokeWidth="7"/>
                <path d="M149 211 Q220 231 291 211 L280 224 Q220 246 160 224Z" fill="url(#bbLampInner)"/>
                <ellipse className="bb-lamp-bulb" cx="220" cy="211" rx="25" ry="29" fill="#716044"/>
                <path d="M220 241 V292" stroke="#d5ad69" strokeWidth="2.5" strokeDasharray="3 5"/>
                <circle cx="220" cy="300" r="9" fill="url(#bbLampBrass)" stroke="#f2d18b" strokeWidth="2"/>
                <path d="M220 309 V376" stroke="#d7b06e" strokeWidth="2"/>
                <path d="M220 376 Q220 382 225 382" fill="none" stroke="#d7b06e" strokeWidth="2"/>
              </svg>
              <div className="bb-lamp-chain" aria-hidden="true" />
              <button
                className={`bb-lamp-pull ${lampPulling ? "is-pulling" : ""}`}
                type="button"
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  event.currentTarget.dataset.pullStartY = String(event.clientY);
                  setLampPulling(true);
                }}
                onPointerUp={(event) => {
                  const startY = Number(event.currentTarget.dataset.pullStartY || event.clientY);
                  const pullDistance = event.clientY - startY;
                  setLampPulling(false);
                  if (pullDistance >= 22) setLampLit((lit) => !lit);
                  delete event.currentTarget.dataset.pullStartY;
                }}
                onPointerCancel={() => setLampPulling(false)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setLampLit((lit) => !lit);
                  }
                }}
                aria-label={lampLit ? "দড়িটি নিচের দিকে টেনে আলো বন্ধ করুন" : "দড়িটি নিচের দিকে টেনে আলো জ্বালান"}
                aria-pressed={lampLit}
              >
                <span />
              </button>
            </div>
            <p className="bb-lamp-hint">{lampLit ? "আলো বন্ধ করতে দড়িটি আবার টানুন" : "নিচের সোনালি দড়িটি টেনে আলো জ্বালান"}</p>
            <div className="bb-lamp-produce" aria-hidden="true"><span>🥬</span><span>🍅</span><span>🧅</span><span>🥕</span><span>🫑</span></div>
          </section>

          <section className={`bb-lamp-auth-panel ${lampLit ? "is-visible" : ""}`} aria-hidden={!lampLit}>
            <div className="bb-lamp-auth-inner">
              <span className="bb-lamp-leaf" aria-hidden="true">✦</span>
              <p className="bb-lamp-eyebrow">BAZARBONDHU</p>
              <h1>{showRegister ? "নতুন অ্যাকাউন্ট তৈরি করুন" : "স্বাগতম!"}</h1>
              <p className="bb-lamp-subtitle">{showRegister ? "আপনার বাজারের সঙ্গী হতে নিবন্ধন করুন" : "চলুন, একসাথে স্মার্ট বাজার করি 😊"}</p>
              <form className="bb-lamp-form" onSubmit={handleAuth}>
                {showRegister && (
                  <label className="bb-lamp-field"><span>আপনার নাম</span><input placeholder="আপনার পূর্ণ নাম" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required /></label>
                )}
                <label className="bb-lamp-field"><span>ইমেইল ঠিকানা</span><input type="email" placeholder="আপনার ইমেইল" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label>
                {showRegister && (
                  <label className="bb-lamp-field"><span>মোবাইল নম্বর</span><input type="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" required /></label>
                )}
                <label className="bb-lamp-field"><span>পাসওয়ার্ড</span><input type="password" placeholder="আপনার পাসওয়ার্ড" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={showRegister ? "new-password" : "current-password"} required /></label>
                <button className="bb-lamp-submit" type="submit" disabled={authLoading}>{authLoading ? "অপেক্ষা করুন..." : showRegister ? "রেজিস্ট্রেশন করুন" : "লগইন করুন"} <span aria-hidden="true">→</span></button>
              </form>
              <div className="bb-lamp-switch">
                {showRegister ? "আগে থেকেই অ্যাকাউন্ট আছে?" : "অ্যাকাউন্ট নেই?"}
                <button type="button" onClick={() => setShowRegister((value) => !value)}>{showRegister ? "লগইন করুন" : "এখনই রেজিস্টার করুন"}</button>
              </div>
              <div className="bb-lamp-trust"><span>✓ নিরাপদ লগইন</span><span>🚚 দ্রুত ডেলিভারি</span><span>♡ বিশ্বস্ত সেবা</span></div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  // Customer Rewards Page
  if (showRewards) {
    const rewardBalance = Number(rewardSummary?.balance || 0);
    const rewardHistory = Array.isArray(rewardSummary?.history) ? rewardSummary.history : [];
    return withSidebar(
      <div style={{ minHeight: "100vh", background: "#f4f8f4", padding: "20px 12px", boxSizing: "border-box", fontFamily: "Arial" }}>
        <div style={{ maxWidth: 680, margin: "12px auto", display: "grid", gap: 16 }}>
          <section style={{ padding: 22, borderRadius: 20, color: "#fff", background: "linear-gradient(135deg,#087f45,#20a464)", boxShadow: "0 10px 26px rgba(8,127,69,.18)" }}>
            <div style={{ fontSize: 13, fontWeight: 800, opacity: .9 }}>🎁 BazarBondhu Rewards</div>
            <h2 style={{ margin: "12px 0 4px", fontSize: 30 }}>আপনার Reward পয়েন্ট</h2>
            <div style={{ display: "flex", alignItems: "baseline", gap: 9, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 42 }}>{rewardBalance.toLocaleString("bn-BD")}</strong>
              <span style={{ fontSize: 14 }}>পয়েন্ট</span>
            </div>
            <p style={{ margin: "5px 0 0", opacity: .92 }}>সমমূল্য ৳{Math.floor(rewardBalance / 10).toLocaleString("bn-BD")} · ১০ পয়েন্ট = ৳১</p>
            <p style={{ margin: "12px 0 0", fontSize: 12, opacity: .88 }}>প্রথম সফল অর্ডারে একবার ৫০ বোনাস পয়েন্ট। প্রতিটি পয়েন্ট ১২ মাস মেয়াদি।</p>
          </section>
          <section style={{ background: "#fff", border: "1px solid #e2eee5", borderRadius: 18, padding: 18, boxShadow: "0 5px 18px rgba(25,135,84,.07)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
              <div style={{ background: "#f1faf3", padding: 13, borderRadius: 12 }}><small style={{ color: "#66756b" }}>মোট অর্জিত</small><strong style={{ display: "block", color: "#087f45", fontSize: 21 }}>{Number(rewardSummary?.lifetime_earned || 0).toLocaleString("bn-BD")}</strong></div>
              <div style={{ background: "#f1faf3", padding: 13, borderRadius: 12 }}><small style={{ color: "#66756b" }}>পয়েন্টের মেয়াদ</small><strong style={{ display: "block", color: "#087f45", fontSize: 21 }}>১২ মাস</strong></div>
            </div>
            <button type="button" onClick={loadRewards} disabled={loadingRewards} style={{ width: "100%", marginTop: 14, padding: 12, border: "1px solid #cce8d5", borderRadius: 11, background: "#e8f5ed", color: "#087f45", fontWeight: 800, cursor: "pointer" }}>{loadingRewards ? "লোড হচ্ছে…" : "↻ Reward রিফ্রেশ করুন"}</button>
          </section>
          <section style={{ background: "#fff", border: "1px solid #e2eee5", borderRadius: 18, padding: 18 }}>
            <h3 style={{ margin: "0 0 12px", color: "#176b40" }}>পয়েন্টের ইতিহাস</h3>
            {rewardHistory.length === 0 ? <p style={{ color: "#718076", margin: 0 }}>এখনো কোনো Reward পয়েন্ট অর্জিত হয়নি। অর্ডার Delivered হলে পয়েন্ট যোগ হবে।</p> : rewardHistory.map((item) => (
              <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid #edf2ee" }}>
                <div style={{ minWidth: 0 }}><strong style={{ display: "block", color: "#263d30", fontSize: 13 }}>{item.note || "Reward লেনদেন"}</strong><small style={{ color: "#829087" }}>{new Date(item.created_at).toLocaleDateString("bn-BD")}{item.expires_at ? " · মেয়াদ " + new Date(item.expires_at).toLocaleDateString("bn-BD") : ""}</small></div>
                <strong style={{ color: Number(item.points) > 0 ? "#087f45" : "#b42318", whiteSpace: "nowrap" }}>{Number(item.points) > 0 ? "+" : ""}{Number(item.points).toLocaleString("bn-BD")} পয়েন্ট</strong>
              </div>
            ))}
          </section>
        </div>
      </div>
    );
  }

  // Customer Home Page
  if (showMyOrders) {
    return withSidebar(
      <div style={{
  maxWidth: 450,
  width: "calc(100% - 32px)",
  margin: "25px auto",
  padding: 22,
  boxSizing: "border-box",
  background: "white",
  borderRadius: 18,
  border: "1px solid #e2eee5",
  boxShadow: "0 8px 25px rgba(25,135,84,0.12)",
  fontFamily: "Arial"
}}>
        <h2 style={{
  color: "#198754",
  fontSize: 24,
  fontWeight: "bold",
  textAlign: "center",
  marginTop: 0,
  marginBottom: 20,
  paddingBottom: 15,
  borderBottom: "2px solid #e8f5ed"
}}>
  📦 আমার অর্ডার
</h2>

        <button
  onClick={loadMyOrders}
  style={{
    width: "100%",
    background: "#e8f5ed",
    color: "#198754",
    padding: "12px",
    border: "1px solid #cce8d5",
    borderRadius: 10,
    fontSize: 15,
    fontWeight: "bold",
    cursor: "pointer",
    marginBottom: 10
  }}
>
  🔄 অর্ডার রিফ্রেশ করুন
</button>

        {myOrders.length === 0 ? (
          <div style={{ padding: 28, textAlign: "center", color: "#718076", background: "#f7faf8", borderRadius: 14 }}>
            <div style={{ fontSize: 34, marginBottom: 8 }}>🧺</div>
            <strong>এখনো কোনো অর্ডার পাওয়া যায়নি।</strong>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {myOrders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              const statusLabels = {
                pending: "অপেক্ষমাণ",
                confirmed: "নিশ্চিত",
                processing: "প্রস্তুত হচ্ছে",
                delivered: "ডেলিভারি সম্পন্ন",
                cancelled: "বাতিল",
              };
              const statusColors = {
                pending: { bg: "#fff8e8", color: "#805b16", border: "#f0dfb7" },
                confirmed: { bg: "#eaf3ff", color: "#245c9b", border: "#c9ddf5" },
                processing: { bg: "#f1edff", color: "#6546a5", border: "#ddd2f5" },
                delivered: { bg: "#e8f5ed", color: "#087f45", border: "#cce8d5" },
                cancelled: { bg: "#fff1f1", color: "#b42318", border: "#f2cccc" },
              };
              const statusStyle = statusColors[order.order_status] || statusColors.pending;
              const orderCode = String(order.id || "").slice(-8).toUpperCase();
              return (
                <article key={order.id} style={{ background: "#fff", border: "1px solid #e2eee5", borderRadius: 15, overflow: "hidden", boxShadow: "0 3px 12px rgba(25,135,84,0.06)" }}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    style={{ display: "block", width: "100%", padding: "15px 16px", border: 0, background: "transparent", textAlign: "left", cursor: "pointer", color: "#263d30" }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
                      <span style={{ color: "#087f45", fontWeight: 800, fontSize: 14 }}>🧾 অর্ডার #{orderCode}</span>
                      <span style={{ flexShrink: 0, background: statusStyle.bg, color: statusStyle.color, border: "1px solid " + statusStyle.border, padding: "6px 10px", borderRadius: 20, fontSize: 12, fontWeight: 800 }}>{statusLabels[order.order_status] || order.order_status || "অপেক্ষমাণ"}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <small style={{ display: "block", color: "#718076", fontSize: 11, marginBottom: 4 }}>মোট বিল</small>
                        <strong style={{ color: "#087f45", fontSize: 22 }}>{order.custom_items_status === "pending" ? "মূল্য অপেক্ষমাণ" : "৳" + Number(order.total || 0).toLocaleString("bn-BD")}</strong>
                      </div>
                      <span style={{ color: "#087f45", fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" }}>{isExpanded ? "বিস্তারিত বন্ধ ↑" : "বিস্তারিত দেখুন ↓"}</span>
                    </div>
                  </button>
                  {isExpanded && (
                    <div style={{ padding: "0 15px 16px", borderTop: "1px solid #edf2ee" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "12px 0", color: "#718076", fontSize: 12 }}>
                        <span>সম্পূর্ণ অর্ডার ID</span>
                        <strong style={{ color: "#405348", textAlign: "right", wordBreak: "break-all" }}>{order.id}</strong>
                      </div>
                      <p style={{ margin: "0 0 12px", color: "#718076", fontSize: 12 }}>📅 অর্ডারের তারিখ: {new Date(order.created_at).toLocaleString("bn-BD")}</p>
                      {order.custom_items_status === "pending" && (
                        <div style={{ marginBottom: 12, padding: 12, borderRadius: 10, background: "#fff8e8", border: "1px solid #ead9ad", color: "#76551a", fontSize: 13, lineHeight: 1.6 }}>
                          ⏳ আপনার নিজের লেখা পণ্যের দাম ও প্রাপ্যতা Admin যাচাই করছেন। এখনই কোনো টাকা পাঠাবেন না। মূল্য প্রস্তুত হলে এখানে দেখবেন।
                        </div>
                      )}
                      {order.custom_items_status === "quoted" && (
                        <div style={{ marginBottom: 12, padding: 13, borderRadius: 11, background: "#e8f5ed", border: "1px solid #cce8d5" }}>
                          <strong style={{ color: "#14532D" }}>✓ আপনার অর্ডারের চূড়ান্ত মূল্য প্রস্তুত</strong>
                          <p style={{ margin: "7px 0", color: "#31543d", fontSize: 13 }}>মোট বিল: <strong>৳{Number(order.total).toLocaleString("bn-BD")}</strong>। পণ্য ও মূল্য যাচাই করে সম্মতি দিলে অর্ডার কনফার্ম হবে।</p>
                          <label style={{ display: "block", marginTop: 10, color: "#31543d", fontSize: 13, fontWeight: 700 }}>পেমেন্ট পদ্ধতি
                            <select value={customQuotePaymentMethod} onChange={(event) => setCustomQuotePaymentMethod(event.target.value)} style={{ display: "block", width: "100%", padding: 10, marginTop: 5, border: "1px solid #cbd8cf", borderRadius: 8, background: "#fff" }}>
                              <option value="cod">Cash on Delivery</option><option value="bkash">bKash</option><option value="nagad">Nagad</option>
                            </select>
                          </label>
                          {customQuotePaymentMethod !== "cod" && <>
                            <p style={{ fontSize: 12, color: "#52665a", margin: "8px 0" }}>নম্বর 01772845524-এ ৳{Number(order.total).toLocaleString("bn-BD")} Send Money করে TrxID লিখুন।</p>
                            <input value={customQuoteTransactionId} onChange={(event) => setCustomQuoteTransactionId(event.target.value)} placeholder="Transaction ID (TrxID)" style={{ width: "100%", boxSizing: "border-box", padding: 10, border: "1px solid #cbd8cf", borderRadius: 8 }} />
                          </>}
                          <button type="button" onClick={() => void approveCustomQuote(order.id)} style={{ width: "100%", marginTop: 11, padding: 12, border: 0, borderRadius: 9, background: "#087F45", color: "#fff", fontWeight: 700 }}>চূড়ান্ত মূল্য মেনে অর্ডার কনফার্ম করুন</button>
                        </div>
                      )}
                      {order.cancel_reason && <p style={{ background: "#fff1f1", color: "#dc3545", padding: 11, borderRadius: 9, fontSize: 13, border: "1px solid #f5cccc", margin: "0 0 12px" }}>❌ বাতিলের কারণ: {order.cancel_reason}</p>}
                      {order.shopping_schedule && (
                        <div style={{ margin: "10px 0", padding: 12, borderRadius: 10, background: "#f0f8f2", border: "1px solid #d8eadc", color: "#31543d", fontSize: 13 }}>
                          <strong>🗓️ বাজারের সময়সূচি</strong>
                          <p style={{ margin: "5px 0 0" }}>
                            {order.shopping_schedule.period === "weekly"
                              ? `সপ্তাহে ${Number(order.shopping_schedule.frequency).toLocaleString("bn-BD")} দিন · ${(order.shopping_schedule.days || []).map((day) => ({saturday:"শনিবার",sunday:"রবিবার",monday:"সোমবার",tuesday:"মঙ্গলবার",wednesday:"বুধবার",thursday:"বৃহস্পতিবার",friday:"শুক্রবার"}[day] || day)).join(" ও ")}`
                              : `মাসে ${Number(order.shopping_schedule.frequency).toLocaleString("bn-BD")} বার · ${(order.shopping_schedule.dates || []).map((date) => Number(date).toLocaleString("bn-BD") + " তারিখ").join(", ")}`}
                          </p>
                        </div>
                      )}
                      <h4 style={{ color: "#198754", fontSize: 15, margin: "12px 0 8px", paddingBottom: 8, borderBottom: "1px solid #e2eee5" }}>🛒 অর্ডারের পণ্য</h4>
                      {order.order_items?.map(item => (
                        <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, background: "#f7faf8", color: "#333", padding: "10px 11px", borderRadius: 9, fontSize: 13, margin: "7px 0", border: "1px solid #e8f0e9" }}>
                          <span style={{ minWidth: 0, fontWeight: 650 }}>{item.product_name}<small style={{ display: "block", color: "#718076", fontWeight: 400, marginTop: 3 }}>পরিমাণ: {item.quantity} {item.products?.unit || "টি"} × {item.product_id == null && order.custom_items_status === "pending" ? "দাম নির্ধারণ বাকি" : "৳" + Number(item.unit_price || 0).toLocaleString("bn-BD")}</small></span>
                          <strong style={{ color: "#087f45", whiteSpace: "nowrap" }}>{item.product_id == null && order.custom_items_status === "pending" ? "—" : "৳" + (Number(item.quantity || 0) * Number(item.unit_price || 0)).toLocaleString("bn-BD")}</strong>
                        </div>
                      ))}
                      <div style={{ marginTop: 12, padding: 13, borderRadius: 11, background: "#e8f5ed", border: "1px solid #cce8d5" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, color: "#31543d", fontSize: 13 }}><span>পেমেন্ট স্ট্যাটাস</span><strong>{order.payment_status === "paid" ? "পরিশোধিত ✓" : order.payment_status === "rejected" ? "পেমেন্ট গ্রহণ করা হয়নি" : order.payment_status === "refunded" ? "টাকা ফেরত দেওয়া হয়েছে" : "যাচাই অপেক্ষমাণ"}</strong></div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, color: "#31543d", fontSize: 13, marginTop: 8 }}><span>পেমেন্ট পদ্ধতি</span><strong>{order.payment_method === "cod" ? "Cash on Delivery" : order.payment_method === "bkash" ? "bKash" : order.payment_method === "nagad" ? "Nagad" : order.payment_method || "—"}</strong></div>
                        {order.payment_method === "cod" && order.payment_status === "pending" && order.custom_items_status !== "pending" && <p style={{ margin: "8px 0 0", color: "#52665a", fontSize: 12 }}>পণ্য হাতে পেয়ে ডেলিভারির সময় নগদ টাকা দিন।</p>}
                        {["bkash", "nagad"].includes(order.payment_method) && order.payment_status === "pending" && <p style={{ margin: "8px 0 0", color: "#52665a", fontSize: 12 }}>আপনার পেমেন্টের তথ্য Admin যাচাই করছেন। যাচাই শেষ হলে এখানে আপডেট দেখবেন।</p>}
                        {order.payment_status === "rejected" && <p style={{ margin: "8px 0 0", color: "#b42318", fontSize: 12 }}>পেমেন্ট বা Transaction ID মেলেনি। অনুগ্রহ করে BazarBondhu কর্তৃপক্ষের সঙ্গে যোগাযোগ করুন।</p>}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 12, padding: "13px 2px 0", borderTop: "1px solid #e2eee5" }}>
                        <strong style={{ color: "#31543d", fontSize: 14 }}>সর্বমোট বিল</strong>
                        <strong style={{ color: "#087f45", fontSize: 21 }}>{order.custom_items_status === "pending" ? "মূল্য নিশ্চিতের অপেক্ষায়" : "৳" + Number(order.total || 0).toLocaleString("bn-BD")}</strong>
                      </div>
                      {order.order_status === "pending" && (
                        <button type="button" onClick={() => cancelOrder(order.id)} style={{ width: "100%", background: "#fff1f1", color: "#dc3545", padding: 12, border: "1px solid #f1caca", borderRadius: 10, fontSize: 14, fontWeight: 800, cursor: "pointer", marginTop: 13 }}>✕ অর্ডার বাতিল করুন</button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {cancelOrderId && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 10000,
              background: "rgba(0,0,0,0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              boxSizing: "border-box"
            }}
          >
            <div style={{
              width: "100%",
              maxWidth: 420,
              background: "white",
              borderRadius: 18,
              padding: 20,
              boxSizing: "border-box",
              boxShadow: "0 12px 36px rgba(0,0,0,0.22)"
            }}>
              <h3 id="cancel-order-title" style={{ color: "#dc3545", margin: "0 0 10px", fontSize: 20 }}>
                অর্ডার বাতিল করবেন?
              </h3>
              <p style={{ color: "#666", fontSize: 14, lineHeight: 1.6, margin: "0 0 12px" }}>
                অর্ডার বাতিলের কারণ লিখুন। নিশ্চিত করলে অর্ডার বাতিলের অনুরোধ পাঠানো হবে।
              </p>
              <textarea
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                placeholder="বাতিলের কারণ লিখুন..."
                rows={4}
                disabled={cancellingOrder}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  resize: "vertical",
                  border: "1px solid #d8e2da",
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 15,
                  fontFamily: "inherit",
                  outlineColor: "#198754"
                }}
              />
              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  disabled={cancellingOrder}
                  onClick={() => {
                    setCancelOrderId(null);
                    setCancelReason("");
                  }}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    border: "1px solid #dce5df",
                    borderRadius: 10,
                    background: "#f3f5f4",
                    color: "#555",
                    fontWeight: "bold",
                    cursor: cancellingOrder ? "not-allowed" : "pointer"
                  }}
                >
                  ফিরে যান
                </button>
                <button
                  type="button"
                  disabled={cancellingOrder}
                  onClick={confirmOrderCancellation}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    border: "none",
                    borderRadius: 10,
                    background: cancellingOrder ? "#999" : "#dc3545",
                    color: "white",
                    fontWeight: "bold",
                    cursor: cancellingOrder ? "not-allowed" : "pointer"
                  }}
                >
                  {cancellingOrder ? "অপেক্ষা করুন..." : "হ্যাঁ, বাতিল করুন"}
                </button>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => setShowMyOrders(false)}
          style={{
  width: "100%",
  background: "#f1f3f2",
  color: "#555",
  padding: "14px",
  border: "1px solid #dce5df",
  borderRadius: 12,
  fontSize: 16,
  fontWeight: "bold",
  cursor: "pointer",
  marginTop: 15
}}
        >
          ফিরে যান
        </button>
      </div>
    );
  }
  const cartTotal = cart.reduce(
  (total, item) =>
    total + Number(item.price || 0) * (item.quantity || 1),
  0
);
  const monthlySpecialCharges = cartPackageId === "family-monthly" && cartTotal >= 5000;
  const weeklySpecialCharges = cartPackageId === "weekly-family" && cartTotal >= 2000;
  const checkoutServiceCharge = monthlySpecialCharges ? 11 : weeklySpecialCharges ? 20 : serviceCharge;
  const checkoutDeliveryFee = isBazarBondhuVegetablePackage ? 0 : monthlySpecialCharges ? 11 : weeklySpecialCharges ? 40 : deliveryFee;
  if (showCheckout) {
  return withSidebar(
    <div style={{
      minHeight: "100vh",
      background: "#f4f8f4",
      padding: "20px 12px",
      boxSizing: "border-box",
      fontFamily: "Arial"
    }}>
      <div style={{
        maxWidth: 450,
        width: "100%",
        margin: "10px auto",
        padding: 20,
        boxSizing: "border-box",
        background: "white",
        borderRadius: 20,
        border: "1px solid #e2eee5",
        boxShadow: "0 8px 25px rgba(25,135,84,0.10)"
      }}>
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div style={{
            width: 58,
            height: 58,
            margin: "0 auto 12px",
            borderRadius: 18,
            background: "#e8f5ed",
            display: "flex",
            alignItems: "center",            justifyContent: "center",
            fontSize: 30
          }}>
            🛍️
          </div>

          <h2 style={{
            color: "#087f45",
            fontSize: 23,
            margin: 0
          }}>
            অর্ডার সম্পন্ন করুন
          </h2>

          <p style={{
            color: "#888",
            fontSize: 13,
            marginBottom: 0
          }}>
            আপনার তথ্য দিয়ে অর্ডার নিশ্চিত করুন
          </p>
        </div>

        <h3 style={{ color: "#176b40", fontSize: 16 }}>
          👤 কাস্টমারের তথ্য
        </h3>

        <input
          placeholder="আপনার সম্পূর্ণ নাম"
          value={customerName}
          onChange={e => setCustomerName(e.target.value)}
          style={inputStyle}
        />

        <input
          placeholder="মোবাইল নম্বর"
          value={customerPhone}
          onChange={e => setCustomerPhone(e.target.value)}
          style={inputStyle}
        />

        <input placeholder="ভবন / বিল্ডিংয়ের নাম" value={buildingName} onChange={e => setBuildingName(e.target.value)} style={inputStyle} />
        <input placeholder="ফ্ল্যাট নম্বর (যেমন: 3A)" value={flatNumber} onChange={e => setFlatNumber(e.target.value)} style={inputStyle} />
        <input placeholder="রোড / ব্লক নম্বর (ঐচ্ছিক)" value={roadBlock} onChange={e => setRoadBlock(e.target.value)} style={inputStyle} />

        <textarea
          placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা"
          value={deliveryAddress}
          onChange={e => setDeliveryAddress(e.target.value)}
          style={{
            ...inputStyle,
            minHeight: 90,
            resize: "vertical"
          }}
        />

        {(cartPackageId === "weekly-family" || cartPackageId === "family-monthly") && (
          <section style={{ marginTop: 18, padding: 13, border: "1px solid #dcebe0", borderRadius: 12, background: "#f5fbf6" }}>
            <strong style={{ display: "block", color: "#176b40", fontSize: 14 }}>🗓️ আপনার নির্বাচিত বাজারের সময়সূচি</strong>
            <p style={{ margin: "6px 0 0", color: "#52665a", fontSize: 13 }}>
              {cartPackageId === "weekly-family"
                ? `সপ্তাহে ${packageScheduleCount.toLocaleString("bn-BD")} দিন · ${packageScheduleDays.map((day) => ({saturday:"শনিবার",sunday:"রবিবার",monday:"সোমবার",tuesday:"মঙ্গলবার",wednesday:"বুধবার",thursday:"বৃহস্পতিবার",friday:"শুক্রবার"}[day] || day)).join(" ও ")}`
                : `মাসে ${packageScheduleCount.toLocaleString("bn-BD")} বার · ${packageScheduleDates.map((date) => Number(date).toLocaleString("bn-BD") + " তারিখ").join(", ")}`}
            </p>
            <small style={{ display: "block", color: "#718076", marginTop: 5 }}>সময় ও তারিখ প্যাকেজের পণ্য বাছাইয়ের সময় নির্ধারণ করা হয়েছে।</small>
          </section>
        )}

        {pendingCustomItems.length > 0 ? (
          <div style={{ marginTop: 18, padding: 14, borderRadius: 12, background: "#fff8e8", border: "1px solid #ead9ad", color: "#76551a", fontSize: 13, lineHeight: 1.7 }}>
            <strong>নিজের পণ্যের অর্ডার অনুরোধ</strong><br />
            এখনই কোনো টাকা পাঠাবেন না। Admin পণ্যের দাম ও প্রাপ্যতা নিশ্চিত করে চূড়ান্ত বিল পাঠাবেন। আপনি সম্মতি দেওয়ার পর পেমেন্ট পদ্ধতি নির্বাচন করবেন।
          </div>
        ) : <>
        <h3 style={{
          color: "#176b40",
          fontSize: 16,
          marginTop: 22
        }}>
          💳 পেমেন্ট পদ্ধতি
        </h3>

        <select
          value={paymentMethod}
          onChange={e => setPaymentMethod(e.target.value)}
          style={inputStyle}
        >
          <option value="cod">Cash on Delivery</option>
          <option value="bkash">bKash</option>
          <option value="nagad">Nagad</option>
        </select>
        {(paymentMethod === "bkash" || paymentMethod === "nagad") && (
          <div style={{
            marginTop: 15,
            padding: 16,
            borderRadius: 14,
            border: "1px solid #dcebe0",
            background: "linear-gradient(135deg, #f4faf5, #ffffff)",
            boxShadow: "0 4px 14px rgba(8,127,69,0.07)"
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 10
            }}>
              <strong style={{ color: "#176b40", fontSize: 15 }}>
                {paymentMethod === "bkash" ? "বিকাশ Personal Account" : "নগদ Personal Account"}
              </strong>
              <span style={{
                background: paymentMethod === "bkash" ? "#fce8f1" : "#fff1e5",
                color: paymentMethod === "bkash" ? "#b3185b" : "#d65b16",
                borderRadius: 20,
                padding: "5px 10px",
                fontSize: 12,
                fontWeight: "bold",
                whiteSpace: "nowrap"
              }}>
                {paymentMethod === "bkash" ? "বিকাশ" : "নগদ"}
              </span>
            </div>
            <p style={{ color: "#66756b", fontSize: 13, margin: "0 0 8px" }}>
              এই নম্বরে <strong>Send Money</strong> করুন
            </p>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              padding: "12px 13px",
              borderRadius: 10,
              background: "#ffffff",
              border: "1px dashed #b8d7c2"
            }}>
              <strong style={{
                color: "#173d29",
                fontSize: 20,
                letterSpacing: 1,
                fontVariantNumeric: "tabular-nums"
              }}>
                01772845524
              </strong>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText("01772845524");
                    alert("পেমেন্ট নম্বর কপি হয়েছে।");
                  } catch {
                    alert("নম্বরটি কপি করা যায়নি। অনুগ্রহ করে হাতে লিখে নিন: 01772845524");
                  }
                }}
                style={{
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 12px",
                  background: "#e8f5ed",
                  color: "#087f45",
                  fontSize: 13,
                  fontWeight: "bold",
                  cursor: "pointer",
                  whiteSpace: "nowrap"
                }}
              >
                নম্বর কপি
              </button>
            </div>
            <p style={{
              color: "#53675a",
              fontSize: 12,
              lineHeight: 1.6,
              margin: "10px 0 0"
            }}>
              পেমেন্টের পর নিচে Transaction ID (TrxID) লিখুন। অর্ডারের মোট বিল: <strong>৳{cartTotal + checkoutServiceCharge + checkoutDeliveryFee}</strong>।
            </p>
          </div>
        )}
        {(paymentMethod === "bkash" || paymentMethod === "nagad") && (
          <div style={{ marginTop: 15 }}>
            <label style={{
              display: "block",
              marginBottom: 8,
              fontWeight: "bold",
              color: "#176b40"
            }}>
              Transaction ID (TrxID)
            </label>

            <input
              type="text"
              value={transactionId}
              onChange={e => setTransactionId(e.target.value)}
              placeholder="আপনার Transaction ID লিখুন"
              style={inputStyle}
            />
          </div>
        )}

        </>}
        {pendingCustomItems.length === 0 && Number(rewardSummary?.balance || 0) >= 100 && <div style={{ marginTop: 18, padding: 15, borderRadius: 14, border: "1px solid #cce8d5", background: "#f4faf5" }}>
          <strong style={{ display: "block", color: "#176b40", marginBottom: 8 }}>🎁 Reward পয়েন্ট ব্যবহার</strong>
          <p style={{ color: "#68786d", fontSize: 12, margin: "0 0 9px" }}>আপনার ব্যালেন্স: {Number(rewardSummary?.balance || 0).toLocaleString("bn-BD")} পয়েন্ট · সর্বোচ্চ ছাড় ৳{Math.floor(cartTotal * 0.1).toLocaleString("bn-BD")}</p>
          <input type="number" min="0" step="10" max={Number(rewardSummary?.balance || 0)} value={rewardPointsToUse || ""} onChange={(event) => setRewardPointsToUse(Math.max(0, Number(event.target.value) || 0))} placeholder="ব্যবহার করতে পয়েন্ট লিখুন (সর্বনিম্ন ১০০)" style={inputStyle} />
          <small style={{ display: "block", marginTop: 7, color: "#68786d" }}>১০ পয়েন্ট = ৳১ · Delivery ও Service Fee-তে পয়েন্ট ব্যবহার করা যাবে না।</small>
          {Number(rewardPointsToUse) > 0 && <strong style={{ display: "block", marginTop: 8, color: "#087f45" }}>সম্ভাব্য ছাড়: ৳{Math.min(Number(rewardPointsToUse) / 10, Math.floor(cartTotal * 0.1)).toLocaleString("bn-BD")}</strong>}
        </div>}
        <div style={{
          background: "#f4faf5",
          padding: 16,
          borderRadius: 14,
          border: "1px solid #dcebe0",
          marginTop: 22
        }}>
          <h3 style={{
            color: "#176b40",
            margin: "0 0 15px",
            fontSize: 17
          }}>
            🧾 অর্ডারের হিসাব
          </h3>
          {getFamilyPackageMinimum(cartPackageId) > 0 && (
            <p role="status" style={{
              color: cartTotal >= getFamilyPackageMinimum(cartPackageId) ? "#087f45" : "#9a5b00",
              background: cartTotal >= getFamilyPackageMinimum(cartPackageId) ? "#e8f5ed" : "#fff6e5",
              borderRadius: 10,
              padding: 11,
              fontSize: 13,
              lineHeight: 1.6,
              margin: "0 0 14px"
            }}>
              {FAMILY_PACKAGES.find((item) => item.id === cartPackageId)?.label} অর্ডারের ন্যূনতম পণ্যমূল্য ৳{getFamilyPackageMinimum(cartPackageId).toLocaleString("en-IN")}।
              {cartTotal >= getFamilyPackageMinimum(cartPackageId)
                ? " আপনার পণ্যমূল্য ন্যূনতম সীমা পূরণ করেছে।"
                : ` আরও ৳${(getFamilyPackageMinimum(cartPackageId) - cartTotal).toLocaleString("en-IN", { maximumFractionDigits: 2 })} টাকার পণ্য যোগ করুন।`}
              {" "}ডেলিভারি ও সার্ভিস চার্জ এই হিসাবের বাইরে।
            </p>
          )}

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 12,
            color: "#555"
          }}>
            <span>{pendingCustomItems.length ? "ক্যাটালগ পণ্যের মূল্য (নিজের পণ্যের দাম পরে যোগ হবে)" : "পণ্যের মূল্য"}</span>
            <strong>৳{cartTotal}</strong>
          </div>

          <div style={{
  display: "flex",
  justifyContent: "space-between",
  marginTop: 12,
  color: "#555"
}}>
  <span>সার্ভিস চার্জ</span>
  <strong>৳{checkoutServiceCharge}</strong>
</div>

<div style={{
  display: "flex",
  justifyContent: "space-between",
  marginTop: 12,
  color: "#555"
}}>
  <span>ডেলিভারি চার্জ</span>
  <strong>৳{checkoutDeliveryFee}</strong>
</div>
<div style={{
  display: "flex",
  justifyContent: "space-between",
  marginTop: 16,
  paddingTop: 14,
  borderTop: "1px solid #dcebe0",
  color: "#087f45",
  fontSize: 17
}}>
  <strong>সর্বমোট বিল</strong>
  <strong>{pendingCustomItems.length ? "Admin-এর মূল্য নিশ্চিতের অপেক্ষায়" : `৳${cartTotal + checkoutServiceCharge + checkoutDeliveryFee - (Number(rewardPointsToUse) / 10)}`}</strong>
</div>

<p style={{
  color: "#888",
  fontSize: 12,
  marginBottom: 0
}}>
  অর্ডার নিশ্চিত করার সময় সঠিক চার্জ যোগ হবে।
</p>

          <p style={{
            color: "#888",
            fontSize: 12,
            marginBottom: 0
          }}>
            অতিরিক্ত চার্জ অ্যাডমিন প্যানেলের সেটিংস অনুযায়ী যোগ হবে।
          </p>
        </div>

        <button
          onClick={placeOrder}
          disabled={placingOrder}
          style={{
            width: "100%",
            background: placingOrder
              ? "#9acbb0"
              : "linear-gradient(135deg, #087f45, #20a464)",
            color: "white",
            padding: 16,
            border: "none",
            borderRadius: 13,
            fontSize: 16,
            fontWeight: "bold",
            cursor: placingOrder ? "not-allowed" : "pointer",
            marginTop: 20,
            boxShadow: "0 5px 14px rgba(25,135,84,0.20)"
          }}
        >
          {placingOrder
            ? "⏳ অর্ডার হচ্ছে..."
            : pendingCustomItems.length ? "✓ মূল্য নিশ্চিতের অনুরোধ পাঠান" : "✓ অর্ডার নিশ্চিত করুন"}
        </button>

        <button
          onClick={() => { setPendingCustomItems([]); setShowCheckout(false); }}
          style={{
            width: "100%",
            background: "#f1f3f2",
            color: "#555",
            padding: 14,
            border: "1px solid #dce5df",
            borderRadius: 12,
            fontSize: 15,
            fontWeight: "bold",
            cursor: "pointer",
            marginTop: 12
          }}
        >
          ← ফিরে যান
        </button>
      </div>
    </div>
  );
}
if (showProfile) {
  return withSidebar(
    <div style={{
      minHeight: "100vh",
      background: "#f4f8f4",
      padding: 20,
      fontFamily: "Arial"
    }}>
      <div style={{
        maxWidth: 450,
        margin: "25px auto",
        padding: 22,
        background: "white",
        borderRadius: 18,
        border: "1px solid #e2eee5",
        boxShadow: "0 8px 25px rgba(25,135,84,0.12)"
      }}>
        <h2 style={{
          color: "#198754",
          textAlign: "center"
        }}>
          👤 আমার প্রোফাইল
        </h2>

        <p>👤 নাম: {fullName || "নাম দেওয়া হয়নি"}</p>
        <p>📱 মোবাইল: {phone || "নম্বর দেওয়া হয়নি"}</p>
        <p>📧 ইমেইল: {user?.email}</p>
        <p>🏠 ডেলিভারি ঠিকানা: {deliveryAddress || "ঠিকানা দেওয়া হয়নি"}</p>

        <textarea
          value={deliveryAddress}
          onChange={e => setDeliveryAddress(e.target.value)}
          placeholder="আপনার ডেলিভারি ঠিকানা লিখুন"
          style={{
            width: "100%",
            padding: 12,
            boxSizing: "border-box",
            color: "#222",
            borderRadius: 10,
            border: "1px solid #cce8d5",
            background: "#fbfefc",
            fontSize: 15,
            minHeight: 85,
            marginTop: 8
          }}
        />

        <button
          onClick={async () => {
  if (!user) {
    alert("আগে লগইন করুন");
    return;
  }

  const { error } = await supabase
    .from("profiles")
.update({
  full_name: fullName,
  phone: phone,
  address: deliveryAddress
})
.eq("id", user.id);

  if (error) {
    alert("সেভ হয়নি: " + error.message);
  } else {
    alert("প্রোফাইল সফলভাবে সেভ হয়েছে!");
    setShowProfile(false);
  }
}}
          style={buttonStyle}
        >
          ✓ প্রোফাইল সেভ করুন
        </button>

        <button
          onClick={() => setShowProfile(false)}
          style={buttonStyle}
        >
          ← ফিরে যান
        </button>

        <button
          onClick={handleLogout}
          style={{
            ...buttonStyle,
            background: "#dc3545"
          }}
        >
          লগআউট
        </button>
      </div>
    </div>
  );
}
  const filteredProducts = products.filter(product => {
  if (product.is_active === false) return false;
  const searchableProductText = normalizeBengaliSearchText([product.name, product.brand, product.variant].filter(Boolean).join(" "));
  const matchSearch = searchableProductText.includes(normalizeBengaliSearchText(search));

  const matchCategory =
    selectedCategory === "সব" ||
    getProductCategory(product.name) === selectedCategory;

  return matchSearch && matchCategory;
});
const productCardGroups = Array.from(
  filteredProducts.reduce((groups, product) => {
    const key = String(product.name || "").trim();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(product);
    return groups;
  }, new Map()),
  ([name, variants]) => ({ name, variants })
);
const totalProductPages = Math.max(1, Math.ceil(productCardGroups.length / PRODUCTS_PER_PAGE));
const paginatedProducts = productCardGroups.slice(
  (currentPage - 1) * PRODUCTS_PER_PAGE,
  currentPage * PRODUCTS_PER_PAGE
);
const pageNumbers = Array.from(
  { length: Math.min(5, totalProductPages) },
  (_, index) => Math.max(1, Math.min(totalProductPages - 4, currentPage - 2)) + index
);
function updateQuantity(productId, change) {
  setCart(prevCart =>
    prevCart.map(item => {
      if (item.id !== productId) return item;
      const currentQuantity = Number(item.quantity) || 1;
      const stock = Number(item.stock) || 0;
      const weightConfig = getWeightConfig(item);
      const step = weightConfig ? weightConfig.step : 1;
      const minimum = weightConfig ? weightConfig.min : 1;
      const nextQuantity = Math.round((currentQuantity + change * step) * 1000) / 1000;
      if (change > 0 && nextQuantity > stock + 0.000001) {
        alert("দুঃখিত! এই পণ্যের পর্যাপ্ত স্টক নেই।");
        return item;
      }
      if (change < 0 && nextQuantity < minimum) return item;
      return { ...item, quantity: nextQuantity };
    })
  );
}


  
const selectedShoppingProducts = shoppingList
  .map((item) => ({ item, product: products.find((product) => product.id === item.productId) }))
  .filter(({ product }) => Boolean(product));
const shoppingListTotal = selectedShoppingProducts.reduce(
  (sum, { product, item }) => sum + Number(product.price || 0) * Number(item.quantity || 0),
  0,
);
const shoppingBudgetLimit = familyPreferences.packageId === "budget-smart"
  ? Number(familyPreferences.monthlyBudget) * smartBudgetDays / 30
  : Number(familyPreferences.monthlyBudget);
const shoppingBudgetRemaining = shoppingBudgetLimit - shoppingListTotal;
const shoppingBudgetProgress = shoppingBudgetLimit > 0
  ? Math.min(100, Math.round((shoppingListTotal / shoppingBudgetLimit) * 100))
  : 0;
const monthlySpendComparison = previousMonthSpend > 0
  ? Math.round(((monthlySpend - previousMonthSpend) / previousMonthSpend) * 100)
  : null;
const monthlySpendComparisonLabel = monthlySpendComparison === null
  ? monthlySpend > 0 ? "নতুন" : "তথ্য নেই"
  : `${monthlySpendComparison > 0 ? "+" : ""}${monthlySpendComparison.toLocaleString("bn-BD")}%`;
const isWeeklyPackage = familyPreferences.packageId === "weekly-family";
const isBudgetSmartPackage = familyPreferences.packageId === "budget-smart";
const packagePeriodLabel = isWeeklyPackage ? "সাপ্তাহিক" : "মাসিক";
const packageBudgetLimit = isBudgetSmartPackage
  ? Number(familyPreferences.monthlyBudget) * smartBudgetDays / 30
  : Number(familyPreferences.monthlyBudget);
const monthlySpendProgress = packageBudgetLimit > 0
  ? Math.min(100, Math.round((monthlySpend / packageBudgetLimit) * 100))
  : monthlySpend > 0 ? 100 : 0;
const packageCycleEndDate = isBudgetSmartPackage ? null : getPackageCycleEnd(latestConfirmedAt, familyPreferences.packageId);
const daysUntilCycleEnds = packageCycleEndDate
  ? Math.max(0, Math.ceil((new Date(packageCycleEndDate.getFullYear(), packageCycleEndDate.getMonth(), packageCycleEndDate.getDate()) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 86400000))
  : null;
const nextMonthName = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
  .toLocaleDateString("bn-BD", { month: "long" });
const nextPackagePeriodName = isWeeklyPackage ? "পরের সপ্তাহের" : isBudgetSmartPackage ? "পরবর্তী বাজেট পরিকল্পনার" : `${nextMonthName} মাসের`;
const packageReportPeriodLabel = isWeeklyPackage
  ? "এই সপ্তাহের"
  : isBudgetSmartPackage
    ? `গত ${smartBudgetDays.toLocaleString("bn-BD")} দিনের`
    : "এই মাসের";
const previousPeriodLabel = isWeeklyPackage ? "আগের সপ্তাহের তুলনায়" : isBudgetSmartPackage ? "আগের একই সময়ের তুলনায়" : "গত মাসের তুলনায়";
const selectedFamilyCategoryIds = new Set(selectedShoppingProducts.map(({ product }) => getProductCategory(product.name)));
const familyAssistantSuggestions = products
  .filter((product) => product.is_active !== false && Number(product.stock) > 0)
  .filter((product) => !shoppingList.some((item) => item.productId === product.id))
  .filter((product) => {
    const categoryId = getProductCategory(product.name);
    return categoryId !== "other" && !selectedFamilyCategoryIds.has(categoryId);
  })
  .slice(0, 4);
const productPickerItems = products.filter((product) => {
  const searchableProductText = normalizeBengaliSearchText([product.name, product.brand, product.variant].filter(Boolean).join(" "));
  const matchesSearch = !productSearch.trim() || searchableProductText.includes(normalizeBengaliSearchText(productSearch));
  return product.is_active !== false && Number(product.stock) > 0 && matchesSearch;
});
const productPickerGroups = Array.from(
  productPickerItems.reduce((groups, product) => {
    const key = String(product.name || "").trim();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(product);
    return groups;
  }, new Map()),
  ([name, variants]) => ({ name, variants })
);
const totalProductPickerPages = Math.max(1, Math.ceil(productPickerGroups.length / PRODUCTS_PER_PAGE));
const safeProductPickerPage = Math.min(productPickerPage, totalProductPickerPages);
const paginatedProductPickerGroups = productPickerGroups.slice(
  (safeProductPickerPage - 1) * PRODUCTS_PER_PAGE,
  safeProductPickerPage * PRODUCTS_PER_PAGE
);
const productPickerPageNumbers = Array.from(
  { length: Math.min(5, totalProductPickerPages) },
  (_, index) => Math.max(1, Math.min(totalProductPickerPages - 4, safeProductPickerPage - 2)) + index
);

  // Dedicated Family Assistant page (separate from My Market).
  if (activeMenu === "family-assistant") {
    return withSidebar(
      <main className="bb-fa-page">
        <FamilyAssistantDashboard user={user} products={products} onCheckout={checkoutFromFamilyAssistant} />
      </main>
    );
  }

  return withSidebar(
    <div className={`bb-storefront-content${showFamilyShopping ? " bb-my-market-page" : ""}`}>
      <div ref={searchBarRef} className={"bb-store-search" + (!showSearchBar ? " bb-store-search-hidden-mobile" : "")}>
        <span className="bb-store-search-icon" aria-hidden="true">🔍</span>
        <input ref={searchInputRef}
          type="text"
          placeholder="পণ্য খুঁজুন..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="পণ্য খুঁজুন"
        />
        {search && (
          <button type="button" className="bb-store-search-clear" onClick={() => setSearch("")} aria-label="সার্চ মুছুন">
            ×
          </button>
        )}
      </div>

      {!showFamilyShopping ? (
        <section className="bb-campaign-banner bb-campaign-slider-shell" aria-label="BazarBondhu-এর বিশেষ সুবিধা">
          <button
            type="button"
            className="bb-campaign-progress-toggle"
            onClick={() => setShowMonthlyInsight((current) => !current)}
            aria-expanded={showMonthlyInsight}
            aria-controls="bb-monthly-insight"
            aria-label={showMonthlyInsight ? "বাজারের অগ্রগতি বন্ধ করুন" : "বাজারের অগ্রগতি দেখুন"}
          >
            <span aria-hidden="true">🛒</span>
            <strong>{monthlySpendProgress.toLocaleString("bn-BD")}%</strong>
            <span className="bb-campaign-progress-toggle-label">অগ্রগতি</span>
            <span className="bb-campaign-progress-toggle-chevron" aria-hidden="true">{showMonthlyInsight ? "⌃" : "⌄"}</span>
          </button>

          <div
            className="bb-campaign-carousel"
            onTouchStart={(event) => { campaignTouchStartX.current = event.touches[0]?.clientX ?? null; }}
            onTouchEnd={(event) => {
              const startX = campaignTouchStartX.current;
              const endX = event.changedTouches[0]?.clientX;
              campaignTouchStartX.current = null;
              if (startX == null || endX == null) return;
              const distance = endX - startX;
              if (Math.abs(distance) < 45) return;
              setCampaignSlide((current) => (current + (distance < 0 ? 1 : 4)) % 5);
            }}
          >
            <div className="bb-campaign-track" style={{ transform: `translateX(-${campaignSlide * 20}%)` }}>
              <article className="bb-campaign-slide is-family" aria-roledescription="slide" aria-label="১ / ৫">
                <div className="bb-campaign-copy">
                  <span className="bb-campaign-kicker"><span aria-hidden="true">★</span> BAZARBONDHU</span>
                  <h2>প্রতিদিনের টাটকা সবজি, <em>এবার পৌঁছে যাবে আপনার ঘরে!</em></h2>
                  <p>বেছে নেওয়া সতেজ সবজি, ন্যায্য দামে—বাজার করার ঝামেলা এবার শেষ।</p>
                  <button type="button" onClick={() => {
                    setFamilyPreferencesDraft((current) => ({ ...current, packageId: "family-monthly" }));
                    setFamilyPreferencesMessage("");
                    setEditingFamilyPreferences(true);
                    document.getElementById("bb-family-package")?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}>
                    মাসিক প্যাকেজ দেখুন <span aria-hidden="true">→</span>
                  </button>
                </div>
                <div className="bb-campaign-visual" aria-hidden="true">
                  <div className="bb-campaign-orbit bb-campaign-orbit-one" />
                  <div className="bb-campaign-orbit bb-campaign-orbit-two" />
                  <div className="bb-campaign-basket">🧺</div>
                  <span className="bb-campaign-float bb-campaign-float-one">🥬</span>
                  <span className="bb-campaign-float bb-campaign-float-two">🍅</span>
                  <span className="bb-campaign-float bb-campaign-float-three">🥚</span>
                  <span className="bb-campaign-visual-label">একসাথে পুরো মাসের বাজার</span>
                </div>
              </article>

              <article className="bb-campaign-slide is-budget" aria-roledescription="slide" aria-label="২ / ৫">
                <div className="bb-campaign-copy">
                  <span className="bb-campaign-kicker"><span aria-hidden="true">✦</span> FAMILY PACKAGE</span>
                  <h2>বাজার হোক <em>পরিকল্পনা মাফিক!</em></h2>
                  <p>পরিবার ও বাজেট অনুযায়ী নিজের বাজারের তালিকা সাজান।</p>
                  <button type="button" onClick={() => {
                    setFamilyPreferencesDraft((current) => ({ ...current, packageId: "family-monthly" }));
                    setFamilyPreferencesMessage("");
                    setEditingFamilyPreferences(true);
                    document.getElementById("bb-family-package")?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}>
                    বাজেট পরিকল্পনা করুন <span aria-hidden="true">→</span>
                  </button>
                </div>
                <div className="bb-campaign-visual" aria-hidden="true">
                  <div className="bb-campaign-orbit bb-campaign-orbit-one" />
                  <div className="bb-campaign-basket">📋</div>
                  <span className="bb-campaign-float bb-campaign-float-one">💚</span>
                  <span className="bb-campaign-float bb-campaign-float-two">৳</span>
                  <span className="bb-campaign-float bb-campaign-float-three">🛒</span>
                  <span className="bb-campaign-visual-label">স্মার্ট বাজার পরিকল্পনা</span>
                </div>
              </article>

              <article className="bb-campaign-slide is-choice" aria-roledescription="slide" aria-label="৩ / ৫">
                <div className="bb-campaign-copy">
                  <span className="bb-campaign-kicker"><span aria-hidden="true">✦</span> YOUR CHOICE</span>
                  <h2>আপনার পছন্দের পণ্য <em>আপনিই বেছে নিন!</em></h2>
                  <p>পছন্দের পণ্য, ব্র্যান্ড ও পরিমাণ—সব আপনার সিদ্ধান্তে।</p>
                  <button type="button" onClick={() => document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                    পণ্য বাছাই করুন <span aria-hidden="true">→</span>
                  </button>
                </div>
                <div className="bb-campaign-visual" aria-hidden="true">
                  <div className="bb-campaign-orbit bb-campaign-orbit-one" />
                  <div className="bb-campaign-basket">🛍️</div>
                  <span className="bb-campaign-float bb-campaign-float-one">🫒</span>
                  <span className="bb-campaign-float bb-campaign-float-two">🍚</span>
                  <span className="bb-campaign-float bb-campaign-float-three">🥫</span>
                  <span className="bb-campaign-visual-label">আপনার বাজার, আপনার পছন্দ</span>
                </div>
              </article>

              <article className="bb-campaign-slide is-fresh" aria-roledescription="slide" aria-label="৪ / ৫">
                <div className="bb-campaign-copy">
                  <span className="bb-campaign-kicker"><span aria-hidden="true">✦</span> DAILY ESSENTIALS</span>
                  <h2>প্রতিদিনের প্রয়োজন <em>সব একসাথে!</em></h2>
                  <p>তাজা সবজি, ফলমূল ও ঘরের প্রয়োজনীয় বাজার।</p>
                  <button type="button" onClick={() => document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                    সব পণ্য দেখুন <span aria-hidden="true">→</span>
                  </button>
                </div>
                <div className="bb-campaign-visual" aria-hidden="true">
                  <div className="bb-campaign-orbit bb-campaign-orbit-one" />
                  <div className="bb-campaign-basket">🥦</div>
                  <span className="bb-campaign-float bb-campaign-float-one">🍎</span>
                  <span className="bb-campaign-float bb-campaign-float-two">🥕</span>
                  <span className="bb-campaign-float bb-campaign-float-three">🍋</span>
                  <span className="bb-campaign-visual-label">টাটকা ও প্রয়োজনীয় পণ্য</span>
                </div>
              </article>
              <article className="bb-campaign-slide is-delivery" aria-roledescription="slide" aria-label="৫ / ৫">
                <div className="bb-campaign-copy bb-campaign-delivery-copy">
                  <span className="bb-campaign-kicker">🥬 বাজার বন্ধুর নিজস্ব প্যাকেজ</span>
                  <h2><em>বাজার বন্ধু প্যাকেজ নিলেই ডেলিভারি চার্জ সম্পূর্ণ ফ্রি!</em></h2>
                  <span className="bb-campaign-wow" role="img" aria-label="WOW">🎉</span>
                </div>
              </article>
            </div>
          </div>
          <div className="bb-campaign-dots" role="group" aria-label="ব্যানার বেছে নিন">
            {[0, 1, 2, 3, 4].map((index) => (
              <button
                key={index}
                type="button"
                className={campaignSlide === index ? "is-active" : ""}
                onClick={() => setCampaignSlide(index)}
                aria-label={`ব্যানার ${index + 1} দেখুন`}
                aria-current={campaignSlide === index ? "true" : undefined}
              />
            ))}
          </div>
        </section>
      ) : (
        <section className="bb-campaign-banner bb-package-benefits-banner" aria-labelledby="bb-package-benefits-title">
          <button
            type="button"
            className="bb-campaign-progress-toggle"
            onClick={() => setShowMonthlyInsight((current) => !current)}
            aria-expanded={showMonthlyInsight}
            aria-controls="bb-monthly-insight"
            aria-label={showMonthlyInsight ? "বাজারের অগ্রগতি বন্ধ করুন" : "বাজারের অগ্রগতি দেখুন"}
          >
            <span aria-hidden="true">🛒</span>
            <strong>{monthlySpendProgress.toLocaleString("bn-BD")}%</strong>
            <span className="bb-campaign-progress-toggle-label">অগ্রগতি</span>
            <span className="bb-campaign-progress-toggle-chevron" aria-hidden="true">{showMonthlyInsight ? "⌃" : "⌄"}</span>
          </button>
          <div className="bb-package-benefits-copy">
            <span className="bb-package-benefits-kicker">🌟 আপনার মাসিক Family Package-এর বিশেষ সুবিধা</span>
            <h2 id="bb-package-benefits-title">পরিবারের বাজারে <em>আরও সুবিধা!</em></h2>
            <p>এক জায়গায় বাজারের পরিকল্পনা, পছন্দের পণ্য এবং বাড়তি সাশ্রয়—সবকিছু পরিবারের কথা ভেবে।</p>
            <div className="bb-package-highlight-grid">
              <div className="bb-package-highlight-card is-delivery">
                <span className="bb-package-highlight-emoji" aria-hidden="true">🚚</span>
                <div>
                  <small>মাসিক পণ্যের বাজার ৳৫,০০০ বা বেশি হলে</small>
                  <strong>ডেলিভারি মাত্র ৳১১</strong>
                  <em>সার্ভিস ফি-ও মাত্র ৳১১</em>
                </div>
              </div>
              <div className="bb-package-highlight-card is-reward">
                <span className="bb-package-highlight-emoji" aria-hidden="true">🎁</span>
                <div>
                  <small>আপনার প্রথম সফল অর্ডারে</small>
                  <strong>৫০ Rewards পয়েন্ট</strong>
                  <em>প্রতি গ্রাহকের জীবনে একবার</em>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="bb-package-benefits-cta"
              onClick={() => document.getElementById("bb-family-shopping")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              আমার বাজারের তালিকা দেখুন <span aria-hidden="true">↓</span>
            </button>
          </div>
          <div className="bb-package-benefits-art" aria-hidden="true">
            <div className="bb-package-benefits-art-orbit" />
            <div className="bb-package-benefits-basket">🧺</div>
            <span className="bb-package-benefits-float float-one">🥬</span>
            <span className="bb-package-benefits-float float-two">🍅</span>
            <span className="bb-package-benefits-float float-three">🥚</span>
            <span className="bb-package-benefits-float float-four">🥕</span>
            <div className="bb-package-benefits-art-caption">সাশ্রয়ী বাজার, নিশ্চিন্ত পরিবার 💚</div>
          </div>
        </section>
      )}


      {showMonthlyInsight && (
      <section className="bb-monthly-insight" id="bb-monthly-insight" aria-label={`${packagePeriodLabel} বাজারের অগ্রগতি ও রিমাইন্ডার`}>
        <div className="bb-monthly-progress-panel">
          <div
            className="bb-monthly-progress-ring"
            role="progressbar"
            aria-label="নির্বাচিত প্যাকেজ বাজেট ব্যবহারের অগ্রগতি"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={monthlySpendProgress}
            style={{ "--bb-monthly-progress": `${monthlySpendProgress}%` }}
          >
            <div className="bb-monthly-progress-inner">
              <span aria-hidden="true">🛒</span>
              <strong>{monthlySpendProgress}%</strong>
            </div>
          </div>
          <strong className="bb-monthly-progress-label">
            {monthlySpendProgress >= 75 ? "বাজার প্রায় শেষ!" : monthlySpendProgress > 0 ? "বাজার চলছে" : "বাজার শুরু করুন"}
          </strong>
          <span className="bb-monthly-spend-caption">
            ৳{monthlySpend.toLocaleString("bn-BD", { maximumFractionDigits: 0 })} / ৳{packageBudgetLimit.toLocaleString("bn-BD", { maximumFractionDigits: 0 })}
          </span>
        </div>

        <div className="bb-monthly-estimate-panel">
          <span className="bb-monthly-panel-kicker"><span aria-hidden="true">◷</span> আনুমানিক শেষ সময়</span>
          {packageCycleEndDate ? (
            <>
              <strong className="bb-monthly-estimate-date">
                {packageCycleEndDate.toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" })}
              </strong>
              <span className="bb-monthly-estimate-countdown">
                {daysUntilCycleEnds === 0 ? "প্যাকেজের মেয়াদ শেষ" : `আর প্রায় ${daysUntilCycleEnds.toLocaleString("bn-BD")} দিন বাকি`}
              </span>
            </>
          ) : (
            <p className="bb-monthly-estimate-empty">
              {isBudgetSmartPackage
                ? "এটি নির্দিষ্ট মেয়াদের সাবস্ক্রিপশন নয়; নির্বাচিত দিনের জন্য বাজার পরিকল্পনা।"
                : "আপনার এই প্যাকেজের অর্ডার কনফার্ম হলে মেয়াদের হিসাব শুরু হবে।"}
            </p>
          )}
        </div>

        <div className="bb-monthly-reminder-panel">
          <span className="bb-monthly-reminder-kicker"><span aria-hidden="true">🔔</span> স্মার্ট রিমাইন্ডার</span>
          <p>
            {monthlySpendProgress >= 75
              ? `আপনার ${isWeeklyPackage ? "সাপ্তাহিক" : isBudgetSmartPackage ? "বাজেট স্মার্ট" : "মাসিক"} বাজারের বাজেট প্রায় শেষ। ${nextPackagePeriodName} তালিকাটি কি দেখে নেবেন?`
              : `আগে থেকেই ${nextPackagePeriodName} বাজারের তালিকা গুছিয়ে রাখুন।`}
          </p>
          <button type="button" onClick={() => setShowFamilyShopping(true)}>
            এখনই তালিকা দেখুন <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>
      )}

      {vegetablePackages.length > 0 && !showFamilyShopping && (
        <section className="bb-vegetable-packages" aria-labelledby="bb-vegetable-packages-title">
          <div className="bb-vegetable-packages-heading"><div><span>🥬 BAZARBONDHU FRESH</span><h2 id="bb-vegetable-packages-title">টাটকা সবজির প্যাকেজ</h2><p>বেছে নিন আপনার পরিবারের জন্য সাজানো সবজি প্যাকেজ</p></div></div>
          <div className="bb-vegetable-packages-grid">
            {vegetablePackages.map((pkg) => (
              <article className="bb-vegetable-package-card" key={pkg.id}>
                {pkg.image_url ? <img className="bb-vegetable-package-image" src={pkg.image_url} alt={pkg.name} loading="lazy" /> : <img className="bb-vegetable-package-image" src={["/images/vegetable-package-small.svg","/images/vegetable-package-family.svg","/images/vegetable-package-bazarbondhu.svg"][vegetablePackages.indexOf(pkg) % 3]} alt={pkg.name + " এর সবজির ব্যাগ"} loading="lazy" />}
                <div className="bb-vegetable-package-body"><h3>{pkg.name}</h3>{pkg.description && <p>{pkg.description}</p>}
                  <ul>{(pkg.items || []).map((item,index) => <li key={index}><span>{item.name}</span><span>{Number(item.quantity).toLocaleString("bn-BD")} {item.unit}</span></li>)}</ul>
                  <div className="bb-vegetable-package-footer"><strong>৳{Number(pkg.price).toLocaleString("bn-BD")}</strong><button type="button" onClick={() => {
                    const selected = (pkg.items || []).map((item) => {
                      const product = products.find((candidate) => normalizeBengaliSearchText(candidate.name) === normalizeBengaliSearchText(item.name) && candidate.is_active !== false);
                      return product ? { product, quantity: Number(item.quantity) } : null;
                    }).filter(Boolean);
                    if (!selected.length) { setVegetablePackageMessage("এই প্যাকেজের পণ্যগুলো এখনো অ্যাপে সক্রিয় পণ্য হিসেবে মেলেনি। অ্যাডমিনের সঙ্গে যোগাযোগ করুন।"); return; }
                    const missing = selected.find(({product,quantity}) => Number(product.stock) < quantity);
                    if (missing) { setVegetablePackageMessage(missing.product.name + " পর্যাপ্ত স্টকে নেই।"); return; }
                    setCart(selected.map(({product,quantity}) => ({...product, quantity})));
                    setCartPackageId("vegetable-package");
                     setIsBazarBondhuVegetablePackage(normalizeBengaliSearchText(pkg.name) === normalizeBengaliSearchText("বাজার বন্ধু প্যাকেজ"));
                    setVegetablePackageMessage("");
                    setShowFamilyShopping(false);
                    setShowMyOrders(false);
                    setShowProfile(false);
                    setShowRewards(false);
                    setShowSearchBar(false);
                    setShowCheckout(true);
                  }}>প্যাকেজটি নিন →</button></div>
                </div>
              </article>
            ))}
          </div>
          {vegetablePackageMessage && <p className="bb-vegetable-package-message" role="status">{vegetablePackageMessage}</p>}
        </section>
      )}

      <section className="bb-family-card bb-family-card-featured" id="bb-family-package" aria-labelledby="bb-family-title">
        <div className="bb-family-card-heading">
          <span className="bb-family-icon" aria-hidden="true">⌂</span>
          <div className="bb-family-heading-copy">
            <h2 id="bb-family-title">মাসিক ফ্যামিলি প্যাকেজ</h2>
            <span>পরিবারের পুরো মাসের বাজার পরিকল্পনা</span>
          </div>
          <span className="bb-family-primary-badge">★ মূল ফিচার</span>
          {!editingFamilyPreferences && (
            <button
              type="button"
              className="bb-my-market-button"
              aria-expanded={showFamilyShopping}
              aria-controls="bb-family-shopping"
              onClick={() => setShowFamilyShopping((visible) => !visible)}
            >
              <span aria-hidden="true">🛒</span>
              {showFamilyShopping ? "← ফিরে যান" : "আমার বাজার"}
            </button>
          )}
        </div>

        {!editingFamilyPreferences ? (
          <>
          <div className="bb-family-summary">
            <div><span>পরিবারের সদস্য</span><strong>{familyPreferences.familyMembers} জন</strong></div>
            <i aria-hidden="true" />
            <div><span>{packagePeriodLabel} বাজেট</span><strong>৳{familyPreferences.monthlyBudget.toLocaleString("en-IN")}</strong></div>
            <p>আপনার {packagePeriodLabel} বাজারের পরিকল্পনা এখানে রাখুন।</p>
          </div>
          {showFamilyShopping && (
            <div className="bb-family-actions">
              <button
                type="button"
                className="bb-family-edit-button"
                onClick={() => {
                  setFamilyPreferencesDraft(familyPreferences);
                  setFamilyPreferencesMessage("");
                  setEditingFamilyPreferences(true);
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" /></svg>
                প্যাকেজ ও বাজেট পরিবর্তন
              </button>
            </div>
          )}
          </>
        ) : (
          <div className="bb-family-editor">
            <div className="bb-family-fields">
              <label className="bb-family-field">
                <span>পরিবারের সদস্য</span>
                <span className="bb-stepper">
                  <button type="button" aria-label="সদস্য সংখ্যা কমান" onClick={() => setFamilyPreferencesDraft((value) => ({ ...value, familyMembers: Math.max(1, value.familyMembers - 1) }))}>−</button>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    inputMode="numeric"
                    value={familyPreferencesDraft.familyMembers}
                    onChange={(event) => setFamilyPreferencesDraft((value) => ({ ...value, familyMembers: Math.min(30, Math.max(1, Number(event.target.value) || 1)) }))}
                  />
                  <button type="button" aria-label="সদস্য সংখ্যা বাড়ান" onClick={() => setFamilyPreferencesDraft((value) => ({ ...value, familyMembers: Math.min(30, value.familyMembers + 1) }))}>+</button>
                </span>
              </label>
              <label className="bb-family-field">
                <span>{familyPreferencesDraft.packageId === "weekly-family" ? "সাপ্তাহিক" : "মাসিক"} বাজেট</span>
                <span className="bb-budget-input">
                  <b>৳</b>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    inputMode="decimal"
                    value={familyPreferencesDraft.monthlyBudget}
                    onChange={(event) => setFamilyPreferencesDraft((value) => ({ ...value, monthlyBudget: event.target.value }))}
                    placeholder="৫,০০০"
                  />
                </span>
              </label>
            </div>
            <fieldset className="bb-package-options">
              <legend>আপনার বাজারের প্যাকেজ বেছে নিন</legend>
              <div className="bb-package-grid">
                {FAMILY_PACKAGES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={familyPreferencesDraft.packageId === item.id}
                    className={familyPreferencesDraft.packageId === item.id ? "bb-package-option is-selected" : "bb-package-option"}
                    onClick={() => {
                      if (familyPreferencesDraft.packageId !== item.id) {
                        setPackageScheduleCount(1);
                        setPackageScheduleDays(["saturday"]);
                        setPackageScheduleDates([5]);
                      }
                      setFamilyPreferencesDraft((value) => ({ ...value, packageId: item.id }));
                    }}
                  >
                    <strong>{item.label}</strong>
                    <small>{item.detail}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="bb-family-editor-footer">
              <span role="status" aria-live="polite">{familyPreferencesMessage}</span>
              <div>
                <button type="button" className="bb-family-cancel" onClick={() => { setFamilyPreferencesDraft(familyPreferences); setFamilyPreferencesMessage(""); setEditingFamilyPreferences(false); }}>বাতিল</button>
                <button type="button" className="bb-family-save" disabled={savingFamilyPreferences} onClick={saveFamilyPreferences}>
                  {savingFamilyPreferences ? "সেভ হচ্ছে…" : "পছন্দ সেভ করুন"}
                </button>
              </div>
            </div>
          </div>
        )}

        {showFamilyShopping && !editingFamilyPreferences && (
          <div className="bb-grocery-showcase" aria-label="পরিবারের বাজারের পণ্যের ছবি">
            <div className="bb-grocery-showcase-heading">
              <span aria-hidden="true">🧺</span>
              <strong>এক ঝুড়িতেই পরিবারের বাজার</strong>
            </div>
            <div className="bb-grocery-showcase-viewport">
              <div className="bb-grocery-showcase-track">
                {[0, 1].map((copy) => (
                  <div className="bb-grocery-showcase-group" key={copy} aria-hidden={copy === 1}>
                    {products
                      .filter((product) => product.is_active !== false && product.image_url)
                      .slice(0, 10)
                      .map((product) => (
                        <div className="bb-grocery-showcase-item" key={`${copy}-${product.id}`}>
                          <img src={product.image_url} alt={copy === 0 ? product.name : ""} loading="lazy" />
                          <span>{product.name}</span>
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {showFamilyShopping && !editingFamilyPreferences && (
        <div className="bb-shopping-planner" id="bb-family-shopping">
          <div className="bb-planner-heading">
            <div>
              <h3 className="bb-shopping-planner-title">আপনার {packagePeriodLabel} বাজারের তালিকা</h3>
              <p>সহজে পণ্য যোগ বা বাদ দিন, পরিমাণ ঠিক করুন—মোট খরচ নিজে থেকেই হিসাব হবে।</p>
            </div>
            <button
              type="button"
              className="bb-add-product-toggle"
              aria-expanded={showProductPicker}
              onClick={() => { setShowProductPicker((visible) => !visible); setShoppingListMessage(""); }}
            >
              <span aria-hidden="true">{showProductPicker ? "−" : "+"}</span>
              {showProductPicker ? "পণ্য বাছাই বন্ধ" : `পণ্য বাছুন${shoppingList.length ? ` · ${shoppingList.length}টি যোগ` : ""}`}
            </button>
          </div>

          <button
            type="button"
            className="bb-repeat-list-button"
            onClick={loadPreviousPackageShoppingList}
            disabled={loadingPreviousPackageList}
          >
            {loadingPreviousPackageList ? "আগের তালিকা আনা হচ্ছে..." : "↻ আগের প্যাকেজ অর্ডারের তালিকা আনুন"}
          </button>

          {familyPreferences.packageId === "budget-smart" && (
            <div style={{ background: "#f0f8f2", border: "1px solid #d7eadb", borderRadius: 14, padding: 14, marginBottom: 16 }}>
              <strong style={{ display: "block", color: "#245b37", marginBottom: 6 }}>✨ আপনার বাজেটে স্মার্ট বাজার সাজান</strong>
              <p style={{ color: "#52665a", fontSize: 13, lineHeight: 1.6, margin: "0 0 12px" }}>
                পরিবারের সদস্য, সময়, পণ্যের বর্তমান দাম ও স্টক বিবেচনা করে প্রয়োজনীয় পণ্যের একটি প্রাথমিক তালিকা তৈরি হবে। আপনার সেট করা মাসিক বাজেটকে ৩০ দিনের ভিত্তিতে নির্বাচিত সময় অনুযায়ী হিসাব করা হবে। আপনি পরে সব পণ্য ও পরিমাণ বদলাতে পারবেন।
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                {[7, 15, 30].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => changeSmartBudgetDays(days)}
                    aria-pressed={smartBudgetDays === days}
                    style={{ border: smartBudgetDays === days ? "1px solid #287a45" : "1px solid #d5ded7", borderRadius: 20, padding: "7px 12px", background: smartBudgetDays === days ? "#287a45" : "#fff", color: smartBudgetDays === days ? "#fff" : "#365342", fontWeight: 600 }}
                  >
                    {days === 7 ? "৭ দিন" : days === 15 ? "১৫ দিন" : "৩০ দিন"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={generateSmartBudgetSuggestion}
                style={{ width: "100%", border: 0, borderRadius: 10, padding: "11px 14px", background: "#287a45", color: "#fff", fontWeight: 700, cursor: "pointer" }}
              >
                ✨ আমার বাজেটে বাজার সাজিয়ে দিন
              </button>
            </div>
          )}

          <div className="bb-budget-overview">
            <div><span>তালিকার মোট</span><strong>৳{shoppingListTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div>
            <div><span>{isBudgetSmartPackage ? `${smartBudgetDays} দিনের বাজেট` : `${packagePeriodLabel} বাজেট`}</span><strong>৳{shoppingBudgetLimit.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div>
            <div className={shoppingBudgetRemaining < 0 ? "bb-budget-left is-over" : "bb-budget-left"}>
              <span>{shoppingBudgetRemaining < 0 ? "বাজেটের বেশি" : "বাকি আছে"}</span>
              <strong>৳{Math.abs(shoppingBudgetRemaining).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
            </div>
          </div>
          <div className="bb-budget-progress" role="progressbar" aria-label={`${isBudgetSmartPackage ? `${smartBudgetDays} দিনের` : packagePeriodLabel} বাজেটের ব্যবহার`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={shoppingBudgetProgress}>
            <span className={shoppingBudgetRemaining < 0 ? "is-over" : ""} style={{ width: `${shoppingBudgetProgress}%` }} />
          </div>
          <div className="bb-budget-caption">
            <span>{shoppingBudgetProgress}% বাজেট ব্যবহার</span>
            <span>সদস্য: {familyPreferences.familyMembers} জন</span>
          </div>
          {getFamilyPackageMinimum(familyPreferences.packageId) > 0 && (
            <p style={{ color: "#52665a", fontSize: 12, margin: "10px 0 0", lineHeight: 1.6 }}>
              {FAMILY_PACKAGES.find((item) => item.id === familyPreferences.packageId)?.label} অর্ডারের ন্যূনতম পণ্যমূল্য ৳{getFamilyPackageMinimum(familyPreferences.packageId).toLocaleString("en-IN")}।
            </p>
          )}

          {selectedShoppingProducts.length > 0 ? (
            <div className="bb-shopping-items">
              {selectedShoppingProducts.map(({ product, item }) => (
                <article className="bb-shopping-item" key={product.id}>
                  <div className="bb-shopping-item-name">
                    <strong>{product.name}</strong>
                    {(product.brand || product.variant) && <small className="bb-shopping-item-variant">{[product.brand, product.variant].filter(Boolean).join(" · ")}</small>}
                    <span>৳{Number(product.price || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })} / {getProductUnit(product)}</span>
                  </div>
                  <div className="bb-shopping-quantity" aria-label={`${product.name} এর পরিমাণ`}>
                    <button type="button" aria-label={`${product.name} এক কমান`} onClick={() => changeShoppingQuantity(product, -1)}>−</button>
                    <strong><span>{item.quantity}</span><small>{getProductUnit(product)}</small></strong>
                    <button type="button" aria-label={`${product.name} এক বাড়ান`} disabled={Number(item.quantity) >= Number(product.stock)} onClick={() => changeShoppingQuantity(product, 1)}>+</button>
                  </div>
                  <strong className="bb-shopping-subtotal">৳{(Number(product.price || 0) * Number(item.quantity)).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
                  <button type="button" className="bb-remove-shopping-item" aria-label={`${product.name} তালিকা থেকে সরান`} onClick={() => setShoppingList((items) => items.filter((entry) => entry.productId !== product.id))}>×</button>
                </article>
              ))}
            </div>
          ) : customShoppingItems.length === 0 ? (
            <div className="bb-shopping-empty">
              <span aria-hidden="true">🧺</span>
              <div><strong>আপনার বাজারের তালিকা এখনো খালি</strong><p>পণ্য যোগ করে দাম ও মোট খরচ একসাথে দেখুন।</p></div>
            </div>
          ) : null}

          {showProductPicker && (            <div className="bb-product-picker">
              <label className="bb-product-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                  placeholder="পণ্যের নাম লিখে খুঁজুন"
                  aria-label="পণ্য খুঁজুন"
                />
              </label>
              {productPickerItems.length > 0 ? (
                <>
                <div className="bb-product-picker-grid">
                  {paginatedProductPickerGroups.map(({ name: productName, variants }) => {
                    const selectedProductId = productPickerSelectionIds[productName] || variants.find((item) => item.brand)?.id || variants[0].id;
                    const selectedProduct = variants.find((item) => item.id === selectedProductId) || variants[0];
                    const brandOptions = Array.from(new Set(variants.map((item) => item.brand).filter(Boolean)));
                    const availableVariants = variants.filter((item) => (item.brand || "") === (selectedProduct.brand || ""));
                    const alreadyAdded = shoppingList.some((item) => item.productId === selectedProduct.id);
                    return (
                      <article className="bb-picker-product" key={productName}>
                        <div className="bb-picker-product-image">
                          {selectedProduct.image_url
                            ? <img src={selectedProduct.image_url} alt={selectedProduct.name} loading="lazy" />
                            : <span aria-hidden="true">🛒</span>}
                        </div>
                        <div className="bb-picker-product-details">
                          <strong>{productName}</strong>
                          <label className="bb-picker-choice">
                            <span>পছন্দের ব্র্যান্ড নির্বাচন করুন</span>
                            {brandOptions.length > 0 ? (
                              <BrandDropdown
                                value={selectedProduct.brand || ""}
                                ariaLabel={productName + " পছন্দের ব্র্যান্ড"}
                                options={brandOptions.map((brandName) => ({ value: brandName, label: brandName }))}
                                onChange={(brandName) => {
                                  const nextBrandProduct = variants.find((item) => item.brand === brandName);
                                  if (nextBrandProduct) setProductPickerSelectionIds((current) => ({ ...current, [productName]: nextBrandProduct.id }));
                                }}
                              />
                            ) : (
                              <select disabled aria-label={productName + " ব্র্যান্ড এখনো যোগ করা হয়নি"}>
                                <option>ব্র্যান্ড পরে যোগ করা হবে</option>
                              </select>
                            )}
                          </label>
                          <label className="bb-picker-choice">
                            <span>সাইজ / ভ্যারিয়েন্ট নির্বাচন</span>
                            {availableVariants.length > 1 ? (
                              <BrandDropdown
                                value={selectedProduct.id}
                                ariaLabel={productName + " সাইজ / ভ্যারিয়েন্ট"}
                                options={availableVariants.map((item) => ({ value: item.id, label: item.variant || item.unit || "সাধারণ" }))}
                                onChange={(variantId) => setProductPickerSelectionIds((current) => ({ ...current, [productName]: variantId }))}
                              />
                            ) : (
                              <select disabled aria-label={productName + " ভ্যারিয়েন্ট এখনো যোগ করা হয়নি"}>
                                <option>{selectedProduct.variant || selectedProduct.unit || "সাধারণ"}</option>
                              </select>
                            )}
                          </label>
                          {(selectedProduct.brand || selectedProduct.variant) && <span className="bb-picker-selected-variant">{[selectedProduct.brand, selectedProduct.variant].filter(Boolean).join(" · ")}</span>}
                          <span>৳{Number(selectedProduct.price || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })} / {getProductUnit(selectedProduct)}</span>
                        </div>
                        {(() => {
                          const config = getWeightConfig(selectedProduct);
                          const minimum = config?.min || 1;
                          const step = config?.step || 1;
                          const defaultQuantity = productName === "চাল" ? 25 : minimum;
                          const quantity = Number(shoppingPickerQuantities[selectedProduct.id] ?? defaultQuantity);
                          const maxStock = Number(selectedProduct.stock) || 0;
                          const canIncrease = quantity + step <= maxStock + 0.000001;
                          return (
                            <div className="bb-picker-choice" style={{ marginTop: 10 }}>
                              <span>{config ? "কতটুকু " + productName + " নিবেন?" : "কতটি " + getProductUnit(selectedProduct) + " নিবেন?"}</span>
                              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                                <button type="button" aria-label={productName + " কমান"} disabled={quantity <= minimum} onClick={() => setShoppingPickerQuantities((current) => ({ ...current, [selectedProduct.id]: Math.max(minimum, Math.round((quantity - step) * 1000) / 1000) }))}>−</button>
                                <strong style={{ minWidth: 76, textAlign: "center" }}>{formatProductQuantity(selectedProduct, quantity)}</strong>
                                <button type="button" aria-label={productName + " বাড়ান"} disabled={!canIncrease} onClick={() => setShoppingPickerQuantities((current) => ({ ...current, [selectedProduct.id]: Math.min(maxStock, Math.round((quantity + step) * 1000) / 1000) }))}>+</button>
                              </div>
                              <small style={{ display: "block", marginTop: 5 }}>মোট দাম: ৳{(Number(selectedProduct.price || 0) * quantity).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</small>
                              {maxStock < minimum && <small className="bb-weight-stock-note">এই পণ্যের পর্যাপ্ত স্টক নেই</small>}
                            </div>
                          );
                        })()}
                        <button type="button" className={alreadyAdded ? "is-selected" : ""} onClick={() => addProductToShoppingList(selectedProduct, Number(shoppingPickerQuantities[selectedProduct.id] ?? (productName === "চাল" ? 25 : (getWeightConfig(selectedProduct)?.min || 1))))}>
                          {alreadyAdded ? "✓ যোগ হয়েছে · বাদ দিন" : "+ তালিকায় যোগ"}
                        </button>
                      </article>
                    );
                  })}
                </div>
                {totalProductPickerPages > 1 && (
                  <nav className="bb-product-pagination" aria-label="প্যাকেজের পণ্যের পৃষ্ঠা নির্বাচন">
                    <button
                      type="button"
                      className="bb-pagination-arrow"
                      onClick={() => setProductPickerPage((page) => Math.max(1, page - 1))}
                      disabled={safeProductPickerPage === 1}
                    >
                      ← আগের
                    </button>
                    <div className="bb-pagination-pages">
                      {productPickerPageNumbers.map((page) => (
                        <button
                          type="button"
                          key={page}
                          className={`bb-pagination-page ${safeProductPickerPage === page ? "is-active" : ""}`}
                          onClick={() => setProductPickerPage(page)}
                          aria-current={safeProductPickerPage === page ? "page" : undefined}
                          aria-label={`পৃষ্ঠা ${page}`}
                        >
                          {page.toLocaleString("bn-BD")}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="bb-pagination-arrow"
                      onClick={() => setProductPickerPage((page) => Math.min(totalProductPickerPages, page + 1))}
                      disabled={safeProductPickerPage === totalProductPickerPages}
                    >
                      পরের →
                    </button>
                    <span className="bb-pagination-summary">
                      পৃষ্ঠা {safeProductPickerPage.toLocaleString("bn-BD")} / {totalProductPickerPages.toLocaleString("bn-BD")} · মোট {productPickerGroups.length.toLocaleString("bn-BD")}টি পণ্য
                    </span>
                  </nav>
                )}
                </>
              ) : (
                <p className="bb-no-products">মিল থাকা স্টকে পণ্য পাওয়া যায়নি।</p>
              )}
            </div>
          )}

          {showProductPicker && (
          <div className="bb-custom-product-box" style={{ margin: "16px 0", padding: 14, border: "1px solid #cce8d5", borderRadius: 12, background: "#f7fcf8" }}>
            <strong style={{ display: "block", color: "#14532D", marginBottom: 8 }}>＋ নিজের পছন্দের পণ্য লিখুন</strong>
            <p style={{ margin: "0 0 10px", color: "#52665a", fontSize: 12, lineHeight: 1.6 }}>ক্যাটালগে না থাকা পণ্যের নাম ও পরিমাণ লিখুন। Admin দাম ও প্রাপ্যতা নিশ্চিত করে আপনাকে চূড়ান্ত মূল্য পাঠাবেন।</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input value={customProductName} onChange={(event) => setCustomProductName(event.target.value)} maxLength={100} placeholder="পণ্যের নাম লিখুন" aria-label="নিজের পণ্যের নাম" style={{ flex: "1 1 170px", minWidth: 0, padding: "10px 12px", border: "1px solid #cbd8cf", borderRadius: 9, fontSize: 14 }} />
              <input type="number" min="1" max="1000" step="1" value={customProductQuantity} onChange={(event) => setCustomProductQuantity(event.target.value)} aria-label="পণ্যের পরিমাণ" style={{ width: 78, padding: "10px 8px", border: "1px solid #cbd8cf", borderRadius: 9, fontSize: 14 }} />
              <button type="button" onClick={addCustomShoppingItem} style={{ border: 0, borderRadius: 9, padding: "10px 14px", background: "#087F45", color: "#fff", fontWeight: 700 }}>তালিকায় যোগ</button>
            </div>
            {customShoppingItems.length > 0 && <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
              {customShoppingItems.map((item) => <div key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "9px 10px", background: "#fff", border: "1px solid #e0ece3", borderRadius: 9 }}>
                <div style={{ minWidth: 0 }}><strong style={{ color: "#234b33" }}>{item.name}</strong><small style={{ display: "block", color: "#758278" }}>দাম Admin নিশ্চিত করবেন</small></div>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <button type="button" onClick={() => changeCustomShoppingQuantity(item.id, -1)} aria-label="পরিমাণ কমান">−</button><strong>{item.quantity}</strong><button type="button" onClick={() => changeCustomShoppingQuantity(item.id, 1)} aria-label="পরিমাণ বাড়ান">+</button>
                  <button type="button" onClick={() => setCustomShoppingItems((items) => items.filter((entry) => entry.id !== item.id))} aria-label="পণ্য সরান" style={{ color: "#b42318" }}>×</button>
                </div>
              </div>)}
            </div>}
          </div>
          )}
          {(familyPreferences.packageId === "weekly-family" || familyPreferences.packageId === "family-monthly") && (
            <section style={{ margin: "16px 0", padding: 14, border: "1px solid #dcebe0", borderRadius: 14, background: "linear-gradient(145deg,#f5fbf6,#ffffff)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                <span aria-hidden="true">🗓️</span>
                <strong style={{ color: "#176b40", fontSize: 15 }}>আমার বাজারের সময়সূচি</strong>
              </div>
              <p style={{ margin: "0 0 12px", color: "#718076", fontSize: 12 }}>
                {familyPreferences.packageId === "weekly-family" ? "সপ্তাহে কয়দিন বাজার করতে চান?" : "মাসে কয়বার বাজার করতে চান?"}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                {(familyPreferences.packageId === "weekly-family" ? [1,2,3,4,5,6,7] : [1,2,4,6]).map((count) => (
                  <button key={count} type="button" aria-pressed={packageScheduleCount === count}
                    onClick={() => {
                      setPackageScheduleCount(count);
                      if (familyPreferences.packageId === "weekly-family") setPackageScheduleDays((current) => current.slice(0, count));
                      else setPackageScheduleDates((current) => current.slice(0, count));
                    }}
                    style={{ minWidth: 43, padding: "8px 10px", borderRadius: 9, border: packageScheduleCount === count ? "1px solid #16834a" : "1px solid #dce5df", background: packageScheduleCount === count ? "#e8f5ed" : "#fff", color: packageScheduleCount === count ? "#087f45" : "#52665a", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                    {count.toLocaleString("bn-BD")} {familyPreferences.packageId === "weekly-family" ? "দিন" : "বার"}
                  </button>
                ))}
              </div>
              <div style={{ height: 1, background: "#e5eee7", margin: "14px 0" }} />
              <strong style={{ display: "block", color: "#31543d", fontSize: 13, marginBottom: 4 }}>
                {familyPreferences.packageId === "weekly-family" ? "কোন কোন দিন বাজার চান?" : "কোন কোন তারিখে বাজার চান?"}
              </strong>
              <small style={{ display: "block", color: "#718076", marginBottom: 10 }}>
                {familyPreferences.packageId === "weekly-family"
                  ? `মোট ${packageScheduleCount.toLocaleString("bn-BD")}টি দিন নির্বাচন করুন`
                  : `মোট ${packageScheduleCount.toLocaleString("bn-BD")}টি তারিখ নির্বাচন করুন`}
              </small>
              {familyPreferences.packageId === "weekly-family" ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 7 }}>
                  {[
                    ["saturday","শনিবার"],["sunday","রবিবার"],["monday","সোমবার"],["tuesday","মঙ্গলবার"],
                    ["wednesday","বুধবার"],["thursday","বৃহস্পতিবার"],["friday","শুক্রবার"]
                  ].map(([value,label]) => {
                    const selected = packageScheduleDays.includes(value);
                    return <button key={value} type="button" aria-pressed={selected}
                      onClick={() => setPackageScheduleDays((current) => selected ? current.filter((day) => day !== value) : current.length < packageScheduleCount ? [...current,value] : current)}
                      style={{ padding: "9px 5px", borderRadius: 9, border: selected ? "1px solid #16834a" : "1px solid #e0e9e2", background: selected ? "#e8f5ed" : "#fff", color: selected ? "#087f45" : "#52665a", fontSize: 12, fontWeight: selected ? 700 : 500, cursor: "pointer" }}>
                      {label}{selected ? " ✓" : ""}
                    </button>;
                  })}
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 5 }}>
                  {Array.from({ length: 31 }, (_, index) => index + 1).map((date) => {
                    const selected = packageScheduleDates.includes(date);
                    return <button key={date} type="button" aria-pressed={selected}
                      onClick={() => setPackageScheduleDates((current) => selected ? current.filter((day) => day !== date) : current.length < packageScheduleCount ? [...current,date].sort((a,b) => a-b) : current)}
                      style={{ minWidth: 0, padding: "8px 2px", borderRadius: 8, border: selected ? "1px solid #16834a" : "1px solid #e0e9e2", background: selected ? "#e8f5ed" : "#fff", color: selected ? "#087f45" : "#52665a", fontSize: 12, fontWeight: selected ? 700 : 500, cursor: "pointer" }}>
                      {date.toLocaleString("bn-BD")}{selected ? "✓" : ""}
                    </button>;
                  })}
                </div>
              )}
              <p style={{ margin: "10px 0 0", color: (familyPreferences.packageId === "weekly-family" ? packageScheduleDays.length : packageScheduleDates.length) === packageScheduleCount ? "#16834a" : "#a15b12", fontSize: 12 }}>
                {(familyPreferences.packageId === "weekly-family" ? packageScheduleDays.length : packageScheduleDates.length) === packageScheduleCount
                  ? "✓ আপনার বাজারের সময়সূচি নির্বাচন সম্পন্ন"
                  : `আর ${(packageScheduleCount - (familyPreferences.packageId === "weekly-family" ? packageScheduleDays.length : packageScheduleDates.length)).toLocaleString("bn-BD")}টি নির্বাচন বাকি`}
              </p>
            </section>
          )}

          <div className="bb-planner-actions">
            <button type="button" className="bb-save-list-button" disabled={savingShoppingList} onClick={saveShoppingList}>
              {savingShoppingList ? "সেভ হচ্ছে…" : "তালিকা সেভ করুন"}
            </button>
            {familyPreferences.packageId === "budget-smart" && (
              <button type="button" className="bb-cart-list-button" disabled={!selectedShoppingProducts.length} onClick={() => addShoppingListToCart(selectedShoppingProducts)}>
                🛒 কার্টে যোগ করুন
              </button>
            )}
            <button
              type="button"
              className="bb-cart-list-button"
              disabled={!selectedShoppingProducts.length && !customShoppingItems.length}
              onClick={() => checkoutFamilyShoppingList(selectedShoppingProducts, shoppingListTotal, customShoppingItems)}
              style={{ background: "#176b40", color: "#fff", borderColor: "#176b40" }}
            >
              ✓ সকল পণ্য নিয়ে Checkout করুন
            </button>
          </div>
          <p style={{
            color: shoppingListTotal >= (familyPreferences.packageId === "budget-smart" ? BUDGET_SMART_MINIMUM : getFamilyPackageMinimum(familyPreferences.packageId)) ? "#287a45" : "#8a5a12",
            fontSize: 12,
            margin: "8px 0 0",
            lineHeight: 1.6
          }}>
            {customShoppingItems.length
              ? "নিজের লেখা পণ্যের দাম Admin নিশ্চিত করবেন। চূড়ান্ত মূল্য দেখে সম্মতি দেওয়ার পর অর্ডার কনফার্ম হবে।"
              : shoppingListTotal >= (familyPreferences.packageId === "budget-smart" ? BUDGET_SMART_MINIMUM : getFamilyPackageMinimum(familyPreferences.packageId))
                ? "ন্যূনতম বাজারের শর্ত পূরণ হয়েছে। এখন সরাসরি Checkout করতে পারবেন।"
                : (FAMILY_PACKAGES.find((item) => item.id === familyPreferences.packageId)?.label || "এই প্যাকেজ") + " Checkout-এর জন্য পণ্যের মোট মূল্য কমপক্ষে ৳" + (familyPreferences.packageId === "budget-smart" ? BUDGET_SMART_MINIMUM : getFamilyPackageMinimum(familyPreferences.packageId)).toLocaleString("en-IN") + " হতে হবে। আরও ৳" + ((familyPreferences.packageId === "budget-smart" ? BUDGET_SMART_MINIMUM : getFamilyPackageMinimum(familyPreferences.packageId)) - shoppingListTotal).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + " টাকার পণ্য যোগ করুন।"}
          </p>
          <p className="bb-planner-message" role="status" aria-live="polite">{shoppingListMessage}</p>
        </div>
        )}
      </section>


      <section className="bb-monthly-report-card" aria-labelledby="bb-monthly-report-title">
        <div className="bb-monthly-report-heading">
          <span aria-hidden="true">▮</span>
          <h2 id="bb-monthly-report-title">{packageReportPeriodLabel} বাজারের হিসাব</h2>
        </div>
        <div className="bb-monthly-report-grid">
          <div className="bb-monthly-report-stat">
            <span className="bb-report-icon" aria-hidden="true">🛒</span>
            <div><span>পণ্যের খরচ</span><strong>৳ {monthlySpend.toLocaleString("bn-BD", { maximumFractionDigits: 0 })}</strong></div>
          </div>
          <div className="bb-monthly-report-stat">
            <span className="bb-report-icon" aria-hidden="true">📦</span>
            <div><span>মোট পণ্য</span><strong>{monthlyProductCount.toLocaleString("bn-BD")} টি</strong></div>
          </div>
          <div className="bb-monthly-report-stat">
            <span className="bb-report-icon bb-report-check" aria-hidden="true">✓</span>
            <div><span>ডেলিভারি সম্পন্ন</span><strong>{deliveredOrdersCount.toLocaleString("bn-BD")} টি অর্ডার</strong></div>
          </div>
          <div className={`bb-monthly-report-stat ${monthlySpendComparison !== null && monthlySpendComparison < 0 ? "is-down" : "is-up"}`}>
            <span className="bb-report-icon" aria-hidden="true">↗</span>
            <div><span>{previousPeriodLabel}</span><strong>{monthlySpendComparisonLabel}</strong></div>
          </div>
        </div>
      </section>

      <section id="bb-category-section" className="bb-category-section" aria-labelledby="bb-category-title">
        <div className="bb-category-heading">
          <div>
            <span className="bb-category-eyebrow">SHOP BY CATEGORY</span>
            <h2 id="bb-category-title">ক্যাটাগরি অনুযায়ী বাজার করুন</h2>
            <p>আপনার প্রয়োজনীয় পণ্যটি সহজেই খুঁজে নিন</p>
          </div>
          <span className="bb-category-heading-icon" aria-hidden="true">🧺</span>
        </div>

        <div className="bb-category-grid">
          <button
            type="button"
            className={`bb-category-card bb-category-all ${selectedCategory === "সব" ? "is-active" : ""}`}
            onClick={() => setSelectedCategory("সব")}
            aria-pressed={selectedCategory === "সব"}
          >
            <span className="bb-category-icon" aria-hidden="true">🛍️</span>
            <span className="bb-category-card-copy">
              <strong>সব পণ্য</strong>
              <small>{products.length.toLocaleString("bn-BD")} টি পণ্য</small>
            </span>
            <span className="bb-category-arrow" aria-hidden="true">↗</span>
          </button>

          {CATEGORY_GROUPS
            .map((category) => ({
              ...category,
              productCount: products.filter((product) => getProductCategory(product.name) === category.id).length,
            }))
            .filter((category) => ["vegetables", "dairy", "grains"].includes(category.id) && category.productCount > 0)
            .map((category) => {
              const categoryVisual = getCategoryVisual(category.name);
              const isSelected = selectedCategory === category.id;

              return (
                <button
                  type="button"
                  key={category.id}
                  className={`bb-category-card ${categoryVisual.tone} ${isSelected ? "is-active" : ""}`}
                  onClick={async () => {
                    setSelectedCategory(category.id);
                    if (category.id === "dairy") {
                      const { data, error } = await supabase
                        .from("products")
                        .select("*")
                        .order("name");
                      if (error) {
                        console.log("Dairy products refresh error:", error.message);
                      } else {
                        setProducts(data || []);
                      }
                    }
                  }}
                  aria-pressed={isSelected}
                >
                  <span className="bb-category-icon" aria-hidden="true">{categoryVisual.icon}</span>
                  <span className="bb-category-card-copy">
                    <strong>{category.name}</strong>
                    <small>{category.productCount.toLocaleString("bn-BD")} টি পণ্য</small>
                  </span>
                  <span className="bb-category-arrow" aria-hidden="true">↗</span>
                </button>
              );
            })}
        </div>
      </section>
     <h2 id="products-section" style={{
  color: "#198754",
  fontSize: 22,
  marginTop: 25,
  marginBottom: 15,
  fontWeight: "bold"
}}>
  🛒 আমাদের পণ্যসমূহ
</h2>

      {cart.length > 0 && cartPackageId !== "vegetable-package" && (
  <div style={{
    background: "white",
    padding: 18,
    marginTop: 22,
    borderRadius: 20,
    border: "1px solid #dcebe0",
    boxShadow: "0 6px 22px rgba(8,127,69,0.09)"
  }}>
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 18,
      paddingBottom: 14,
      borderBottom: "1px solid #e8f1ea"
    }}>
      <div>
        <h3 style={{
          color: "#087f45",
          fontSize: 21,
          margin: 0
        }}>
          🛒 আপনার কার্ট
        </h3>
        <small style={{ color: "#888" }}>
          {cart.length} ধরনের পণ্য
        </small>
      </div>

      <div style={{
        background: "#e8f5ed",
        color: "#087f45",
        padding: "9px 13px",
        borderRadius: 12,
        fontWeight: "bold"
      }}>
        {cart.length} ধরনের পণ্য
      </div>
    </div>

    {cart.map((item, index) => (
      <div
        key={index}
        style={{
          background: "#fbfdfb",
          border: "1px solid #edf2ee",
          borderRadius: 14,
          padding: 13,
          marginBottom: 12
        }}
      >
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          alignItems: "flex-start"
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{
              color: "#263d30",
              fontSize: 15
            }}>
              {item.name}
            </strong>
            {(item.brand || item.color_variant || item.variant) && <small style={{ display: "block", marginTop: 4, color: "#087f45", fontSize: 11, fontWeight: 700 }}>{[item.brand, item.color_variant, item.variant].filter(Boolean).join(" · ")}</small>}

            <p style={{
              color: "#888",
              fontSize: 13,
              margin: "7px 0"
            }}>
              ৳{item.price} × {formatProductQuantity(item, item.quantity || 1)}
            </p>

            <strong style={{
              color: "#087f45",
              fontSize: 17
            }}>
              ৳{Number(item.price) * (item.quantity || 1)}
            </strong>
          </div>

          <button
            onClick={() => {
              setCart(cart.filter((_, i) => i !== index));
            }}
            style={{
              background: "#fff0f0",
              color: "#dc3545",
              border: "none",
              borderRadius: 9,
              padding: "8px 10px",
              fontSize: 12,
              fontWeight: "bold",
              cursor: "pointer"
            }}
          >
            ✕ মুছুন
          </button>
        </div>

        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 13,
          paddingTop: 11,
          borderTop: "1px solid #edf2ee"
        }}>
          <span style={{ color: "#777", fontSize: 13 }}>
            পরিমাণ নির্বাচন
          </span>

          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 13
          }}>
            <button
              onClick={() => updateQuantity(item.id, -1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                border: "1px solid #cce8d5",
                background: "#e8f5ed",
                color: "#087f45",
                fontSize: 21,
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              −
            </button>

            <strong style={{ fontSize: 16, textAlign: "center", minWidth: 72 }}>
              {formatProductQuantity(item, item.quantity || 1)}
            </strong>

            <button
              onClick={() => updateQuantity(item.id, 1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                border: "none",
                background: "#087f45",
                color: "white",
                fontSize: 21,
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              +
            </button>
          </div>
        </div>
      </div>
    ))}

    <div style={{
      background: "#e8f5ed",
      padding: 17,
      borderRadius: 14,
      marginTop: 18
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }}>
        <strong style={{ color: "#38634a", fontSize: 15 }}>
          সর্বমোট বিল
        </strong>

        <strong style={{
          color: "#087f45",
          fontSize: 24
        }}>
          ৳{cartTotal}
        </strong>
      </div>
    </div>

    <button
      onClick={() => setShowCheckout(true)}
      style={{
        width: "100%",
        background: "linear-gradient(135deg, #087f45, #20a464)",
        color: "white",
        padding: 16,
        border: "none",
        borderRadius: 13,
        fontSize: 16,
        fontWeight: "bold",
        cursor: "pointer",
        marginTop: 16,
        boxShadow: "0 5px 14px rgba(25,135,84,0.20)"
      }}
    >
      অর্ডার করতে এগিয়ে যান →
    </button>
  </div>
)}

      <div style={{
  background: "#f4f8f4",
  padding: 5,
  borderRadius: 16,
  marginTop: 15
}}>
  {products.length === 0 ? (
    <p style={{ textAlign: "center", color: "#777", padding: 20 }}>
      এখনো কোনো পণ্য যোগ করা হয়নি।
    </p>
  ) : filteredProducts.length === 0 ? (
    <p style={{ textAlign: "center", color: "#777", padding: 20 }}>
      কোনো পণ্য পাওয়া যায়নি।
    </p>
  ) : (
    <>
    <div style={{
      display: "grid",
gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
gap: 12
    }}>
      {paginatedProducts.map(({ name: productName, variants }) => {
        const selectedProductId = productCardSelectionIds[productName] || variants[0].id;
        const product = variants.find((item) => item.id === selectedProductId) || variants[0];
        const brandOptions = Array.from(new Set(variants.map((item) => item.brand).filter(Boolean)));
        const brandVariants = variants.filter((item) => (item.brand || "") === (product.brand || ""));
        const brandColorOptions = Array.from(new Set(brandVariants.map((item) => item.color_variant).filter(Boolean)));
        const brandColorVariants = brandVariants.filter((item) => (item.color_variant || "") === (product.color_variant || ""));
        return (
        <div
          key={productName}
          style={{
            background: "white",
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid #e5eee7",
            boxShadow: "0 4px 13px rgba(0,0,0,0.06)",
            display: "flex",
            flexDirection: "column",
            minWidth: 0
          }}
        >
          <div style={{
            width: "100%",
            aspectRatio: "4 / 3",
            background: "#edf5ef",
            overflow: "hidden"
          }}>
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                style={{
                  width: "100%",
height: "100%",
objectFit: "contain",
padding: 6,
boxSizing: "border-box"
                }}
              />
            ) : (
              <div style={{
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 45
              }}>
                🛒
              </div>
            )}
          </div>

          <div style={{
            padding: 10,
            display: "flex",
            flexDirection: "column",
            flex: 1
          }}>
            <div className="bb-product-name-row">
              <div className="bb-product-title-group">
                <h3 className="bb-product-name">{product.name}</h3>
                {(product.brand || product.color_variant || product.variant) && <small className="bb-store-product-variant">{[product.brand, product.color_variant, product.variant].filter(Boolean).join(" · ")}</small>}
              </div>
              <button
                type="button"
                className="bb-product-cart-icon"
                disabled={Number(product.stock) < (getWeightConfig(product)?.min || 1)}
                aria-label={`কার্টে যোগ করুন: ${product.name}`}
                title="কার্টে যোগ করুন"
                onClick={() => {
                  const currentStock = Number(product.stock) || 0;
                  const existing = cart.find(item => item.id === product.id);
                  const currentQuantity = existing?.quantity || 0;

                  const addQuantity = Number(productQuantities[product.id] ?? getDefaultProductQuantity(product));
                  if (currentQuantity + addQuantity > currentStock) {
                    alert("দুঃখিত! এই পরিমাণ স্টকে নেই।");
                    return;
                  }

                  setCart(prevCart => {
                    const existingItem = prevCart.find(item => item.id === product.id);

                    if (existingItem) {
                      return prevCart.map(item =>
                        item.id === product.id
                          ? { ...item, quantity: (item.quantity || 1) + addQuantity }
                          : item
                      );
                    }

                    return [...prevCart, { ...product, quantity: addQuantity }];
                  });

                  alert(product.name + " · " + formatProductQuantity(product, addQuantity) + " কার্টে যোগ হয়েছে!");
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 3h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.4L22 8H6" />
                  <circle cx="10" cy="20" r="1.5" />
                  <circle cx="18" cy="20" r="1.5" />
                </svg>
              </button>
            </div>

            <p style={{
              color: "#999",
              fontSize: 12,
              textDecoration: "line-through",
              margin: "0 0 5px"
            }}>
              বাজারদর: ৳{product.market_price || product.price}
            </p>

            <h2 style={{
              color: "#087f45",
              fontSize: 18,
              fontWeight: "bold",
              margin: "0 0 3px"
            }}>
              ৳{product.price}
            </h2>
            <small style={{ color: "#718076", marginBottom: 9 }}>প্রতি {getProductUnit(product)}</small>

            {productName === "গোসলের সাবান" ? (
              <label className="bb-store-brand-selector">
                <span>পছন্দের ব্র্যান্ড নির্বাচন করুন</span>
                <SoapBrandDropdown
                  value={product.brand || ""}
                  brandOptions={brandOptions}
                  colorOptions={brandColorOptions}
                  selectedColor={product.color_variant || ""}
                  ariaLabel={productName + " ব্র্যান্ড ও কালার নির্বাচন"}
                  onBrandChange={(brandName) => {
                    const nextBrandProduct = variants.find((item) => item.brand === brandName);
                    if (nextBrandProduct) setProductCardSelectionIds((current) => ({ ...current, [productName]: nextBrandProduct.id }));
                  }}
                  onColorChange={(colorName) => {
                    const nextColorProduct = brandVariants.find((item) => item.color_variant === colorName);
                    if (nextColorProduct) setProductCardSelectionIds((current) => ({ ...current, [productName]: nextColorProduct.id }));
                  }}
                />
                {brandColorVariants.length > 1 && (
                  <div className="bb-store-brand-selector" style={{ marginTop: 9 }}>
                    <span>সাইজ নির্বাচন করুন</span>
                    <BrandDropdown
                      value={product.id}
                      ariaLabel={productName + " সাইজ নির্বাচন"}
                      options={brandColorVariants.map((item) => ({ value: item.id, label: item.variant || item.unit || "সাধারণ" }))}
                      onChange={(variantId) => setProductCardSelectionIds((current) => ({ ...current, [productName]: variantId }))}
                    />
                  </div>
                )}
              </label>
            ) : (
              <>
                {(brandOptions.length > 0 || WEIGHTED_PRODUCE_NAMES.has(productName)) && (
                  <label className="bb-store-brand-selector">
                    <span>পছন্দের ব্র্যান্ড নির্বাচন করুন</span>
                    <select
                      value={product.brand || ""}
                      aria-label={productName + " পছন্দের ব্র্যান্ড নির্বাচন"}
                      disabled={brandOptions.length === 0}
                      onChange={(event) => {
                        const nextBrandProduct = variants.find((item) => item.brand === event.target.value);
                        if (nextBrandProduct) setProductCardSelectionIds((current) => ({ ...current, [productName]: nextBrandProduct.id }));
                      }}
                    >
                      <option value="">{brandOptions.length ? "ব্র্যান্ড নির্বাচন করুন" : "ব্র্যান্ড পরে যোগ করা হবে"}</option>
                      {brandOptions.map((brandName) => <option key={brandName} value={brandName}>{brandName}</option>)}
                    </select>
                  </label>
                )}
                {(brandVariants.length > 1 || productName === "খাবার সোডা") && (
                  <label className="bb-store-brand-selector">
                    <span>সাইজ / ভ্যারিয়েন্ট নির্বাচন</span>
                    <BrandDropdown
                      value={product.id}
                      ariaLabel={productName + " সাইজ নির্বাচন"}
                      options={brandVariants.map((item) => ({ value: item.id, label: item.variant || item.unit || "সাধারণ" }))}
                      onChange={(variantId) => setProductCardSelectionIds((current) => ({ ...current, [productName]: variantId }))}
                    />
                  </label>
                )}
              </>
            )}
            {(() => {
              const config = getWeightConfig(product);
              const minimum = config?.min || 1;
              const step = config?.step || 1;
              const defaultQuantity = getDefaultProductQuantity(product);
              const quantity = Number(productQuantities[product.id] ?? defaultQuantity);
              const maxStock = Number(product.stock) || 0;
              const canIncrease = quantity + step <= maxStock + 0.000001;
              const unitLabel = getProductUnit(product);
              return (
                <div className="bb-store-brand-selector bb-weight-selector">
                  <span>{config ? (unitLabel === "কেজি" ? "কতটুকু " + product.name + " নিবেন?" : "পরিমাণ নির্বাচন") : "কতটি " + unitLabel + " নিবেন?"}</span>
                  <div className="bb-weight-quantity-row">
                    <button type="button" aria-label={product.name + " কমান"} disabled={quantity <= minimum} onClick={() => setProductQuantities((current) => ({ ...current, [product.id]: Math.max(minimum, Math.round((quantity - step) * 1000) / 1000) }))}>−</button>
                    <strong>{formatProductQuantity(product, quantity)}</strong>
                    <button type="button" aria-label={product.name + " বাড়ান"} disabled={!canIncrease} onClick={() => setProductQuantities((current) => ({ ...current, [product.id]: Math.min(maxStock, Math.round((quantity + step) * 1000) / 1000) }))}>+</button>
                  </div>
                  <small>আনুমানিক দাম: ৳{(Number(product.price || 0) * quantity).toLocaleString("en-IN", { maximumFractionDigits: 2 })} · প্রতি {unitLabel}</small>
                  {maxStock < minimum && <small className="bb-weight-stock-note">এই পণ্যের পর্যাপ্ত স্টক নেই</small>}
                </div>
              );
            })()}

          </div>
        </div>
        );
      })}
    </div>
      {totalProductPages > 1 && (
        <nav className="bb-product-pagination" aria-label="পণ্যের পৃষ্ঠা নির্বাচন">
          <button
            type="button"
            className="bb-pagination-arrow"
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage === 1}
          >
            ← আগের
          </button>
          <div className="bb-pagination-pages">
            {pageNumbers.map((page) => (
              <button
                type="button"
                key={page}
                className={`bb-pagination-page ${currentPage === page ? "is-active" : ""}`}
                onClick={() => setCurrentPage(page)}
                aria-current={currentPage === page ? "page" : undefined}
                aria-label={`পৃষ্ঠা ${page}`}
              >
                {page.toLocaleString("bn-BD")}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="bb-pagination-arrow"
            onClick={() => setCurrentPage((page) => Math.min(totalProductPages, page + 1))}
            disabled={currentPage === totalProductPages}
          >
            পরের →
          </button>
          <span className="bb-pagination-summary">
            পৃষ্ঠা {currentPage.toLocaleString("bn-BD")} / {totalProductPages.toLocaleString("bn-BD")}
          </span>
        </nav>
      )}
    </>
  )}
</div>

      <footer className="bb-site-footer" aria-label="BazarBondhu footer">
        <div className="bb-footer-main">
          <section className="bb-footer-brand">
            <a className="bb-footer-logo" href="/" aria-label="BazarBondhu হোম">
              <span className="bb-footer-logo-icon" aria-hidden="true">🛒</span>
              <span>Bazar<span>Bondhu</span></span>
            </a>
            <p>আপনার পরিবারের প্রতিদিনের বাজার হোক আরও সহজ, সাশ্রয়ী ও নির্ভরযোগ্য। প্রয়োজনীয় বাজার পৌঁছে দিতে BazarBondhu আছে আপনার পাশে।</p>
            <a className="bb-footer-shop-link" href="#products-section">বাজার শুরু করুন <span aria-hidden="true">→</span></a>
          </section>

          <section className="bb-footer-contact" aria-labelledby="bb-footer-contact-title">
            <span className="bb-footer-eyebrow">আমরা আছি আপনার পাশে</span>
            <h2 id="bb-footer-contact-title">কোনো সাহায্য প্রয়োজন?</h2>
            <p>অর্ডার বা বাজার সংক্রান্ত যেকোনো প্রয়োজনে আমাদের হেল্পলাইনে যোগাযোগ করুন।</p>
            <a className="bb-footer-phone" href="tel:01820344437">
              <span className="bb-footer-phone-icon" aria-hidden="true">☎</span>
              <span><small>হেল্পলাইন নম্বর</small><strong>01820344437</strong></span>
              <span className="bb-footer-call-label">কল করুন ↗</span>
            </a>
            <a
              className="bb-footer-whatsapp"
              href="https://wa.me/8801820344437"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp-এ BazarBondhu-কে মেসেজ করুন"
            >
              <span className="bb-footer-whatsapp-icon" aria-hidden="true">◉</span>
              <span><small>WhatsApp-এ যোগাযোগ</small><strong>WhatsApp-এ মেসেজ করুন</strong></span>
              <span className="bb-footer-whatsapp-label">চ্যাট করুন ↗</span>
            </a>
          </section>
        </div>
        <div className="bb-footer-bottom">
          <span>© {new Date().getFullYear()} BazarBondhu. সর্বস্বত্ব সংরক্ষিত।</span>
          <span className="bb-footer-tagline">আপনার বাজার, আমাদের দায়িত্ব <span aria-hidden="true">♥</span></span>
        </div>
      </footer>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: 14,
  marginTop: 14,
  boxSizing: "border-box",
  borderRadius: 10,
  border: "1px solid #d5e5da",
  background: "#fbfefc",
  color: "#222",
  fontSize: 15,
  outline: "none"
};

const buttonStyle = {
  width: "100%",
  background: "#198754",
  color: "white",
  padding: "14px 15px",
  border: "none",
  borderRadius: 10,
  cursor: "pointer",
  fontSize: 16,
  fontWeight: "bold",
  marginTop: 15,
  boxShadow: "0 4px 10px rgba(25,135,84,0.2)"
};

export default Customer;
