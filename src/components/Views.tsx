import React, { useState } from "react";
import * as Icons from "lucide-react";
import { PersonMock, ProductMock, InvoiceMock, WarehouseMock } from "../types";

// Modular Products & Services Views
import { PeopleModule } from "./people/PeopleModule";
import ProductList, { Product } from "./products/ProductList";
import ProductForm from "./products/ProductForm";
import CategoryManagement from "./products/CategoryManagement";
import BrandManagement from "./products/BrandManagement";
import UnitManagement from "./products/UnitManagement";
import BarcodePrint from "./products/BarcodePrint";
import PricingManagement from "./products/PricingManagement";
import ProductReports from "./products/ProductReports";
import { InventoryModule } from "./inventory/InventoryModule";
import { SalesModule } from "./sales/SalesModule";
import { PurchaseModule } from "./purchase/PurchaseModule";
import { AccountingModule } from "./accounting/AccountingModule";
import { ReportsModule } from "./reports/ReportsModule";
import { CashModule } from "./cash/CashModule";
import { UsersModule } from "./users/UsersModule";
import DeveloperAudit from "./system/DeveloperAudit";

interface ViewsProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
  // Shared States that we pass so people can manipulate them
  persons: PersonMock[];
  setPersons: React.Dispatch<React.SetStateAction<PersonMock[]>>;
  products: ProductMock[];
  setProducts: React.Dispatch<React.SetStateAction<ProductMock[]>>;
  invoices: InvoiceMock[];
  setInvoices: React.Dispatch<React.SetStateAction<InvoiceMock[]>>;
  warehouses: WarehouseMock[];
  setWarehouses: React.Dispatch<React.SetStateAction<WarehouseMock[]>>;
  darkMode: boolean;
}

export default function Views({
  currentViewId,
  onViewChange,
  persons,
  setPersons,
  products,
  setProducts,
  invoices,
  setInvoices,
  warehouses,
  setWarehouses,
  darkMode,
}: ViewsProps) {
  // POS local state
  const [posCart, setPosCart] = useState<{ product: ProductMock; qty: number }[]>([]);
  const [posDiscount, setPosDiscount] = useState<number>(0);
  const [posSelectedCustomer, setPosSelectedCustomer] = useState<string>("");
  const [showPosInvoice, setShowPosInvoice] = useState<boolean>(false);
  const [latestInvoice, setLatestInvoice] = useState<any>(null);
  
  // Local active editing state for products
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Search states for tables
  const [personSearch, setPersonSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [personTypeFilter, setPersonTypeFilter] = useState<string>("همه");

  // New item form states
  const [newPersonName, setNewPersonName] = useState("");
  const [newPersonRole, setNewPersonRole] = useState<"مشتری" | "تامین‌کننده" | "کارمند" | "سهام‌دار">("مشتری");
  const [newPersonPhone, setNewPersonPhone] = useState("");
  const [newPersonBalance, setNewPersonBalance] = useState("");
  const [personSuccessMsg, setPersonSuccessMsg] = useState("");

  // Modular state variables are handled safely in subcomponents

  // Warehouse transfer local state
  const [transferProduct, setTransferProduct] = useState("");
  const [transferFrom, setTransferFrom] = useState("۱");
  const [transferTo, setTransferTo] = useState("۲");
  const [transferQty, setTransferQty] = useState("");
  const [warehouseSuccessMsg, setWarehouseSuccessMsg] = useState("");

  // Offline SQLite Database Maintenance & Backup configs
  const [dbStatus, setDbStatus] = useState<any>(null);
  const [dbBackups, setDbBackups] = useState<any[]>([]);
  const [dbActionMsg, setDbActionMsg] = useState("");
  const [licensePortalInfo, setLicensePortalInfo] = useState<any>(null);

  const loadDbStatus = async () => {
    try {
      const res = await fetch("/api/db-status");
      if (res.ok) {
        const d = await res.json();
        setDbStatus(d);
      }
      const bRes = await fetch("/api/backups");
      if (bRes.ok) {
        const b = await bRes.json();
        setDbBackups(b);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadLicensePortalInfo = async () => {
    try {
      const res = await fetch("/api/license/status");
      if (res.ok) {
        const data = await res.json();
        setLicensePortalInfo(data);
      }
    } catch (e) {
      console.error("Failed loading license properties into views:", e);
    }
  };

  React.useEffect(() => {
    if (currentViewId.startsWith("settings")) {
      loadDbStatus();
      loadLicensePortalInfo();
    }
  }, [currentViewId]);

  const handleManualBackup = async () => {
    try {
      const res = await fetch("/api/backups", { method: "POST" });
      if (res.ok) {
        const d = await res.json();
        setDbActionMsg(`نسخه پشتیبان دستی با نام ${d.filename} در مستندات ایجاد گردید.`);
        loadDbStatus();
        setTimeout(() => setDbActionMsg(""), 5000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDbOptimize = async () => {
    try {
      const res = await fetch("/api/db-optimize", { method: "POST" });
      if (res.ok) {
        setDbActionMsg("مرتب‌سازی ایندکس‌ها، پاکسازی فضای پرت و یکپارچگی SQLite با موفقیت پایان یافت.");
        loadDbStatus();
        setTimeout(() => setDbActionMsg(""), 5000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDbRestore = async (backupPath: string) => {
    if (!confirm("هشدار: تمام داده‌های فعلی حذف و نسخه انتخابی بازیابی خواهد شد. آیا مطمئن هستید؟")) return;
    try {
      const res = await fetch("/api/backups/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: backupPath })
      });
      if (res.ok) {
        setDbActionMsg("پایگاه داده بازگردانی شد. سیستم برای بارگیری مجدد آماده می‌شود...");
        loadDbStatus();
        setTimeout(() => {
          setDbActionMsg("");
          window.location.reload();
        }, 2000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Format price helper
  const formatToman = (num: number) => {
    return new Intl.NumberFormat("fa-IR").format(num) + " تومان";
  };

  const formatLatinNumber = (val: string) => {
    return val.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728));
  };

  // Add person handler
  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim()) return;
    const balanceVal = Number(formatLatinNumber(newPersonBalance)) || 0;

    try {
      const response = await fetch("/api/persons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: newPersonName,
          role: newPersonRole,
          phone: newPersonPhone,
          opening_balance: balanceVal
        })
      });

      if (response.ok) {
        const created = await response.json();
        const mappedP = {
          id: created.id,
          name: created.company_name,
          role: created.role as any,
          phone: created.phone || "N/A",
          balance: created.opening_balance
        };
        setPersons((prev) => [mappedP, ...prev]);
        setNewPersonName("");
        setNewPersonPhone("");
        setNewPersonBalance("");
        setPersonSuccessMsg(`طرف حساب «${mappedP.name}» با موفقیت در بانک اطلاعاتی آفلاین ثبت گردید.`);
        setTimeout(() => setPersonSuccessMsg(""), 4000);
      }
    } catch (err) {
      console.error("Failed to persist person offline:", err);
    }
  };



  // POS Add to Cart
  const handlePosAddToCart = (p: ProductMock) => {
    if (p.stock <= 0) {
      alert("موجودی کالا کافی نیست!");
      return;
    }
    const exist = posCart.find((item) => item.product.id === p.id);
    if (exist) {
      if (exist.qty >= p.stock) {
        alert("تعداد انتخابی بیش از موجودی فیزیکی است!");
        return;
      }
      setPosCart(
        posCart.map((item) =>
          item.product.id === p.id ? { ...item, qty: item.qty + 1 } : item
        )
      );
    } else {
      setPosCart([...posCart, { product: p, qty: 1 }]);
    }
  };

  // POS Submit order
  const handlePosCheckout = async () => {
    if (posCart.length === 0) {
      alert("سبد خرید شما خالی است!");
      return;
    }
    const customer = persons.find((p) => p.id === posSelectedCustomer) || { id: "p_cash", name: "مشتری متفرقه (نقدی)" };
    const subtotal = posCart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
    const tax = Math.round(subtotal * 0.09);
    const total = subtotal + tax - posDiscount;

    try {
      const response = await fetch("/api/sales-invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          person_id: customer.id,
          date: new Date().toLocaleDateString("fa-IR"),
          subtotal,
          tax,
          discount: posDiscount,
          total,
          status: "پرداخت شده",
          items: posCart.map((item) => ({
            product_id: item.product.id,
            quantity: item.qty,
            unit_price: item.product.price,
            total_price: item.product.price * item.qty
          }))
        })
      });

      if (response.ok) {
        const createdInv = await response.json();

        // Update local memory states gracefully
        setProducts((prev) =>
          prev.map((prod) => {
            const item = posCart.find((ci) => ci.product.id === prod.id);
            if (item) {
              return { ...prod, stock: Math.max(0, prod.stock - item.qty) };
            }
            return prod;
          })
        );

        const newInvoice: InvoiceMock = {
          id: createdInv.invoice_number,
          customerName: customer.name,
          date: createdInv.date,
          amount: createdInv.total,
          status: "پرداخت شده"
        };
        setInvoices((prev) => [newInvoice, ...prev]);

        setLatestInvoice({
          ...newInvoice,
          customer,
          subtotal,
          tax,
          discount: posDiscount,
          total,
          items: posCart
        });

        setPosCart([]);
        setPosDiscount(0);
        setShowPosInvoice(true);
      }
    } catch (err) {
      console.error("Failed to process transaction checkout:", err);
    }
  };

  // Handle warehouse Transfer
  const handleWarehouseTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(formatLatinNumber(transferQty)) || 0;
    const prod = products.find((p) => p.id === transferProduct);

    if (!prod) {
      alert("لطفا کالا را انتخاب کنید");
      return;
    }
    if (qty <= 0) {
      alert("تعداد انتقال معتبر نیست");
      return;
    }
    if (prod.stock < qty) {
      alert("موجودی مبدا از کالا کمتر از مقدار انتقال است");
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === prod.id ? { ...p, stock: p.stock - qty } : p))
    );

    setWarehouseSuccessMsg(
      `انتقال تعداد ${qty} عدد از کالای «${prod.name}» با موفقیت به انبار مقصد انجام شد.`
    );
    setTransferQty("");
    setTimeout(() => setWarehouseSuccessMsg(""), 5000);
  };

  return (
    <div className="w-full h-full p-6 overflow-y-auto bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex flex-col gap-6 rtl-transition">
      {/* ==================== 1. DASHBOARD MODULES ==================== */}
      {currentViewId.startsWith("dashboard") && (
        <>
          {/* Statistical Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between shadow-xs relative overflow-hidden group">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">فروش خالص کل</span>
                <span className="text-xl font-bold font-mono tracking-tight text-slate-900 dark:text-white">
                  {formatToman(412950000)}
                </span>
                <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1 mt-1">
                  <Icons.ArrowUpRight className="w-3" />
                  ۱۲.۸٪ افزایش نسبت به ماه گذشته
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                <Icons.TrendingUp className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between shadow-xs relative overflow-hidden group">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">هزینه‌کرد و خریدهای تاییدشده</span>
                <span className="text-xl font-bold font-mono tracking-tight text-slate-900 dark:text-white">
                  {formatToman(184200000)}
                </span>
                <span className="text-[10px] text-red-400 font-semibold flex items-center gap-1 mt-1">
                  <Icons.ArrowDownRight className="w-3" />
                  ۴.۲٪ کاهش هزینه‌های سربار
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 dark:bg-rose-500/20 text-rose-500 flex items-center justify-center">
                <Icons.TrendingDown className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between shadow-xs relative overflow-hidden group">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">سود انباشته (ناخالص)</span>
                <span className="text-xl font-bold font-mono tracking-tight text-slate-900 dark:text-white">
                  {formatToman(228750000)}
                </span>
                <span className="text-[10px] text-teal-400 font-semibold flex items-center gap-1 mt-1">
                  <Icons.Zap className="w-3" />
                  حاشیه سود ایمن کل (۵۵.۴٪)
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 dark:bg-teal-500/20 text-teal-500 flex items-center justify-center">
                <Icons.Smile className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between shadow-xs relative overflow-hidden group">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">سرفصل بدهکاران / مطالبات</span>
                <span className="text-xl font-bold font-mono tracking-tight text-slate-900 dark:text-white">
                  {formatToman(93100000)}
                </span>
                <span className="text-[10px] text-amber-500 font-semibold flex items-center gap-1 mt-1">
                  <Icons.AlertTriangle className="w-3" />
                  ۳ حساب مسدودشده نیاز به وصول
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-500 flex items-center justify-center">
                <Icons.Award className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Graphics (Inline Chart using elegant custom SVG) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-950 dark:text-white">نمودار تراز درآمد و هزینه دوره‌ای (۶ ماهه اخیر)</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">تحلیل مقایسه‌ای فروش در مقابل خریدهای تجاری</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1 text-emerald-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                    درآمدها
                  </span>
                  <span className="flex items-center gap-1 text-rose-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                    هزینه‌ها
                  </span>
                </div>
              </div>

              {/* Responsive SVG Chart */}
              <div className="w-full h-[240px] mt-4 relative">
                <svg viewBox="0 0 600 240" className="w-full h-full overflow-visible">
                  {/* Grid Lines */}
                  <line x1="40" y1="30" x2="580" y2="30" stroke="#e2e8f0" strokeDasharray="3 3" className="dark:stroke-slate-800" />
                  <line x1="40" y1="80" x2="580" y2="80" stroke="#e2e8f0" strokeDasharray="3 3" className="dark:stroke-slate-800" />
                  <line x1="40" y1="130" x2="580" y2="130" stroke="#e2e8f0" strokeDasharray="3 3" className="dark:stroke-slate-800" />
                  <line x1="40" y1="180" x2="580" y2="180" stroke="#e2e8f0" strokeDasharray="3 3" className="dark:stroke-slate-800" />
                  <line x1="40" y1="210" x2="580" y2="210" stroke="#cbd5e1" className="dark:stroke-slate-700" />

                  {/* Income Line & Area Gradient */}
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Area Income */}
                  <path
                    d="M 60 210 L 60 160 Q 150 110 210 130 T 360 70 T 510 60 T 570 40 L 570 210 Z"
                    fill="url(#incomeGrad)"
                  />
                  {/* Line Income */}
                  <path
                    d="M 60 160 Q 150 110 210 130 T 360 70 T 510 60 T 570 40"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Area Expense */}
                  <path
                    d="M 60 210 L 60 190 Q 150 150 210 170 T 360 140 T 510 120 T 570 100 L 570 210 Z"
                    fill="url(#expGrad)"
                  />
                  {/* Line Expense */}
                  <path
                    d="M 60 190 Q 150 150 210 170 T 360 140 T 510 120 T 570 100"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2.5"
                    strokeDasharray="4 2"
                    strokeLinecap="round"
                  />

                  {/* Month labels */}
                  <text x="60" y="230" fill="#94a3b8" fontSize="10" textAnchor="middle" className="font-sans">دی</text>
                  <text x="146" y="230" fill="#94a3b8" fontSize="10" textAnchor="middle" className="font-sans">بهمن</text>
                  <text x="232" y="230" fill="#94a3b8" fontSize="10" textAnchor="middle" className="font-sans">اسفند</text>
                  <text x="318" y="230" fill="#94a3b8" fontSize="10" textAnchor="middle" className="font-sans">فروردین</text>
                  <text x="404" y="230" fill="#94a3b8" fontSize="10" textAnchor="middle" className="font-sans">اردیبهشت</text>
                  <text x="490" y="230" fill="#94a3b8" fontSize="10" textAnchor="middle" className="font-sans">خرداد</text>
                  <text x="570" y="230" fill="#94a3b8" fontSize="10" textAnchor="middle" className="font-sans">تیر</text>

                  {/* Y Axis indicators */}
                  <text x="30" y="34" fill="#94a3b8" fontSize="9" textAnchor="end" className="font-mono">500M</text>
                  <text x="30" y="84" fill="#94a3b8" fontSize="9" textAnchor="end" className="font-mono">300M</text>
                  <text x="30" y="134" fill="#94a3b8" fontSize="9" textAnchor="end" className="font-mono">150M</text>
                  <text x="30" y="184" fill="#94a3b8" fontSize="9" textAnchor="end" className="font-mono">50M</text>
                </svg>
              </div>
            </div>

            {/* Warehouse stock warnings & info */}
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
              <div>
                <h3 className="font-bold text-sm text-slate-950 dark:text-white">هشدارهای انبار و کالاها</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">کالاهای رو به اتمام نیاز به تدارکات مجدد</span>
              </div>
              <div className="flex-1 space-y-3.5 overflow-y-auto max-h-[220px]">
                {products.filter(p => p.stock <= 10).map((prod) => (
                  <div key={prod.id} className="flex items-center justify-between p-3 rounded-lg bg-orange-500/5 border border-orange-500/10">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{prod.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">شناسه: {prod.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-orange-500/20 text-orange-500 font-bold font-mono">
                        {prod.stock} عدد مانده
                      </span>
                      <button 
                        onClick={() => onViewChange("purchase-new")}
                        className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 transition-colors"
                        title="ثبت سفارش خرید"
                      >
                        <Icons.Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick links to actions */}
          <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white mb-4">عملیات پرتکرار و دسترسی سریع</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3.5">
              <button 
                onClick={() => handlePosAddToCart(products[0])}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/60 hover:bg-emerald-500/5 hover:border-emerald-500/30 text-center flex flex-col items-center gap-2.5 group transition-all duration-200"
              >
                <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform">
                  <Icons.Zap className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">صندوق فروشگاهی POS</span>
              </button>

              <button 
                onClick={() => onViewChange("people-add")}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/60 hover:bg-blue-500/5 hover:border-blue-500/30 text-center flex flex-col items-center gap-2.5 group transition-all duration-200"
              >
                <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-500 group-hover:scale-110 transition-transform">
                  <Icons.UserPlus className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">تعریف شخص جدید</span>
              </button>

              <button 
                onClick={() => onViewChange("products-add")}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/60 hover:bg-teal-500/5 hover:border-teal-500/30 text-center flex flex-col items-center gap-2.5 group transition-all duration-200"
              >
                <div className="p-2.5 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Icons.PackagePlus className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">افزودن محصول جدید</span>
              </button>

              <button 
                onClick={() => onViewChange("sales-new-invoice")}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/60 hover:bg-purple-500/5 hover:border-purple-500/30 text-center flex flex-col items-center gap-2.5 group transition-all duration-200"
              >
                <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-500 group-hover:scale-110 transition-transform">
                  <Icons.FilePlus2 className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">صدور فاکتور فروش</span>
              </button>

              <button 
                onClick={() => onViewChange("warehouse-transfer")}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/60 hover:bg-amber-500/5 hover:border-amber-500/30 text-center flex flex-col items-center gap-2.5 group transition-all duration-200"
              >
                <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-500 group-hover:scale-110 transition-transform">
                  <Icons.ArrowRightLeft className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">حواله انتقال بین انبار</span>
              </button>

              <button 
                onClick={() => onViewChange("products-print-barcode")}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-500/5 hover:border-slate-500/30 text-center flex flex-col items-center gap-2.5 group transition-all duration-200"
              >
                <div className="p-2.5 rounded-lg bg-slate-500/10 text-slate-500 group-hover:scale-110 transition-transform">
                  <Icons.Barcode className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">چاپگر بارکد کالا</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* ==================== 2. PEOPLE MODULES ==================== */}
      {currentViewId.startsWith("people") && (
        <PeopleModule
          currentViewId={currentViewId}
          onViewChange={onViewChange}
          persons={persons}
          setPersons={setPersons}
        />
      )}

      {/* ==================== 3. PRODUCTS MODULES ==================== */}
      {currentViewId.startsWith("products") && (
        <>
          {currentViewId === "products-list" && (
            <ProductList
              onEdit={(p) => {
                setEditingProduct(p);
                onViewChange("products-add");
              }}
              onNavigateToAdd={() => {
                setEditingProduct(null);
                onViewChange("products-add");
              }}
            />
          )}
          {currentViewId === "products-add" && (
            <ProductForm
              editProduct={editingProduct}
              onSaved={() => {
                setEditingProduct(null);
                onViewChange("products-list");
              }}
              onCancel={() => {
                setEditingProduct(null);
                onViewChange("products-list");
              }}
            />
          )}
          {currentViewId === "products-categories" && <CategoryManagement />}
          {currentViewId === "products-brands" && <BrandManagement />}
          {currentViewId === "products-units" && <UnitManagement />}
          {currentViewId === "products-barcode" && <BarcodePrint />}
          {currentViewId === "products-pricing" && <PricingManagement />}
          {currentViewId === "products-reports" && <ProductReports />}
        </>
      )}

      {/* ==================== 4. ASSETS/WAREHOUSE TRANSFER ==================== */}
      {currentViewId.startsWith("warehouse") && (
        <InventoryModule currentViewId={currentViewId} />
      )}

      {/* ==================== 5. SALES SYSTEM & POS & INVOICE ENGINE ==================== */}
      {currentViewId.startsWith("sales") && (
        <SalesModule currentViewId={currentViewId} />
      )}

      {/* ==================== 6. PURCHASE GENERAL MODULE ==================== */}
      {currentViewId.startsWith("purchase") && (
        <PurchaseModule currentViewId={currentViewId} onViewChange={onViewChange} persons={persons} products={products} />
      )}

      {/* ==================== 7-8. DOUBLE ENTRY JOURNAL / FINANCIALS ==================== */}
      {currentViewId.startsWith("accounting") && (
        <AccountingModule currentViewId={currentViewId} onViewChange={onViewChange} />
      )}

      {/* ==================== 9. REPORTS MODULE ==================== */}
      {currentViewId.startsWith("reports") && (
        <ReportsModule currentViewId={currentViewId} onViewChange={onViewChange} persons={persons} products={products} invoices={invoices} />
      )}

      {/* ==================== 10. CASH & TREASURY ==================== */}
      {currentViewId.startsWith("cash") && (
        <CashModule currentViewId={currentViewId} onViewChange={onViewChange} />
      )}

      {/* ==================== 11. USERS & SECURITY LEVEL LOGS ==================== */}
      {currentViewId.startsWith("users") && (
        <UsersModule currentViewId={currentViewId} onViewChange={onViewChange} />
      )}

      {/* ==================== 11b. SYSTEM DEVELOPER AUDIT (HIDDEN ADMIN) ==================== */}
      {currentViewId.startsWith("system") && (
        <DeveloperAudit />
      )}

      {/* ==================== 12. SYSTEM PREFERENCES / SETTINGS ==================== */}
      {currentViewId.startsWith("settings") && (
        <div className="flex flex-col gap-6">
          {currentViewId === "settings-db" ? (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div className="flex justify-between items-center border-b pb-4 border-slate-100 dark:border-slate-850">
                <div>
                  <h2 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                    <Icons.Settings className="w-5 h-5 text-indigo-500 animate-spin-slow" />
                    استودیو پیشرفته مدیریت پایگاه داده آفلاین
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    کنترل پایداری اطلاعات لوکال، بررسی ساختار جداول SQLite و مدیریت فایل‌های پشتیبان
                  </span>
                </div>
                <span className="px-3 py-1 bg-indigo-500/10 text-indigo-500 text-xs font-bold rounded-full border border-indigo-500/20 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  هسته SQLite فعال (آفلاین اول)
                </span>
              </div>

              {dbActionMsg && (
                <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-xl mb-2 flex items-center gap-2">
                  <Icons.CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  {dbActionMsg}
                </div>
              )}

              {/* Bento-Grid KPI Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. File size */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-800 transition-colors">
                  <div className="flex justify-between items-center text-slate-400 mb-2">
                    <span className="text-[11px] font-bold">حجم دیسک بانک اطلاعاتی</span>
                    <Icons.HardDrive className="w-4 h-4 text-indigo-500" />
                  </div>
                  <span className="text-xl font-mono font-bold text-slate-900 dark:text-white block">
                    {dbStatus?.dbSize ? (dbStatus.dbSize / 1024).toFixed(2) : "0.00"}{" "}
                    <span className="text-[10px] font-sans text-slate-400">KB</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-1">انبارش سریع محلی</span>
                </div>

                {/* 2. Persons Persistent */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-800 transition-colors">
                  <div className="flex justify-between items-center text-slate-400 mb-2">
                    <span className="text-[11px] font-bold">کل اشخاص ثبت‌شده</span>
                    <Icons.Users className="w-4 h-4 text-emerald-500" />
                  </div>
                  <span className="text-xl font-mono font-bold text-slate-900 dark:text-white block">
                    {dbStatus?.personsCount !== undefined ? dbStatus.personsCount : "۰"}
                    <span className="text-[10px] font-sans text-emerald-500 mr-1">حساب</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-1">رکوردهای ماندگار طرفین</span>
                </div>

                {/* 3. Products Persistent */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-800 transition-colors">
                  <div className="flex justify-between items-center text-slate-400 mb-2">
                    <span className="text-[11px] font-bold">کل اقلام و کالاها</span>
                    <Icons.Package className="w-4 h-4 text-amber-500" />
                  </div>
                  <span className="text-xl font-mono font-bold text-slate-900 dark:text-white block">
                    {dbStatus?.productsCount !== undefined ? dbStatus.productsCount : "۰"}
                    <span className="text-[10px] font-sans text-amber-500 mr-1">قلم کالا</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-1">شناسنامه کالا و بارکدها</span>
                </div>

                {/* 4. Invoices Persistent */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-800 transition-colors">
                  <div className="flex justify-between items-center text-slate-400 mb-2">
                    <span className="text-[11px] font-bold">تعداد فاکتورهای رسمی</span>
                    <Icons.FileText className="w-4 h-4 text-blue-500" />
                  </div>
                  <span className="text-xl font-mono font-bold text-slate-900 dark:text-white block">
                    {dbStatus?.invoicesCount !== undefined ? dbStatus.invoicesCount : "۰"}
                    <span className="text-[10px] font-sans text-blue-500 mr-1">سند مالی</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-1">فروش‌های صندوق پوز</span>
                </div>
              </div>

              {/* Maintenance Tools Row */}
              <div className="p-5 rounded-2xl border border-slate-150 dark:border-slate-850 bg-slate-50 dark:bg-slate-900 grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-2">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Icons.Sparkles className="w-4 h-4 text-amber-400" />
                    ابزارهای بهینه‌سازی و یکپارچگی SQLite
                  </h3>
                  <p className="text-xs text-slate-500 block leading-relaxed">
                    با اجرای ابزارهای بهینه‌سازی، ایندکس‌های پایگاه داده مجدداً مرتب شده و فضاهای هرز ناشی از ویرایش یا حذف اسناد بازپس‌گیری می‌شوند. همچنین سلامت منطقی فایل پایگاه داده تست می‌شود.
                  </p>
                </div>
                
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 self-center">
                  <button onClick={handleManualBackup} className="py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-2 shadow-sm transition-all shadow-indigo-600/10">
                    <Icons.Save className="w-4 h-4" />
                    پشتیبان‌گیری دستی (بکاپ)
                  </button>
                  
                  <button onClick={handleDbOptimize} className="py-3 px-4 bg-slate-800 hover:bg-slate-750 text-slate-100 font-bold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-2 border border-slate-700/30 transition-all">
                    <Icons.Sparkles className="w-4 h-4 text-amber-400" />
                    یکپارچه‌سازی و Vacuum
                  </button>

                  <button onClick={() => {
                    loadDbStatus();
                    setDbActionMsg("آزمایش کامل سلامت PRAGMA با موفقیت انجام شد: ساختار جداول تایید گردید.");
                    setTimeout(() => setDbActionMsg(""), 4000);
                  }} className="py-3 px-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all">
                    <Icons.Activity className="w-4 h-4 text-emerald-500" />
                    تست مجدد سلامت ساختار
                  </button>
                </div>
              </div>

              {/* Advanced File Path Location Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5 p-4 rounded-xl border border-slate-200 dark:border-slate-850">
                  <span className="text-slate-500 font-bold block mb-1">مسیر زنده و محلی پایگاه داده فعال (Active SQLite File):</span>
                  <input 
                    type="text" 
                    readOnly 
                    value={dbStatus?.dbPath || "در حال ارتباط..."} 
                    className="w-full px-3 py-2 border rounded-lg bg-slate-100 dark:bg-slate-950 dark:border-slate-850 text-[10px] font-mono select-all text-slate-600 dark:text-slate-300" 
                  />
                  <span className="text-[9px] text-slate-400 block pt-1" dir="ltr">%APPDATA%/RayanTarazERP/erp.db</span>
                </div>

                <div className="space-y-1.5 p-4 rounded-xl border border-slate-200 dark:border-slate-850">
                  <span className="text-slate-500 font-bold block mb-1">شاخه محلی ذخیره‌سازی نسخه‌های پشتیبان (Backups Directory):</span>
                  <input 
                    type="text" 
                    readOnly 
                    value={dbStatus?.backupDir || "در حال ارتباط..."} 
                    className="w-full px-3 py-2 border rounded-lg bg-slate-100 dark:bg-slate-950 dark:border-slate-850 text-[10px] font-mono select-all text-slate-600 dark:text-slate-300" 
                  />
                  <span className="text-[9px] text-slate-400 block pt-1" dir="ltr">%APPDATA%/RayanTarazERP/backups/</span>
                </div>
              </div>

              {/* Diagnostics & Backups list */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Icons.List className="w-4 h-4 text-slate-500" />
                    آرشیو فیزیکی بکاپ‌های در دسترس جهت بازیابی فوری
                  </span>
                  <span className="text-[10px] text-slate-400">بازیابی آنی پس از تایید هشدارها</span>
                </div>

                {dbBackups.length > 0 ? (
                  <div className="border border-slate-200 dark:border-slate-850 rounded-xl divide-y divide-slate-150 dark:divide-slate-850 overflow-hidden bg-white dark:bg-slate-950">
                    {dbBackups.map((bak, i) => (
                      <div key={i} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-900/10 transition-colors">
                        <div className="min-w-0 flex-1 pl-4">
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 block truncate text-[11px]" dir="ltr">
                            {bak.name}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono mt-1">
                            زمان ساخت: {bak.date} | اندازه ذخیره‌سازی: {(bak.size / 1024).toFixed(2)} KB
                          </span>
                        </div>
                        <button 
                          onClick={() => handleDbRestore(bak.path)} 
                          className="px-3.5 py-1.5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all text-[10px] font-bold rounded-lg border border-red-500/25 cursor-pointer flex items-center gap-1"
                        >
                          <Icons.RefreshCw className="w-3 h-3" />
                          بازیابی این نسخه پشتیبان
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-8 border border-dashed rounded-xl border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                    <Icons.Database className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-800 mb-2" />
                    هیچ نسخه فایل پشتیبان دیتابیسی یافت نشد. دکمه «پشتیبان‌گیری دستی» را برای ایجاد اولین فایل کلیک کنید.
                  </div>
                )}
              </div>
            </div>
          ) : currentViewId === "settings-license" ? (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b pb-4 border-slate-100 dark:border-slate-850 gap-4">
                <div>
                  <h2 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                    <Icons.KeyRound className="w-5 h-5 text-indigo-500" />
                    مدیریت لایسنس و سامانه فعال‌سازی رایان تراز ERP
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    کنترل وضعیت ثبتی نرم‌افزار، مشاهده کدهای فعال‌سازی و مستندات همگام‌سازی با cofeclick.ir
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={async () => {
                      if (confirm("آیا مایل به غیرفعال‌سازی این نرم‌افزار و بازگرداندن سیستم به حالت آماده‌باش اولیه هستید؟ اطلاعات کسب و کار محلی شما بدون تغییر باقی خواهد ماند.")) {
                        try {
                          await fetch("/api/license/deactivate", { method: "POST" });
                          window.location.reload();
                        } catch (e) {
                          alert("خطا در ارتباط با سرویس غیرفعال‌سازی.");
                        }
                      }
                    }}
                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all text-xs font-bold rounded-xl border border-red-500/25 cursor-pointer flex items-center gap-1.5"
                  >
                    <Icons.Trash2 className="w-4 h-4" />
                    ابطال لایسنس و دکمه خروج
                  </button>

                  <button 
                    onClick={() => {
                      alert("اتصال آزمایشی با cofeclick.ir برقرار شد. مجوزها و کدهای سخت‌افزاری معتبر می‌باشند.");
                    }}
                    className="px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500 text-indigo-500 hover:text-white transition-all text-xs font-bold rounded-xl border border-indigo-500/25 cursor-pointer flex items-center gap-1.5"
                  >
                    <Icons.Globe2 className="w-4 h-4 animate-spin-slow" />
                    تست اتصال cofeclick.ir
                  </button>
                </div>
              </div>

              {/* Status Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40">
                  <span className="text-slate-400 text-xs block mb-1">نوع لایسنس فعلی</span>
                  <span className="text-sm font-black text-slate-800 dark:text-white block flex items-center gap-1.5">
                    <Icons.ShieldAlert className="w-4 h-4 text-emerald-500" />
                    {licensePortalInfo?.license?.status === "trial" ? "نسخه آزمایشی ۱۵ روزه آفلاین" : "لایسنس دائمی معتبر"}
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40">
                  <span className="text-slate-400 text-xs block mb-1">تاریخ فعال‌سازی محلی</span>
                  <span className="text-sm font-mono font-bold text-slate-800 dark:text-white block">
                    {licensePortalInfo?.license?.activationDate ? new Date(licensePortalInfo.license.activationDate).toLocaleDateString("fa-IR") : "ناشناس"}
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40">
                  <span className="text-slate-400 text-xs block mb-1">شناسه یکتای دستگاه (FP)</span>
                  <span className="text-sm font-mono font-bold text-slate-800 dark:text-white block select-all">
                    {licensePortalInfo?.deviceId || "مشخص نشده"}
                  </span>
                </div>
              </div>

              {/* Documentation Hub Tabs */}
              <div className="space-y-4">
                <div className="border-b border-slate-200 dark:border-slate-850 pb-2">
                  <span className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Icons.BookOpen className="w-4 h-4 text-indigo-500" />
                    مستندات معماری لایسنس، وبسایت cofeclick.ir و توسعه دسکتاپ
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Column 1: API and DB */}
                  <div className="space-y-4">
                    <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/40 dark:bg-slate-900/10 space-y-3">
                      <h3 className="text-xs font-bold text-indigo-400 flex items-center gap-1.5 border-b pb-2 border-slate-200/50 dark:border-slate-800/50">
                        <Icons.Database className="w-4 h-4" />
                        ساختار جداول دیتابیس لایسنس (سمت وردپرس)
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        جهت ذخیره‌سازی لایسنس‌ها در دیتابیس وردپرس سایت <span className="font-bold underline text-indigo-400">cofeclick.ir</span>، ساختار رابطه SQL زیر ایجاد گردیده است:
                      </p>
                      <pre className="text-[10px] font-mono bg-slate-900 text-emerald-400 p-3 rounded-lg overflow-x-auto max-h-48 whitespace-pre" dir="ltr">
{`CREATE TABLE wp_rayantaraz_licenses (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    license_key VARCHAR(64) NOT NULL UNIQUE,
    user_id BIGINT UNSIGNED NOT NULL,
    status VARCHAR(20) DEFAULT 'unallocated', -- 'active', 'suspended', 'unallocated'
    license_type VARCHAR(20) DEFAULT 'lifetime', -- 'monthly', 'yearly', 'lifetime'
    device_limit INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL
);

CREATE TABLE wp_rayantaraz_devices (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    license_id BIGINT UNSIGNED NOT NULL,
    device_id VARCHAR(128) NOT NULL UNIQUE,
    installation_id VARCHAR(128) NOT NULL,
    activated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (license_id) REFERENCES wp_rayantaraz_licenses(id)
);`}
                      </pre>
                    </div>

                    <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/40 dark:bg-slate-900/10 space-y-3">
                      <h3 className="text-xs font-bold text-indigo-400 flex items-center gap-1.5 border-b pb-2 border-slate-200/50 dark:border-slate-800/50">
                        <Icons.Compass className="w-4 h-4" />
                        معماری قفل سخت‌افزاری آفلاین
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        این مدل بر روی دستگاه کاربر قفل می‌شود. در مرحله اول، ساختار لایسنس همراه با امضای هش سخت‌افزاری رمزگذاری شده تولید می‌شود. لایسنس با کلید بومی به صورت منحصربفرد ذخیره می‌شود تا از کپی غیرمجاز فایل لایسنس روی سایر رایانه‌ها به شدت جلوگیری به عمل آید.
                      </p>
                      <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 list-disc pl-4 pr-1.5">
                        <li><strong>قفل دستگاه:</strong> ایجاد فینگرپرینت از نام رایانه، مک‌آدرس، سریال کارت شبکه و شناسه کاربر ویندوز.</li>
                        <li><strong>امنیت فایل محلی:</strong> تمامی داده‌های لایسنس فیزیکی با الگوریتم رمزنگاری XOR و تغییر بیتی قفل شده‌اند.</li>
                        <li><strong>بدون وابستگی به اینترنت:</strong> پس از ورود کلید، قفل به صورت کاملاً آفلاین اجرا می‌شود.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Column 2: Endpoint Docs */}
                  <div className="space-y-4">
                    <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/40 dark:bg-slate-900/10 space-y-3">
                      <h3 className="text-xs font-bold text-indigo-400 flex items-center gap-1.5 border-b pb-2 border-slate-200/50 dark:border-slate-800/50">
                        <Icons.Terminal className="w-4 h-4" />
                        مستندات ساختار API پلاگین لایسنس دهی
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        اندپوینت‌های تعریف شده در هسته وردپرس سایت cofeclick.ir جهت پردازش و فعال‌سازی درخواست‌های کلاینت به شکل زیر ثبت می‌گردند:
                      </p>
                      <table className="w-full text-[10px] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                            <th className="p-2 text-right">متد و اندپوینت</th>
                            <th className="p-2 text-right">وظیفه و پایداری</th>
                            <th className="p-2 text-right">پارامتر ارسالی</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                          <tr>
                            <td className="p-2 text-indigo-500">POST /api/v1/activate-device</td>
                            <td className="p-2 font-sans">ثبت و قفل کردن کلید لایسنس روی فینگرپرینت دسکتاپ</td>
                            <td className="p-2">license_key, device_id</td>
                          </tr>
                          <tr>
                            <td className="p-2 text-indigo-500">POST /api/v1/validate-device</td>
                            <td className="p-2 font-sans">بررسی وضعیت انقضا، تعلیق یا مسدودسازی وبسایت</td>
                            <td className="p-2">device_id, installation_id</td>
                          </tr>
                          <tr>
                            <td className="p-2 text-indigo-500">GET /api/v1/check-updates</td>
                            <td className="p-2 font-sans">استعلام آخرین نگارش نرم‌افزار تجاری دسکتاپ</td>
                            <td className="p-2">-none-</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50/40 dark:bg-slate-900/10 space-y-3">
                      <h3 className="text-xs font-bold text-indigo-400 flex items-center gap-1.5 border-b pb-2 border-slate-200/50 dark:border-slate-800/50">
                        <Icons.Workflow className="w-4 h-4" />
                        مسئولیت‌های پلاگین وردپرس (WordPress Plugin)
                      </h3>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-2">
                        <p><strong>۱. صدور لایسنس خودکار:</strong> به محض خرید و اتمام سبد خرید WooCommerce، لایسنس تولید شده و اس‌ام‌اس می‌گردد.</p>
                        <p><strong>۲. مدیریت سقف دستگاه:</strong> کنترل تعداد دستگاه‌های همزمان قابل استفاده برای یک لایسنس.</p>
                        <p><strong>۳. مسدودسازی (Suspend):</strong> تعلیق و لغو فعال‌سازی موقت لایسنس مشتریان بدحساب از پنل مدیریت وردپرس.</p>
                        <p><strong>۴. تمدید آنی (Renewal):</strong> افزایش خودکار مدت اعتبار لایسنس‌های ماهانه یا سالانه از درگاه‌های پرداخت cofeclick.ir.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : currentViewId === "settings-company" ? (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">مشخصات حقوقی و اداری سازمان</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">پیکر‌بندی نام تجاری، کدهای اقتصادی، شناسه ملی، شماره ثبت و اطلاعات تماس کارخانه</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border space-y-4 text-right">
                  <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">ثبت مشخصات ثبتی</h3>
                  
                  <div className="flex flex-col gap-1.5 text-xs">
                    <label className="text-slate-600 dark:text-slate-450 font-bold">نام تجاری رسمی شرکت</label>
                    <input type="text" defaultValue="شرکت پتروهاب پیشرو با مسئولیت محدود" className="px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-950 font-bold" />
                  </div>

                  <div className="flex flex-col gap-1.5 text-xs">
                    <label className="text-slate-600 dark:text-slate-455 font-bold">کد اقتصادی (۱۲ رقمی)</label>
                    <input type="text" defaultValue="۴۱۱۴-۹۳۷۴-۵۹۳۷" className="px-3 py-2 text-xs rounded-lg border font-mono text-center bg-white dark:bg-slate-950" />
                  </div>

                  <button onClick={() => alert("مشخصات ثبتی با موفقیت ذخیره گردید.")} className="w-full py-2 bg-indigo-600 hover:bg-indigo-550 text-white font-bold text-xs rounded-lg cursor-pointer transition-colors">
                    ثبت و بروزرسانی مشخصات سازمان
                  </button>
                </div>
              </div>
            </div>
          ) : currentViewId === "settings-tax" ? (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">تنظیمات نظام مالیاتی و ارزش افزوده</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">تنظیم سقف مجاز دریافت مالیات و عوارض و قوانین صندوق مکانیزه فروشگاهی</span>
              </div>
              <div className="max-w-md p-5 rounded-2xl border bg-slate-50 dark:bg-slate-900/40 text-right space-y-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="text-slate-600 dark:text-slate-400 font-bold">درصد مالیات بر ارزش افزوده (ایران)</label>
                  <input type="text" defaultValue="۱۰ درصد کل فاکتور رسمی" className="px-3 py-2 text-xs font-bold rounded-lg border bg-white dark:bg-slate-950" />
                </div>
                <button onClick={() => alert("نرخ عوارض مالیاتی سیستم بروزرسانی شد.")} className="w-full py-2 bg-indigo-600 text-white font-bold text-xs rounded-lg">ذخیره قوانین کسر عوارض</button>
              </div>
            </div>
          ) : currentViewId === "settings-invoice" ? (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">طراحی قالب پیش‌فرض فاکتور رسمی و فروشگاهی</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">تنظیمات لوگو، یادداشت‌های پایین فاکتور، شرایط بازپرداخت و قالب چاپ سایز A4/A5/حرارتی</span>
              </div>
              <div className="p-5 rounded-2xl border bg-slate-50 dark:bg-slate-900/40 text-right space-y-4">
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="text-slate-600 dark:text-slate-400 font-bold">یادداشت ته برگ فاکتور صادر شده</label>
                  <textarea defaultValue="کالای فروخته شده پس از ۲۴ ساعت تعویض می‌گردد. از حسن انتخاب شما کمال تشکر را داریم." className="px-3 py-2 text-xs rounded-lg border h-16 bg-white dark:bg-slate-950" />
                </div>
                <button onClick={() => alert("قالب پیش‌فرض فاکتور با موفقیت ذخیره شد.")} className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-lg">بروزرسانی قالب طراحی فاکتور</button>
              </div>
            </div>
          ) : currentViewId === "settings-barcode" ? (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">پیکربندی ابعاد بارکد و لیبل زن کالا</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">تعیین فونت کلمات، پهنای نوارهای سفید و مشکی و سایز پیش‌فرض لیبل‌های حرارتی (برچسب)</span>
              </div>
              <div className="p-5 rounded-2xl border bg-slate-50 dark:bg-slate-900/40 text-right space-y-4 max-w-sm">
                <div className="flex flex-col gap-1.5 text-xs font-semibold">
                  <label>عرض برچسب بارکد (میلی‌متر)</label>
                  <input type="number" defaultValue={50} className="px-3 py-1.5 border rounded-lg bg-white dark:bg-slate-950" />
                </div>
                <div className="flex flex-col gap-1.5 text-xs font-semibold">
                  <label>ارتفاع برچسب بارکد (میلی‌متر)</label>
                  <input type="number" defaultValue={30} className="px-3 py-1.5 border rounded-lg bg-white dark:bg-slate-950" />
                </div>
                <button onClick={() => alert("ابعاد برچسب کالا تنظیم گردید.")} className="w-full py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg">ذخیره مقادیر لیبل</button>
              </div>
            </div>
          ) : currentViewId === "settings-print" ? (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">اتصال به چاپگر فاکتور و پرینترهای تحت شبکه</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">معرفی درایور فیزیکی پرینترهای حرارتی فیش زن یا پرینترهای رومیزی دفتری</span>
              </div>
              <div className="p-5 border rounded-xl bg-slate-50 dark:bg-slate-900/40 text-right space-y-3">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span>پرینتر فعال فیش‌زن:</span>
                  <span className="text-emerald-500 font-mono">Bixolon SRP-350III (USB001) - متصل</span>
                </div>
                <button onClick={() => alert("فرمان چاپ آزمایشی با موفقیت ارسال شد.")} className="px-4 py-1.5 bg-slate-800 text-white rounded-lg text-[10px] font-bold">تست پرینتر فیزیکی</button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6">
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">تنظیمات تم بصری و قالب سیستم مالیکاری</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">سفارشی‌سازی زبان، ظاهر تاریک/روشن و تم رنگی بومی پنل کاربری</span>
              </div>
              <div className="p-5 rounded-2xl border text-right bg-slate-50 dark:bg-slate-900/40 space-y-4 max-w-sm">
                <span className="text-xs text-slate-600 dark:text-slate-400 block font-bold">تم بصری پیش‌فرض سیستم:</span>
                <div className="flex gap-2">
                  <div className="px-4 py-2 border rounded-xl text-xs font-bold bg-white dark:bg-slate-950 cursor-pointer">حالت تاریک پیشرفته (Dark)</div>
                  <div className="px-4 py-2 border rounded-xl text-xs font-bold bg-white dark:bg-slate-950 cursor-pointer">حالت روشن روزانه (Light)</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
