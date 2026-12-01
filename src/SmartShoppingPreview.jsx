import { useMemo, useState } from "react";
import "./SmartShoppingPreview.css";

const CATEGORIES = [
  { id: "সব", icon: "✳", label: "সব" },
  { id: "সবজি", icon: "🥬", label: "সবজি" },
  { id: "মুদি", icon: "🌾", label: "মুদি" },
  { id: "ব্যক্তিগত যত্ন", icon: "🧴", label: "পার্সোনাল কেয়ার" },
  { id: "পরিষ্কার", icon: "🧼", label: "পরিষ্কার" },
];

const ITEMS = [
  { id: 1, name: "আলু", detail: "দেশি · ১ কেজি", price: 35, category: "সবজি", icon: "🥔" },
  { id: 2, name: "পেঁয়াজ", detail: "দেশি · ১ কেজি", price: 65, category: "সবজি", icon: "🧅" },
  { id: 3, name: "মিনিকেট চাল", detail: "৫ কেজি প্যাক", price: 390, category: "মুদি", icon: "🍚" },
  { id: 4, name: "সয়াবিন তেল", detail: "১ লিটার", price: 175, category: "মুদি", icon: "🫗" },
  { id: 5, name: "গোসলের সাবান", detail: "ব্র্যান্ড ও সাইজ বেছে নিন", price: 55, category: "ব্যক্তিগত যত্ন", icon: "🧼" },
  { id: 6, name: "ডিটারজেন্ট", detail: "১ কেজি প্যাক", price: 125, category: "পরিষ্কার", icon: "🫧" },
];

const PREVIOUS = [
  { name: "মিনিকেট চাল", detail: "গতবার ৫ কেজি", price: 390, icon: "🍚" },
  { name: "আলু", detail: "গতবার ২ কেজি", price: 35, icon: "🥔" },
  { name: "সয়াবিন তেল", detail: "গতবার ২ লিটার", price: 175, icon: "🫗" },
];

export default function SmartShoppingPreview() {
  const [activeTab, setActiveTab] = useState("আজকের বাজার");
  const [category, setCategory] = useState("সব");
  const [search, setSearch] = useState("");
  const [basket, setBasket] = useState([]);
  const [budget, setBudget] = useState("1500");
  const [showFamily, setShowFamily] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [showVoice, setShowVoice] = useState(false);

  const visibleItems = useMemo(() => ITEMS.filter((item) =>
    (category === "সব" || item.category === category) &&
    (item.name + item.detail).toLocaleLowerCase("bn-BD").includes(search.toLocaleLowerCase("bn-BD"))
  ), [category, search]);

  const total = basket.reduce((sum, item) => sum + item.price * item.qty, 0);
  const limit = Math.max(0, Number(budget) || 0);
  const remaining = Math.max(0, limit - total);
  const addItem = (item) => setBasket((current) => {
    const found = current.find((entry) => entry.id === item.id);
    return found ? current.map((entry) => entry.id === item.id ? { ...entry, qty: entry.qty + 1 } : entry) : [...current, { ...item, qty: 1 }];
  });

  return (
    <main className="bb-smart-preview">
      <div className="bb-smart-shell">
        <header className="bb-smart-header">
          <a className="bb-smart-brand" href="/customer"><span className="bb-smart-logo">B</span><span>Bazar<span>Bondhu</span><small>SMART MARKET</small></span></a>
          <div className="bb-smart-header-actions"><span className="bb-smart-live"><i /> বাজার প্রস্তুত</span><button className="bb-smart-avatar" onClick={() => setShowFamily(true)} aria-label="প্রোফাইল">র</button></div>
        </header>

        <section className="bb-smart-welcome">
          <div className="bb-smart-welcome-copy">
            <span className="bb-smart-kicker">আপনার বাজার, আরও বুদ্ধিমান</span>
            <h1>আজ কী কী <em>লাগবে?</em></h1>
            <p>আপনার প্রয়োজন বুঝে বাজার সাজাতে BazarBondhu পাশে আছে।</p>
          </div>
          <div className="bb-smart-orbit" aria-hidden="true"><div className="bb-smart-orbit-core">✦</div><span>AI</span><i /><b /></div>
        </section>

        <section className="bb-smart-tools" aria-label="স্মার্ট বাজারের সুবিধা">
          <button className="bb-smart-tool bb-smart-tool-voice" onClick={() => setShowVoice((v) => !v)}><span>◉</span><div><strong>কথা বলে বাজার</strong><small>লিখে বা বলে তালিকা তৈরি</small></div><b>↗</b></button>
          <button className="bb-smart-tool" onClick={() => setActiveTab("বাজেট সহকারী")}><span>৳</span><div><strong>বাজেট সহকারী</strong><small>খরচ রাখুন নিয়ন্ত্রণে</small></div><b>↗</b></button>
          <button className="bb-smart-tool" onClick={() => setShowFamily(true)}><span>⌂</span><div><strong>পরিবারের তালিকা</strong><small>একসাথে বাজারের পরিকল্পনা</small></div><b>↗</b></button>
        </section>

        {showVoice && <section className="bb-smart-voice-panel"><div><strong>আপনার বাজারের কথা লিখুন</strong><small>এটি প্রিভিউ ডেমো—এখনো মাইক্রোফোনে কথা শনাক্ত করছে না।</small></div><div className="bb-smart-voice-input"><input value={voiceText} onChange={(e) => setVoiceText(e.target.value)} placeholder="যেমন: ২ কেজি আলু, ১ লিটার তেল" /><button onClick={() => { setSearch("আলু"); setCategory("সব"); setVoiceText("২ কেজি আলু, ১ লিটার তেল"); }}>ডেমো দেখুন</button></div></section>}

        <nav className="bb-smart-tabs">
          {["আজকের বাজার", "আগের বাজার", "বাজেট সহকারী"].map((tab) => <button key={tab} className={activeTab === tab ? "is-active" : ""} onClick={() => setActiveTab(tab)}>{tab}</button>)}
        </nav>

        {activeTab === "বাজেট সহকারী" && <section className="bb-smart-budget">
          <div><span className="bb-smart-kicker">SMART BUDGET</span><h2>কত টাকার মধ্যে বাজার করবেন?</h2><p>বাজেট লিখুন, আপনার বাজারের খরচ হিসাব করুন।</p></div>
          <label>আপনার বাজেট <span><b>৳</b><input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} /></span></label>
          <div className="bb-smart-budget-track"><i style={{ width: limit ? Math.min(100, total / limit * 100) + "%" : "0%" }} /></div>
          <div className="bb-smart-budget-foot"><span>খরচ ৳{total.toLocaleString("bn-BD")}</span><strong>বাকি ৳{remaining.toLocaleString("bn-BD")}</strong></div>
        </section>}

        {activeTab === "আগের বাজার" ? <section className="bb-smart-section">
          <div className="bb-smart-section-heading"><div><span className="bb-smart-kicker">REORDER SMART</span><h2>আগের বাজার থেকে আবার নিন</h2><p>বারবার খুঁজতে হবে না—প্রয়োজনীয় জিনিস এক জায়গায়।</p></div><span className="bb-smart-heading-icon">↻</span></div>
          <div className="bb-smart-products">{PREVIOUS.map((item) => <article className="bb-smart-product" key={item.name}><div className="bb-smart-product-icon">{item.icon}</div><div className="bb-smart-product-info"><strong>{item.name}</strong><small>{item.detail}</small><b>৳{item.price}</b></div><button onClick={() => addItem({ ...item, id: item.name, category: "মুদি" })}>＋</button></article>)}</div>
        </section> : <section className="bb-smart-section">
          <div className="bb-smart-section-heading"><div><span className="bb-smart-kicker">EXPLORE MARKET</span><h2>আপনার প্রয়োজনীয় পণ্য</h2><p>ক্যাটাগরি বেছে নিন অথবা সরাসরি খুঁজুন।</p></div><span className="bb-smart-heading-icon">⌕</span></div>
          <div className="bb-smart-search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="পণ্যের নাম লিখুন..." /><kbd>SEARCH</kbd></div>
          <div className="bb-smart-categories">{CATEGORIES.map((item) => <button key={item.id} className={category === item.id ? "is-active" : ""} onClick={() => setCategory(item.id)}><span>{item.icon}</span>{item.label}</button>)}</div>
          <div className="bb-smart-products">{visibleItems.map((item) => <article className="bb-smart-product" key={item.id}><div className="bb-smart-product-icon">{item.icon}</div><div className="bb-smart-product-info"><strong>{item.name}</strong><small>{item.detail}</small><b>৳{item.price.toLocaleString("bn-BD")}</b></div><button onClick={() => addItem(item)} aria-label={item.name + " যোগ করুন"}>＋</button></article>)}</div>
          {visibleItems.length === 0 && <p className="bb-smart-empty">এই নামে কোনো ডেমো পণ্য নেই। অন্য নাম দিয়ে খুঁজুন।</p>}
        </section>}

        <section className="bb-smart-cart">
          <div><span className="bb-smart-kicker">YOUR SMART BASKET</span><strong>আপনার বাজারের তালিকা <small>{basket.reduce((sum, item) => sum + item.qty, 0)} টি পণ্য</small></strong></div>
          <div className="bb-smart-cart-total"><b>৳{total.toLocaleString("bn-BD")}</b><small>আনুমানিক মোট</small></div>
          {basket.length > 0 ? <div className="bb-smart-cart-items">{basket.map((item) => <span key={item.id}>{item.name} × {item.qty}</span>)}</div> : <p>পছন্দের পণ্যের পাশে + চাপলে এখানে তালিকা তৈরি হবে।</p>}
        </section>

        <footer className="bb-smart-footer"><span>BAZARBONDHU · SMARTER EVERYDAY SHOPPING</span><a href="/customer">মূল অ্যাপে ফিরে যান ↗</a></footer>
      </div>

      {showFamily && <div className="bb-smart-modal-backdrop" onClick={() => setShowFamily(false)}><section className="bb-smart-family-modal" onClick={(e) => e.stopPropagation()}><button className="bb-smart-modal-close" onClick={() => setShowFamily(false)}>×</button><span className="bb-smart-kicker">FAMILY SHARED SHOPPING</span><h2>পরিবারের বাজারের তালিকা</h2><p>সবাই প্রয়োজনীয় জিনিস যোগ করতে পারবেন। অর্ডার নিশ্চিত করবেন তালিকার মালিক।</p><div className="bb-smart-family-row"><span>👩</span><div><b>মা</b><small>ডিম · দুধ যোগ করেছেন</small></div><em>যোগ করেছেন</em></div><div className="bb-smart-family-row"><span>🧑</span><div><b>আপনি</b><small>চাল · তেল যোগ করেছেন</small></div><em>তালিকার মালিক</em></div><button className="bb-smart-primary" onClick={() => setShowFamily(false)}>ঠিক আছে</button></section></div>}
    </main>
  );
}
