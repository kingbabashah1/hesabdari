import React, { useState, useEffect } from "react";
import {
  Database,
  Plus,
  Edit2,
  Trash2,
  ArrowLeftRight,
  FileText,
  SlidersHorizontal,
  BookOpen,
  TrendingUp,
  ClipboardList,
  BarChart3,
  AlertTriangle,
  Search,
  Check,
  RotateCcw,
  RefreshCw,
  User,
  Info
} from "lucide-react";

interface Product {
  id: string;
  code: string;
  barcode: string;
  name: string;
  purchase_price: number;
  sale_price: number;
  minimum_stock: number;
  current_stock: number;
}

interface Warehouse {
  id: string;
  code: string;
  name: string;
  manager: string;
  address: string;
  description: string;
  is_active: number;
}

interface InventoryBalance {
  id: string;
  warehouse_id: string;
  warehouse_name: string;
  product_id: string;
  product_name: string;
  product_code: string;
  product_barcode: string;
  qty: number;
  average_cost: number;
}

interface KardexRecord {
  id: string;
  date: string;
  document_number: string;
  movement_type: string;
  warehouse: string;
  incoming_qty: number;
  outgoing_qty: number;
  balance: number;
  description: string;
  unit_cost: number;
}

interface TransferRecord {
  id: string;
  transfer_number: string;
  source_warehouse_id: string;
  source_warehouse_name: string;
  destination_warehouse_id: string;
  destination_warehouse_name: string;
  product_id: string;
  product_name: string;
  quantity: number;
  description: string;
  created_at: string;
}

interface AdjustmentRecord {
  id: string;
  adjustment_number: string;
  warehouse_id: string;
  warehouse_name: string;
  product_id: string;
  product_name: string;
  adjustment_type: "positive" | "negative";
  quantity: number;
  reason: string;
  created_at: string;
}

interface CountRecord {
  id: string;
  count_number: string;
  warehouse_id: string;
  warehouse_name: string;
  count_date: string;
  status: "draft" | "completed";
  created_at: string;
}

interface CountItem {
  id: string;
  count_id: string;
  product_id: string;
  product_name: string;
  product_code: string;
  system_qty: number;
  physical_qty: number;
  difference_qty: number;
}

interface ValuationRecord {
  product_id: string;
  product_name: string;
  product_code: string;
  warehouse_name: string;
  qty: number;
  average_cost: number;
  average_value: number;
  fifo_value: number;
}

interface InventoryMovement {
  id: string;
  product_id: string;
  product_name: string;
  warehouse_name: string;
  quantity: number;
  type: string;
  document_number: string;
  description: string;
  qty_before: number;
  qty_after: number;
  created_at: string;
}

export function InventoryModule({ currentViewId }: { currentViewId: string }) {
  // Global States
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [balances, setBalances] = useState<InventoryBalance[]>([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Search/Filters
  const [whFilter, setWhFilter] = useState("");
  const [prodSearch, setProdSearch] = useState("");

  // Form Modals Toggles
  const [showAddWarehouse, setShowAddWarehouse] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);

  // Warehouse Add/Edit Form state
  const [whForm, setWhForm] = useState({
    code: "",
    name: "",
    manager: "",
    address: "",
    description: ""
  });

  // Entry / Exit Form state (Inward/Outward)
  const [moveForm, setMoveForm] = useState({
    warehouse_id: "",
    product_id: "",
    qty: "",
    cost: "",
    description: "",
    doc_number: ""
  });

  // Inter-Warehouse Transfer Form State
  const [transferForm, setTransferForm] = useState({
    source_id: "",
    dest_id: "",
    product_id: "",
    qty: "",
    description: ""
  });
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);

  // Adjustment Form State
  const [adjForm, setAdjForm] = useState({
    warehouse_id: "",
    product_id: "",
    type: "positive" as "positive" | "negative",
    qty: "",
    reason: ""
  });
  const [adjustments, setAdjustments] = useState<AdjustmentRecord[]>([]);

  // Kardex States
  const [kardexProdId, setKardexProdId] = useState("");
  const [kardexWhId, setKardexWhId] = useState("");
  const [kardexRecords, setKardexRecords] = useState<KardexRecord[]>([]);

  // Physical counting states
  const [counts, setCounts] = useState<CountRecord[]>([]);
  const [activeCount, setActiveCount] = useState<CountRecord | null>(null);
  const [countItems, setCountItems] = useState<CountItem[]>([]);
  const [cntWarehouseId, setCntWarehouseId] = useState("");
  const [cntDate, setCntDate] = useState(new Date().toISOString().split("T")[0]);

  // Valuation
  const [valuations, setValuations] = useState<ValuationRecord[]>([]);

  // Movements History
  const [movements, setMovements] = useState<InventoryMovement[]>([]);

  // Initialize
  useEffect(() => {
    fetchBaseData();
  }, []);

  const fetchBaseData = async () => {
    setLoading(true);
    try {
      const [whRes, prRes, balRes] = await Promise.all([
        fetch("/api/warehouses"),
        fetch("/api/products"),
        fetch("/api/inventory/balances")
      ]);

      if (whRes.ok) setWarehouses(await whRes.json());
      if (prRes.ok) setProducts(await prRes.json());
      if (balRes.ok) setBalances(await balRes.json());
    } catch (err) {
      console.error("Error loading base inventory data", err);
    } finally {
      setLoading(false);
    }
  };

  // Submenu specific data loader
  useEffect(() => {
    if (currentViewId === "warehouse-transfer") {
      fetchTransfers();
    } else if (currentViewId === "warehouse-adjustment") {
      fetchAdjustments();
    } else if (currentViewId === "warehouse-counting") {
      fetchCounts();
    } else if (currentViewId === "warehouse-reports" || currentViewId === "warehouse-stock") {
      fetchValuations();
    } else if (currentViewId === "warehouse-turnover") {
      fetchMovements();
    }
  }, [currentViewId]);

  const fetchTransfers = async () => {
    try {
      const res = await fetch("/api/inventory/transfers");
      if (res.ok) setTransfers(await res.json());
    } catch (e) {}
  };

  const fetchAdjustments = async () => {
    try {
      const res = await fetch("/api/inventory/adjustments");
      if (res.ok) setAdjustments(await res.json());
    } catch (e) {}
  };

  const fetchCounts = async () => {
    try {
      const res = await fetch("/api/inventory/counts");
      if (res.ok) setCounts(await res.json());
    } catch (e) {}
  };

  const fetchValuations = async () => {
    try {
      const res = await fetch("/api/inventory/valuation");
      if (res.ok) setValuations(await res.json());
    } catch (e) {}
  };

  const fetchMovements = async () => {
    try {
      const res = await fetch("/api/inventory/movements");
      if (res.ok) setMovements(await res.json());
    } catch (e) {}
  };

  const triggerToast = (msg: string, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 4000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(""), 4000);
    }
  };

  // 1. Warehouse CRUD
  const handleSaveWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingWarehouse ? "PUT" : "POST";
      const url = editingWarehouse ? `/api/warehouses/${editingWarehouse.id}` : "/api/warehouses";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(whForm)
      });

      if (res.ok) {
        triggerToast(editingWarehouse ? "انبار با موفقیت ویرایش شد." : "انبار جدید با موفقیت ایجاد گردید.");
        setShowAddWarehouse(false);
        setEditingWarehouse(null);
        setWhForm({ code: "", name: "", manager: "", address: "", description: "" });
        fetchBaseData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "خطایی رخ داد.", true);
      }
    } catch (err) {
      triggerToast("خطا در ارتباط با سرور", true);
    }
  };

  const handleEditWh = (wh: Warehouse) => {
    setEditingWarehouse(wh);
    setWhForm({
      code: wh.code || "",
      name: wh.name || "",
      manager: wh.manager || "",
      address: wh.address || "",
      description: wh.description || ""
    });
    setShowAddWarehouse(true);
  };

  const handleDeleteWh = async (id: string) => {
    if (!window.confirm("آیا از حذف کامل این انبار اطمینان دارید؟")) return;

    try {
      const res = await fetch(`/api/warehouses/${id}`, { method: "DELETE" });
      if (res.ok) {
        triggerToast("انبار با موفقیت حذف غیرفعال گردید.");
        fetchBaseData();
      }
    } catch (e) {
      triggerToast("خطا در ارتباط", true);
    }
  };

  // 3 & 4. Good Entry & Exit logger
  const handleExecuteInwardOutward = async (e: React.FormEvent, dirType: "Entry" | "Exit") => {
    e.preventDefault();
    if (!moveForm.warehouse_id || !moveForm.product_id || !moveForm.qty) {
      return triggerToast("لطفاً اطلاعات مورد نیاز ستاره‌دار را تکمیل بفرمایید.", true);
    }

    try {
      // Structure standard payload for movement body
      const payload = {
        product_id: moveForm.product_id,
        warehouse_id: moveForm.warehouse_id,
        from_warehouse_id: dirType === "Exit" ? moveForm.warehouse_id : null,
        to_warehouse_id: dirType === "Entry" ? moveForm.warehouse_id : null,
        quantity: Number(moveForm.qty),
        type: dirType === "Entry" ? "Purchase Entry" : "Sales Exit",
        reference_id: "direct_manual_" + Math.floor(Math.random() * 1000),
        document_number: moveForm.doc_number || ("DOC-" + Math.floor(1000 + Math.random() * 9000)),
        description: moveForm.description || (dirType === "Entry" ? "فیش مستقیم ورود کالا" : "فیش مستقیم خروجی کالا"),
        unit_cost: dirType === "Entry" ? Number(moveForm.cost) || 0 : undefined
      };

      // We send it to adjustments / backend movement proxies directly
      // In server.ts, we did not expose raw logMovement but we exposed adjustments/transfers. 
      // To perform Entry/Exit, we can route via a positive/negative adjustment, or write via stock_adjustments with proper reason,
      // or we can simulate stock movement directly using the adjustment endpoint!
      // Let's use the positive/negative adjustment endpoint to record manual entries and exits:
      // entry = positive adjustment, exit = negative adjustment! This maps perfectly to database driven engine!

      const adjPayload = {
        warehouse_id: moveForm.warehouse_id,
        product_id: moveForm.product_id,
        adjustment_type: dirType === "Entry" ? "positive" : "negative",
        quantity: Number(moveForm.qty),
        reason: moveForm.description || (dirType === "Entry" ? `ثبت دستی قبض ورود کالا به شماره سند ${payload.document_number}` : `ثبت دستی قبض خروج کالا به شماره سند ${payload.document_number}`)
      };

      const res = await fetch("/api/inventory/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adjPayload)
      });

      if (res.ok) {
        triggerToast(`قبض ${dirType === "Entry" ? "ورود کالا" : "خروج کالا"} با موفقیت در انبار ثبت و توزیع شد.`);
        setMoveForm({ warehouse_id: "", product_id: "", qty: "", cost: "", description: "", doc_number: "" });
        fetchBaseData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "خطا در تراکنش", true);
      }
    } catch (e) {
      triggerToast("خطا در ارتباط با سرور", true);
    }
  };

  // 5. Transfer execution
  const handleExecuteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.source_id || !transferForm.dest_id || !transferForm.product_id || !transferForm.qty) {
      return triggerToast("پر کردن اطلاعات ستاره‌دار اجباری است.", true);
    }
    if (transferForm.source_id === transferForm.dest_id) {
      return triggerToast("انبار مبدا و مقصد نمی‌توانند یکسان باشند.", true);
    }

    try {
      const res = await fetch("/api/inventory/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_warehouse_id: transferForm.source_id,
          destination_warehouse_id: transferForm.dest_id,
          product_id: transferForm.product_id,
          quantity: Number(transferForm.qty),
          description: transferForm.description || "انتقال بین انبارهای سازمان"
        })
      });

      if (res.ok) {
        triggerToast("حواله انتقالی با موفقیت صادر شد و موجودی انبارها به‌روز شد.");
        setTransferForm({ source_id: "", dest_id: "", product_id: "", qty: "", description: "" });
        fetchTransfers();
        fetchBaseData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "موجودی انبار مبدا کافی نیست یا خطای ساختاری رخ داد.", true);
      }
    } catch (e) {
      triggerToast("خطا در ثبت حواله", true);
    }
  };

  // 6. Manual Adjustment execution
  const handleExecuteAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjForm.warehouse_id || !adjForm.product_id || !adjForm.qty || !adjForm.reason) {
      return triggerToast("لطفاً اطلاعات ستاره‌دار و علت تعدیل را مشخص نمایید.", true);
    }

    try {
      const res = await fetch("/api/inventory/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouse_id: adjForm.warehouse_id,
          product_id: adjForm.product_id,
          adjustment_type: adjForm.type,
          quantity: Number(adjForm.qty),
          reason: adjForm.reason
        })
      });

      if (res.ok) {
        triggerToast("تراکنش تعدیل موجودی ثبت رسمی گردید.");
        setAdjForm({ warehouse_id: "", product_id: "", type: "positive", qty: "", reason: "" });
        fetchAdjustments();
        fetchBaseData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "خطایی رخ داد.", true);
      }
    } catch (e) {
      triggerToast("خطا در تعدیل", true);
    }
  };

  // 7. Kardex Card viewer loader
  const handleLoadKardex = async () => {
    if (!kardexProdId) {
      return triggerToast("لطفاً ابتدا کالا را انتخاب بفرمایید.", true);
    }
    setLoading(true);
    try {
      let url = `/api/inventory/kardex?productId=${kardexProdId}`;
      if (kardexWhId) url += `&warehouseId=${kardexWhId}`;

      const res = await fetch(url);
      if (res.ok) {
        setKardexRecords(await res.json());
      } else {
        setKardexRecords([]);
      }
    } catch (e) {
      triggerToast("خطا در خواندن کاردکس", true);
    } finally {
      setLoading(false);
    }
  };

  // 9. Physical counting processes (Anbargardani)
  const handleCreateCountSheet = async () => {
    if (!cntWarehouseId) {
      return triggerToast("لطفاً انبار مورد نظر را مشخص نمایید.", true);
    }
    try {
      const res = await fetch("/api/inventory/counts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: cntWarehouseId,
          countDate: cntDate
        })
      });

      if (res.ok) {
        triggerToast("سند انبارگردانی جدید با موفقیت تولید و توزیع شد.");
        fetchCounts();
        cntWarehouseId && handleLoadActiveSheet(await res.json());
      } else {
        const err = await res.json();
        triggerToast(err.error || "خطایی رخ داد", true);
      }
    } catch (e) {
      triggerToast("خطا در ایجاد صورت تراز کالا", true);
    }
  };

  const handleLoadActiveSheet = async (sheetObj: CountRecord) => {
    setActiveCount(sheetObj);
    try {
      const res = await fetch(`/api/inventory/counts/${sheetObj.id}/items`);
      if (res.ok) {
        setCountItems(await res.json());
      }
    } catch (e) {}
  };

  const handleUpdatePhysicalQty = async (itemId: string, val: string) => {
    const numericVal = Number(val) || 0;
    // update state locally instantly for smooth responsiveness
    setCountItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const diff = numericVal - item.system_qty;
          return { ...item, physical_qty: numericVal, difference_qty: diff };
        }
        return item;
      })
    );

    // save to server
    try {
      await fetch(`/api/inventory/counts/items/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ physicalQty: numericVal })
      });
    } catch (e) {}
  };

  const handleCompleteCounting = async (id: string) => {
    if (!window.confirm("با نهایی‌سازی انبارگردانی، اصلاحات خودکار کاردکس جهت همسو کردن موجودی سیستمی با آمار حقیقی انبار ثبت خواهد شد. آیا مطمئن هستید؟")) return;

    try {
      const res = await fetch(`/api/inventory/counts/${id}/complete`, {
        method: "POST"
      });

      if (res.ok) {
        triggerToast("سند انبارگردانی با موفقیت نهایی و تعدیلات فیزیکی صادر گردید.");
        setActiveCount(null);
        fetchCounts();
        fetchBaseData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "خطایی رخ داد", true);
      }
    } catch (e) {
      triggerToast("خطا در نهایی‌سازی انبارگردانی", true);
    }
  };

  // Filtration logic for stock page
  const filteredBalances = balances.filter((bal) => {
    const matchesWh = !whFilter || bal.warehouse_id === whFilter;
    const matchesKeyword = !prodSearch ||
      bal.product_name.includes(prodSearch) ||
      bal.product_code.includes(prodSearch) ||
      (bal.product_barcode && bal.product_barcode.includes(prodSearch));
    return matchesWh && matchesKeyword;
  });

  // Calculate alerts totals
  const lowStockValuations = valuations.filter((v) => {
    const p = products.find((prod) => prod.id === v.product_id);
    return p ? v.qty < p.minimum_stock : false;
  });

  return (
    <div className="flex flex-col gap-6" id="inventory-module-root">
      {/* Toast Alert Feedback */}
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2 animate-shake">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header and statistics overview depending on status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">
              {currentViewId === "warehouse-multi" && "مدیریت انبارها و مراکز انبارش"}
              {currentViewId === "warehouse-stock" && "لیست موجودی کالاها و انبار پیشرفته"}
              {currentViewId === "warehouse-incoming" && "ثبت قبض ورود کالا و ملزومات"}
              {currentViewId === "warehouse-outgoing" && "ثبت حواله خروج کالا و مصرف"}
              {currentViewId === "warehouse-transfer" && "انتقال بین انبارهای سازمان"}
              {currentViewId === "warehouse-adjustment" && "تعدیل موجودی و رفع نقوص فیزیکی"}
              {currentViewId === "warehouse-kardex" && "کاردکس کالا و تاریخچه موجودی"}
              {currentViewId === "warehouse-turnover" && "تحلیل گردش انبار و سرعت انباشت"}
              {currentViewId === "warehouse-counting" && "انبارگردانی رسمی و مغایرت‌گیری"}
              {currentViewId === "warehouse-reports" && "گزارشات آماری و ارزیابی ریالی انبار"}
            </h1>
            <span className="text-xs text-slate-500">پایش هوشمند زنجیره فیزیکی کالا، قیمت تمام‌شده در لایه‌های FIFO و Average</span>
          </div>
        </div>

        {/* Dashboard low stock widget badge always loaded as safety alerts */}
        <div className="flex items-center gap-2 bg-amber-500/10 text-amber-600 dark:text-amber-500 px-4 py-2.5 rounded-xl border border-amber-500/20 text-xs font-bold">
          <AlertTriangle className="w-4 h-4 animate-pulse" />
          <span>هشدارهای کسری موجودی فعال: {lowStockValuations.length} ردیف کالا</span>
        </div>
      </div>

      {loading && (
        <div className="text-center py-10 text-slate-400 text-xs animate-pulse">
          در حال خواندن اطلاعات فیزیکی کالا و بهینه‌سازی موتور انبارداری...
        </div>
      )}

      {/* SUBMODULE RENDERS */}

      {/* 1. WAREHOUSES MANAGEMENT (warehouse-multi) */}
      {currentViewId === "warehouse-multi" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">مراکز فعال انبارش سازمان</h3>
            <button
              onClick={() => {
                setEditingWarehouse(null);
                setWhForm({ code: "", name: "", manager: "", address: "", description: "" });
                setShowAddWarehouse(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>تعریف انبار جدید</span>
            </button>
          </div>

          {showAddWarehouse && (
            <form onSubmit={handleSaveWarehouse} className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl space-y-4">
              <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                {editingWarehouse ? "ویرایش مشخصات انبار" : "تعریف فیزیکی انبار جدید"}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold">کد انبار *</label>
                  <input
                    type="text"
                    required
                    value={whForm.code}
                    onChange={(e) => setWhForm({ ...whForm, code: e.target.value })}
                    placeholder="مثال: WH-101"
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold">نام انبار *</label>
                  <input
                    type="text"
                    required
                    value={whForm.name}
                    onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                    placeholder="مثال: انبار مرکزی کالا البرز"
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold">سرپرست / مسئول انبار</label>
                  <input
                    type="text"
                    value={whForm.manager}
                    onChange={(e) => setWhForm({ ...whForm, manager: e.target.value })}
                    placeholder="نام مسئول"
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-500 font-bold">آدرس انبار</label>
                <input
                  type="text"
                  value={whForm.address}
                  onChange={(e) => setWhForm({ ...whForm, address: e.target.value })}
                  placeholder="مکان جغرافیایی یا آدرس دقیق فیزیکی انبار"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-500 font-bold">توضیحات تکمیلی</label>
                <textarea
                  value={whForm.description}
                  onChange={(e) => setWhForm({ ...whForm, description: e.target.value })}
                  placeholder="نکات، تلفن تماس یا جزییات بارانداز"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:bg-slate-950 text-slate-900 dark:text-white h-20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddWarehouse(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold"
                >
                  ثبت مشخصات انبار
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-right border-collapse text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-850">
                <tr>
                  <th className="p-4 text-center">کد انبار</th>
                  <th className="p-4">نام انبار (مرکز انبارش)</th>
                  <th className="p-4">مدیر انبار</th>
                  <th className="p-4">آدرس فیزیکی</th>
                  <th className="p-4">توضیحات</th>
                  <th className="p-4 text-center text-slate-900 dark:text-white">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {warehouses.map((wh) => (
                  <tr key={wh.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors">
                    <td className="p-4 text-center font-mono font-bold text-slate-500">{wh.code || wh.id}</td>
                    <td className="p-4 font-bold text-slate-950 dark:text-slate-100">{wh.name}</td>
                    <td className="p-4">{wh.manager || "ثبت نشده"}</td>
                    <td className="p-4 text-slate-500 max-w-xs truncate">{wh.address || "بدون آدرس"}</td>
                    <td className="p-4 text-slate-400 max-w-xs truncate">{wh.description || "—"}</td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEditWh(wh)}
                          className="p-1 px-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>ویرایش</span>
                        </button>
                        <button
                          onClick={() => handleDeleteWh(wh.id)}
                          className="p-1 px-2.5 bg-rose-500/10 hover:bg-rose-505/20 text-rose-500 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {warehouses.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 font-bold">
                      هیچ مرکز انبارشی یافت نشد. انبار جدید اضافه کنید.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. REAL-TIME BALANCES STATUS (warehouse-stock) */}
      {currentViewId === "warehouse-stock" && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="جستجوی سریع محصولات بر اساس نام، فک، بارکد یا کد..."
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                className="w-full px-3 py-2 pr-9 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
              />
              <Search className="w-4 h-4 text-slate-400 absolute top-2.5 right-3" />
            </div>

            <div className="w-full md:w-64">
              <select
                value={whFilter}
                onChange={(e) => setWhFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
              >
                <option value="">-- نمایش همه انبارها --</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name} ({wh.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-right border-collapse text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-850">
                <tr>
                  <th className="p-4">بارکد</th>
                  <th className="p-4">کد کالا</th>
                  <th className="p-4">کالای تجاری</th>
                  <th className="p-4">انبار محل استقرار</th>
                  <th className="p-4 text-center">موجودی فیزیکی</th>
                  <th className="p-4 text-left">متوسط ارزش ریالی (خرید)</th>
                  <th className="p-4 text-left">ارزش کل دارایی انبار</th>
                  <th className="p-4 text-center">وضعیت حد انباشتان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {filteredBalances.map((bal) => {
                  const prod = products.find((p) => p.id === bal.product_id);
                  const isLow = prod ? bal.qty < prod.minimum_stock : false;

                  return (
                    <tr key={bal.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors">
                      <td className="p-4 font-mono text-slate-400 text-[10px]">{bal.product_barcode || "—"}</td>
                      <td className="p-4 font-mono font-bold text-slate-500">{bal.product_code}</td>
                      <td className="p-4 font-bold text-slate-950 dark:text-slate-100">{bal.product_name}</td>
                      <td className="p-4 text-slate-700 dark:text-slate-300 font-medium">{bal.warehouse_name}</td>
                      <td className={`p-4 text-center font-bold font-mono text-sm ${bal.qty <= 0 ? "text-rose-500" : isLow ? "text-amber-500" : "text-emerald-500"}`}>
                        {bal.qty.toLocaleString()}
                      </td>
                      <td className="p-4 text-left font-mono font-bold text-slate-500">{(bal.average_cost || 0).toLocaleString()} <span className="text-[9px] font-normal text-slate-400">ریال</span></td>
                      <td className="p-4 text-left font-mono font-bold text-slate-900 dark:text-slate-200">{(bal.qty * (bal.average_cost || 0)).toLocaleString()} <span className="text-[9px] font-normal text-slate-400">ریال</span></td>
                      <td className="p-4 text-center">
                        {bal.qty <= 0 ? (
                          <span className="px-2 py-1 text-[10px] bg-rose-500/10 text-rose-500 font-bold rounded-lg leading-none animate-pulse">اتمام موجودی</span>
                        ) : isLow ? (
                          <span className="px-2 py-1 text-[10px] bg-amber-500/10 text-amber-500 font-bold rounded-lg leading-none animate-flash">هشدار حد کسری</span>
                        ) : (
                          <span className="px-2 py-1 text-[10px] bg-emerald-500/10 text-emerald-500 font-bold rounded-lg leading-none">موجودی کافی</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredBalances.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400 font-bold">
                      هیچ ردیف موجودی یا کالایی منطبق بر فیلتر فرآیند موجودی انبار شما یافت نشد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. STOCK ENTRY / INWARD (warehouse-incoming) */}
      {currentViewId === "warehouse-incoming" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={(e) => handleExecuteInwardOutward(e, "Entry")} className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 gap-4 flex flex-col">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-905 pb-2">ثبت دستی رسید ورود کالا</h3>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">انتخاب انبار مقصد *</label>
              <select
                required
                value={moveForm.warehouse_id}
                onChange={(e) => setMoveForm({ ...moveForm, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
              >
                <option value="">-- انبار را انتخاب کنید --</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>{wh.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">نام کالا *</label>
              <select
                required
                value={moveForm.product_id}
                onChange={(e) => setMoveForm({ ...moveForm, product_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
              >
                <option value="">-- کالا را انتخاب کنید --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 dark:text-slate-400 font-bold font-mono">تعداد ورود *</label>
                <input
                  type="number"
                  required
                  placeholder="مثال: 50"
                  value={moveForm.qty}
                  onChange={(e) => setMoveForm({ ...moveForm, qty: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 font-mono text-left"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">فی خرید لایه (ریال)</label>
                <input
                  type="number"
                  placeholder="بهای تمام‌شده ورودی"
                  value={moveForm.cost}
                  onChange={(e) => setMoveForm({ ...moveForm, cost: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 font-mono text-left"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">شماره فیش / سند مرجع</label>
              <input
                type="text"
                placeholder="مثال: DOC-201"
                value={moveForm.doc_number}
                onChange={(e) => setMoveForm({ ...moveForm, doc_number: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-right"
              />
            </div>

            <div className="flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">توضیحات و علت ورود کالا</label>
              <textarea
                placeholder="تعریف بار ورودی، اهدا اولیه، یا تحویل موقت..."
                value={moveForm.description}
                onChange={(e) => setMoveForm({ ...moveForm, description: e.target.value })}
                className="px-3 py-2 h-16 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              ثبت نهایی قبض ورود و ارزش‌گذاری کالا
            </button>
          </form>

          {/* Movements summary panel */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-905 pb-2">تاریخچه آخرین رسیدهای ورودی کالا</h3>
            <div className="overflow-y-auto max-h-[480px]">
              <div className="space-y-3">
                {movements.filter(m => m.type === "Purchase Entry" || m.type === "INCOMING").map((m) => (
                  <div key={m.id} className="p-4 border border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex flex-col gap-1 text-right">
                      <span className="font-bold text-slate-900 dark:text-white">{m.product_name}</span>
                      <span className="text-[10px] text-slate-400">سند: {m.document_number} — {m.description}</span>
                    </div>
                    <div className="text-left font-mono">
                      <span className="font-bold text-emerald-500 text-sm">+{m.quantity.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-400 block">{m.created_at ? m.created_at.replace("T", " ").substr(0, 16) : ""}</span>
                    </div>
                  </div>
                ))}
                {movements.filter(m => m.type === "Purchase Entry" || m.type === "INCOMING").length === 0 && (
                  <div className="text-center text-slate-400 py-10 font-bold">هیچ ورودی دستی در کالاها یافت نشد.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. STOCK EXIT / OUTGOING (warehouse-outgoing) */}
      {currentViewId === "warehouse-outgoing" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={(e) => handleExecuteInwardOutward(e, "Exit")} className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 gap-4 flex flex-col">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-905 pb-2 text-rose-500">ثبت فیش خروج کالا و مصرف</h3>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">انتخاب انبار مبدا *</label>
              <select
                required
                value={moveForm.warehouse_id}
                onChange={(e) => setMoveForm({ ...moveForm, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
              >
                <option value="">-- انبار را انتخاب کنید --</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>{wh.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">نام کالا *</label>
              <select
                required
                value={moveForm.product_id}
                onChange={(e) => setMoveForm({ ...moveForm, product_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
              >
                <option value="">-- کالا را انتخاب کنید --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold font-mono">تعداد خروجی *</label>
              <input
                type="number"
                required
                placeholder="مثال: 15"
                value={moveForm.qty}
                onChange={(e) => setMoveForm({ ...moveForm, qty: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 font-mono text-left"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">شماره حواله / فیش خروج</label>
              <input
                type="text"
                placeholder="مثال: OUT-902"
                value={moveForm.doc_number}
                onChange={(e) => setMoveForm({ ...moveForm, doc_number: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-right"
              />
            </div>

            <div className="flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold text-rose-400">توضیحات و علت کسر از کاردکس</label>
              <textarea
                placeholder="علت خروج: دورریز کالا، تست کنترل کیفیت، استفاده در کارگاه اداری..."
                value={moveForm.description}
                onChange={(e) => setMoveForm({ ...moveForm, description: e.target.value })}
                className="px-3 py-2 h-16 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              ثبت حواله خروج و اعمال لایه FIFO
            </button>
          </form>

          {/* Exits summary panel */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-905 pb-2">تاریخچه آخرین حواله‌های خروج کالا</h3>
            <div className="overflow-y-auto max-h-[480px]">
              <div className="space-y-3">
                {movements.filter(m => m.type === "Sales Exit" || m.type === "OUTGOING" || m.type === "Return To Supplier").map((m) => (
                  <div key={m.id} className="p-4 border border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex flex-col gap-1 text-right">
                      <span className="font-bold text-slate-900 dark:text-white">{m.product_name}</span>
                      <span className="text-[10px] text-slate-400">حواله: {m.document_number} — {m.description}</span>
                    </div>
                    <div className="text-left font-mono">
                      <span className="font-bold text-rose-500 text-sm">-{m.quantity.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-400 block">{m.created_at ? m.created_at.replace("T", " ").substr(0, 16) : ""}</span>
                    </div>
                  </div>
                ))}
                {movements.filter(m => m.type === "Sales Exit" || m.type === "OUTGOING" || m.type === "Return To Supplier").length === 0 && (
                  <div className="text-center text-slate-400 py-10 font-bold">هیچ حواله خروجی دستی در کاردکس‌ها ثبت نشده است.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. INTER-WAREHOUSE TRANSFERS (warehouse-transfer) */}
      {currentViewId === "warehouse-transfer" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleExecuteTransfer} className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-905">ثبت حواله انتقال بین انبارها</h3>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400">کالا جهت جابجایی *</label>
              <select
                required
                value={transferForm.product_id}
                onChange={(e) => setTransferForm({ ...transferForm, product_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="">-- کالا را انتخاب کنید --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (موجودی کل سیستمی: {p.current_stock || 0} ردیف)</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 dark:text-slate-400">انبار مبدا کالا *</label>
                <select
                  required
                  value={transferForm.source_id}
                  onChange={(e) => setTransferForm({ ...transferForm, source_id: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  <option value="">-- مبدا --</option>
                  {warehouses.map((wh) => (
                    <option key={wh.id} value={wh.id}>{wh.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-slate-600 dark:text-slate-400">انبار مقصد کالا *</label>
                <select
                  required
                  value={transferForm.dest_id}
                  onChange={(e) => setTransferForm({ ...transferForm, dest_id: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  <option value="">-- مقصد --</option>
                  {warehouses.map((wh) => (
                    <option key={wh.id} value={wh.id}>{wh.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 font-mono">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">مقدار قابل انتقال *</label>
              <input
                type="number"
                required
                placeholder="مثال: 5"
                value={transferForm.qty}
                onChange={(e) => setTransferForm({ ...transferForm, qty: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 font-mono text-left text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400">توضیحات تکمیلی</label>
              <textarea
                placeholder="علت جابجایی بین شعبه یا سازمان..."
                value={transferForm.description}
                onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                className="px-3 py-2 h-16 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-1.5"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>تایید صادر حواله جابجایی دو طرفه انبار</span>
            </button>
          </form>

          {/* Transfer histories */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-905 pb-2">سوابق حوالجات انتقال بین انباری</h3>
            <div className="overflow-y-auto max-h-[480px]">
              <div className="space-y-4">
                {transfers.map((t) => (
                  <div key={t.id} className="p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 rounded-xl relative overflow-hidden">
                    <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/50 dark:border-slate-800/50">
                      <span className="font-bold font-mono text-slate-600 bg-slate-200/50 dark:bg-slate-800 px-2 py-0.5 rounded">شماره سند: {t.transfer_number}</span>
                      <span className="text-slate-400 font-mono">{t.created_at ? t.created_at.replace("T", " ").substr(0, 16) : ""}</span>
                    </div>
                    <div className="pt-2 flex items-center justify-between gap-4 text-xs">
                      <div className="flex-1 text-right">
                        <span className="font-bold text-slate-900 dark:text-white block mb-1">{t.product_name}</span>
                        <div className="flex items-center gap-2 text-slate-500 text-[10px]">
                          <span>انبار مبدا: <span className="font-bold text-slate-700 dark:text-slate-300">{t.source_warehouse_name}</span></span>
                          <ArrowLeftRight className="w-3 h-3 text-slate-400" />
                          <span>انبار مقصد: <span className="font-bold text-slate-700 dark:text-slate-300">{t.destination_warehouse_name}</span></span>
                        </div>
                        <span className="text-[10px] text-slate-450 mt-1.5 block">علت: {t.description}</span>
                      </div>
                      <div className="font-mono text-left font-black text-sm bg-blue-500/10 text-blue-500 px-3 py-1 rounded-lg">
                        {t.quantity.toLocaleString()} عدد
                      </div>
                    </div>
                  </div>
                ))}
                {transfers.length === 0 && (
                  <div className="text-center font-bold text-slate-450 py-10">هیچ حواله‌ای صادر نشده است.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. STOCK ADJUSTMENTS (warehouse-adjustment) */}
      {currentViewId === "warehouse-adjustment" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleExecuteAdjustment} className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-905">تعدیلات ویژه دارایی انبار</h3>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400">انبار هدف *</label>
              <select
                required
                value={adjForm.warehouse_id}
                onChange={(e) => setAdjForm({ ...adjForm, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="">-- انبار را انتخاب کنید --</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>{wh.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">کالای هدف *</label>
              <select
                required
                value={adjForm.product_id}
                onChange={(e) => setAdjForm({ ...adjForm, product_id: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="">-- کالا را انتخاب کنید --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">نوع تعدیل مورد نیاز *</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setAdjForm({ ...adjForm, type: "positive" })}
                  className={`py-2 text-center rounded-lg font-bold transition-all ${adjForm.type === "positive" ? "bg-emerald-500 text-white shadow" : "bg-slate-100 dark:bg-slate-900 text-slate-500"}`}
                >
                  تعدیل مثبت (+) اضافه
                </button>
                <button
                  type="button"
                  onClick={() => setAdjForm({ ...adjForm, type: "negative" })}
                  className={`py-2 text-center rounded-lg font-bold transition-all ${adjForm.type === "negative" ? "bg-rose-500 text-white shadow" : "bg-slate-100 dark:bg-slate-900 text-slate-500"}`}
                >
                  تعدیل منفی (-) کسر
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 font-mono">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">تعداد تراکنش تعدیلی *</label>
              <input
                type="number"
                required
                placeholder="تعداد فیزیکی"
                value={adjForm.qty}
                onChange={(e) => setAdjForm({ ...adjForm, qty: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 font-mono text-left text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">علت دقیق تعدیل (دلیل سیستمی) *</label>
              <textarea
                required
                placeholder="علت را بنویسید (خرابی کالا، مغایرت فاکتور، هدیه، ثبت اشتباه قبلی...)"
                value={adjForm.reason}
                onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })}
                className="px-3 py-2 h-16 text-xs rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-slate-900 dark:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
              <span>اعمال قطعی لایه تعدیل به سوابق انبار</span>
            </button>
          </form>

          {/* Adjustments histories */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
            <h3 className="font-bold text-sm text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-905 pb-2">تاریخچه اسناد تعدیل موجودی</h3>
            <div className="overflow-y-auto max-h-[480px]">
              <div className="space-y-4">
                {adjustments.map((sa) => (
                  <div key={sa.id} className="p-4 border border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl relative overflow-hidden flex items-center justify-between text-xs">
                    <div className="flex flex-col gap-1 text-right">
                      <span className="font-bold text-slate-900 dark:text-white">{sa.product_name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">سند: {sa.adjustment_number} — انبار: {sa.warehouse_name}</span>
                      <span className="text-[10px] text-slate-500 font-medium">علت تعدیل: {sa.reason}</span>
                    </div>
                    <div className="text-left font-mono">
                      <span className={`font-black text-sm px-2.5 py-1 rounded-lg ${sa.adjustment_type === "positive" ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}`}>
                        {sa.adjustment_type === "positive" ? "+" : "-"}{sa.quantity.toLocaleString()} عدد
                      </span>
                      <span className="text-[9px] text-slate-450 block mt-2 text-left">{sa.created_at ? sa.created_at.replace("T", " ").substr(0, 16) : ""}</span>
                    </div>
                  </div>
                ))}
                {adjustments.length === 0 && (
                  <div className="text-center text-slate-400 py-10 font-bold">هیچ نوع تعدیل موجودی یافت نگردید.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. PRODUCT LEDGER CARDS (warehouse-kardex) */}
      {currentViewId === "warehouse-kardex" && (
        <div className="space-y-6">
          <div className="bg-slate-50 dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">انتخاب کالا جهت ایجاد کاردکس علمی *</label>
              <select
                value={kardexProdId}
                onChange={(e) => setKardexProdId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-medium"
              >
                <option value="">-- کالا را انتخاب کنید --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </div>

            <div className="w-full md:w-64 flex flex-col gap-1.5 text-right">
              <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">محدود به انبار خاص</label>
              <select
                value={kardexWhId}
                onChange={(e) => setKardexWhId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="">-- همه انبارها --</option>
                {warehouses.map((wh) => (
                   <option key={wh.id} value={wh.id}>{wh.name}</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleLoadKardex}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow"
            >
              <BookOpen className="w-4 h-4" />
              <span>مشاهده کاردکس کالا</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Info className="w-4 h-4 text-blue-500" />
                <span>کارت کاردکس و گردش فیزیکی موجودی کالا</span>
              </span>
              <span className="text-slate-500">مبنای محاسباتی کارکرد زنجیره تامین، متد FIFO آفلاین</span>
            </div>

            <table className="w-full text-right border-collapse text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-850">
                <tr>
                  <th className="p-4">زمان ثبت</th>
                  <th className="p-4 text-center">شماره سند سیستم</th>
                  <th className="p-4">شرح رویداد تراکنشی</th>
                  <th className="p-4">انبار مستقر</th>
                  <th className="p-4 text-center text-emerald-500">تعداد وارده (+)</th>
                  <th className="p-4 text-center text-rose-500">تعداد صادره (-)</th>
                  <th className="p-4 text-center text-blue-600 dark:text-blue-400 font-black">مانده در انبار (=)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850 whitespace-nowrap">
                {kardexRecords.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors">
                    <td className="p-4 font-mono text-slate-400">{item.date ? item.date.replace("T", " ").substr(0, 16) : ""}</td>
                    <td className="p-4 text-center font-mono font-bold text-slate-600 bg-slate-50 dark:bg-slate-900/40 rounded">{item.document_number}</td>
                    <td className="p-4 font-bold text-slate-900 dark:text-slate-100">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 ml-1.5 font-medium">{item.movement_type}</span>
                      <span>{item.description}</span>
                    </td>
                    <td className="p-4 text-slate-505 dark:text-slate-300 font-medium">{item.warehouse}</td>
                    <td className="p-4 text-center font-bold font-mono text-emerald-500">{item.incoming_qty > 0 ? `+${item.incoming_qty.toLocaleString()}` : "—"}</td>
                    <td className="p-4 text-center font-bold font-mono text-rose-500">{item.outgoing_qty > 0 ? `-${item.outgoing_qty.toLocaleString()}` : "—"}</td>
                    <td className="p-4 text-center font-bold font-mono text-blue-600 dark:text-blue-400 text-sm bg-blue-500/5">{item.balance.toLocaleString()}</td>
                  </tr>
                ))}
                {kardexRecords.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400 font-bold">
                      هیچ تراکنش فیزیکی برای کالای انتخابی در کاردکس ثبت نشده است. یا کالا را به درستی انتخاب نکرده‌اید.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. WAREHOUSE TURNOVER RATE ANALYSIS (warehouse-turnover) */}
      {currentViewId === "warehouse-turnover" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-1.5 text-right relative overflow-hidden group">
              <span className="text-slate-400 text-xs font-bold block">کل تراکنش‌های فیزیکی انبار</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">{movements.length} سند</span>
              <span className="text-[10px] text-slate-450">آمار رفت و برگشت ثبت شده در دیتابیس محلی</span>
              <TrendingUp className="w-10 h-10 text-slate-100 dark:text-slate-901 absolute left-4 bottom-4 group-hover:scale-110 transition-transform" />
            </div>
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-1.5 text-right relative overflow-hidden group">
              <span className="text-slate-400 text-xs font-bold block text-emerald-500">حجم کلی بارهای وارده</span>
              <span className="text-2xl font-black text-emerald-500 font-mono">
                {movements.reduce((sum, m) => ["INCOMING", "Purchase Entry", "positive"].includes(m.type) ? sum + m.quantity : sum, 0).toLocaleString()} عدد
              </span>
              <span className="text-[10px] text-slate-450">بارهای خریداری شده یا انتقال یافته ورودی انبار</span>
              <TrendingUp className="w-10 h-10 text-emerald-500/5 absolute left-4 bottom-4 group-hover:scale-110 transition-transform" />
            </div>
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-1.5 text-right relative overflow-hidden group">
              <span className="text-slate-400 text-xs font-bold block text-rose-500">حجم کلی بارهای صادره</span>
              <span className="text-2xl font-black text-rose-500 font-mono">
                {movements.reduce((sum, m) => ["OUTGOING", "Sales Exit", "negative"].includes(m.type) ? sum + m.quantity : sum, 0).toLocaleString()} عدد
              </span>
              <span className="text-[10px] text-slate-450">فروش مستقیم یا مصارف جانبی سازمان</span>
              <TrendingUp className="w-10 h-10 text-rose-500/5 absolute left-4 bottom-4 group-hover:scale-110 transition-transform" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-850 font-bold text-xs text-slate-850 dark:text-slate-150">
              گردش زمانی ورود و خروج به تفکیک کالاها
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {products.slice(0, 10).map((prod) => {
                  const incoming = movements.filter(m => m.product_id === prod.id && ["INCOMING", "Purchase Entry", "positive"].includes(m.type)).reduce((sum, m) => sum + m.quantity, 0);
                  const outgoing = movements.filter(m => m.product_id === prod.id && ["OUTGOING", "Sales Exit", "negative"].includes(m.type)).reduce((sum, m) => sum + m.quantity, 0);
                  const totalOps = incoming + outgoing;
                  const ratio = totalOps > 0 ? (outgoing / totalOps) * 100 : 0;

                  return (
                    <div key={prod.id} className="p-4 border border-slate-100 dark:border-slate-850 rounded-xl space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900 dark:text-slate-100">{prod.name} ({prod.code})</span>
                        <div className="flex gap-4 font-mono">
                          <span className="text-emerald-500">ورودی: {incoming.toLocaleString()}</span>
                          <span className="text-rose-500">خروجی: {outgoing.toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden flex">
                        <div style={{ width: `${100 - ratio}%` }} className="bg-emerald-500" />
                        <div style={{ width: `${ratio}%` }} className="bg-rose-500" />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>ضریب سرعت تخلیه کالا (خروج از کل گردش): {ratio.toFixed(0)}%</span>
                        <span>کل تناسبات: {totalOps.toLocaleString()} عدد</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9. PHYSICAL INVENTORY COUNTING (warehouse-counting) */}
      {currentViewId === "warehouse-counting" && (
        <div className="space-y-6">
          {!activeCount ? (
            <>
              <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">شروع فرآیند انبارگردانی جدید</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="flex flex-col gap-1.5 text-right">
                    <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">انبار مورد نظر جهت انبارگردانی *</label>
                    <select
                      value={cntWarehouseId}
                      onChange={(e) => setCntWarehouseId(e.target.value)}
                      className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
                    >
                      <option value="">-- انتخاب انبار --</option>
                      {warehouses.map((wh) => (
                        <option key={wh.id} value={wh.id}>{wh.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 text-right font-mono">
                    <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">تاریخ شمارش فیزیکی</label>
                    <input
                      type="date"
                      value={cntDate}
                      onChange={(e) => setCntDate(e.target.value)}
                      className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 font-mono"
                    />
                  </div>

                  <button
                    onClick={handleCreateCountSheet}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-505 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow"
                  >
                    <Plus className="w-4 h-4" />
                    <span>تولید سند و توزیع فرم شمارش</span>
                  </button>
                </div>
              </div>

              {/* Counts sheets history */}
              <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 dark:bg-slate-900 font-bold text-xs">اسناد انبارگردانی های دوره‌ای</div>
                <table className="w-full text-right border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-850">
                    <tr>
                      <th className="p-4">شماره سند</th>
                      <th className="p-4">انبار تحت شمارش</th>
                      <th className="p-4">تاریخ بارگذاری</th>
                      <th className="p-4 text-center">وضعیت سند</th>
                      <th className="p-4 text-center">عملیات اسنادی</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                    {counts.map((c) => (
                      <tr key={c.id}>
                        <td className="p-4 font-mono font-bold text-slate-700">{c.count_number}</td>
                        <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{c.warehouse_name}</td>
                        <td className="p-4 font-mono text-slate-450">{c.count_date}</td>
                        <td className="p-4 text-center">
                          {c.status === "completed" ? (
                            <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-500 font-bold rounded-lg leading-none">مختومه و تعدیل شده</span>
                          ) : (
                            <span className="px-2.5 py-1 bg-blue-500/10 text-blue-500 font-bold rounded-lg leading-none">پیش‌نویس (درحال شمارش)</span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => handleLoadActiveSheet(c)}
                            className="px-3 py-1 bg-indigo-500/10 text-indigo-505 rounded-xl font-bold hover:bg-indigo-500/20 text-[11px] transition-colors"
                          >
                            {c.status === "completed" ? "مشاهده ترازنامه و جزئیات" : "ورود اطلاعات شمارش تفصیلی"}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {counts.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center py-10 text-slate-400 font-bold">
                          تاکنون هیچ سند انبارگردانی یا مغایرت‌گیری در این سال مالی صادر نشده است.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            /* Active sheet detail editable layout */
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="text-right">
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-505 font-bold rounded-full px-2.5 py-0.5 leading-none">
                     سند فعال انبارگردانی: {activeCount.count_number}
                  </span>
                  <h3 className="font-bold text-sm text-slate-950 dark:text-white mt-2">انبار مبدا تحت شمارش: {activeCount.warehouse_name}</h3>
                  <span className="text-xs text-slate-400 font-mono">تاریخ شمارش: {activeCount.count_date}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveCount(null)}
                    className="p-2 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    بازگشت به لیست اسناد
                  </button>
                  {activeCount.status !== "completed" && (
                    <button
                      onClick={() => handleCompleteCounting(activeCount.id)}
                      className="p-2 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                    >
                      تایید قطعی و نهایی سازی و ثبت تعدیلات سیستمی
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-850 font-bold text-xs text-slate-800">
                  شمارش ردیف‌های کالای انباشته شده (مغایرت گیری فیزیکی)
                </div>
                <table className="w-full text-right border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-850">
                    <tr>
                      <th className="p-4 text-center">کد کالا</th>
                      <th className="p-4">نام کالا</th>
                      <th className="p-4 text-center font-mono">موجودی دفتر سیستم</th>
                      <th className="p-4 text-center font-mono">موجودی شمارش فیزیکی واقع</th>
                      <th className="p-4 text-center font-mono">مغایرت انباشت (اختلاف)</th>
                      <th className="p-4 text-center">تراز صحت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                    {countItems.map((item) => {
                      const diff = item.physical_qty - item.system_qty;

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/30 transition-colors">
                          <td className="p-4 text-center font-mono font-bold text-slate-500">{item.product_code}</td>
                          <td className="p-4 font-bold text-slate-900 dark:text-white">{item.product_name}</td>
                          <td className="p-4 text-center font-bold font-mono text-sm">{item.system_qty.toLocaleString()}</td>
                          <td className="p-4 text-center max-w-[120px]">
                            {activeCount.status === "completed" ? (
                              <span className="font-bold font-mono text-slate-800 dark:text-slate-100">{item.physical_qty.toLocaleString()}</span>
                            ) : (
                              <input
                                type="number"
                                value={item.physical_qty === null ? "" : item.physical_qty}
                                onChange={(e) => handleUpdatePhysicalQty(item.id, e.target.value)}
                                className="w-20 px-2 py-1 text-center font-bold text-xs rounded border border-slate-200 bg-slate-50 font-mono text-slate-900"
                              />
                            )}
                          </td>
                          <td className={`p-4 text-center font-bold font-mono text-sm ${diff === 0 ? "text-slate-400" : diff > 0 ? "text-emerald-500" : "text-rose-500"}`}>
                            {diff === 0 ? "0" : diff > 0 ? `+${diff.toLocaleString()}` : `${diff.toLocaleString()}`}
                          </td>
                          <td className="p-4 text-center">
                            {diff === 0 ? (
                              <span className="px-2 py-0.5 text-[10px] bg-emerald-500/10 text-emerald-500 font-bold rounded">مطبق</span>
                            ) : diff > 0 ? (
                              <span className="px-2 py-0.5 text-[10px] bg-emerald-500/15 text-blue-500 font-bold rounded">سرریز (کسر سیستم)</span>
                            ) : (
                              <span className="px-2 py-0.5 text-[10px] bg-rose-500/10 text-rose-500 font-bold rounded">کسری فیزیکی</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 10. REPORTS INVENTORY (warehouse-reports) */}
      {currentViewId === "warehouse-reports" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 text-right flex flex-col gap-4">
              <h3 className="font-bold text-sm text-slate-950 dark:text-white flex items-center gap-1.5 border-b border-b-slate-100 dark:border-b-slate-905 pb-2">
                <BarChart3 className="w-5 h-5 text-blue-500" />
                <span>گزارش ارزیابی ریالی و لایه‌های موجودی (FIFO vs Average)</span>
              </h3>
              <div className="overflow-y-auto max-h-[380px] space-y-3">
                {valuations.map((v, i) => (
                  <div key={i} className="p-4 border border-slate-100 dark:border-slate-850 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-900 dark:text-slate-100">{v.product_name}</span>
                      <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-850 text-[10px] rounded-lg text-slate-550 font-bold">{v.warehouse_name}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>فی میانگین خرید:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-350">{v.average_cost.toLocaleString()} ریال</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>ارزش بر اساس میانگین:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-350">{v.average_value.toLocaleString()} ریال</span>
                    </div>
                    <div className="flex justify-between text-[11px] border-t border-dashed border-slate-200 dark:border-slate-850 pt-1.5 font-bold text-blue-500">
                      <span>ارزش بر مبنای FIFO (لایه‌ای):</span>
                      <span className="font-mono text-sm">{v.fifo_value.toLocaleString()} ریال</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Low Stocks warn panels */}
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 text-right flex flex-col gap-4">
              <h3 className="font-bold text-sm text-slate-950 dark:text-amber-500 flex items-center gap-1.5 border-b border-b-slate-100 dark:border-b-slate-905 pb-2">
                <AlertTriangle className="w-5 h-5 text-amber-500 animate-pulse" />
                <span>هشدار کسری حد آستانه انبار (Low Stock Warning)</span>
              </h3>
              <div className="overflow-y-auto max-h-[380px] space-y-3">
                {lowStockValuations.map((v, i) => {
                  const p = products.find((prod) => prod.id === v.product_id);

                  return (
                    <div key={i} className="p-4 border border-amber-100 bg-amber-500/5 rounded-xl space-y-1 text-xs">
                      <div className="flex justify-between items-center text-amber-600 font-bold">
                        <span>{v.product_name}</span>
                        <span>کد: {v.product_code}</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-505">
                        <span>مکان: <span className="font-bold text-slate-700 dark:text-slate-300">{v.warehouse_name}</span></span>
                        <span>موجودی فعلی: <span className="font-bold font-mono text-amber-600">{v.qty.toLocaleString()}</span></span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-505 border-t border-dashed border-amber-200/50 pt-1">
                        <span>حد آستانه آوانگارد (مینیمم):</span>
                        <span className="font-bold font-mono text-slate-700 dark:text-slate-300">{p?.minimum_stock.toLocaleString() || 0} عدد</span>
                      </div>
                    </div>
                  );
                })}
                {lowStockValuations.length === 0 && (
                  <div className="text-center font-bold text-slate-450 py-12">موجودی انبارها تراز بوده و در وضعیت مطبوعی به سر می‌برند.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
