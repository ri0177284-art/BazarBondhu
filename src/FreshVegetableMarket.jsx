import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import "./FreshVegetableMarket.css";

const WEEKDAYS = [
  { value: 1, label: "সোমবার" },
  { value: 2, label: "মঙ্গলবার" },
  { value: 3, label: "বুধবার" },
  { value: 4, label: "বৃহস্পতিবার" },
  { value: 5, label: "শুক্রবার" },
  { value: 6, label: "শনিবার" },
  { value: 7, label: "রবিবার" },
];

const money = (value) => "৳" + new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 }).format(Number(value) || 0);
const localDateKey = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
const dateLabel = (value) => new Date(value + "T12:00:00").toLocaleDateString("bn-BD", { day: "numeric", month: "long", weekday: "long" });
const dayStep = (product) => ["kg", "কেজি"].includes(String(product.unit || "").toLowerCase()) ? 0.5 : 1;
const PRODUCTS_PER_PAGE = 10;

function nextMarketDates(weekdays, count = 21) {
  const dates = [];
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  for (let offset = 1; offset <= count; offset += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    const weekday = date.getDay() === 0 ? 7 : date.getDay();
    if (weekdays.includes(weekday)) dates.push(localDateKey(date));
  }
  return dates;
}

export default function FreshVegetableMarket({ user, onPrepareOrder, additionalProducts = [] }) {
  const [catalog, setCatalog] = useState([]);
  const [productPage, setProductPage] = useState(1);
  const [selectedDays, setSelectedDays] = useState([]);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [quantities, setQuantities] = useState({});
  const [extraQuantities, setExtraQuantities] = useState({});
  const [showAdditionalProducts, setShowAdditionalProducts] = useState(false);
  const [additionalCategory, setAdditionalCategory] = useState("সব");
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [planId, setPlanId] = useState(null);
  const today = localDateKey(new Date());

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [catalogResult, planResult] = await Promise.all([
      supabase.from("fresh_market_catalog").select("id,sort_order,product:products(id,name,price,unit,stock,image_url,is_active)").eq("is_active", true).order("sort_order"),
      supabase.from("fresh_market_plans").select("*").eq("user_id", user.id).maybeSingle(),
    ]);
    if (catalogResult.error) setMessage("সবজির তালিকা লোড হয়নি: " + catalogResult.error.message);
    setCatalog((catalogResult.data || []).filter((row) => row.product && row.product.is_active !== false).map((row) => row.product));
    if (planResult.error) {
      setMessage("আপনার বাজারের পরিকল্পনা লোড হয়নি: " + planResult.error.message);
      setLoading(false);
      return;
    }
    const plan = planResult.data;
    if (plan) {
      setPlanId(plan.id);
      setSelectedDays(plan.weekdays || []);
      const activeSchedule = plan.is_active === true && (plan.weekdays || []).length > 0;
      setScheduleEnabled(activeSchedule);
      const { data: savedItems, error: itemsError } = await supabase.from("fresh_market_plan_items").select("product_id,quantity").eq("plan_id", plan.id);
      if (itemsError) setMessage("আগের পণ্যের তালিকা লোড হয়নি: " + itemsError.message);
      setQuantities(Object.fromEntries((savedItems || []).map((item) => [item.product_id, Number(item.quantity)])));
      const upcoming = activeSchedule ? nextMarketDates(plan.weekdays || []) : [];
      if (upcoming.length) {
        const rows = upcoming.map((marketDate) => {
          const date = new Date(marketDate + "T12:00:00");
          date.setDate(date.getDate() - 1);
          return { plan_id: plan.id, market_date: marketDate, remind_on: localDateKey(date) };
        });
        const { error: reminderError } = await supabase.from("fresh_market_reminders").upsert(rows, { onConflict: "plan_id,market_date", ignoreDuplicates: true });
        if (reminderError) setMessage("রিমাইন্ডার তৈরি হয়নি: " + reminderError.message);
      }
      if (activeSchedule) {
        const { data: reminderRows, error: reminderLoadError } = await supabase.from("fresh_market_reminders").select("id,market_date,remind_on,status,order_id").eq("plan_id", plan.id).eq("status", "pending").gte("market_date", today).order("market_date").limit(14);
        if (reminderLoadError) setMessage("রিমাইন্ডার লোড হয়নি: " + reminderLoadError.message);
        setReminders(reminderRows || []);
      } else {
        setReminders([]);
      }
    } else {
      setPlanId(null);
      setSelectedDays([]);
      setScheduleEnabled(false);
      setQuantities({});
      setReminders([]);
    }
    setLoading(false);
  }, [user?.id, today]);

  useEffect(() => { void loadData(); }, [loadData]);

  useEffect(() => {
    setProductPage((current) => Math.min(current, Math.max(1, Math.ceil(catalog.length / PRODUCTS_PER_PAGE))));
  }, [catalog.length]);

  const selectedProducts = useMemo(() => catalog.filter((product) => Number(quantities[product.id]) > 0), [catalog, quantities]);
  const totalProductPages = Math.max(1, Math.ceil(catalog.length / PRODUCTS_PER_PAGE));
  const visibleCatalog = catalog.slice((productPage - 1) * PRODUCTS_PER_PAGE, productPage * PRODUCTS_PER_PAGE);
  const vegetableSubtotal = selectedProducts.reduce((sum, product) => sum + (Number(product.price) || 0) * Number(quantities[product.id] || 0), 0);
  const selectedExtras = additionalProducts.filter((product) => Number(extraQuantities[product.id]) > 0);
  const estimatedTotal = vegetableSubtotal + selectedExtras.reduce((sum, product) => sum + (Number(product.price) || 0) * Number(extraQuantities[product.id] || 0), 0);
  const extraCategories = ["সব", ...Array.from(new Set(additionalProducts.map((product) => product.marketCategoryLabel).filter(Boolean)))];
  const visibleExtraProducts = additionalCategory === "সব" ? additionalProducts : additionalProducts.filter((product) => product.marketCategoryLabel === additionalCategory);
  const dueReminders = reminders.filter((reminder) => reminder.status === "pending" && reminder.remind_on <= today);

  function toggleDay(day) {
    setSelectedDays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort((a, b) => a - b));
  }

  function changeQuantity(product, direction) {
    const step = dayStep(product);
    setQuantities((current) => {
      const next = Math.max(0, Math.round(((Number(current[product.id]) || 0) + direction * step) * 100) / 100);
      const updated = { ...current };
      if (next <= 0) delete updated[product.id];
      else updated[product.id] = next;
      return updated;
    });
  }

  async function savePlan() {
    if (!user?.id) { setMessage("বাজার সাজাতে আগে লগইন করুন।"); return; }
    if (!selectedDays.length) { setMessage("সপ্তাহে অন্তত একটি বাজারের দিন নির্বাচন করুন।"); return; }
    if (!selectedProducts.length) { setMessage("অন্তত একটি সবজি নির্বাচন করুন।"); return; }
    setSaving(true);
    setMessage("");
    const { data: plan, error: planError } = await supabase.from("fresh_market_plans").upsert({
      ...(planId ? { id: planId } : {}),
      user_id: user.id,
      weekdays: selectedDays,
      is_active: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" }).select("*").single();
    if (planError) {
      setMessage("বাজারের পরিকল্পনা সেভ হয়নি: " + planError.message);
      setSaving(false);
      return;
    }
    await supabase.from("fresh_market_reminders").update({ status: "skipped" }).eq("plan_id", plan.id).eq("status", "pending").gte("market_date", today);
    const { error: clearError } = await supabase.from("fresh_market_plan_items").delete().eq("plan_id", plan.id);
    if (clearError) {
      setMessage("আগের তালিকা আপডেট করা যায়নি: " + clearError.message);
      setSaving(false);
      return;
    }
    const rows = selectedProducts.map((product) => ({ plan_id: plan.id, product_id: product.id, quantity: Number(quantities[product.id]) }));
    const { error: insertError } = await supabase.from("fresh_market_plan_items").insert(rows);
    if (insertError) {
      setMessage("পণ্যের তালিকা সেভ হয়নি: " + insertError.message);
      setSaving(false);
      return;
    }
    setPlanId(plan.id);
    setMessage("আপনার সাপ্তাহিক সবজির বাজার সেভ হয়েছে। বাজারের আগের দিন অ্যাপে রিমাইন্ডার দেখাবে।");
    setSaving(false);
    await loadData();
  }

  async function disableSchedule() {
    setScheduleEnabled(false);
    setMessage("");
    if (!planId) {
      setReminders([]);
      return;
    }
    const { error } = await supabase.from("fresh_market_plans").update({ is_active: false, updated_at: new Date().toISOString() }).eq("id", planId);
    if (error) {
      setScheduleEnabled(true);
      setMessage("নিয়মিত বাজার বন্ধ করা যায়নি: " + error.message);
      return;
    }
    const { error: reminderError } = await supabase.from("fresh_market_reminders").update({ status: "skipped" }).eq("plan_id", planId).eq("status", "pending").gte("market_date", today);
    if (reminderError) setMessage("শিডিউল বন্ধ হয়েছে, তবে কিছু রিমাইন্ডার আপডেট হয়নি: " + reminderError.message);
    setReminders([]);
    setMessage("নিয়মিত বাজারের শিডিউল বন্ধ করা হয়েছে। চাইলে শুধু আজকের বাজার করতে পারবেন।");
  }

  function changeExtraQuantity(product, direction) {
    const unit = String(product.unit || "").toLowerCase();
    const step = unit === "kg" || unit === "কেজি" ? 0.5 : 1;
    setExtraQuantities((current) => {
      const next = Math.max(0, Math.round(((Number(current[product.id]) || 0) + direction * step) * 100) / 100);
      const updated = { ...current };
      if (next <= 0) delete updated[product.id];
      else updated[product.id] = next;
      return updated;
    });
  }

  async function placeTodayMarket() {
    if (!user?.id) { setMessage("বাজার করতে আগে লগইন করুন।"); return; }
    if (!selectedProducts.length) { setMessage("অন্তত একটি সবজি নির্বাচন করুন।"); return; }
    if (vegetableSubtotal < 500) { setMessage("সবজির বাজার কমপক্ষে ৳৫০০ হতে হবে। আরও " + money(500 - vegetableSubtotal) + " টাকার সবজি যোগ করুন।"); return; }
    const allSelected = [...selectedProducts.map((product) => ({ ...product, quantity: Number(quantities[product.id]), _freshMarketVegetable: true })), ...selectedExtras.map((product) => ({ ...product, quantity: Number(extraQuantities[product.id]), _freshMarketVegetable: false }))];
    const ids = allSelected.map((product) => product.id);
    const { data: latestProducts, error } = await supabase.from("products").select("id,name,price,unit,stock,image_url,is_active").in("id", ids);
    if (error) { setMessage("আজকের বাজারদর আনা যায়নি: " + error.message); return; }
    const latestById = new Map((latestProducts || []).map((product) => [product.id, product]));
    const items = allSelected.map((savedProduct) => {
      const product = latestById.get(savedProduct.id);
      return product ? { ...product, quantity: savedProduct.quantity, _freshMarketVegetable: savedProduct._freshMarketVegetable } : null;
    }).filter(Boolean);
    const unavailable = items.find((item) => item.is_active === false || Number(item.stock) < Number(item.quantity));
    if (unavailable) { setMessage(unavailable.name + " পর্যাপ্ত স্টকে নেই। পরিমাণ পরিবর্তন করুন।"); return; }
    const currentVegetableSubtotal = items.filter((item) => item._freshMarketVegetable).reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
    if (currentVegetableSubtotal < 500) { setMessage("বর্তমান দামে সবজির মূল্য কমপক্ষে ৳৫০০ হতে হবে। আরও " + money(500 - currentVegetableSubtotal) + " টাকার সবজি যোগ করুন।"); return; }
    onPrepareOrder?.(items, null, true);
  }

  async function confirmMarket(reminder) {
    const allSelected = [...selectedProducts.map((product) => ({ ...product, quantity: Number(quantities[product.id]), _freshMarketVegetable: true })), ...selectedExtras.map((product) => ({ ...product, quantity: Number(extraQuantities[product.id]), _freshMarketVegetable: false }))];
    if (!allSelected.length) { setMessage("আপনার বাজারের তালিকায় কোনো পণ্য নেই।"); return; }
    const ids = allSelected.map((product) => product.id);
    const { data: latestProducts, error } = await supabase.from("products").select("id,name,price,unit,stock,image_url,is_active").in("id", ids);
    if (error) { setMessage("আজকের বাজারদর আনা যায়নি: " + error.message); return; }
    const latestById = new Map((latestProducts || []).map((product) => [product.id, product]));
    const items = allSelected.map((savedProduct) => {
      const product = latestById.get(savedProduct.id);
      return product ? { ...product, quantity: savedProduct.quantity, _freshMarketVegetable: savedProduct._freshMarketVegetable } : null;
    }).filter(Boolean);
    const unavailable = items.find((item) => item.is_active === false || Number(item.stock) < Number(item.quantity));
    if (unavailable) {
      setMessage(unavailable.name + " পর্যাপ্ত স্টকে নেই। আপনার বাজারের তালিকা আপডেট করুন।");
      return;
    }
    const currentVegetableSubtotal = items.filter((item) => item._freshMarketVegetable).reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
    if (currentVegetableSubtotal < 500) { setMessage("বর্তমান দামে সবজির মূল্য কমপক্ষে ৳৫০০ হতে হবে। আরও " + money(500 - currentVegetableSubtotal) + " টাকার সবজি যোগ করে তালিকা আপডেট করুন।"); return; }
    onPrepareOrder?.(items, reminder.id, true);
  }

  async function skipReminder(reminder) {
    const { error } = await supabase.from("fresh_market_reminders").update({ status: "skipped" }).eq("id", reminder.id);
    if (error) { setMessage("এই দিনের রিমাইন্ডার বন্ধ করা যায়নি: " + error.message); return; }
    setReminders((current) => current.map((item) => item.id === reminder.id ? { ...item, status: "skipped" } : item));
  }

  return (
    <section className="bb-fresh-market" aria-labelledby="bb-fresh-market-title">
      <header className="bb-fresh-market-hero">
        <span>🥬 BAZARBONDHU FRESH</span>
        <h2 id="bb-fresh-market-title">আপনার টাটকা সবজির বাজার সাজিয়ে নিন</h2>
        <p>২০টি পণ্যের তালিকা থেকে নিজের পছন্দমতো সবজি বেছে নিন। আজকের বাজার করুন অথবা চাইলে নিয়মিত বাজারের দিন ঠিক করে রাখুন।</p>
      </header>

      {dueReminders.length > 0 && (
        <section className="bb-fresh-reminders" aria-label="বাজারের রিমাইন্ডার">
          <div className="bb-fresh-reminders-heading"><strong>🔔 আপনার বাজারের রিমাইন্ডার</strong><span>{dueReminders.length}টি অপেক্ষমাণ</span></div>
          {dueReminders.map((reminder) => (
            <article className="bb-fresh-reminder" key={reminder.id}>
              <div><strong>{reminder.market_date === today ? "আজকের বাজার" : "আগামী বাজার"}</strong><span>{dateLabel(reminder.market_date)}</span></div>
              <button type="button" onClick={() => void confirmMarket(reminder)}>আজকের দাম দেখে বাজার নিশ্চিত করুন →</button>
              <button type="button" className="bb-fresh-skip" onClick={() => void skipReminder(reminder)}>এবার বাদ দিন</button>
            </article>
          ))}
        </section>
      )}

      {loading ? <p className="bb-fresh-message">সবজির তালিকা আনা হচ্ছে…</p> : (
        <>
          <div className="bb-fresh-section-heading"><div><h3>১. আপনার পছন্দের সবজি বেছে নিন</h3><p>প্রতি পেজে ১০টি করে সবজি দেখাবে।</p></div><span>{selectedProducts.length}টি নির্বাচিত</span></div>
          {catalog.length ? (
            <>
            <div className="bb-fresh-products">
              {visibleCatalog.map((product) => {
                const quantity = Number(quantities[product.id]) || 0;
                return (
                  <article className={quantity > 0 ? "bb-fresh-product is-selected" : "bb-fresh-product"} key={product.id}>
                    <div className="bb-fresh-product-main">
                      {product.image_url ? <img src={product.image_url} alt="" /> : <span className="bb-fresh-product-placeholder">🥬</span>}
                      <div><strong>{product.name}</strong><span>{money(product.price)} / {product.unit || "কেজি"}</span></div>
                    </div>
                    <div className="bb-fresh-quantity">
                      <button type="button" aria-label={product.name + " কমান"} disabled={quantity <= 0} onClick={() => changeQuantity(product, -1)}>−</button>
                      <span>{quantity > 0 ? new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 }).format(quantity) : "যোগ করুন"}</span>
                      <button type="button" aria-label={product.name + " বাড়ান"} onClick={() => changeQuantity(product, 1)}>+</button>
                    </div>
                  </article>
                );
              })}
            </div>
            {catalog.length > PRODUCTS_PER_PAGE && (
              <nav className="bb-fresh-pagination" aria-label="সবজির পৃষ্ঠা পরিবর্তন">
                <button type="button" onClick={() => setProductPage((page) => Math.max(1, page - 1))} disabled={productPage === 1}>← আগের পৃষ্ঠা</button>
                <span>{productPage.toLocaleString("bn-BD")} / {totalProductPages.toLocaleString("bn-BD")} পৃষ্ঠা</span>
                <button type="button" onClick={() => setProductPage((page) => Math.min(totalProductPages, page + 1))} disabled={productPage === totalProductPages}>পরের পৃষ্ঠা →</button>
              </nav>
            )}
            </>
          ) : <p className="bb-fresh-empty">অ্যাডমিন এখনো সবজির তালিকা তৈরি করেননি।</p>}

          <section className="bb-fresh-extras" aria-labelledby="bb-fresh-extras-title">
            <button type="button" className="bb-fresh-extras-toggle" aria-expanded={showAdditionalProducts} onClick={() => setShowAdditionalProducts((value) => !value)}>
              <span className="bb-fresh-extras-icon" aria-hidden="true">＋</span>
              <span className="bb-fresh-extras-copy"><strong id="bb-fresh-extras-title">সাথে আরও পণ্য যোগ করুন</strong><small>ডিম, দুধ, মাছ, মাংস ও অন্যান্য প্রয়োজনীয় পণ্য</small></span>
              <span className="bb-fresh-extras-count">{selectedExtras.length ? `${selectedExtras.length.toLocaleString("bn-BD")}টি যোগ করা` : "পণ্য বাছুন"} <b>{showAdditionalProducts ? "−" : "+"}</b></span>
            </button>
            {showAdditionalProducts && (
              <div className="bb-fresh-extras-panel">
                {extraCategories.length > 1 && <div className="bb-fresh-extra-categories" aria-label="পণ্যের ক্যাটাগরি">
                  {extraCategories.map((category) => <button type="button" key={category} className={additionalCategory === category ? "is-active" : ""} onClick={() => setAdditionalCategory(category)}>{category}</button>)}
                </div>}
                <div className="bb-fresh-extra-products">
                  {visibleExtraProducts.map((product) => {
                    const quantity = Number(extraQuantities[product.id]) || 0;
                    return <article className={quantity > 0 ? "bb-fresh-extra-product is-selected" : "bb-fresh-extra-product"} key={product.id}>
                      {product.image_url ? <img src={product.image_url} alt="" /> : <span className="bb-fresh-extra-placeholder">🛒</span>}
                      <div className="bb-fresh-extra-info"><strong>{product.name}</strong><span>{money(product.price)} / {product.unit || "টি"}</span></div>
                      <div className="bb-fresh-quantity">
                        <button type="button" aria-label={product.name + " কমান"} disabled={quantity <= 0} onClick={() => changeExtraQuantity(product, -1)}>−</button>
                        <span>{quantity > 0 ? new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 }).format(quantity) : "যোগ করুন"}</span>
                        <button type="button" aria-label={product.name + " বাড়ান"} disabled={quantity >= Number(product.stock || 0)} onClick={() => changeExtraQuantity(product, 1)}>+</button>
                      </div>
                    </article>;
                  })}
                  {!visibleExtraProducts.length && <p className="bb-fresh-empty">এই ক্যাটাগরিতে এখন কোনো পণ্য পাওয়া যাচ্ছে না।</p>}
                </div>
              </div>
            )}
          </section>

          <div className="bb-fresh-mode">
            <div><strong>বাজার করার পদ্ধতি</strong><small>শুধু আজকের বাজার করুন, অথবা নিয়মিত বাজারের শিডিউল চালু করুন।</small></div>
            <button type="button" aria-pressed={scheduleEnabled} className={scheduleEnabled ? "is-enabled" : ""} onClick={() => scheduleEnabled ? void disableSchedule() : setScheduleEnabled(true)}>
              {scheduleEnabled ? "নিয়মিত বাজার চালু আছে" : "নিয়মিত বাজারের শিডিউল চালু করুন"}
            </button>
          </div>

          {scheduleEnabled && (
            <>
              <div className="bb-fresh-section-heading"><div><h3>২. সপ্তাহে কোন দিন বাজার করবেন?</h3><p>এটি ঐচ্ছিক। এক বা একাধিক দিন বেছে নিন।</p></div></div>
              <div className="bb-fresh-days">
                {WEEKDAYS.map((day) => <button type="button" key={day.value} aria-pressed={selectedDays.includes(day.value)} className={selectedDays.includes(day.value) ? "is-selected" : ""} onClick={() => toggleDay(day.value)}>{day.label}</button>)}
              </div>
            </>
          )}

          <div className="bb-fresh-total">
            <span>আপনার মোট বাজার</span>
            <strong>{money(estimatedTotal)}</strong>
          </div>

          {scheduleEnabled ? (
            <button type="button" className="bb-fresh-save" onClick={() => void savePlan()} disabled={saving || !catalog.length}>{saving ? "সেভ হচ্ছে…" : planId ? "নিয়মিত বাজারের তালিকা সেভ করুন" : "নিয়মিত বাজারের শিডিউল সেভ করুন"}</button>
          ) : (
            <button type="button" className="bb-fresh-save bb-fresh-today-order" onClick={() => void placeTodayMarket()} disabled={!catalog.length || !selectedProducts.length || vegetableSubtotal < 500}>
              আজকের বাজার অর্ডার করুন → {vegetableSubtotal >= 500 ? "" : "(সবজিতে কমপক্ষে ৳৫০০)"}
            </button>
          )}
          {scheduleEnabled && planId && (
            <div className="bb-fresh-schedule">
              <strong>আপনার নিয়মিত বাজারের দিন</strong>
              <p>{selectedDays.map((day) => WEEKDAYS.find((item) => item.value === day)?.label).filter(Boolean).join(" · ") || "দিন নির্বাচন করা হয়নি"}</p>
              <small>বাজারের আগের দিন অ্যাপে রিমাইন্ডার দেখাবে। অর্ডার করার সময় সেদিনের বর্তমান দাম ব্যবহার হবে।</small>
            </div>
          )}
        </>
      )}
      {message && <p className="bb-fresh-message" role="status">{message}</p>}
    </section>
  );
}

export function FreshVegetableAdmin() {
  const [items, setItems] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newMarketPrice, setNewMarketPrice] = useState("");
  const [newUnit, setNewUnit] = useState("কেজি");
  const [newStock, setNewStock] = useState("");
  const [editing, setEditing] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [catalogResult, productsResult] = await Promise.all([
      supabase.from("fresh_market_catalog").select("id,sort_order,product:products(id,name,price,market_price,unit,stock,image_url,is_active)").order("sort_order"),
      supabase.from("products").select("id,name,price,market_price,unit,stock,image_url,is_active").order("name"),
    ]);
    if (catalogResult.error) setMessage("তালিকা লোড হয়নি: " + catalogResult.error.message);
    setItems(catalogResult.data || []);
    if (productsResult.error) setMessage("পণ্য লোড হয়নি: " + productsResult.error.message);
    setAvailableProducts(productsResult.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const linkedIds = useMemo(() => new Set(items.map((item) => item.product?.id).filter(Boolean)), [items]);
  const selectableProducts = availableProducts.filter((product) => !linkedIds.has(product.id));

  async function addExistingProduct() {
    if (!selectedProductId) { setMessage("একটি পণ্য নির্বাচন করুন।"); return; }
    if (items.length >= 20) { setMessage("সর্বোচ্চ ২০টি পণ্য রাখা যাবে।"); return; }
    setSaving(true);
    const { error } = await supabase.from("fresh_market_catalog").insert({ product_id: selectedProductId, sort_order: items.length });
    setSaving(false);
    if (error) { setMessage("পণ্য যোগ হয়নি: " + error.message); return; }
    setSelectedProductId("");
    setMessage("পণ্যটি বাজারের তালিকায় যোগ হয়েছে।");
    await load();
  }

  async function addNewProduct(event) {
    event.preventDefault();
    if (items.length >= 20) { setMessage("সর্বোচ্চ ২০টি পণ্য রাখা যাবে।"); return; }
    const price = Number(newPrice), marketPrice = Number(newMarketPrice || newPrice), stock = Number(newStock);
    if (!newName.trim() || !Number.isFinite(price) || price < 0 || !Number.isFinite(marketPrice) || marketPrice < 0 || !Number.isFinite(stock) || stock < 0) {
      setMessage("পণ্যের নাম, দাম ও স্টক সঠিকভাবে দিন।"); return;
    }
    setSaving(true);
    const { data: product, error: productError } = await supabase.from("products").insert({
      name: newName.trim(), price, market_price: marketPrice, unit: newUnit, stock, is_active: true,
    }).select("id").single();
    if (productError) { setMessage("নতুন পণ্য তৈরি হয়নি: " + productError.message); setSaving(false); return; }
    const { error: catalogError } = await supabase.from("fresh_market_catalog").insert({ product_id: product.id, sort_order: items.length });
    setSaving(false);
    if (catalogError) { setMessage("পণ্য তৈরি হয়েছে, কিন্তু সবজির তালিকায় যোগ হয়নি: " + catalogError.message); return; }
    setNewName(""); setNewPrice(""); setNewMarketPrice(""); setNewStock("");
    setMessage("নতুন সবজি যোগ হয়েছে।");
    await load();
  }

  async function saveProduct(productId) {
    const draft = editing[productId];
    if (!draft) return;
    const price = Number(draft.price), marketPrice = Number(draft.market_price), stock = Number(draft.stock);
    if (!draft.name.trim() || ![price, marketPrice, stock].every(Number.isFinite) || price < 0 || marketPrice < 0 || stock < 0) {
      setMessage("নাম, দাম ও স্টক সঠিকভাবে দিন।"); return;
    }
    setSaving(true);
    const { error } = await supabase.from("products").update({
      name: draft.name.trim(), price, market_price: marketPrice, unit: draft.unit, stock,
    }).eq("id", productId);
    setSaving(false);
    if (error) { setMessage("পরিবর্তন সেভ হয়নি: " + error.message); return; }
    setEditing((current) => { const next = { ...current }; delete next[productId]; return next; });
    setMessage("পণ্যের তথ্য আপডেট হয়েছে।");
    await load();
  }

  async function removeProduct(item) {
    if (!window.confirm((item.product?.name || "এই পণ্য") + " টাটকা সবজির তালিকা থেকে সরাবেন?")) return;
    const { error } = await supabase.from("fresh_market_catalog").delete().eq("id", item.id);
    if (error) { setMessage("পণ্য সরানো যায়নি: " + error.message); return; }
    setMessage("পণ্যটি তালিকা থেকে সরানো হয়েছে। মূল পণ্য ও আগের অর্ডার অক্ষত আছে।");
    await load();
  }

  return (
    <section className="admin-content">
      <div className="page-intro"><div><h2>টাটকা সবজির বাজার</h2><p>কাস্টমারদের জন্য সর্বোচ্চ ২০টি সবজি ও প্রতিদিনের দাম নিয়ন্ত্রণ করুন।</p></div><span className="page-total">{items.length}/২০টি পণ্য</span></div>
      <div className="bb-fresh-admin-layout">
        <form className="panel bb-fresh-admin-form" onSubmit={addNewProduct}>
          <div className="panel-heading"><div><h2>নতুন সবজি যোগ করুন</h2><p>নাম, দাম, একক ও স্টক লিখুন।</p></div></div>
          <label className="bb-field">পণ্যের নাম<input required value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="যেমন: টমেটো" /></label>
          <div className="form-two-col">
            <label className="bb-field">বিক্রয় মূল্য (৳)<input required type="number" min="0" step="0.01" value={newPrice} onChange={(event) => setNewPrice(event.target.value)} /></label>
            <label className="bb-field">বাজারদর (৳)<input type="number" min="0" step="0.01" value={newMarketPrice} onChange={(event) => setNewMarketPrice(event.target.value)} /></label>
          </div>
          <div className="form-two-col">
            <label className="bb-field">একক<select value={newUnit} onChange={(event) => setNewUnit(event.target.value)}><option value="কেজি">কেজি</option><option value="টি">টি</option><option value="আঁটি">আঁটি</option></select></label>
            <label className="bb-field">স্টক<input required type="number" min="0" step="0.1" value={newStock} onChange={(event) => setNewStock(event.target.value)} /></label>
          </div>
          <button className="bb-button bb-button-primary" type="submit" disabled={saving || items.length >= 20}>{saving ? "সেভ হচ্ছে…" : "নতুন সবজি যোগ করুন"}</button>
        </form>
        <div className="panel bb-fresh-admin-existing">
          <div className="panel-heading"><div><h2>আগের পণ্য থেকে যোগ</h2><p>পণ্যের তালিকায় আগে থেকে থাকা সবজি বেছে নিন।</p></div></div>
          <select className="bb-field" value={selectedProductId} onChange={(event) => setSelectedProductId(event.target.value)}>
            <option value="">পণ্য নির্বাচন করুন</option>
            {selectableProducts.map((product) => <option key={product.id} value={product.id}>{product.name} · {money(product.price)}</option>)}
          </select>
          <button className="bb-button bb-button-secondary" type="button" onClick={() => void addExistingProduct()} disabled={saving || !selectedProductId || items.length >= 20}>নির্বাচিত পণ্য যোগ করুন</button>
        </div>
      </div>
      <section className="panel bb-fresh-admin-list">
        <div className="panel-heading"><div><h2>বর্তমান ২০টি পণ্যের তালিকা</h2><p>নাম, বিক্রয় মূল্য, বাজারদর ও স্টক এডিট করতে পারবেন।</p></div><button className="bb-button bb-button-secondary" type="button" onClick={() => void load()}>↻ রিফ্রেশ</button></div>
        {loading ? <p>তালিকা লোড হচ্ছে…</p> : items.length === 0 ? <p className="bb-fresh-empty">এখনো কোনো সবজি যোগ করা হয়নি।</p> : items.map((item) => {
          const product = item.product;
          if (!product) return null;
          const draft = editing[product.id] || product;
          return (
            <article className="bb-fresh-admin-row" key={item.id}>
              <div className="bb-fresh-admin-fields">
                <label className="bb-field">পণ্যের নাম<input value={draft.name || ""} onChange={(event) => setEditing((current) => ({ ...current, [product.id]: { ...draft, name: event.target.value } }))} /></label>
                <label className="bb-field">বিক্রয় মূল্য<input type="number" min="0" step="0.01" value={draft.price ?? ""} onChange={(event) => setEditing((current) => ({ ...current, [product.id]: { ...draft, price: event.target.value } }))} /></label>
                <label className="bb-field">বাজারদর<input type="number" min="0" step="0.01" value={draft.market_price ?? ""} onChange={(event) => setEditing((current) => ({ ...current, [product.id]: { ...draft, market_price: event.target.value } }))} /></label>
                <label className="bb-field">একক<select value={draft.unit || "কেজি"} onChange={(event) => setEditing((current) => ({ ...current, [product.id]: { ...draft, unit: event.target.value } }))}><option value="কেজি">কেজি</option><option value="টি">টি</option><option value="আঁটি">আঁটি</option></select></label>
                <label className="bb-field">স্টক<input type="number" min="0" step="0.1" value={draft.stock ?? ""} onChange={(event) => setEditing((current) => ({ ...current, [product.id]: { ...draft, stock: event.target.value } }))} /></label>
              </div>
              <div className="bb-fresh-admin-actions">
                <button type="button" className="bb-button bb-button-primary" disabled={saving} onClick={() => void saveProduct(product.id)}>পরিবর্তন সেভ</button>
                <button type="button" className="small-action is-danger" onClick={() => void removeProduct(item)}>তালিকা থেকে মুছুন</button>
              </div>
            </article>
          );
        })}
      </section>
      {message && <p className="bb-fresh-message" role="status">{message}</p>}
    </section>
  );
}
