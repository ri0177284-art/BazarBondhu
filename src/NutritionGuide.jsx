import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import "./NutritionGuide.css";

const VEGETABLES = [
  { name: "পালংশাক", kcal: 23, group: "শাক", note: "ফোলেট, ভিটামিন A ও K", emoji: "🥬" },
  { name: "লালশাক", kcal: 23, group: "শাক", note: "আয়রন ও ফোলেট", emoji: "🥬" },
  { name: "পুঁইশাক", kcal: 19, group: "শাক", note: "ভিটামিন A ও C", emoji: "🥬" },
  { name: "টমেটো", kcal: 18, group: "রঙিন সবজি", note: "ভিটামিন C", emoji: "🍅" },
  { name: "গাজর", kcal: 41, group: "রঙিন সবজি", note: "বিটা-ক্যারোটিন", emoji: "🥕" },
  { name: "মিষ্টি কুমড়া", kcal: 26, group: "রঙিন সবজি", note: "বিটা-ক্যারোটিন", emoji: "🎃" },
  { name: "বাঁধাকপি", kcal: 25, group: "অন্যান্য সবজি", note: "ভিটামিন C ও K", emoji: "🥬" },
  { name: "ফুলকপি", kcal: 25, group: "অন্যান্য সবজি", note: "ভিটামিন C ও ফাইবার", emoji: "🥦" },
  { name: "বেগুন", kcal: 25, group: "অন্যান্য সবজি", note: "ফাইবার", emoji: "🍆" },
  { name: "শসা", kcal: 12, group: "অন্যান্য সবজি", note: "পানি ও অল্প ফাইবার", emoji: "🥒" },
  { name: "বরবটি", kcal: 47, group: "অন্যান্য সবজি", note: "ফাইবার ও উদ্ভিজ্জ প্রোটিন", emoji: "🫛" },
  { name: "ঢেঁড়স", kcal: 33, group: "অন্যান্য সবজি", note: "ফাইবার ও ফোলেট", emoji: "🌿" },
  { name: "ব্রকলি", kcal: 34, group: "অন্যান্য সবজি", note: "ভিটামিন C ও K", emoji: "🥦" },
  { name: "আলু", kcal: 77, group: "অন্যান্য সবজি", note: "কার্বোহাইড্রেট ও পটাশিয়াম", emoji: "🥔" },
  { name: "পেঁয়াজ", kcal: 40, group: "অন্যান্য সবজি", note: "ফাইবার ও উদ্ভিজ্জ উপাদান", emoji: "🧅" },
];

const ACTIVITY = [
  { value: "sedentary", label: "কম — বেশিরভাগ সময় বসে থাকা" },
  { value: "low", label: "মাঝারি — হাঁটা/হালকা কাজ" },
  { value: "active", label: "বেশি — নিয়মিত ব্যায়াম/শারীরিক কাজ" },
];

function estimateCalories(member) {
  const age = Number(member.age);
  const weight = Number(member.weight);
  const heightCm = Number(member.height);
  if (!Number.isFinite(age) || age < 3 || !weight || !heightCm) return null;
  const h = heightCm / 100;
  const male = member.sex === "male";
  if (age >= 19) {
    const pa = member.activity === "active" ? (male ? 1.25 : 1.27) : member.activity === "low" ? (male ? 1.11 : 1.12) : 1;
    return Math.round(male
      ? 662 - 9.53 * age + pa * (15.91 * weight + 539.6 * h)
      : 354 - 6.91 * age + pa * (9.36 * weight + 726 * h));
  }
  const pa = member.activity === "active" ? (male ? 1.26 : 1.31) : member.activity === "low" ? (male ? 1.13 : 1.16) : 1;
  if (age < 9) return Math.round(male
    ? 88.5 - 61.9 * age + pa * (26.7 * weight + 903 * h) + 20
    : 135.3 - 30.8 * age + pa * (10 * weight + 934 * h) + 20);
  return Math.round(male
    ? 88.5 - 61.9 * age + pa * (26.7 * weight + 903 * h) + 25
    : 135.3 - 30.8 * age + pa * (10 * weight + 934 * h) + 25);
}

function vegetableGoal(member) {
  const age = Number(member.age);
  if (age < 3) return null;
  if (age < 5) return 150;
  if (age < 9) return 200;
  if (age < 14) return 250;
  return 300;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("bn-BD", { maximumFractionDigits: 1 });
}

function localDateValue() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

export default function NutritionGuide({ user }) {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: "", age: "", sex: "female", weight: "", height: "", activity: "sedentary" });
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [logs, setLogs] = useState([]);
  const [selectedDate, setSelectedDate] = useState(localDateValue);
  const [vegetableName, setVegetableName] = useState(VEGETABLES[0].name);
  const [grams, setGrams] = useState("100");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);

  const selectedMember = members.find((member) => member.id === selectedMemberId) || members[0] || null;
  const goal = selectedMember ? vegetableGoal(selectedMember) : null;
  const totalGrams = useMemo(() => logs.reduce((sum, log) => sum + Number(log.grams || 0), 0), [logs]);
  const vegetableCalories = useMemo(() => logs.reduce((sum, log) => sum + (Number(log.grams || 0) * Number(log.kcal_per_100g || 0) / 100), 0), [logs]);
  const progress = goal ? Math.min(100, Math.round(totalGrams / goal * 100)) : 0;
  const remaining = goal ? Math.max(0, goal - totalGrams) : 0;
  const eatenGroups = new Set(logs.map((log) => VEGETABLES.find((veg) => veg.name === log.vegetable_name)?.group).filter(Boolean));
  const suggestions = VEGETABLES.filter((veg) => !logs.some((log) => log.vegetable_name === veg.name)).filter((veg) => {
    if (!eatenGroups.has("শাক") && veg.group === "শাক") return true;
    if (!eatenGroups.has("রঙিন সবজি") && veg.group === "রঙিন সবজি") return true;
    if (!eatenGroups.has("অন্যান্য সবজি") && veg.group === "অন্যান্য সবজি") return true;
    return veg.group === "অন্যান্য সবজি";
  }).slice(0, 5);

  useEffect(() => {
    let active = true;
    async function loadMembers() {
      if (!user?.id) { setMembers([]); setLoading(false); return; }
      setLoading(true);
      const { data, error } = await supabase.from("family_nutrition_members")
        .select("id, name, age, sex, weight_kg, height_cm, activity_level, created_at")
        .eq("user_id", user.id).order("created_at", { ascending: true });
      if (!active) return;
      if (error) setMessage("পরিবারের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
      else {
        const mapped = (data || []).map((member) => ({ ...member, weight: member.weight_kg, height: member.height_cm, activity: member.activity_level }));
        setMembers(mapped);
        setSelectedMemberId((current) => current || mapped[0]?.id || "");
      }
      setLoading(false);
    }
    void loadMembers();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    async function loadLogs() {
      if (!user?.id || !selectedMember?.id) { setLogs([]); return; }
      setLogsLoading(true);
      const { data, error } = await supabase.from("family_vegetable_logs")
        .select("id, vegetable_name, grams, kcal_per_100g, consumed_on, created_at")
        .eq("user_id", user.id).eq("member_id", selectedMember.id).eq("consumed_on", selectedDate)
        .order("created_at", { ascending: true });
      if (!active) return;
      if (error) setMessage("আজকের খাবারের হিসাব লোড করা যায়নি।");
      else setLogs(data || []);
      setLogsLoading(false);
    }
    void loadLogs();
    return () => { active = false; };
  }, [user?.id, selectedMember?.id, selectedDate]);

  async function addMember(event) {
    event.preventDefault();
    const age = Number(form.age), weight = Number(form.weight), height = Number(form.height);
    if (!form.name.trim() || !Number.isFinite(age) || age < 0 || age > 100 || weight <= 0 || height <= 0) {
      setMessage("নাম, সঠিক বয়স, ওজন ও উচ্চতা দিন।"); return;
    }
    if (members.length >= 10) { setMessage("একটি পরিবারে সর্বোচ্চ ১০ জন সদস্য যোগ করা যাবে।"); return; }
    setSaving(true); setMessage("");
    const { data, error } = await supabase.from("family_nutrition_members").insert({
      user_id: user.id, name: form.name.trim(), age, sex: form.sex, weight_kg: weight, height_cm: height, activity_level: form.activity,
    }).select("id, name, age, sex, weight_kg, height_cm, activity_level, created_at").single();
    setSaving(false);
    if (error) { setMessage("তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।"); return; }
    const member = { ...data, weight: data.weight_kg, height: data.height_cm, activity: data.activity_level };
    setMembers((current) => [...current, member]);
    setSelectedMemberId(member.id);
    setMessage("পরিবারের সদস্যের তথ্য সংরক্ষণ হয়েছে।");
    setForm({ name: "", age: "", sex: "female", weight: "", height: "", activity: "sedentary" });
    setShowForm(false);
  }

  async function removeMember(id) {
    if (!user?.id) return;
    setSaving(true);
    const { error } = await supabase.from("family_nutrition_members").delete().eq("id", id).eq("user_id", user.id);
    setSaving(false);
    if (error) { setMessage("সদস্যের তথ্য মুছে ফেলা যায়নি। আবার চেষ্টা করুন।"); return; }
    const next = members.filter((member) => member.id !== id);
    setMembers(next);
    if (selectedMemberId === id) setSelectedMemberId(next[0]?.id || "");
    setMessage("সদস্যের তথ্য মুছে ফেলা হয়েছে।");
  }

  async function addVegetable(event) {
    event.preventDefault();
    const amount = Number(grams);
    const vegetable = VEGETABLES.find((item) => item.name === vegetableName);
    if (!selectedMember || !vegetable || !Number.isFinite(amount) || amount <= 0 || amount > 3000) {
      setMessage("সবজি ও সঠিক পরিমাণ দিন (১–৩০০০ গ্রাম)।"); return;
    }
    setSaving(true); setMessage("");
    const { data, error } = await supabase.from("family_vegetable_logs").insert({
      user_id: user.id, member_id: selectedMember.id, vegetable_name: vegetable.name,
      grams: amount, kcal_per_100g: vegetable.kcal, consumed_on: selectedDate,
    }).select("id, vegetable_name, grams, kcal_per_100g, consumed_on, created_at").single();
    setSaving(false);
    if (error) { setMessage("খাবারের তথ্য সংরক্ষণ হয়নি। আবার চেষ্টা করুন।"); return; }
    setLogs((current) => [...current, data]);
    setGrams("100");
    setMessage("খাওয়ার হিসাব যোগ হয়েছে।");
  }

  async function removeLog(id) {
    setSaving(true);
    const { error } = await supabase.from("family_vegetable_logs").delete().eq("id", id).eq("user_id", user.id);
    setSaving(false);
    if (error) { setMessage("এই হিসাবটি মুছতে সমস্যা হয়েছে।"); return; }
    setLogs((current) => current.filter((log) => log.id !== id));
  }

  return (
    <div className="bb-nutrition-wrap">
      <header className="bb-nutrition-hero">
        <div className="bb-nutrition-hero-icon">🥗</div>
        <div><p>BAZARBONDHU · পুষ্টি গাইড</p><h1>পরিবারের পুষ্টি গাইড</h1><span>আজ কী খেয়েছেন, আর কী খাওয়া বাকি—সহজেই দেখুন।</span></div>
      </header>

      <section className="bb-nutrition-section">
        <div className="bb-nutrition-section-head"><div><h2>পরিবারের সদস্য</h2><p>যার খাবারের হিসাব দেখতে চান, তাকে বেছে নিন।</p></div><span className="bb-nutrition-count">{formatNumber(members.length)} জন</span></div>
        {loading ? <div className="bb-nutrition-empty"><strong>তথ্য লোড হচ্ছে…</strong></div> : members.length === 0 ? (
          <div className="bb-nutrition-empty"><span>👨‍👩‍👧‍👦</span><strong>প্রথমে পরিবারের একজন সদস্য যোগ করুন</strong><p>তারপর প্রতিদিনের সবজির হিসাব রাখতে পারবেন।</p></div>
        ) : (
          <>
            <div className="bb-nutrition-member-picker">
              {members.map((member) => <button type="button" key={member.id} className={selectedMember?.id === member.id ? "is-active" : ""} onClick={() => { setSelectedMemberId(member.id); setMessage(""); }}>
                <span>{Number(member.age) < 18 ? "🧒" : "🧑"}</span><strong>{member.name}</strong><small>{Number(member.age)} বছর</small>
              </button>)}
            </div>
            {selectedMember && <div className="bb-nutrition-member-detail">
              <div><strong>{selectedMember.name}</strong><span>{Number(selectedMember.age)} বছর · {selectedMember.weight} কেজি · {selectedMember.height} সেমি</span></div>
              <button type="button" className="bb-nutrition-remove" onClick={() => removeMember(selectedMember.id)} disabled={saving}>সদস্য মুছুন</button>
              {estimateCalories(selectedMember) ? <small>আনুমানিক দৈনিক মোট শক্তির চাহিদা: {formatNumber(estimateCalories(selectedMember))} kcal</small> : <small>৩ বছরের কম বয়সে ক্যালরির অনুমান দেখানো হয় না।</small>}
            </div>}
          </>
        )}
        {!showForm && <button type="button" className="bb-nutrition-add" onClick={() => { setMessage(""); setShowForm(true); }} disabled={members.length >= 10 || loading}><span>＋</span> পরিবারের সদস্য যোগ করুন</button>}
        {showForm && <form className="bb-nutrition-form" onSubmit={addMember}>
          <div className="bb-nutrition-form-title"><strong>নতুন সদস্যের তথ্য</strong><button type="button" onClick={() => setShowForm(false)}>বন্ধ করুন</button></div>
          <label>নাম<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="যেমন: বাবা / মা / শিশু" maxLength={50} required /></label>
          <div className="bb-nutrition-form-grid">
            <label>বয়স (বছর)<input type="number" min="0" max="100" step="0.1" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} required /></label>
            <label>লিঙ্গ<select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}><option value="female">নারী / মেয়ে</option><option value="male">পুরুষ / ছেলে</option></select></label>
            <label>ওজন (কেজি)<input type="number" min="1" max="300" step="0.1" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} required /></label>
            <label>উচ্চতা (সেমি)<input type="number" min="30" max="250" step="0.1" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} required /></label>
          </div>
          <label>দৈনিক শারীরিক পরিশ্রম<select value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })}>{ACTIVITY.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
          <p className="bb-nutrition-form-hint">তথ্যগুলো আনুমানিক পুষ্টি নির্দেশনার জন্য। এটি চিকিৎসা-পরামর্শ নয়।</p>
          <button className="bb-nutrition-save" type="submit" disabled={saving}>{saving ? "সংরক্ষণ হচ্ছে…" : "সদস্যের তথ্য সংরক্ষণ করুন"}</button>
        </form>}
      </section>

      {selectedMember && goal ? <>
        <section className="bb-nutrition-daily-card">
          <div className="bb-nutrition-daily-head"><div><span>আজকের সবজির হিসাব</span><strong>{selectedMember.name}-এর জন্য</strong></div><label>তারিখ<input type="date" value={selectedDate} max={localDateValue()} onChange={(e) => setSelectedDate(e.target.value)} /></label></div>
          <div className="bb-nutrition-progress-row"><strong>{formatNumber(totalGrams)} <small>গ্রাম খেয়েছেন</small></strong><span>লক্ষ্য {formatNumber(goal)} গ্রাম</span></div>
          <div className="bb-nutrition-progress"><span style={{ width: progress + "%" }} /></div>
          <div className="bb-nutrition-progress-foot"><strong>{progress >= 100 ? "দারুণ! আজকের সবজির লক্ষ্য পূরণ হয়েছে।" : "আরও " + formatNumber(remaining) + " গ্রাম সবজি খেতে পারেন।"}</strong><span>সবজি থেকে ≈ {formatNumber(vegetableCalories)} kcal</span></div>
          <p className="bb-nutrition-small-note">এটি শুধু সবজি থেকে পাওয়া ক্যালরি—সারাদিনের মোট ক্যালরি নয়।</p>
        </section>

        <section className="bb-nutrition-section">
          <div className="bb-nutrition-section-head"><div><h2>আজ কী কী খেয়েছেন?</h2><p>খাওয়া সবজি ও পরিমাণ এখানে জমা হবে।</p></div></div>
          {logsLoading ? <div className="bb-nutrition-empty">হিসাব লোড হচ্ছে…</div> : logs.length === 0 ? <div className="bb-nutrition-empty"><span>🥗</span><strong>আজকের খাবার এখনো যোগ করেননি</strong><p>নিচে সবজি ও পরিমাণ লিখে যোগ করুন।</p></div> : <div className="bb-nutrition-log-list">{logs.map((log) => {
            const veg = VEGETABLES.find((item) => item.name === log.vegetable_name);
            return <div className="bb-nutrition-log-row" key={log.id}><span>{veg?.emoji || "🥬"}</span><div><strong>{log.vegetable_name}</strong><small>{formatNumber(log.grams)} গ্রাম · ≈ {formatNumber(Number(log.grams) * Number(log.kcal_per_100g) / 100)} kcal</small></div><button type="button" onClick={() => removeLog(log.id)} disabled={saving} aria-label="হিসাব মুছুন">×</button></div>;
          })}</div>}
          <form className="bb-nutrition-add-log" onSubmit={addVegetable}>
            <label>কোন সবজি খেয়েছেন?<select value={vegetableName} onChange={(e) => setVegetableName(e.target.value)}>{VEGETABLES.map((veg) => <option key={veg.name} value={veg.name}>{veg.name}</option>)}</select></label>
            <label>কত গ্রাম?<input type="number" min="1" max="3000" value={grams} onChange={(e) => setGrams(e.target.value)} required /></label>
            <button type="submit" disabled={saving}>{saving ? "যোগ হচ্ছে…" : "+ হিসাব যোগ করুন"}</button>
          </form>
        </section>

        <section className="bb-nutrition-section">
          <div className="bb-nutrition-section-head"><div><h2>আর কী খেতে পারেন?</h2><p>খাবারে বৈচিত্র্য আনতে এই সবজিগুলো বেছে নিতে পারেন।</p></div></div>
          <div className="bb-nutrition-suggestion-list">{suggestions.map((veg) => <div className="bb-nutrition-suggestion" key={veg.name}><span>{veg.emoji}</span><div><strong>{veg.name}</strong><small>{veg.note}</small></div><b>{veg.kcal} <small>kcal/১০০g</small></b></div>)}</div>
          <div className="bb-nutrition-tip"><strong>{remaining > 0 ? "আগামী খাবারে মনে রাখুন" : "আগামীকালও বৈচিত্র্য রাখুন"}</strong><p>{remaining > 0 ? "আজকের হিসাবে আরও " + formatNumber(remaining) + " গ্রাম সবজির লক্ষ্যমাত্রা বাকি। শাক, রঙিন ও অন্যান্য সবজি মিলিয়ে খেতে চেষ্টা করুন।" : "প্রতিদিন একই সবজি না খেয়ে মৌসুমি শাকসবজি পাল্টে-পাল্টে খান।"}</p></div>
        </section>
      </> : selectedMember ? <section className="bb-nutrition-tip"><strong>শিশুর জন্য বিশেষ যত্ন</strong><p>৩ বছরের কম বয়সী শিশুর সবজির পরিমাণ ও খাবার তার বৃদ্ধি, ক্ষুধা ও খাবার গ্রহণের সক্ষমতা অনুযায়ী ঠিক করতে শিশু বিশেষজ্ঞের পরামর্শ নিন।</p></section> : null}

      <section className="bb-nutrition-section">
        <div className="bb-nutrition-section-head"><div><h2>কোন সবজিতে কী পুষ্টি?</h2><p>প্রতি ১০০ গ্রাম কাঁচা সবজির আনুমানিক ক্যালরি।</p></div></div>
        <div className="bb-nutrition-veg-grid">{VEGETABLES.map((veg) => <article className="bb-nutrition-veg-card" key={veg.name}><span className="bb-nutrition-veg-icon">{veg.emoji}</span><div><strong>{veg.name}</strong><small>{veg.note}</small></div><b>{veg.kcal} <small>kcal</small></b></article>)}</div>
        <p className="bb-nutrition-source">ক্যালরি ও পুষ্টির মান আনুমানিক; জাত, পরিমাণ ও রান্নার পদ্ধতিতে পরিবর্তন হয়।</p>
      </section>

      <p className="bb-nutrition-disclaimer">এই গাইড সাধারণ তথ্য দেয়, রোগ নির্ণয় বা চিকিৎসার বিকল্প নয়। সবজির গ্রাম-লক্ষ্য একটি সহজ পরিকল্পনামূলক আনুমানিক লক্ষ্য, ব্যক্তিগত চিকিৎসাগত নির্দেশনা নয়। শিশু, গর্ভাবস্থা, অ্যালার্জি বা বিশেষ রোগ/খাদ্যচাহিদা থাকলে চিকিৎসক বা নিবন্ধিত পুষ্টিবিদের পরামর্শ নিন। সবজি থেকে পাওয়া ক্যালরি দিয়ে পুরো দিনের ক্যালরির ঘাটতি নির্ধারণ করা যায় না।</p>
    </div>
  );
}
