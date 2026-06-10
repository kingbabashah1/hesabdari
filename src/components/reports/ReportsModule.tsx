import React, { useState } from "react";
import * as Icons from "lucide-react";
import { PersonMock, ProductMock, InvoiceMock } from "../../types";

interface ReportsModuleProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
  persons: PersonMock[];
  products: ProductMock[];
  invoices: InvoiceMock[];
}

export function ReportsModule({ currentViewId, onViewChange, persons, products, invoices }: ReportsModuleProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("همه زمان‌ها");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const formatToman = (val: number) => {
    return val.toLocaleString("fa-IR") + " تومان";
  };

  // 1. Calculations for stats
  const totalSalesVal = invoices.filter(inv => inv.status === "پرداخت شده").reduce((sum, inv) => sum + inv.amount, 0);
  const totalPreSalesVal = invoices.filter(inv => inv.status === "در انتظار پرداخت").reduce((sum, inv) => sum + inv.amount, 0);
  const debtorsList = persons.filter(p => p.balance < 0);
  const creditorsList = persons.filter(p => p.balance > 0);

  // Pagination for tables
  const totalItems = invoices.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedInvoices = invoices.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="flex flex-col gap-6" id="reports_module_root">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-500/10 text-rose-500 rounded-xl">
            <Icons.BarChart3 className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-800 dark:text-white">
              {currentViewId === "reports-sales" ? "گزارش‌گیری تحلیلی فروش" :
               currentViewId === "reports-purchase" ? "گزارش مخارج و خرید انبار" :
               currentViewId === "reports-pnl" ? "گزارش سود و زیان دوره‌ای" :
               currentViewId === "reports-stock" ? "گزارش تفکیکی موجودی انبارها" :
               currentViewId === "reports-debtors" ? "گزارش لیست بدهکاران و بستانکاران" :
               "گزارش جامع ریز گردش مالی"}
            </h1>
            <span className="text-xs text-slate-500 font-medium">رصد و پایش نمودارها، ترازها و روندهای آماری پیشرفته کسب‌وکار</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-100 dark:bg-slate-900 border hover:bg-slate-200/50 text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <Icons.Printer className="w-4 h-4" />
            <span>خروجی PDF / چاپ</span>
          </button>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">جمع صادره فاکتور فروش</span>
            <span className="text-sm font-black font-mono text-emerald-500">
              {formatToman(totalSalesVal)}
            </span>
          </div>
          <Icons.TrendingUp className="w-8 h-8 text-emerald-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">پیش‌فاکتورهای فعال</span>
            <span className="text-sm font-black font-mono text-indigo-500 font-bold">
              {formatToman(totalPreSalesVal)}
            </span>
          </div>
          <Icons.FileText className="w-8 h-8 text-indigo-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">مجموع مطالبات (بدهکاران)</span>
            <span className="text-sm font-black font-mono text-rose-500">
              {formatToman(Math.abs(debtorsList.reduce((sum, p) => sum + p.balance, 0)))}
            </span>
          </div>
          <Icons.ShieldAlert className="w-8 h-8 text-rose-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">ارزیابی ارزش تراز انبار</span>
            <span className="text-sm font-black font-mono text-blue-500">
              {formatToman(products.reduce((sum, p) => sum + (p.stock * p.price), 0))}
            </span>
          </div>
          <Icons.Package className="w-8 h-8 text-blue-500/10" />
        </div>
      </div>

      {/* ==================== SUB-VIEW 1: SALES REPORT ==================== */}
      {currentViewId === "reports-sales" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border flex flex-col gap-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative flex-1 w-full text-right">
              <input
                type="text"
                placeholder="بر مبنای نام مشتری فیلتر کنید..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-1.5 pr-8 text-xs rounded-lg border outline-hidden text-right"
              />
              <Icons.Search className="w-4 h-4 text-slate-400 absolute top-2 right-2.5" />
            </div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border text-slate-700 bg-white"
            >
              <option>همه زمان‌ها</option>
              <option>۳۰ روز اخیر</option>
              <option>یک سال دوره‌ای</option>
            </select>
          </div>

          <div className="border rounded-2xl overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                <tr>
                  <th className="p-3 text-center">شماره فاکتـور</th>
                  <th className="p-3">مشتری</th>
                  <th className="p-3">تاریخ فاکتور</th>
                  <th className="p-3">سررسید / وضعیت</th>
                  <th className="p-3 text-left">مجموع رقم فاکتور</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium text-slate-800 dark:text-slate-250">
                {paginatedInvoices
                  .filter(inv => inv.customerName.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map(inv => (
                    <tr key={inv.id}>
                      <td className="p-3 text-center font-mono font-bold text-slate-400">{inv.id}</td>
                      <td className="p-3 font-black">{inv.customerName}</td>
                      <td className="p-3 font-mono text-slate-500">{inv.date}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${inv.status === 'پرداخت شده' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-3 text-left font-mono font-bold text-emerald-500">
                        {formatToman(inv.amount)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 2: PURCHASE REPORT ==================== */}
      {currentViewId === "reports-purchase" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border text-center flex flex-col items-center gap-4">
          <Icons.PieChart className="w-12 h-12 text-rose-500/20" />
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">گزارش تدارکات و کسر اعتبار در بستر زنجیره کالا</h3>
          <p className="text-xs text-slate-500 max-w-md leading-relaxed">ریزداده تامین مالی قطعات به همراه نرخ استهلاک و بهای ترخیص گمرکی برای کارخانه‌جات نورد گرم و تامین مصالح فولادی.</p>
          <button className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold">دانلود فایل اکسل گزارش</button>
        </div>
      )}

      {/* ==================== SUB-VIEW 3: PROFIT AND LOSS ==================== */}
      {currentViewId === "reports-pnl" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border max-w-md mx-auto w-full space-y-4 text-xs font-semibold text-right">
          <h3 className="font-bold text-sm border-b pb-2 text-center text-slate-800 dark:text-white">تجزیه و تحلیل ناخالص سالانه دوره‌ای سود و زیان مودیان مالی</h3>
          <div className="flex justify-between border-b pb-2">
            <span>درآمدهای حاصل از فروش رسمی کالا:</span>
            <span className="font-mono text-emerald-500 font-bold">+{formatToman(totalSalesVal)}</span>
          </div>
          <div className="flex justify-between border-b pb-2 text-rose-500">
            <span>کاهش بابت هزینه‌های سرسیف انبارداری:</span>
            <span className="font-mono">-{formatToman(12400000)}</span>
          </div>
          <div className="flex justify-between border-t border-b py-2.5 font-bold text-slate-900 dark:text-white border-b-2 text-sm bg-slate-50 dark:bg-slate-905 p-2 rounded-lg">
            <span>سود خالص منتهی به حال:</span>
            <span className="font-mono text-emerald-600 font-bold">+{formatToman(totalSalesVal - 12400000)}</span>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 4: STOCK INVENTORY REPORT ==================== */}
      {currentViewId === "reports-stock" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border flex flex-col gap-4 text-right">
          <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300 border-b pb-2">پایش ظرفیت فیزیکی کالاها و هشدارهای نقطه سفارش بحرانی</h3>
          <div className="border rounded-2xl overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                <tr>
                  <th className="p-3">کد کالا</th>
                  <th className="p-3">نام کالا</th>
                  <th className="p-3 text-center">موجودی عددی کاردکس</th>
                  <th className="p-3 text-center">وضعیت انبارداری</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium text-slate-800 dark:text-slate-200">
                {products.map(p => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono font-bold text-slate-400">{p.id}</td>
                    <td className="p-3 font-black">{p.name}</td>
                    <td className="p-3 text-center font-mono font-black">{p.stock} عددی</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.stock <= 5 ? 'bg-rose-500/10 text-rose-500 text-xs' : 'bg-emerald-500/10 text-emerald-500'}`}>
                        {p.stock <= 5 ? "بحران کسری موجودی کالا" : "موجودی ایمن"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 5: DEBTORS / CREDITORS ==================== */}
      {currentViewId === "reports-debtors" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border flex flex-col gap-4 text-right">
          <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300 border-b pb-2">فهرست حساب‌های تفصیلی بستانکاران و بدهکاران جاری</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="font-bold text-xs text-rose-500 text-center bg-rose-500/10 p-2 rounded-lg">بد‌هکاران شرکت (مطالبات جاری)</h4>
              <ul className="space-y-2 text-xs font-semibold">
                {debtorsList.map(p => (
                  <li key={p.id} className="flex justify-between border-b pb-1.5 font-sans">
                    <span>{p.name}</span>
                    <span className="text-rose-500 font-mono">-{formatToman(Math.abs(p.balance))}</span>
                  </li>
                ))}
                {debtorsList.length === 0 && <p className="text-center text-slate-400">فهرست خالی</p>}
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-xs text-emerald-500 text-center bg-emerald-500/10 p-2 rounded-lg">بستانکاران شرکت (تعهدات مالی)</h4>
              <ul className="space-y-2 text-xs font-semibold">
                {creditorsList.map(p => (
                  <li key={p.id} className="flex justify-between border-b pb-1.5 font-sans">
                    <span>{p.name}</span>
                    <span className="text-emerald-500 font-mono">+{formatToman(p.balance)}</span>
                  </li>
                ))}
                {creditorsList.length === 0 && <p className="text-center text-slate-400">فهرست خالی</p>}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 6: ACCOUNT FLOW ==================== */}
      {currentViewId === "reports-flow" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border text-center flex flex-col items-center gap-4">
          <Icons.Activity className="w-12 h-12 text-rose-500/20" />
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">گردش حساب تفصیلی اشخاص و طرف‌حساب‌ها</h3>
          <p className="text-xs text-slate-500 max-w-sm leading-relaxed">ثبت لحظه‌ای کلیه تراکنش‌های خروج نقدینگی، پرداخت چک‌ها، فاکتورهای فروش و مرجوعی برای به دست آوردن تراز شناور نهایی بانک مرکزی حسابرسان.</p>
        </div>
      )}
    </div>
  );
}
