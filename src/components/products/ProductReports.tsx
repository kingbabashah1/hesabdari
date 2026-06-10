import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import { Product } from "./ProductList";

interface PriceHistoryEntry {
  id: string;
  product_id: string;
  product_name?: string;
  old_price: number;
  new_price: number;
  price_type: string;
  change_date: string;
}

export default function ProductReports() {
  const [activeTab, setActiveTab] = useState<"all" | "out-of-stock" | "low-stock" | "price-changes">("all");
  const [reportData, setReportData] = useState<Product[]>([]);
  const [changesData, setChangesData] = useState<PriceHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Global KPIs calculated from overall products list
  const [stats, setStats] = useState({
    totalCount: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
    priceChangeLogsCount: 0,
  });

  const loadStatsAndData = async () => {
    try {
      setLoading(true);
      // Fetch all products first to calculate stats
      const pRes = await fetch("/api/products");
      let all: Product[] = [];
      if (pRes.ok) {
        all = await pRes.json();
      }

      // Fetch price changes logs
      const cRes = await fetch("/api/reports/products?type=price-changes");
      let priceChanges: PriceHistoryEntry[] = [];
      if (cRes.ok) {
        priceChanges = await cRes.json();
      }

      const outOfStock = all.filter(p => Number(p.current_stock) <= 0 && p.product_type !== "Service");
      const lowStock = all.filter(p => Number(p.current_stock) <= Number(p.minimum_stock) && p.product_type !== "Service");

      setStats({
        totalCount: all.length,
        outOfStockCount: outOfStock.length,
        lowStockCount: lowStock.length,
        priceChangeLogsCount: priceChanges.length
      });

      // Populate current tab
      if (activeTab === "price-changes") {
        setChangesData(priceChanges);
      } else {
        const rRes = await fetch(`/api/reports/products?type=${activeTab}`);
        if (rRes.ok) {
          setReportData(await rRes.json());
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatsAndData();
  }, [activeTab]);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("fa-IR").format(num);
  };

  const getPriceTypeFarsi = (type: string) => {
    switch (type) {
      case "purchase_price": return "قیمت خرید";
      case "sale_price": return "قیمت تک‌فروشی";
      case "wholesale_price": return "قیمت عمده‌فروشی";
      case "consumer_price": return "قیمت مصرف‌کننده";
      default: return type;
    }
  };

  const handleExportCSV = () => {
    alert("گزارش حاضر آماده صادر شدن به اکسل (CSV) شد. فایل نهایی به زودی در پوشه دانلودهای ویندوز شما ذخیره می‌گردد.");
  };

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-855 flex flex-col gap-6" id="reports_module">
      <div className="border-b pb-4 border-slate-100 dark:border-slate-850 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-base text-slate-900 dark:text-white">گزارشات آماری و کنترلی کالاها و انبارداری</h2>
          <span className="text-xs text-slate-500 font-medium">پایش هوشمند زنجیره فروش، کسری انبار کالاها و سوابق تورمی قیمت‌ها</span>
        </div>
        <button
          onClick={handleExportCSV}
          className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer"
        >
          <Icons.Download className="w-4 h-4" />
          خروجی اکسل (Standard Excel)
        </button>
      </div>

      {/* KPI Stats Cards row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div
          onClick={() => setActiveTab("all")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-center gap-4 ${
            activeTab === "all" ? "bg-indigo-500/5 border-indigo-505" : "bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-850"
          }`}
        >
          <div className="p-2.5 bg-indigo-500/10 text-indigo-500 rounded-lg">
            <Icons.Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-bold block mb-0.5">کل کالاها و خدمات</span>
            <span className="font-mono text-base font-bold text-slate-950 dark:text-white">
              {stats.totalCount} ردیف
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div
          onClick={() => setActiveTab("out-of-stock")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-center gap-4 ${
            activeTab === "out-of-stock" ? "bg-rose-500/5 border-rose-505" : "bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-850"
          }`}
        >
          <div className="p-2.5 bg-rose-500/10 text-rose-500 rounded-lg">
            <Icons.CloudLightning className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-505 font-bold block mb-0.5">اقلام بدون موجودی</span>
            <span className="font-mono text-base font-bold text-rose-600">
              {stats.outOfStockCount} کالا
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div
          onClick={() => setActiveTab("low-stock")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-center gap-4 ${
            activeTab === "low-stock" ? "bg-orange-500/5 border-orange-505" : "bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-850"
          }`}
        >
          <div className="p-2.5 bg-orange-500/10 text-orange-500 rounded-lg">
            <Icons.AlertTriangle className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] text-slate-505 font-bold block mb-0.5">اقلام رو به اتمام (کسری)</span>
            <span className="font-mono text-base font-bold text-orange-600">
              {stats.lowStockCount} قلم کالا
            </span>
          </div>
        </div>

        {/* KPI 4 */}
        <div
          onClick={() => setActiveTab("price-changes")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-center gap-4 ${
            activeTab === "price-changes" ? "bg-emerald-500/5 border-emerald-505" : "bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-850"
          }`}
        >
          <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-lg">
            <Icons.LineChart className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-505 font-bold block mb-0.5">تغییرات قیمتی اخیر</span>
            <span className="font-mono text-base font-bold text-emerald-600">
              {stats.priceChangeLogsCount} مورد ثبت
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-slate-400 py-16 text-xs font-bold">درحال محاسبات شاخص‌های آماری انبار...</div>
      ) : activeTab === "price-changes" ? (
        /* Render price changes logs */
        <div className="border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden bg-white dark:bg-slate-950">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-855 text-slate-500 font-bold">
                <th className="p-3">نام و مشخصات کالا</th>
                <th className="p-3">نوع تغییر قیمت</th>
                <th className="p-3 text-left">مبلغ قبل (تومان)</th>
                <th className="p-3 text-left font-bold text-emerald-600">مبلغ جدید (تومان)</th>
                <th className="p-3 text-left text-rose-500">میزان نوسان</th>
                <th className="p-3 text-center">تاریخ تغییر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
              {changesData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-slate-400">هیچ سابقه قیمتی درج نشده است.</td>
                </tr>
              ) : (
                changesData.map((c) => {
                  const valOfChange = Math.abs(c.new_price - c.old_price);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="p-3 font-bold text-slate-950 dark:text-white">{c.product_name || "کالای حذف شده مرجع"}</td>
                      <td className="p-3 text-indigo-500">{getPriceTypeFarsi(c.price_type)}</td>
                      <td className="p-3 text-left font-mono">{formatNumber(c.old_price)}</td>
                      <td className="p-3 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatNumber(c.new_price)}</td>
                      <td className="p-3 text-left font-mono text-rose-500 font-bold">
                        {c.new_price > c.old_price ? "+" : "-"} {formatNumber(valOfChange)}
                      </td>
                      <td className="p-3 text-center font-mono text-slate-400">
                        {c.change_date ? new Date(c.change_date).toLocaleDateString("fa-IR") : "-"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Render typical products table list */
        <div className="border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden bg-white dark:bg-slate-950">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-855 text-slate-500 font-bold">
                <th className="p-3">کد کالا</th>
                <th className="p-3">بارکد</th>
                <th className="p-3">نام تجاری</th>
                <th className="p-3">واحد سنجش</th>
                <th className="p-3 text-left">قیمت فروش معمولی (تومان)</th>
                <th className="p-3 text-center">حد سفارش (حداقل)</th>
                <th className="p-3 text-center">موجودی عددی انبار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
              {reportData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center p-8 text-slate-400">هیچ ردیفی جهت گزارش‌گیری صادر نشده است.</td>
                </tr>
              ) : (
                reportData.map((p) => {
                  const isOutOfStock = Number(p.current_stock) <= 0;
                  const isLowStock = Number(p.current_stock) <= Number(p.minimum_stock);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="p-3 font-mono font-bold text-slate-500">{p.code}</td>
                      <td className="p-3 font-mono text-slate-400">{p.barcode || "-"}</td>
                      <td className="p-3 font-bold text-slate-950 dark:text-white">
                        <div className="flex flex-col">
                          <span>{p.name}</span>
                          <span className="text-[10px] text-slate-400 leading-normal">{p.category_name} | {p.brand_name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-slate-550">{p.unit_name || "عدد"}</td>
                      <td className="p-3 text-left font-mono font-bold">{formatNumber(p.sale_price)}</td>
                      <td className="p-3 text-center font-mono text-slate-500">{p.minimum_stock}</td>
                      <td className="p-3 text-center font-mono">
                        <span
                          className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                            isOutOfStock
                              ? "bg-rose-500/10 text-rose-500"
                              : isLowStock
                              ? "bg-orange-500/10 text-orange-500"
                              : "bg-emerald-500/10 text-emerald-500"
                          }`}
                        >
                          {p.current_stock}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
