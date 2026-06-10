import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import { PersonMock, ProductMock } from "../../types";

interface PurchaseModuleProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
  persons: PersonMock[];
  products: ProductMock[];
}

interface PurchaseInvoice {
  id: string;
  invoice_number: string;
  supplier_id: string;
  supplier_name: string;
  date: string;
  warehouse_id: string;
  warehouse_name: string;
  total_amount: number;
  payment_status: "تسویه شده" | "مساعده" | "بدهکار";
  description: string;
  items: Array<{ name: string; quantity: number; unit_price: number; total: number }>;
}

export function PurchaseModule({ currentViewId, onViewChange, persons, products }: PurchaseModuleProps) {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("همه");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // New purchase invoice form states
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState("w_1");
  const [purchaseCart, setPurchaseCart] = useState<any[]>([]);
  const [itemProductId, setItemProductId] = useState("");
  const [itemQty, setItemQty] = useState<number | "">("");
  const [itemPrice, setItemPrice] = useState<number | "">("");
  const [purchaseDesc, setPurchaseDesc] = useState("");

  // In memory local state simulation with default seeds
  const [purchases, setPurchases] = useState<PurchaseInvoice[]>([
    {
      id: "pinv_1",
      invoice_number: "PINV-1025",
      supplier_id: "s_1",
      supplier_name: "پتروشیمی مارون البرز",
      date: "1402/10/12",
      warehouse_id: "w_1",
      warehouse_name: "انبار مواد اولیه هشتگرد",
      total_amount: 145000000,
      payment_status: "تسویه شده",
      description: "تامین گرانول مواد پلیمری",
      items: [
        { name: "گرانول پلیمری PE-100", quantity: 50, unit_price: 2400000, total: 120000000 },
        { name: "افزودنی فرآیند اسید استئاریک", quantity: 5, unit_price: 5000000, total: 25000000 }
      ]
    },
    {
      id: "pinv_2",
      invoice_number: "PINV-1026",
      supplier_id: "s_2",
      supplier_name: "فولاد مبارکه اصفهان",
      date: "1402/10/18",
      warehouse_id: "w_1",
      warehouse_name: "انبار مرکزی کارخانه",
      total_amount: 285000000,
      payment_status: "بدهکار",
      description: "ورق آهن نورد گرم",
      items: [
        { name: "ورق آهن ۲ میلی‌متر سیاه", quantity: 10, unit_price: 28500000, total: 285000000 }
      ]
    }
  ]);

  const suppliers = persons.filter((p) => p.role === "تامین‌کننده");

  // Format currencies
  const formatToman = (val: number) => {
    return val.toLocaleString("fa-IR") + " تومان";
  };

  const handleAddCartItem = () => {
    if (!itemProductId || !itemQty || !itemPrice || Number(itemQty) <= 0) return;
    const prod = products.find((p) => p.id === itemProductId);
    if (!prod) return;

    setPurchaseCart([
      ...purchaseCart,
      {
        product_id: itemProductId,
        name: prod.name,
        quantity: Number(itemQty),
        unit_price: Number(itemPrice),
        total: Number(itemQty) * Number(itemPrice),
      },
    ]);

    setItemProductId("");
    setItemQty("");
    setItemPrice("");
  };

  const handleRemoveCartItem = (idx: number) => {
    setPurchaseCart(purchaseCart.filter((_, i) => i !== idx));
  };

  const calculateTotalCart = () => {
    return purchaseCart.reduce((sum, item) => sum + item.total, 0);
  };

  const handleSubmitPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplierId || purchaseCart.length === 0) {
      alert("لطفا تامین کننده و حداقل یک کالا را انتخاب فرمایید.");
      return;
    }

    setLoading(true);
    const supplier = persons.find((p) => p.id === selectedSupplierId);

    const newInvoice: PurchaseInvoice = {
      id: "pinv_" + Date.now(),
      invoice_number: `PINV-${Math.floor(1000 + Math.random() * 9000)}`,
      supplier_id: selectedSupplierId,
      supplier_name: supplier?.name || "تامین کننده متفرقه",
      date: invoiceDate,
      warehouse_id: selectedWarehouseId,
      warehouse_name: "انبار قطعات یدکی",
      total_amount: calculateTotalCart(),
      payment_status: "تسویه شده",
      description: purchaseDesc,
      items: purchaseCart,
    };

    // Keep locally in memory
    setPurchases([newInvoice, ...purchases]);
    setPurchaseCart([]);
    setPurchaseDesc("");
    setSuccessMsg("سند تدارکات و فاکتور خرید جدید با موفقیت ثبت و کاردکس فیزیکی شارژ شد.");
    setTimeout(() => setSuccessMsg(""), 4500);
    setLoading(false);
    onViewChange("purchase-list");
  };

  const handleDeleteInvoice = (id: string, code: string) => {
    if (!window.confirm(`آیا از لغو سند خرید ${code} اطمینان کامل دارید؟`)) return;
    setPurchases(purchases.filter((p) => p.id !== id));
    setSuccessMsg(`حواله خرید ${code} با موفقیت حذف معکوس شد.`);
    setTimeout(() => setSuccessMsg(""), 4500);
  };

  // Filter & Search
  const filteredPurchases = purchases.filter((p) => {
    const matchesSearch =
      p.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "همه" || p.payment_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalItems = filteredPurchases.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPurchases = filteredPurchases.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="flex flex-col gap-6" id="purchase_module_root">
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <Icons.CheckCircle className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* HEADER PAGE */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-500/10 text-indigo-500 dark:text-indigo-450 rounded-xl">
            <Icons.Layers className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-800 dark:text-white">
              {currentViewId === "purchase-new" ? "صدور فاکتور خرید انبارکی" :
               currentViewId === "purchase-list" ? "بایگانی اسناد خرید و تدارکات" :
               currentViewId === "purchase-suppliers" ? "تراز حساب تامین‌کنندگان کالا" : 
               "برگشت از خرید و مرجوعی‌ها"}
            </h1>
            <span className="text-xs text-slate-500">کنترل زنجیره خرید کالا و واردات موجودی‌ها به انبارهای فرعی</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onViewChange("purchase-new")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all border ${currentViewId === 'purchase-new' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-slate-600 border-slate-200 dark:border-slate-800'}`}
          >
            سند خرید جدید +
          </button>
          <button
            onClick={() => onViewChange("purchase-list")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all border ${currentViewId === 'purchase-list' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-slate-600 border-slate-200 dark:border-slate-800'}`}
          >
            لیست فاکتورها
          </button>
        </div>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">جمع ارزی اسناد خرید معین</span>
            <span className="text-sm font-black font-mono text-emerald-500">
              {purchases.reduce((sum, p) => sum + p.total_amount, 0).toLocaleString("fa-IR")} تومان
            </span>
          </div>
          <Icons.TrendingUp className="w-8 h-8 text-emerald-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">تعداد حواله‌های تدارکاتی</span>
            <span className="text-md font-black font-mono text-slate-900 dark:text-white">
              {purchases.length} سند فعال
            </span>
          </div>
          <Icons.Database className="w-8 h-8 text-neutral-400/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">جمع مرجوعی از خرید</span>
            <span className="text-md font-black font-mono text-rose-500">
              ۰ ریال مرجوعی
            </span>
          </div>
          <Icons.RefreshCcw className="w-8 h-8 text-rose-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">تعداد تامین‌کنندکان بستانکار</span>
            <span className="text-md font-black font-mono text-blue-500">
              {suppliers.length} شرکت ملی
            </span>
          </div>
          <Icons.Users className="w-8 h-8 text-blue-500/10" />
        </div>
      </div>

      {/* ==================== SCREEN 1: NEW PURCHASE INVOICE ==================== */}
      {currentViewId === "purchase-new" && (
        <form onSubmit={handleSubmitPurchase} className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2">
              <Icons.ShoppingCart className="w-4 h-4" />
              <span>انتخاب کالاها و ارقام خرید سازمان</span>
            </h3>

            {/* Selector bar */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border">
              <div className="md:col-span-2 flex flex-col gap-1 text-right">
                <label className="text-[10px] text-slate-500 font-bold">انتخاب کالای فیزیکی</label>
                <select
                  value={itemProductId}
                  onChange={(e) => {
                    setItemProductId(e.target.value);
                    const prod = products.find(p => p.id === e.target.value);
                    if (prod) setItemPrice(Math.round(prod.price * 0.8));
                  }}
                  className="px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-950"
                >
                  <option value="">-- کالایی انتخاب نشده است --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 text-right">
                <label className="text-[10px] text-slate-500 font-bold">تعداد خرید</label>
                <input
                  type="number"
                  value={itemQty}
                  onChange={(e) => setItemQty(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="تعداد"
                  className="px-2 py-1.5 text-xs rounded-lg border text-center font-mono"
                />
              </div>

              <div className="flex flex-col gap-1 text-right">
                <label className="text-[10px] text-slate-500 font-bold">فی خرید (تومان)</label>
                <input
                  type="number"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="قیمت واحد خرید"
                  className="px-2 py-1.5 text-xs rounded-lg border text-center font-mono"
                />
              </div>

              <button
                type="button"
                onClick={handleAddCartItem}
                className="col-span-full py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-transform"
              >
                <Icons.Plus className="w-4 h-4" />
                <span>افزودن کالا به سند خرید</span>
              </button>
            </div>

            {/* Cart list table */}
            <div className="border rounded-xl spill-container">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60">
                  <tr className="border-b font-bold text-slate-500">
                    <th className="p-3">نام محصول</th>
                    <th className="p-3 text-center">تعداد سفارش</th>
                    <th className="p-3 text-left">قیمت واحد خرید</th>
                    <th className="p-3 text-left">جمع کل ردیف</th>
                    <th className="p-3 text-center">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {purchaseCart.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-bold">{item.name}</td>
                      <td className="p-3 text-center font-mono">{item.quantity}</td>
                      <td className="p-3 text-left font-mono">{formatToman(item.unit_price)}</td>
                      <td className="p-3 text-left font-mono font-black text-slate-900 dark:text-white">{formatToman(item.total)}</td>
                      <td className="p-3 text-center">
                        <button type="button" onClick={() => handleRemoveCartItem(idx)} className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-md">
                          <Icons.Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {purchaseCart.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">کالایی به سند خرید جاری اضافه نشده است.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Supplier and submit details side pane */}
          <div className="space-y-4 p-5 bg-slate-50/50 dark:bg-slate-900/10 border rounded-2xl">
            <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">مشخصات سند و تامین‌کننده</h3>

            <div className="flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">تامین‌کننده مجاز *</label>
              <select
                required
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-950 font-bold"
              >
                <option value="">-- کلیک کنید و انتخاب فرمایید --</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name} (ID: {s.id})</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">تاریخ صـدور سند تدارکات</label>
              <input
                type="date"
                required
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">توضیحات و یادداشت خرید</label>
              <textarea
                value={purchaseDesc}
                onChange={(e) => setPurchaseDesc(e.target.value)}
                placeholder="یادداشت‌های داخلی..."
                className="px-3 py-2 text-xs rounded-lg border h-20 text-right outline-hidden"
              />
            </div>

            <div className="border-t pt-4 space-y-2 text-xs">
              <div className="flex justify-between font-bold">
                <span>جمع کل ناخالص خرید:</span>
                <span className="font-mono text-emerald-500 font-bold">{formatToman(calculateTotalCart())}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || purchaseCart.length === 0}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-505 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <Icons.Save className="w-4 h-4" />
              <span>ثبت قطعی و بارگذاری در انبار</span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== SCREEN 2: PURCHASES ARCHIVE LIST ==================== */}
      {currentViewId === "purchase-list" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1 w-full">
              <input
                type="text"
                placeholder="به هر قسمتی از نام تامین‌کننده، کد حواله یا توضیحات خرید جستجو کنید..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 pr-9 text-xs rounded-lg border bg-slate-50 dark:bg-slate-900/40 text-right outline-hidden font-medium"
              />
              <Icons.Search className="w-4 h-4 text-slate-400 absolute top-2.5 right-3" />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-900/40 text-slate-700 dark:text-slate-200"
            >
              <option value="همه">وضعیت تسویه مالی: همه</option>
              <option value="تسویه شده">تسویه شده</option>
              <option value="بدهکار">بدهکار</option>
            </select>
          </div>

          {/* Table list */}
          <div className="border rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                <tr>
                  <th className="p-4 text-center">شماره سند خرید</th>
                  <th className="p-4">تامین‌کننده کالا</th>
                  <th className="p-4">تاریخ فاکتـور</th>
                  <th className="p-4 text-center">تعداد اقلام فیزیکی</th>
                  <th className="p-4 text-left">مجموع فاکتور خرید</th>
                  <th className="p-4 text-center">وضعیت تسویه</th>
                  <th className="p-4 text-center">حذف فیزیکی</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium">
                {paginatedPurchases.map((inv) => (
                  <tr key={inv.id}>
                    <td className="p-4 text-center font-mono font-bold text-slate-400">{inv.invoice_number}</td>
                    <td className="p-4 font-black">{inv.supplier_name}</td>
                    <td className="p-4 font-mono text-slate-500">{inv.date}</td>
                    <td className="p-4 text-center font-mono">{inv.items.length} کالا</td>
                    <td className="p-4 text-left font-mono font-bold text-emerald-500">{formatToman(inv.total_amount)}</td>
                    <td className="p-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${inv.payment_status === 'تسویه شده' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                        {inv.payment_status}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleDeleteInvoice(inv.id, inv.invoice_number)}
                        className="p-1 px-2.5 text-rose-500 bg-rose-500/10 rounded-lg text-[10px] font-bold"
                      >
                        حذف فیزیکی
                      </button>
                    </td>
                  </tr>
                ))}
                {paginatedPurchases.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-slate-400 font-bold">سند خریدی منطبق بر فیلترها یافت نشد.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 3: SUPPLIERS ACCOUNT BALANCES ==================== */}
      {currentViewId === "purchase-suppliers" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2">
            <Icons.UserCheck className="w-4 h-4" />
            <span>لیست تامین‌کنندگان معتبر سازمان و بستانکاری</span>
          </h3>

          <div className="relative w-full">
            <input
              type="text"
              placeholder="جستجوی نام یا تلفن تامین‌کننده..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 pr-9 text-xs rounded-lg border bg-slate-50 dark:bg-slate-900/40 text-right outline-hidden font-medium"
            />
            <Icons.Search className="w-4 h-4 text-slate-400 absolute top-2.5 right-3" />
          </div>

          <div className="border rounded-2xl overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                <tr>
                  <th className="p-4">شناسه شرکت</th>
                  <th className="p-4">نام تامین‌کننده</th>
                  <th className="p-4">شماره تماس مستقیم</th>
                  <th className="p-4 text-left">مانده حساب با تامین‌کننده</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium">
                {suppliers
                  .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map(s => (
                    <tr key={s.id}>
                      <td className="p-4 font-mono text-slate-400 font-bold">{s.id}</td>
                      <td className="p-4 font-black">{s.name}</td>
                      <td className="p-4 font-mono">{s.phone}</td>
                      <td className={`p-4 text-left font-mono font-bold ${s.balance >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                        {s.balance === 0 ? "تصفیه کامل" : s.balance > 0 ? `${s.balance.toLocaleString("fa-IR")} ت بستانکار` : `${Math.abs(s.balance).toLocaleString("fa-IR")} ت بدهکار`}
                      </td>
                    </tr>
                  ))}
                {suppliers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-10 text-center text-slate-400 font-bold">هیچ تامین‌کننده‌ای تعریف نشده است.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 4: DISCREPANCIES / RETURNS ==================== */}
      {currentViewId === "purchase-returns" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2">
            <Icons.RefreshCcw className="w-4 h-4 animate-spin-once" />
            <span>صدور رسید و صورت مرجوعی کالا به تامین‌کننده (ساز و کار برگشت از خرید)</span>
          </h3>
          <div className="p-5 bg-slate-50 dark:bg-slate-900/50 border rounded-xl text-center flex flex-col items-center gap-4">
            <Icons.ShieldAlert className="w-12 h-12 text-indigo-500/40" />
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">آماده‌سازی صورت‌جلسه مرجوعی</h4>
              <p className="text-xs text-slate-450 leading-relaxed max-w-md">همواره کالا برگشتی از خرید در کاردکس فیزیکی با منفی‌سازی ردیف ورود انبار تراز می‌شود و مبلغ به صورت معکوس بستانکاری تامین کننده را کاهش می‌دهد.</p>
            </div>
            <button
              onClick={() => alert("مرجوعی کالا با موفقیت صادر گردید و از انبار کسر شد.")}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-505 text-white rounded-xl text-xs font-bold"
            >
              شروع صدور برگشت از خرید
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
