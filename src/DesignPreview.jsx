import { useMemo, useState } from "react";
import "./DesignPreview.css";

const groups = [
  { name: "ফলমূল", icon: "🍊", items: "আম, কমলা, কলা, আপেল" },
  { name: "মুদি পণ্য", icon: "🛍️", items: "চাল, ডাল, তেল, আটা" },
  { name: "শাকসবজি", icon: "🥬", items: "টমেটো, আলু, পেঁয়াজ" },
  { name: "পার্সোনাল কেয়ার", icon: "🧴", items: "সাবান, শ্যাম্পু, টুথপেস্ট" },
  { name: "পরিচ্ছন্নতা", icon: "🧼", items: "ডিটারজেন্ট, ক্লিনার" },
];
const popular = [
  ["🍅", "সবজি"], ["🍊", "ফলমূল"], ["🌾", "চাল-ডাল"], ["🐟", "মাছ"],
  ["🥩", "মাংস"], ["🥚", "ডিম"], ["🧂", "মসলা"],
];

export default function DesignPreview() {
  const [active, setActive] = useState("হোম");
  const [selected, setSelected] = useState("শাকসবজি");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState(2);
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => groups.filter(g => (g.name + g.items).toLowerCase().includes(query.toLowerCase())), [query]);
  const choose = (name) => { setSelected(name); setNotice(name + " ক্যাটাগরি নির্বাচন করা হয়েছে"); };
  return <main className="bb-design-preview">
    <div className="bb-preview-phone">
      <header className="bb-preview-header">
        <button className="bb-round-menu" aria-label="মেনু" onClick={() => setNotice("মেনু খুলেছে")}>☰</button>
        <div className="bb-preview-brand"><span className="bb-brand-cart">🛒</span><div><strong><span>Bazar</span><b>Bondhu</b></strong><small>আপনার প্রতিদিনের বাজারের বিশ্বস্ত সঙ্গী</small></div></div>
        <button className="bb-round-bell" aria-label="নোটিফিকেশন" onClick={() => setNotice("নতুন নোটিফিকেশন নেই")}>♧<i>3</i></button>
      </header>
      <label className="bb-preview-search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="কি কিনতে চান? যেমন: চাল, ডিম, সবজি..." /><button onClick={() => setNotice("ভয়েস সার্চ শিগগিরই আসছে")} aria-label="ভয়েস সার্চ">🎙</button></label>
      <section className="bb-market-stage">
        <div className="bb-market-sky"><span className="bb-market-lights">✦　✦　✦</span><div className="bb-market-sign">BazarBondhu<br/>এ এসেছে<br/>নতুন অভিজ্ঞতা!</div><div className="bb-market-right-sign">স্মার্ট বাজারের<br/>স্মার্ট জীবন ↗</div><div className="bb-market-person">👩🏻‍🌾</div><div className="bb-market-stalls"><i/><i/><i/></div></div>
        <div className="bb-orbit-platform"><span className="bb-orbit-glow"/></div>
        <div className="bb-market-bubbles">{groups.map((g,i)=><button key={g.name} className={selected===g.name?"is-selected":""} onClick={()=>choose(g.name)}><span className="bb-bubble-art">{g.icon}</span><b>{g.name}</b></button>)}</div>
        <button className="bb-market-arrow left" onClick={()=>choose(groups[(groups.findIndex(g=>g.name===selected)+groups.length-1)%groups.length].name)}>‹</button><button className="bb-market-arrow right" onClick={()=>choose(groups[(groups.findIndex(g=>g.name===selected)+1)%groups.length].name)}>›</button>
      </section>
      <section className="bb-preview-feature-row">
        <button className="bb-feature-card recipe" onClick={()=>setNotice("রেসিপি বিভাগ নির্বাচন করা হয়েছে")}><span>👩‍🍳</span><div><b>আজ কী রান্না করবেন?</b><small>রেসিপি বেছে নিন, প্রয়োজনীয় পণ্য পান</small></div><strong>🍲</strong></button>
        <button className="bb-feature-card family" onClick={()=>setNotice("পরিবারের বাজার বিভাগ নির্বাচন করা হয়েছে")}><span>👨‍👩‍👧‍👦</span><div><b>পরিবারের মাসের বাজার</b><small>পরিবারের জন্য সম্পূর্ণ বাজার</small></div><em>›</em></button>
        <button className="bb-feature-card smart" onClick={()=>setNotice("স্মার্ট বাজার বিভাগ নির্বাচন করা হয়েছে")}><span>🪄</span><div><b>স্মার্ট বাজার</b><small>বাজেট বলুন, আমরা সাজিয়ে দিচ্ছি</small></div><em>›</em></button>
      </section>
      <section className="bb-popular-section"><div className="bb-popular-heading"><b>🔥 জনপ্রিয় ক্যাটাগরি</b><button onClick={()=>setActive("ক্যাটাগরি")}>সব দেখুন →</button></div><div className="bb-popular-list">{popular.map(([icon,label])=><button key={label} onClick={()=>choose(label)}><span>{icon}</span><b>{label}</b></button>)}</div></section>
      {notice && <div className="bb-preview-toast" role="status">{notice}<button onClick={()=>setNotice("")}>×</button></div>}
      <nav className="bb-preview-bottom">{[["⌂","হোম"],["▦","ক্যাটাগরি"],["🛒","কার্ট"],["▤","আমার অর্ডার"],["♙","প্রোফাইল"]].map(([icon,label])=><button key={label} className={active===label?"active":""} onClick={()=>setActive(label)}><span>{icon}</span><b>{label}</b>{label==="কার্ট"&&<i>{cart}</i>}</button>)}</nav>
      <button className="bb-preview-help" onClick={()=>setNotice("সহায়তা কেন্দ্র শিগগিরই যুক্ত হবে")}>🎧<small>সহায়তা</small></button>
      {active!=="হোম"&&<div className="bb-preview-panel"><button onClick={()=>setActive("হোম")}>×</button><b>{active}</b><p>{active==="কার্ট"?"আপনার কার্টে ২টি পণ্য আছে।":active==="ক্যাটাগরি"?filtered.map(x=>x.name).join(" · "):"এই অংশের ডিজাইন প্রিভিউ দেখানো হচ্ছে।"}</p></div>}
    </div>
  </main>;
}