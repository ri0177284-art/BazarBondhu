import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import "./NutritionGuide.css";

const VEGETABLES = [
  { name: "পালংশাক", kcal: 23, note: "ফোলেট, ভিটামিন A ও K" },
  { name: "টমেটো", kcal: 18, note: "ভিটামিন C ও লাইকোপিন" },
  { name: "গাজর", kcal: 41, note: "বিটা-ক্যারোটিন" },
  { name: "বাঁধাকপি", kcal: 25, note: "ভিটামিন C ও K" },
  { name: "ফুলকপি", kcal: 25, note: "ভিটামিন C ও ফাইবার" },
  { name: "বেগুন", kcal: 25, note: "ফাইবার" },
  { name: "শসা", kcal: 12, note: "পানি ও অল্প ফাইবার" },
  { name: "মিষ্টি কুমড়া", kcal: 26, note: "বিটা-ক্যারোটিন" },
  { name: "ব্রকলি", kcal: 34, note: "ভিটামিন C ও K" },
  { name: "আলু", kcal: 77, note: "কার্বোহাইড্রেট ও পটাশিয়াম" },
  { name: "সবুজ শিম", kcal: 31, note: "ফাইবার ও ভিটামিন C" },
  { name: "পেঁয়াজ", kcal: 40, note: "ফাইবার ও উদ্ভিজ্জ উপাদান" },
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
  if (!Number.isFinite(age) || age < 3 || age >= 19 || !weight || !heightCm) {
    if (age >= 19 && weight > 0 && heightCm > 0) {
      const h = heightCm / 100;
      const male = member.sex === "male";
      const pa = member.activity === "active" ? (male ? 1.25 : 1.27) : member.activity === "low" ? (male ? 1.11 : 1.12) : 1;
      return Math.round(male
        ? 662 - 9.53 * age + pa * (15.91 * weight + 539.6 * h)
        : 354 - 6.91 * age + pa * (9.36 * weight + 726 * h));
    }
    return null;
  }
  const h = heightCm / 100;
  const boy = member.sex === "male";
  const pa = member.activity === "active" ? (boy ? 1.26 : 1.31) : member.activity === "low" ? (boy ? 1.13 : 1.16) : 1;
  if (age < 9) {
    return Math.round(boy
      ? 88.5 - 61.9 * age + pa * (26.7 * weight + 903 * h) + 20
      : 135.3 - 30.8 * age + pa * (10 * weight + 934 * h) + 20);
  }
  return Math.round(boy
    ? 88.5 - 61.9 * age + pa * (26.7 * weight + 903 * h) + 25
    : 135.3 - 30.8 * age + pa * (10 * weight + 934 * h) + 25);
}

function formatNumber(value) {
  return Number(value).toLocaleString("bn-BD", { maximumFractionDigits: 0 });
}

export default function NutritionGuide({ user }) {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: "", age: "", sex: "female", weight: "", height: "", activity: "sedentary" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadMembers() {
      if (!user?.id) {
        setMembers([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data, error } = await supabase
        .from("family_nutrition_members")
        .select("id, name, age, sex, weight_kg, height_cm, activity_level, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });
      if (!active) return;
      if (error) {
        setMessage("পরিবারের তথ্য লোড করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
      } else {
        setMembers((data || []).map((member) => ({
          ...member,
          weight: member.weight_kg,
          height: member.height_cm,
          activity: member.activity_level,
        })));
      }
      setLoading(false);
    }
    void loadMembers();
    return () => { active = false; };
  }, [user?.id]);

  const familyCalories = useMemo(
    () => members.reduce((sum, member) => sum + (estimateCalories(member) || 0), 0),
    [members]
  );

  async function addMember(event) {
    event.preventDefault();
    const age = Number(form.age);
    const weight = Number(form.weight);
    const height = Number(form.height);
    if (!form.name.trim() || !Number.isFinite(age) || age < 0 || age > 100 || weight <= 0 || height <= 0) {
      setMessage("নাম, সঠিক বয়স, ওজন ও উচ্চতা দিন।");
      return;
    }
    if (members.length >= 10) {
      setMessage("একটি পরিবারে সর্বোচ্চ ১০ জন সদস্য যোগ করা যাবে।");
      return;
    }
    setSaving(true);
    setMessage("");
    const { data, error } = await supabase
      .from("family_nutrition_members")
      .insert({
        user_id: user.id,
        name: form.name.trim(),
        age,
        sex: form.sex,
        weight_kg: weight,
        height_cm: height,
        activity_level: form.activity,
      })
      .select("id, name, age, sex, weight_kg, height_cm, activity_level, created_at")
      .single();
    setSaving(false);
    if (error) {
      setMessage("তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
      return;
    }
    setMembers((current) => [...current, {
      ...data,
      weight: data.weight_kg,
      height: data.height_cm,
      activity: data.activity_level,
    }]);
    setMessage("পরিবারের সদস্যের তথ্য সংরক্ষণ হয়েছে।");
    setForm({ name: "", age: "", sex: "female", weight: "", height: "", activity: "sedentary" });
    setShowForm(false);
  }

  async function removeMember(id) {
    if (!user?.id) return;
    setSaving(true);
    const { error } = await supabase
      .from("family_nutrition_members")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    setSaving(false);
    if (error) {
      setMessage("সদস্যের তথ্য মুছে ফেলা যায়নি। আবার চেষ্টা করুন।");
      return;
    }
    setMembers((current) => current.filter((member) => member.id !== id));
    setMessage("সদস্যের তথ্য মুছে ফেলা হয়েছে।");
  }

  return (
    <div className="bb-nutrition-wrap">
      <header className="bb-nutrition-hero">
        <div className="bb-nutrition-hero-icon">🥗</div>
        <div>
          <p>BAZARBONDHU · WELLNESS</p>
          <h1>আমার পরিবারের পুষ্টি গাইড</h1>
          <span>পরিবারের সদস্য অনুযায়ী খাবার ও সবজির পুষ্টি সম্পর্কে জানুন।</span>
        </div>
      </header>

      <section className="bb-nutrition-section">
        <div className="bb-nutrition-section-head">
          <div><h2>পরিবারের সদস্য</h2><p>বড় ও শিশু—সবার আলাদা প্রোফাইল যোগ করুন।</p></div>
          <span className="bb-nutrition-count">{formatNumber(members.length)} জন</span>
        </div>

        {loading ? (
          <div className="bb-nutrition-empty"><strong>পরিবারের তথ্য লোড হচ্ছে…</strong></div>
        ) : members.length === 0 ? (
          <div className="bb-nutrition-empty">
            <span>👨‍👩‍👧‍👦</span>
            <strong>এখনো পরিবারের কেউ যোগ করা হয়নি</strong>
            <p>প্রথমে নিজের বা পরিবারের একজন সদস্যের তথ্য যোগ করুন।</p>
          </div>
        ) : (
          <div className="bb-nutrition-member-list">
            {members.map((member) => {
              const calories = estimateCalories(member);
              const child = Number(member.age) < 18;
              return (
                <article className="bb-nutrition-member" key={member.id}>
                  <div className="bb-nutrition-avatar">{child ? "🧒" : "🧑"}</div>
                  <div className="bb-nutrition-member-main">
                    <div className="bb-nutrition-member-title">
                      <strong>{member.name}</strong>
                      <span>{child ? "শিশু/কিশোর" : "প্রাপ্তবয়স্ক"}</span>
                    </div>
                    <p>বয়স {member.age} বছর · ওজন {member.weight} কেজি · উচ্চতা {member.height} সেমি</p>
                    {calories ? (
                      <div className="bb-nutrition-calorie"><strong>≈ {formatNumber(calories)} কিলোক্যালরি/দিন</strong><small>আনুমানিক দৈনিক শক্তির চাহিদা</small></div>
                    ) : (
                      <div className="bb-nutrition-child-note">৩ বছরের কম বয়সে এই গাইড ক্যালরি নির্ধারণ করে না। শিশুর খাবার ও বৃদ্ধি নিয়ে শিশু বিশেষজ্ঞের পরামর্শ নিন।</div>
                    )}
                  </div>
                  <button type="button" className="bb-nutrition-remove" onClick={() => removeMember(member.id)} disabled={saving} aria-label={`${member.name} মুছে ফেলুন`}>×</button>
                </article>
              );
            })}
          </div>
        )}

        {!showForm && (
          <button type="button" className="bb-nutrition-add" onClick={() => { setMessage(""); setShowForm(true); }} disabled={members.length >= 10 || loading}>
            <span>＋</span> পরিবারের সদস্য যোগ করুন
          </button>
        )}

        {showForm && (
          <form className="bb-nutrition-form" onSubmit={addMember}>
            <div className="bb-nutrition-form-title"><strong>নতুন সদস্যের তথ্য</strong><button type="button" onClick={() => setShowForm(false)}>বন্ধ করুন</button></div>
            <label>নাম<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="যেমন: বাবা / মা / শিশু" maxLength={50} required /></label>
            <div className="bb-nutrition-form-grid">
              <label>বয়স (বছর)<input type="number" min="0" max="100" step="0.1" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="যেমন: ৫" required /></label>
              <label>লিঙ্গ<select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}><option value="female">নারী / মেয়ে</option><option value="male">পুরুষ / ছেলে</option></select></label>
              <label>ওজন (কেজি)<input type="number" min="1" max="300" step="0.1" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="যেমন: ৫৫" required /></label>
              <label>উচ্চতা (সেমি)<input type="number" min="30" max="250" step="0.1" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} placeholder="যেমন: ১৬০" required /></label>
            </div>
            <label>দৈনিক শারীরিক পরিশ্রম
              <select value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })}>
                {ACTIVITY.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
              </select>
            </label>
            <p className="bb-nutrition-form-hint">শিশুদের ক্ষেত্রে উচ্চতা ও ওজন বয়স অনুযায়ী পরিবর্তিত হয়। এই হিসাব রোগ নির্ণয় বা ওজন কমানোর নির্দেশনা নয়।</p>
            <button className="bb-nutrition-save" type="submit" disabled={saving}>{saving ? "সংরক্ষণ হচ্ছে…" : "সদস্যের তথ্য সংরক্ষণ করুন"}</button>
          </form>
        )}
        {message && <p className="bb-nutrition-message" role="status">{message}</p>}
      </section>

      {members.length > 0 && (
        <section className="bb-nutrition-family-total">
          <div><span>পরিবারের সম্মিলিত আনুমানিক দৈনিক ক্যালরি</span><strong>{formatNumber(familyCalories)} kcal</strong></div>
          <p>যাদের বয়স ৩ বছরের কম, তাদের ক্যালরি এই যোগফলে অন্তর্ভুক্ত নয়। এটি শুধু পরিকল্পনার প্রাথমিক অনুমান।</p>
        </section>
      )}

      <section className="bb-nutrition-section">
        <div className="bb-nutrition-section-head">
          <div><h2>সবজিতে কত ক্যালরি ও পুষ্টি?</h2><p>প্রতি ১০০ গ্রাম কাঁচা সবজির আনুমানিক তথ্য। রান্না ও জাতভেদে মান বদলাতে পারে।</p></div>
        </div>
        <div className="bb-nutrition-veg-grid">
          {VEGETABLES.map((vegetable, index) => (
            <article className="bb-nutrition-veg-card" key={vegetable.name + index}>
              <span className="bb-nutrition-veg-icon">{["🥬","🍅","🥕","🥬","🥦","🍆","🥒","🎃","🥦","🥔","🫛","🧅"][index]}</span>
              <div><strong>{vegetable.name}</strong><small>{vegetable.note}</small></div>
              <b>{formatNumber(vegetable.kcal)} <small>kcal</small></b>
            </article>
          ))}
        </div>
        <p className="bb-nutrition-source">ক্যালরির মান USDA-এর সাধারণ পুষ্টি-তথ্য থেকে নেওয়া আনুমানিক রেফারেন্স; স্থানীয় জাত ও রান্নায় পার্থক্য হতে পারে। দৈনিক ক্যালরি হিসাবের সূত্র: Health Canada / Dietary Reference Intakes (IOM)।</p>
      </section>

      <section className="bb-nutrition-guidance">
        <span>🌿</span>
        <div><strong>প্রতিদিনের সবজি খাওয়ার সাধারণ নির্দেশনা</strong><p>বাংলাদেশের জাতীয় খাদ্য নির্দেশিকায় দৈনিক অন্তত ১০০ গ্রাম শাক, ২০০ গ্রাম অন্যান্য সবজি এবং ২টি মৌসুমি ফল (প্রতিটি প্রায় ৫০ গ্রাম) খাওয়ার কথা বলা হয়েছে। এটি সাধারণ নির্দেশনা; শিশুদের পরিমাণ বয়স, ক্ষুধা ও বৃদ্ধির ওপর নির্ভর করে।</p></div>
      </section>

      <p className="bb-nutrition-disclaimer">গুরুত্বপূর্ণ: ক্যালরি ও পুষ্টির হিসাবগুলো সাধারণ অনুমান, চিকিৎসা-পরামর্শ নয়। গর্ভাবস্থা, ডায়াবেটিস, কিডনি/হৃদরোগ, খাবারে অ্যালার্জি, শিশুর বৃদ্ধি বা বিশেষ খাদ্যচাহিদা থাকলে নিবন্ধিত পুষ্টিবিদ/চিকিৎসকের পরামর্শ নিন। এই গাইড শিশুদের জন্য নির্দিষ্ট চিকিৎসাগত খাদ্যতালিকা তৈরি করে না।</p>
    </div>
  );
}
