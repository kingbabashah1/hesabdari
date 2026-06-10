import React, { useState } from "react";
import * as Icons from "lucide-react";

interface CashModuleProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
}

interface Transaction {
  id: string;
  code: string;
  type: "دریافت" | "پرداخت";
  person_name: string;
  date: string;
  amount: number;
  payment_method: "نقد" | "چک صیادی" | "کارت به کارت" | "حواله پایا";
  bank_name: string;
  description: string;
}

export function CashModule({ currentViewId, onViewChange }: CashModuleProps) {
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("همه");

  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: "tx_1",
      code: "TRX-4421",
      type: "دریافت",
      person_name: "علیرضا محسنی زنگنه",
      date: "1402/10/02",
      amount: 14500000,
      payment_method: "کارت به کارت",
      bank_name: "بانک سامان شعبه اقدسیه",
      description: "پیش پرداخت بابت خرید گرانول PE"
    },
    {
      id: "tx_2",
      code: "TRX-4422",
      type: "پرداخت",
      person_name: "شرکت پخش مواد اولیه غرب",
      date: "1402/10/08",
      amount: 12000000,
      payment_method: "حواله پایا",
      bank_name: "بانک ملی ایران شعبه مرکزی",
      description: "تسویه خرید اسید استئاریک کاردکس"
    }
  ]);

  // Form states
  const [newPerson, setNewPerson] = useState("");
  const [newAmount, setNewAmount] = useState<number | "">("");
  const [newBank, setNewBank] = useState("بانک سامان شعبه اقدسیه");
  const [newMethod, setNewMethod] = useState<any>("کارت به کارت");
  const [newDesc, setNewDesc] = useState("");

  const formatToman = (val: number) => {
    return val.toLocaleString("fa-IR") + " تومان";
  };

  const handleCreateTx = (type: "دریافت" | "پرداخت") => {
    if (!newPerson || !newAmount || Number(newAmount) <= 0) {
      alert("لطفا نام شخص و مبلغ معتبر را پر فرمایید.");
      return;
    }

    setLoading(true);
    const newTx: Transaction = {
      id: "tx_" + Date.now(),
      code: `TRX-${Math.floor(4000 + Math.random() * 5999)}`,
      type,
      person_name: newPerson,
      date: new Date().toLocaleDateString("fa-IR"),
      amount: Number(newAmount),
      payment_method: newMethod,
      bank_name: newBank,
      description: newDesc || "پرداخت خزانه"
    };

    setTransactions([newTx, ...transactions]);
    setNewPerson("");
    setNewAmount("");
    setNewDesc("");
    setSuccessMsg("سند نقدینگی و خزانه با موفقیت در بانک مرکزی سرور تراز شد.");
    setTimeout(() => setSuccessMsg(""), 3500);
    setLoading(false);
  };

  const handleDeleteTx = (id: string, code: string) => {
    if (!confirm(`آیا از حذف معکوس تراکنش ${code} اطمینان دارید؟`)) return;
    setTransactions(transactions.filter(t => t.id !== id));
    setSuccessMsg(`سند تراکنش ${code} با موفقیت حذف گردید.`);
    setTimeout(() => setSuccessMsg(""), 3500);
  };

  return (
    <div className="flex flex-col gap-6" id="cash_module_root">
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <Icons.CheckCircle className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <Icons.DollarSign className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-800 dark:text-white">
              {currentViewId === "cash-receipts" ? "دریافت‌های نقدی و صیادی (دریافت)" :
               currentViewId === "cash-payments" ? "پرداخت‌ها و حواله‌های بانکی (پرداخت)" :
               currentViewId === "cash-balances" ? "تراز وجوه نقدینگی و مانده بانک‌ها" :
               "تحلیل جریان نقدی و پیش‌بینی نقدینگی"}
            </h1>
            <span className="text-xs text-slate-500">مدیریت وجوه نقد، چک‌های تضمینی، صندوق‌های خرد دفتری و حساب‌های متصل بانکی</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onViewChange("cash-receipts")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${currentViewId === 'cash-receipts' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-600'}`}
          >
            قبض دریافت جدید
          </button>
          <button
            onClick={() => onViewChange("cash-payments")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${currentViewId === 'cash-payments' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-600'}`}
          >
            حواله پرداخت جدید
          </button>
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">بانک سامان مجاز</span>
            <span className="text-sm font-black font-mono text-emerald-500">{formatToman(184300000)}</span>
          </div>
          <Icons.Shield className="w-8 h-8 text-emerald-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">بانک ملی جاری</span>
            <span className="text-sm font-black font-mono text-emerald-500">{formatToman(95400000)}</span>
          </div>
          <Icons.ShieldAlert className="w-8 h-8 text-blue-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">دریافتنی معوقه صیاد</span>
            <span className="text-sm font-black font-mono text-indigo-500">۲ چک معلق</span>
          </div>
          <Icons.Calendar className="w-8 h-8 text-indigo-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">انضباط تراکنشی</span>
            <span className="text-xs font-bold text-emerald-500">حفاظت با شناسه الکترونیکی</span>
          </div>
          <Icons.CheckCircle className="w-8 h-8 text-emerald-500/10" />
        </div>
      </div>

      {/* ==================== RECEIPTS & PAYMENTS ==================== */}
      {(currentViewId === "cash-receipts" || currentViewId === "cash-payments") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateTx(currentViewId === "cash-receipts" ? "دریافت" : "پرداخت");
            }}
            className="bg-white dark:bg-slate-950 p-5 rounded-2xl border flex flex-col gap-4 text-right"
          >
            <h3 className="font-bold text-xs text-emerald-500 border-b pb-2">
              {currentViewId === "cash-receipts" ? "ثبت سند دریافت جدید" : "ثبت سند پرداخت و خروج وجه"}
            </h3>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">نام طرف حساب دریافتی/پرداختی *</label>
              <input
                type="text"
                required
                value={newPerson}
                onChange={(e) => setNewPerson(e.target.value)}
                placeholder="مثال: علیرضا زنگنه"
                className="px-3 py-1.5 text-xs rounded-lg border outline-hidden"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">مجموع مبلغ تراکنش مالی (تومان) *</label>
              <input
                type="number"
                required
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="مثال: ۵۰۰۰۰۰"
                className="px-3 py-1.5 text-xs rounded-lg border font-mono text-center"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">حساب بانکی واسط</label>
              <select
                value={newBank}
                onChange={(e) => setNewBank(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-950"
              >
                <option value="بانک سامان شعبه اقدسیه">بانک سامان شعبه اقدسیه (۴۴۳)</option>
                <option value="بانک ملی ایران شعبه مرکزی">بانک ملی ایران شعبه مرکزی (۸۸۲)</option>
                <option value="صندوق نقدی مرکزی شرکت">صندوق نقدی مرکزی شرکت</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">نوع کانال انتقال</label>
              <select
                value={newMethod}
                onChange={(e) => setNewMethod(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-950"
              >
                <option value="کارت به کارت">کارت به کارت زودهنگام</option>
                <option value="حواله پایا">حواله ساتنا/پایا</option>
                <option value="چک صیادی">چک صیادی سامانه پیوند</option>
                <option value="نقد">وجه نقدی فیزیکی</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">توضیحات و شرح حواله</label>
              <textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="..."
                className="px-3 py-1.5 text-xs rounded-lg border h-16 outline-hidden text-right"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-550 text-white font-bold text-xs rounded-lg cursor-pointer"
            >
              ثبت حواله خزانه {currentViewId === "cash-receipts" ? "دریافت وجوه" : "پرداخت وجوه"}
            </button>
          </form>

          {/* Table history list */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-2xl border flex flex-col gap-4">
            <h3 className="font-bold text-xs text-indigo-505 border-b pb-2">تاریخچه حواله‌های ثبت‌شده خزانه</h3>

            <div className="relative">
              <input
                type="text"
                placeholder="به دنبال نام طرف حساب یا شرح ردیف بگردید..."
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
                    <th className="p-3">نوع سند</th>
                    <th className="p-3">نام طرف‌ حساب</th>
                    <th className="p-3 text-left">مجموع رقم</th>
                    <th className="p-3 text-center">جزئیات / حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-medium text-slate-800 dark:text-slate-200">
                  {transactions
                    .filter(t => t.person_name.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map(t => (
                      <tr key={t.id}>
                        <td className="p-3 font-mono text-slate-400 font-bold">{t.code}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.type === 'دریافت' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="p-3 font-black">{t.person_name}</td>
                        <td className={`p-3 text-left font-mono font-bold ${t.type === 'دریافت' ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {formatToman(t.amount)}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleDeleteTx(t.id, t.code)}
                            className="text-rose-500 hover:bg-rose-500/10 px-2 py-0.5 rounded-md font-bold text-[10px]"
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

      {/* ==================== BANK BALANCES ==================== */}
      {currentViewId === "cash-balances" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-slate-700 border-b pb-2 text-right">موجودی لحظه‌ای بانک‌ها و بانکداری الکترونیک</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 border rounded-2xl space-y-3">
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="font-bold text-xs text-slate-900 dark:text-white">بانک صادرات ایران - شعبه بهشتی</span>
                <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-500/10 text-emerald-500 rounded-full">برقرار</span>
              </div>
              <div className="flex justify-between text-xs font-mono font-bold">
                <span className="text-slate-400">شماره حساب جاری:</span>
                <span>010243405001</span>
              </div>
              <div className="flex justify-between text-xs font-mono font-bold">
                <span className="text-slate-400">رقـم مانده نهایی افست:</span>
                <span className="text-emerald-500">{formatToman(143000000)}</span>
              </div>
            </div>

            <div className="p-5 border rounded-2xl space-y-3">
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="font-bold text-xs text-slate-900 dark:text-white">بانک ملت - شعبه آزادی</span>
                <span className="px-2 py-0.5 text-[9px] font-bold bg-slate-500/10 text-slate-500 rounded-full">معلق دفتری</span>
              </div>
              <div className="flex justify-between text-xs font-mono font-bold">
                <span className="text-slate-400">شماره حساب جاری:</span>
                <span>020084531002</span>
              </div>
              <div className="flex justify-between text-xs font-mono font-bold">
                <span className="text-slate-400">رقـم مانده نهایی افست:</span>
                <span className="text-emerald-500">{formatToman(85430000)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ANALYSIS ==================== */}
      {currentViewId === "cash-liquidity" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4 text-center items-center">
          <Icons.Activity className="w-12 h-12 text-teal-500/20" />
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">تحلیل بومی جـریان شناور نقدینگی نقد</h3>
          <p className="text-xs text-slate-450 max-w-sm leading-relaxed">سیستم بر طبق فاکتورهای سررسیددار، اسناد هزینه آتی و درآمد فاکتورهای پیشین تراز نقدینگی شما را برای ۶۰ روز آینده تحلیل امنیتی می‌کند.</p>
        </div>
      )}
    </div>
  );
}
