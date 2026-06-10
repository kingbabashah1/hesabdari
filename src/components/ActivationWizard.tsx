import React, { useState } from "react";
import * as Icons from "lucide-react";

interface ActivationWizardProps {
  deviceId: string;
  onActivated: () => void;
}

export default function ActivationWizard({ deviceId, onActivated }: ActivationWizardProps) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"key" | "trial">("key");

  const handleActivateWithKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim()) {
      setError("لطفاً کلید فعال‌سازی خود را وارد نمایید.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/license/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccess("نرم‌افزار رایان تراز با موفقیت فعال گردید. در حال ورود به سیستم...");
        setTimeout(() => {
          onActivated();
        }, 2000);
      } else {
        setError(data.error || "کلید فعال‌سازی نامعتبر است. لطفاً ساختار کلید را مجدداً بررسی کنید.");
      }
    } catch (err) {
      setError("خطا در برقراری ارتباط با سرویس بررسی فیزیکی لایسنس.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartTrial = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/license/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startTrial: true }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccess("نسخه آزمایشی ۱۵ روزه با موفقیت فعال شد. در حال ورود به سیستم...");
        setTimeout(() => {
          onActivated();
        }, 2000);
      } else {
        setError(data.error || "خطا در برقراری دوره آزمایشی.");
      }
    } catch (err) {
      setError("خطا در ایجاد ساختار دوره آزمایشی محلی.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans" dir="rtl">
      {/* Dynamic abstract grid background helper */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35"></div>

      <div className="w-full max-w-2xl bg-slate-950/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 transition-all">
        {/* Header Section */}
        <div className="text-center space-y-3 pb-6 border-b border-slate-800/80 mb-6">
          <div className="inline-flex p-3.5 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20 animate-pulse">
            <Icons.KeyRound className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">سیستم جامع مالی و انبارداری رایان تراز ERP</h1>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            جهت امنیت و حفظ تمامیت اطلاعات حسابداری شما، این نرم‌افزار به صورت آفلاین عرضه شده است. جهت بارگذاری هسته به یکی از روش‌های زیر نرم‌افزار را فعال کنید.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900 border border-slate-800 rounded-xl mb-6">
          <button
            onClick={() => setActiveTab("key")}
            className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "key"
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/15"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Icons.LockKeyhole className="w-4 h-4" />
            فعال‌سازی با لایسنس معتبر
          </button>
          <button
            onClick={() => setActiveTab("trial")}
            className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "trial"
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/15"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Icons.Timer className="w-4 h-4" />
            شروع دوره آزمایشی (۱۵ روز رایگان)
          </button>
        </div>

        {/* Alerts status */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold rounded-xl mb-6 flex items-start gap-2.5 animate-fadeIn">
            <Icons.AlertOctagon className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold rounded-xl mb-6 flex items-start gap-2.5 animate-fadeIn">
            <Icons.CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Tab Render: Activate with Key */}
        {activeTab === "key" && (
          <form onSubmit={handleActivateWithKey} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 block">
                کلید فعال‌سازی نرم‌افزار (License Key):
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="RT-xxxx-xxxx-xxxx-xxxx"
                  dir="ltr"
                  className="w-full px-4 py-3.5 bg-slate-900 border border-slate-800 rounded-xl font-mono text-center text-sm text-indigo-300 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-600 uppercase tracking-widest"
                  disabled={loading}
                />
                <div className="absolute left-3.5 top-3.5 text-slate-500">
                  <Icons.Hash className="w-4 h-4" />
                </div>
              </div>
              <span className="text-[10px] text-slate-500 block leading-relaxed">
                کلید فعال‌سازی پس از خرید لایسنس از وب‌سایت رسمی <span className="text-indigo-400 font-bold font-mono">cofeclick.ir</span> برای شما اس‌ام‌اس یا ایمیل می‌گردد.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-black text-xs rounded-xl cursor-pointer shadow-xl shadow-indigo-600/15 transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Icons.Loader2 className="w-4 h-4 animate-spin" />
                  در حال اعتبارسنجی آفلاین کلید...
                </>
              ) : (
                <>
                  <Icons.CheckCircle2 className="w-4 h-4" />
                  فعال‌سازی رسمی سیستم
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab Render: Start Trial */}
        {activeTab === "trial" && (
          <div className="space-y-5">
            <div className="p-5 rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 space-y-2 text-xs leading-relaxed text-slate-300">
              <span className="font-bold text-white block pb-1 border-b border-slate-800/80 mb-2 flex items-center gap-1.5 text-indigo-400">
                <Icons.Sparkles className="w-4 h-4" />
                شرایط فعال‌سازی آزمایشی (Trial System)
              </span>
              <p>• دسترسی کامل به تمامی بخش‌های حسابداری، انبارداری و پیشخوان پوز فروشگاهی.</p>
              <p>• محدودیت استفاده حداکثر تا ۱۵ روز از زمان راه‌اندازی فیزیکی.</p>
              <p>• لایسنس به صورت انحصاری روی شناسه سخت‌افزاری کامپیوتر فعلی قفل می‌گردد.</p>
            </div>

            <button
              onClick={handleStartTrial}
              disabled={loading}
              className="w-full py-4 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-850 text-white font-black text-xs rounded-xl cursor-pointer border border-slate-700 transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Icons.Loader2 className="w-4 h-4 animate-spin" />
                  در حال آماده‌سازی بستر آزمایشی...
                </>
              ) : (
                <>
                  <Icons.Play className="w-4 h-4" />
                  شروع بلافاصله دوره آزمایشی رایگان
                </>
              )}
            </button>
          </div>
        )}

        {/* Binding context display cards */}
        <div className="mt-8 pt-6 border-t border-slate-800/80 grid grid-cols-2 gap-4 text-[11px] font-mono select-all">
          <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/60 text-slate-400">
            <span className="text-[10px] text-slate-500 font-sans block mb-1">شناسه سخت‌افزاری قفل دستگاه (Device ID)</span>
            <span className="text-white font-bold">{deviceId || "Liaising..."}</span>
          </div>
          <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/60 text-slate-400">
            <span className="text-[10px] text-slate-500 font-sans block mb-1">تارنمای مرکزی فعال‌سازی و خرید</span>
            <a href="https://cofeclick.ir" target="_blank" rel="noreferrer" className="text-indigo-400 font-bold block hover:underline">cofeclick.ir</a>
          </div>
        </div>
      </div>
    </div>
  );
}
