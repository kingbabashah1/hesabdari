import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import { Unit } from "./ProductList";

export default function UnitManagement() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchUnits = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/units");
      if (res.ok) setUnits(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnits();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (units.some(u => u.name.trim() === name.trim())) {
      alert("این واحد اندازه‌گیری از قبل تعریف شده است.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/units", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() })
      });
      if (res.ok) {
        setName("");
        fetchUnits();
      } else {
        alert("خطا در ذخیره واحد اندازه‌گیری جدید.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, utName: string) => {
    if (!confirm(`آیا از حذف واحد اندازه‌گیری "${utName}" اطمینان دارید؟`)) return;
    try {
      const res = await fetch(`/api/units/${id}`, { method: "DELETE" });
      if (res.ok) {
        setUnits(units.filter(u => u.id !== id));
      } else {
        alert("امکان حذف این واحد وجود ندارد.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-855 flex flex-col gap-6" id="unit_module">
      <div className="border-b pb-4 border-slate-100 dark:border-slate-850">
        <h2 className="font-bold text-base text-slate-900 dark:text-white">واحدهای اندازه‌گیری و مقیاس سنجش کالاها</h2>
        <span className="text-xs text-slate-500">تعریف واحدهای شمارش کالا جهت اعمال محاسبات کاردکس، تعداد در فاکتور و مانده فیزیکی انبار</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Create Form */}
        <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-850 self-start">
          <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-3.5 border-slate-200/55 dark:border-slate-800">
            <Icons.Scale className="w-4 h-4" />
            ثبت واحد اندازه‌گیری جدید
          </h3>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">نام واحد جدید</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: عدد، جفت، کارتن، حلقه، لیتر"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 outline-hidden focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/10"
            >
              <Icons.Save className="w-4 h-4" />
              {saving ? "در حال ثبت..." : "ذخیره واحد جدید"}
            </button>
          </form>
        </div>

        {/* Existing units list */}
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-slate-50/60 dark:bg-slate-900/40 p-3 rounded-lg border dark:border-slate-850">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">واحدهای اندازه‌گیری فعال سیستم</span>
            <span className="text-[10px] bg-slate-100 dark:bg-slate-805 text-slate-500 font-bold px-2 py-0.5 rounded-full font-mono">
              {units.length} واحد شمارش
            </span>
          </div>

          {loading ? (
            <div className="text-center text-slate-400 py-6 text-xs">در حال دریافت لیست...</div>
          ) : units.length === 0 ? (
            <div className="p-8 border border-dashed rounded-xl text-center text-slate-405 text-xs">
              هیچ واحد اندازه‌گیری هنوز ثبت نشده است. عدد و کارتن را به راحتی اضافه نمایید.
            </div>
          ) : (
            <div className="border border-slate-200 dark:border-slate-850 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-855">
              {units.map((u) => (
                <div key={u.id} className="p-3 bg-white dark:bg-slate-950 flex items-center justify-between text-xs hover:bg-slate-50 hover:dark:bg-slate-900/40 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2.5 bg-purple-500 rounded-xs"></div>
                    <span className="font-bold text-slate-900 dark:text-slate-100">{u.name}</span>
                  </div>

                  <button
                    onClick={() => handleDelete(u.id, u.name)}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="حذف واحد اندازه‌گیری"
                  >
                    <Icons.Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
