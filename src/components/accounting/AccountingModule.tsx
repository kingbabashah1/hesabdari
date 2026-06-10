import React, { useState } from "react";
import * as Icons from "lucide-react";

interface AccountingModuleProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
}

interface Voucher {
  id: string;
  code: string;
  date: string;
  debtor_account: string;
  creditor_account: string;
  amount: number;
  description: string;
  status: "پیش‌نویس" | "تایید شده" | "موقت";
}

interface Expense {
  id: string;
  title: string;
  category: "حقوق" | "اجاره دفتر" | "حمل و نقل" | "قبوض" | "خدمات" | "دیگر";
  date: string;
  amount: number;
  payment_method: "نقد" | "کارت" | "حواله";
  description: string;
}

export function AccountingModule({ currentViewId, onViewChange }: AccountingModuleProps) {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("همه");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // State Management
  const [vouchers, setVouchers] = useState<Voucher[]>([
    {
      id: "v_1",
      code: "VOC-1102",
      date: "1402/10/01",
      debtor_account: "صندوق مرکزی ریالی",
      creditor_account: "فروش نقدی روزانه",
      amount: 12500000,
      description: "ثبت صندوق فروش بابت درآمدهای غرفه مرکزی نقدی",
      status: "تایید شده"
    },
    {
      id: "v_2",
      code: "VOC-1103",
      date: "1402/10/05",
      debtor_account: "هزینه اجاره معوقه کارخانه",
      creditor_account: "بانک سامان شعبه اقدسیه",
      amount: 45000000,
      description: "پرداخت حواله اجاره ماهانه دفتـر فروش مرکزی",
      status: "تایید شده"
    },
    {
      id: "v_3",
      code: "VOC-1104",
      date: "1402/10/12",
      debtor_account: "حقوق و دستمزد دی‌ماه رسمی",
      creditor_account: "پیش‌پرداخت مساعده پرسنل",
      amount: 82000000,
      description: "سند ذخیره حقوق پرسنل اداری دفتر مرکزی تهران",
      status: "موقت"
    }
  ]);

  const [expenses, setExpenses] = useState<Expense[]>([
    {
      id: "exp_1",
      title: "اجاره آذرماه دفتر مرکزی",
      category: "اجاره دفتر",
      date: "1402/09/30",
      amount: 15000000,
      payment_method: "حواله",
      description: "واریزی به حساب شرکت عمران البرز"
    },
    {
      id: "exp_2",
      title: "قبض گاز مصرفی سالن تولید",
      category: "قبوض",
      date: "1402/10/02",
      amount: 2400000,
      payment_method: "کارت",
      description: "پرداخت شناسه قبض گاز آبان‌ماه کارگاه هشتگرد"
    }
  ]);

  // Form states for creating new Voucher
  const [newDebtor, setNewDebtor] = useState("هزینه اجاره معوقه کارخانه");
  const [newCreditor, setNewCreditor] = useState("صندوق مرکزی ریالی");
  const [newAmount, setNewAmount] = useState<number | "">("");
  const [newDesc, setNewDesc] = useState("");

  const formatToman = (val: number) => {
    return val.toLocaleString("fa-IR") + " تومان";
  };

  const handleAddVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAmount || Number(newAmount) <= 0) return;

    setLoading(true);
    const newV: Voucher = {
      id: "voc_" + Date.now(),
      code: `VOC-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toLocaleDateString("fa-IR"),
      debtor_account: newDebtor,
      creditor_account: newCreditor,
      amount: Number(newAmount),
      description: newDesc || "ثبت رسمی سند دوبل",
      status: "تایید شده"
    };

    setVouchers([newV, ...vouchers]);
    setNewAmount("");
    setNewDesc("");
    setSuccessMsg("سند دوبل تراز شد و در دفتر روزنامه ثبت گردید.");
    setTimeout(() => setSuccessMsg(""), 3500);
    setLoading(false);
  };

  const handleDeleteVoucher = (id: string, code: string) => {
    if (!confirm(`آیا از ابطال سند حسابداری ${code} اطمینان دارید؟`)) return;
    setVouchers(vouchers.filter((v) => v.id !== id));
    setSuccessMsg(`سند حسابداری ${code} با موفقیت ابطال شد.`);
    setTimeout(() => setSuccessMsg(""), 3500);
  };

  // Pagination & Filtering
  const filteredVouchers = vouchers.filter((v) => {
    return v.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
           v.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
           v.debtor_account.toLowerCase().includes(searchTerm.toLowerCase()) ||
           v.creditor_account.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const totalVouchers = filteredVouchers.length;
  const totalPages = Math.ceil(totalVouchers / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedVouchers = filteredVouchers.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="flex flex-col gap-6" id="accounting_module_root">
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <Icons.CheckCircle className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-teal-500/10 text-teal-500 rounded-xl">
            <Icons.Layers className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-800 dark:text-white">
              {currentViewId === "accounting-vouchers" ? "صدور سند حسابداری رسمی" :
               currentViewId === "accounting-ledger" ? "دفاتر قانونی روزنامه و کل" :
               currentViewId === "accounting-balance-sheet" ? "ترازنامه پایان دوره مالی" :
               currentViewId === "accounting-pnl" ? "صورت حساب رسمی سود و زیان" :
               "ثبت هزینه‌ها و مخارج شرکت"}
            </h1>
            <span className="text-xs text-slate-500">منطبق بر استانداردهای حسابرسی دوبل سازمان امور مالیاتی کشور</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onViewChange("accounting-vouchers")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all border ${currentViewId === 'accounting-vouchers' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-slate-600 border-slate-200'}`}
          >
            سند دوبل جدید
          </button>
          <button
            onClick={() => onViewChange("accounting-ledger")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all border ${currentViewId === 'accounting-ledger' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-slate-600 border-slate-200'}`}
          >
            دفتر کل و روزنامه
          </button>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">تراز دارایی نقد (صندوق)</span>
            <span className="text-sm font-black font-mono text-emerald-500">
              {formatToman(125000000)}
            </span>
          </div>
          <Icons.ShieldAlert className="w-8 h-8 text-emerald-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">مجموع هزینه‌های دی ماه</span>
            <span className="text-sm font-black font-mono text-rose-500 font-bold">
              {formatToman(17400000)}
            </span>
          </div>
          <Icons.PieChart className="w-8 h-8 text-rose-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">مبارزه با عدم مطابقت مالی</span>
            <span className="text-xs font-black text-emerald-500">تراز موازنه دوبل: ۱۰۰٪</span>
          </div>
          <Icons.CheckCircle2 className="w-8 h-8 text-teal-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">جمع ارزی بستانکاران</span>
            <span className="text-sm font-black font-mono text-slate-900 dark:text-white">
              {formatToman(140200000)}
            </span>
          </div>
          <Icons.TrendingUp className="w-8 h-8 text-indigo-500/10" />
        </div>
      </div>

      {/* ==================== SCREEN 1: NEW VOUCHER (DOUBLE ENTRY) ==================== */}
      {currentViewId === "accounting-vouchers" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Add voucher form */}
          <form onSubmit={handleAddVoucher} className="bg-white dark:bg-slate-950 p-5 rounded-2xl border flex flex-col gap-4">
            <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">ثبت دستی سند حسابداری دو طرفه</h3>

            <div className="flex flex-col gap-1 text-right">
              <label className="text-[10px] text-slate-500">سرفصل حساب بستانکار (طلبکار)</label>
              <select
                value={newCreditor}
                onChange={(e) => setNewCreditor(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-950"
              >
                <option value="صندوق مرکزی ریالی">صندوق مرکزی ریالی</option>
                <option value="بانک سامان شعبه اقدسیه">بانک سامان شعبه اقدسیه</option>
                <option value="اشخاص - بستانکار شرکت نفت">اشخاص - بستانکار شرکت نفت</option>
                <option value="پیش‌پرداخت مساعده پرسنل">پیش‌پرداخت مساعده پرسنل</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 text-right">
              <label className="text-[10px] text-slate-500">سرفصل حساب بدهکار (پرداخت‌گیرنده)</label>
              <select
                value={newDebtor}
                onChange={(e) => setNewDebtor(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-950"
              >
                <option value="هزینه اجاره معوقه کارخانه">هزینه اجاره معوقه کارخانه</option>
                <option value="حقوق و دستمزد دی‌ماه رسمی">حقوق و دستمزد دی‌ماه رسمی</option>
                <option value="هزینه‌های ملکی و جاری">هزینه‌های ملکی و جاری</option>
                <option value="فروش نقدی روزانه">فروش نقدی روزانه</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 text-right">
              <label className="text-[10px] text-slate-500">مبلغ قطعی سند (تومان) *</label>
              <input
                type="number"
                required
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="مثال: ۵۰۰۰۰۰"
                className="px-3 py-1.5 text-xs rounded-lg border font-mono text-center"
              />
            </div>

            <div className="flex flex-col gap-1 text-right">
              <label className="text-[10px] text-slate-500">توضیحات مفصل روی روکش سند</label>
              <textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="توضیحات کافی..."
                className="px-3 py-1.5 text-xs rounded-lg border h-20 text-right outline-hidden"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-505 text-white font-bold text-xs rounded-lg"
            >
              موازنه و ثبت قطعی سند کل +
            </button>
          </form>

          {/* Vouchers list table */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-2xl border flex flex-col gap-4">
            <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">اسناد روزنامه ثبت شده در دفتر کل</h3>
            <div className="relative">
              <input
                type="text"
                placeholder="جست‌وجوی کد سند، معین بدهکار یا شرح..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-1.5 pr-8 text-xs rounded-md border text-right outline-hidden"
              />
              <Icons.Search className="w-4 h-4 text-slate-400 absolute top-2 right-2.5" />
            </div>

            <div className="border rounded-xl overflow-hidden">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                  <tr>
                    <th className="p-3">شماره سند</th>
                    <th className="p-3">شرح بابت</th>
                    <th className="p-3">بدهکار / بستانکار</th>
                    <th className="p-3 text-left">مجموع سند</th>
                    <th className="p-3 text-center">ابطال سند</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-medium">
                  {paginatedVouchers.map((v) => (
                    <tr key={v.id}>
                      <td className="p-3 font-mono font-bold text-slate-400">{v.code}</td>
                      <td className="p-3 max-w-[200px] truncate">{v.description}</td>
                      <td className="p-3">
                        <div className="text-[10px] text-rose-500">بدهکار: {v.debtor_account}</div>
                        <div className="text-[10px] text-emerald-500">بستانکار: {v.creditor_account}</div>
                      </td>
                      <td className="p-3 text-left font-mono font-extrabold">{formatToman(v.amount)}</td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleDeleteVoucher(v.id, v.code)}
                          className="px-2 py-0.5 text-[10px] bg-rose-500/15 text-rose-500 rounded-md font-bold"
                        >
                          ابطال سند
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 2: LEDGER (JOURNAL AND GENERAL LEDGER) ==================== */}
      {currentViewId === "accounting-ledger" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">دفتر اندیکاتور روزنامه رسمی کارخانه</h3>
          <p className="text-xs text-slate-450 leading-relaxed">در این بخش تمامی رویدادهای مالی بر حسب حق تقدم تاریخی ثبت و مانه نهایی آنها در تراز چهارستونی به معین کل تخصیص می‌یابد.</p>

          <div className="border rounded-xl">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                <tr>
                  <th className="p-3 text-center">تاریخ روزنامه</th>
                  <th className="p-3">کد حساب معین کل</th>
                  <th className="p-3">شرح ردیف اسناد مالی</th>
                  <th className="p-3 text-left">مبلغ بدهکار (ریال)</th>
                  <th className="p-3 text-left">مبلغ بستانکار (ریال)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono font-bold">
                <tr>
                  <td className="p-3 text-center text-slate-400 font-sans">۱۴۰۲/۱۰/۰۱</td>
                  <td className="p-3 font-sans">۱۰۱۱۲۰ - صندوق ریالی</td>
                  <td className="p-3 text-slate-900 dark:text-slate-100 font-sans">فروش نقدی دور اول کالا</td>
                  <td className="p-3 text-left text-rose-500">۱۲۵,۰۰۰,۰۰۰</td>
                  <td className="p-3 text-left">۰</td>
                </tr>
                <tr>
                  <td className="p-3 text-center text-slate-400 font-sans">۱۴۰۲/۱۰/۰۵</td>
                  <td className="p-3 font-sans">۳۰۴۰۰۲ - هزینه ملک</td>
                  <td className="p-3 text-slate-900 dark:text-slate-100 font-sans">پرداخت اجاره سالانه</td>
                  <td className="p-3 text-left text-rose-500">۴۵,۰۰۰,۰۰۰</td>
                  <td className="p-3 text-left">۰</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 3: BALANCE SHEET ==================== */}
      {currentViewId === "accounting-balance-sheet" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">ترازنامه مالی منطبق بر فرم مصوب مالیاتی (تلفیقی)</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Col - Assets */}
            <div className="space-y-3">
              <h4 className="font-bold text-xs text-emerald-500 bg-emerald-500/10 p-2.5 rounded-lg text-center">دارایی‌ها و مطالبات جاری (بدهکار)</h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500">صندوق‌ها و بانک‌های ریالی</span>
                  <span className="font-mono">{formatToman(145000000)}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500">حساب‌های دریافتنی از مشتریان</span>
                  <span className="font-mono">{formatToman(93100000)}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500">موجودی فیزیکی قطعات و کالا</span>
                  <span className="font-mono">{formatToman(320000000)}</span>
                </div>
                <div className="flex justify-between font-bold border-t pt-2 text-sm text-slate-900 dark:text-white">
                  <span>جمع کل دارایی‌ها:</span>
                  <span className="font-mono text-emerald-500">{formatToman(558100000)}</span>
                </div>
              </div>
            </div>

            {/* Right Col - Liabilities & Equity */}
            <div className="space-y-3">
              <h4 className="font-bold text-xs text-indigo-500 bg-indigo-500/10 p-2.5 rounded-lg text-center">بدهی‌ها و حقوق صاحبان سهام (بستانکار)</h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500">حساب‌های پرداختنی (تامین‌کنندگان)</span>
                  <span className="font-mono">{formatToman(140200000)}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500">ذخیره مالیات بر ارزش افزوده</span>
                  <span className="font-mono">{formatToman(18000000)}</span>
                </div>
                <div className="flex justify-between border-b pb-1.5">
                  <span className="text-slate-500">حقوق صاحبان سهام و انباشته</span>
                  <span className="font-mono">{formatToman(399900000)}</span>
                </div>
                <div className="flex justify-between font-bold border-t pt-2 text-sm text-slate-900 dark:text-white">
                  <span>جمع کل بدهی‌ها و سرمایه:</span>
                  <span className="font-mono text-indigo-500">{formatToman(558100000)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 4: PNL STATEMENT ==================== */}
      {currentViewId === "accounting-pnl" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">صورت حساب ارزیابی سود و زیان منتهی به حال حاضر</h3>

          <div className="p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl max-w-lg mx-auto w-full space-y-4 text-xs font-semibold">
            <div className="flex justify-between border-b pb-2">
              <span>درآمد ناخالص عملیاتی حاصل از فروش:</span>
              <span className="font-mono text-emerald-500 font-bold">+{formatToman(412000000)}</span>
            </div>
            <div className="flex justify-between border-b pb-2 text-rose-500">
              <span>بهای تمام شده کالا و زنجیره تولید:</span>
              <span className="font-mono">-{formatToman(210000000)}</span>
            </div>
            <div className="flex justify-between border-b pb-2 font-bold text-slate-900 dark:text-white text-sm bg-white dark:bg-slate-950 p-2 rounded-lg">
              <span>۱. سود ناخالص عملیاتی:</span>
              <span className="font-mono">+{formatToman(202000000)}</span>
            </div>
            <div className="flex justify-between border-b pb-2 text-orange-500">
              <span>کاهش بابت هزینه‌های اداری، جاری و قبوض:</span>
              <span className="font-mono">-{formatToman(17400000)}</span>
            </div>
            <div className="flex justify-between border-t-2 pt-3 font-black text-emerald-500 text-base">
              <span>سود خالص نهایی قبل از کسر مالیات:</span>
              <span className="font-mono">{formatToman(184600000)}</span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 5: EXPENSES MANAGER ==================== */}
      {currentViewId === "accounting-expenses" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">مدیریت ریز هزینه‌های سازمان و صدور قبوض مخارج</h3>

          <div className="border rounded-2xl overflow-hidden spill-container">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                <tr>
                  <th className="p-4">شرح هزینه</th>
                  <th className="p-4">دسته‌بندی معین</th>
                  <th className="p-4">تاریخ فاکتـور</th>
                  <th className="p-4">روش تسویه پرداخت</th>
                  <th className="p-4 text-left">مجموع رقم هزینه</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium">
                {expenses.map(e => (
                  <tr key={e.id}>
                    <td className="p-4 font-black">{e.title}</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-500/10 text-indigo-500 font-bold">
                        {e.category}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-slate-400">{e.date}</td>
                    <td className="p-4">{e.payment_method}</td>
                    <td className="p-4 text-left font-mono font-bold text-rose-500">{formatToman(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
