import { useState } from "react";
import "./RealMarketHomepagePreview.css";

const categories = [
  { name: "ফলমূল", image: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=85" },
  { name: "মুদি পণ্য", image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=85" },
  { name: "শাকসবজি", image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=700&q=85" },
  { name: "পার্সোনাল কেয়ার", image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=85" },
  { name: "পরিচ্ছন্নতা", image: "https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=600&q=85" },
];
const popular = [
  ["সবজি","https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=85"],
  ["ফলমূল","https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=85"],
  ["চাল-ডাল","https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=85"],
  ["মাছ","https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=400&q=85"],
  ["মাংস","https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=400&q=85"],
  ["ডিম","https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=400&q=85"],
  ["মসলা","https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=85"],
];
export default function RealMarketHomepagePreview() {
 const [active,setActive]=useState("হোম");
 const [selected,setSelected]=useState("শাকসবজি");
 const [cart,setCart]=useState(2);
 const [search,setSearch]=useState("");
 return <div className="rm-page">
  <header className="rm-top">
   <button className="rm-round" aria-label="মেনু">☰</button>
   <div className="rm-brand"><div className="rm-mark">🛒</div><div><strong><span>Bazar</span><i>Bondhu</i></strong><small>আপনার প্রতিদিনের বাজারের বিশ্বস্ত সঙ্গী</small></div></div>
   <button className="rm-round rm-bell">♧<b>3</b></button>
  </header>
  <div className="rm-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="কি কিনতে চান? যেমন: চাল, ডিম, সবজি..." /><button>🎙</button></div>
  <section className="rm-market">
   <div className="rm-sign rm-sign-left">BazarBondhu<br/>এ এসেছে<br/>নতুন অভিজ্ঞতা!</div>
   <div className="rm-sign rm-sign-right">স্মার্ট বাজার<br/>স্মার্ট জীবন ✦</div>
   <div className="rm-vendor"><span>স্বাগতম!</span></div>
   <div className="rm-orbit">
    {categories.map((c,i)=><button key={c.name} onClick={()=>setSelected(c.name)} className={"rm-orb rm-orb-"+i+(selected===c.name?" chosen":"")}><img src={c.image} alt={c.name}/><b>{c.name}</b></button>)}
   </div>
   <div className="rm-market-caption">আজকের টাটকা বাজার · আপনার দোরগোড়ায়</div>
  </section>
  <section className="rm-promos">
   <button className="rm-promo"><img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=500&q=85"/><span><b>আজ কী রান্না করবেন?</b><small>রেসিপি বেছে নিন, প্রয়োজনীয় পণ্য পান</small></span><em>›</em></button>
   <button className="rm-promo"><img src="https://images.unsplash.com/photo- family-shopping?auto=format&fit=crop&w=500&q=85" onError={e=>e.currentTarget.src="https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=500&q=85"}/><span><b>পরিবারের মাসের বাজার</b><small>পরিবারের জন্য সম্পূর্ণ বাজার</small></span><em>›</em></button>
   <button className="rm-promo"><img src="https://images.unsplash.com/photo-1585238342024-78d387f4a707?auto=format&fit=crop&w=500&q=85"/><span><b>স্মার্ট বাজার</b><small>বাজেট বলুন, আমরা সাজিয়ে দিচ্ছি</small></span><em>›</em></button>
  </section>
  <section className="rm-popular"><div className="rm-section-title"><h2>🔥 জনপ্রিয় ক্যাটাগরি</h2><button onClick={()=>setActive("ক্যাটাগরি")}>সব দেখুন →</button></div><div className="rm-popular-row">{popular.map(([name,image])=><button key={name} onClick={()=>setSelected(name)} className={selected===name?"is-active":""}><img src={image} alt={name}/><b>{name}</b></button>)}</div></section>
  <nav className="rm-bottom">{[["⌂","হোম"],["▦","ক্যাটাগরি"],["🛒","কার্ট"],["▤","আমার অর্ডার"],["♙","প্রোফাইল"]].map(([icon,label])=><button key={label} className={active===label?"active":""} onClick={()=>{setActive(label);if(label==="কার্ট")setCart(n=>n);}}><span>{icon}</span>{label}{label==="কার্ট"&&<i>{cart}</i>}</button>)}</nav>
  <div className="rm-help">☏<small>সহায়তা</small></div>
 </div>;
}
