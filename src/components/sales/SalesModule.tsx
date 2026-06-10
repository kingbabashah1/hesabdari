import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, Plus, Database, User, CreditCard, Percent, ChevronRight, BarChart2, 
  Trash2, Search, Check, RefreshCw, X, ShoppingCart, Key, Download, Printer, 
  AlertTriangle, Play, HelpCircle, Layers, Calendar, ArrowRightLeft, ShieldAlert,
  Sliders, UserCheck, TrendingUp, Sparkles
} from "lucide-react";
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  BarChart, Bar, Legend, PieChart, Pie, Cell, LineChart, Line 
} from "recharts";

interface SalesModuleProps {
  currentViewId: string;
}

export function SalesModule({ currentViewId }: SalesModuleProps) {
  // Common states
  const [products, setProducts] = useState<any[]>([]);
  const [persons, setPersons] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [preInvoices, setPreInvoices] = useState<any[]>([]);
  const [returns, setReturns] = useState<any[]>([]);
  const [customerOrders, setCustomerOrders] = useState<any[]>([]);
  const [discountRules, setDiscountRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState({ text: "", type: "" }); // "success" or "error"

  // Active view tabs
  const [activeTab, setActiveTab] = useState<"list" | "create">("list");
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);

  // Form states - New Sales Invoice
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
  const [salespersonName, setSalespersonName] = useState("احمدی");
  const [paymentMethod, setPaymentMethod] = useState("نقدی");
  const [invoiceDescription, setInvoiceDescription] = useState("");
  const [cart, setCart] = useState<any[]>([]);
  const [itemProduct, setItemProduct] = useState("");
  const [itemQty, setItemQty] = useState<number | "">("");
  const [itemPrice, setItemPrice] = useState<number | "">("");
  const [itemDiscount, setItemDiscount] = useState<number>(0);
  const [itemTax, setItemTax] = useState<number>(0);
  const [invoiceDiscountAmount, setInvoiceDiscountAmount] = useState<number>(0);

  // Mixed payment helpers
  const [cashPortion, setCashPortion] = useState<number>(0);
  const [cardPortion, setCardPortion] = useState<number>(0);
  const [creditPortion, setCreditPortion] = useState<number>(0);

  // New person quick creation in POS
  const [showQuickCust, setShowQuickCust] = useState(false);
  const [custFirstName, setCustFirstName] = useState("");
  const [custLastName, setCustLastName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custCreditLimit, setCustCreditLimit] = useState<number>(0);

  // Return form states
  const [returnInvoiceId, setReturnInvoiceId] = useState("");
  const [returnPersonId, setReturnPersonId] = useState("");
  const [returnDescription, setReturnDescription] = useState("");
  const [returnCart, setReturnCart] = useState<any[]>([]);

  // Customer Orders Form
  const [orderPersonId, setOrderPersonId] = useState("");
  const [orderDescription, setOrderDescription] = useState("");
  const [orderCart, setOrderCart] = useState<any[]>([]);

  // New standard discount rule state
  const [newDiscName, setNewDiscName] = useState("");
  const [newDiscType, setNewDiscType] = useState<"percentage" | "fixed">("percentage");
  const [newDiscValue, setNewDiscValue] = useState<number | "">("");
  const [newDiscMinAmount, setNewDiscMinAmount] = useState<number | "">("");
  const [newDiscApplies, setNewDiscApplies] = useState<"all" | "category" | "product">("all");
  const [newDiscTargetId, setNewDiscTargetId] = useState("");

  // Keyboard shortcut state for POS
  const labelInputRef = useRef<HTMLInputElement>(null);
  const [barcodeSearchText, setBarcodeSearchText] = useState("");

  // Reports data states
  const [reportsDaily, setReportsDaily] = useState<any[]>([]);
  const [reportsMonthly, setReportsMonthly] = useState<any[]>([]);
  const [reportsCustomer, setReportsCustomer] = useState<any[]>([]);
  const [reportsProduct, setReportsProduct] = useState<any[]>([]);
  const [reportsProfit, setReportsProfit] = useState<any>({ revenue: 0, costOfGoodsSold: 0, grossProfit: 0 });
  const [reportsSalesperson, setReportsSalesperson] = useState<any[]>([]);

  const formatToman = (num: number) => {
    return Math.round(num).toLocaleString() + " تومان";
  };

  // Synchronize loading all master-data records
  const loadData = async () => {
    try {
      setLoading(true);
      
      const resProducts = await fetch("/api/products");
      if (resProducts.ok) setProducts(await resProducts.json());

      const resPersons = await fetch("/api/persons");
      if (resPersons.ok) setPersons(await resPersons.json());

      const resWarehouses = await fetch("/api/warehouses");
      if (resWarehouses.ok) {
        const w = await resWarehouses.json();
        setWarehouses(w);
        if (w.length > 0 && !selectedWarehouseId) {
          setSelectedWarehouseId(w[0].id);
        }
      }

      const resInvoices = await fetch("/api/sales-invoices");
      if (resInvoices.ok) setInvoices(await resInvoices.json());

      const resPreInvoices = await fetch("/api/sales-invoices?invoice_type=pre_invoice");
      if (resPreInvoices.ok) setPreInvoices(await resPreInvoices.json());

      const resReturns = await fetch("/api/sales-returns");
      if (resReturns.ok) setReturns(await resReturns.json());

      const resOrders = await fetch("/api/customer-orders");
      if (resOrders.ok) setCustomerOrders(await resOrders.json());

      const resDiscounts = await fetch("/api/discount-rules");
      if (resDiscounts.ok) setDiscountRules(await resDiscounts.json());

    } catch (err) {
      console.error("Error loading sales module master-data", err);
    } finally {
      setLoading(false);
    }
  };

  // Load specifically for reports view
  const loadReports = async () => {
    try {
      setLoading(true);
      const [rDaily, rMonthly, rCustomer, rProduct, rProfit, rSalesperson] = await Promise.all([
        fetch("/api/reports/sales/daily").then(res => res.json()),
        fetch("/api/reports/sales/monthly").then(res => res.json()),
        fetch("/api/reports/sales/customer").then(res => res.json()),
        fetch("/api/reports/sales/product").then(res => res.json()),
        fetch("/api/reports/sales/profit").then(res => res.json()),
        fetch("/api/reports/sales/salesperson").then(res => res.json())
      ]);

      setReportsDaily(rDaily);
      setReportsMonthly(rMonthly);
      setReportsCustomer(rCustomer);
      setReportsProduct(rProduct);
      setReportsProfit(rProfit);
      setReportsSalesperson(rSalesperson);
    } catch (e) {
      console.error("Failed loading sales reports indicators", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    if (currentViewId === "sales-reports") {
      loadReports();
    }
    // Setup tabs cleanly upon submenu shift
    setActiveTab("list");
    setSelectedInvoice(null);
  }, [currentViewId]);

  // Set selected item price upon choosing a product inside invoice forms
  const handleProductSelect = (prodId: string) => {
    setItemProduct(prodId);
    const prod = products.find(p => p.id === prodId);
    if (prod) {
      setItemPrice(prod.consumer_price || prod.price || 0);
      setItemQty(1);
      setItemDiscount(0);
      setItemTax(prod.vat_percent || 0);
    } else {
      setItemPrice("");
      setItemQty("");
      setItemDiscount(0);
      setItemTax(0);
    }
  };

  // Add Product to Cart
  const handleAddCartItem = () => {
    if (!itemProduct || !itemQty || !itemPrice || Number(itemQty) <= 0) return;

    const prod = products.find(p => p.id === itemProduct);
    if (!prod) return;

    const subTotal = Number(itemQty) * Number(itemPrice);
    const discAmount = itemDiscount; // manual fixed amount discount
    const itemVat = Math.round((subTotal - discAmount) * (itemTax / 100));

    const existingIndex = cart.findIndex(c => c.product_id === itemProduct);
    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += Number(itemQty);
      updated[existingIndex].subtotal = updated[existingIndex].quantity * updated[existingIndex].unit_price;
      updated[existingIndex].discount += Number(discAmount);
      updated[existingIndex].tax = Math.round((updated[existingIndex].subtotal - updated[existingIndex].discount) * (itemTax / 100));
      updated[existingIndex].total_price = updated[existingIndex].subtotal - updated[existingIndex].discount + updated[existingIndex].tax;
      setCart(updated);
    } else {
      setCart([...cart, {
        product_id: itemProduct,
        name: prod.name,
        sku: prod.sku,
        quantity: Number(itemQty),
        unit_price: Number(itemPrice),
        discount: Number(discAmount),
        tax: itemVat,
        total_price: subTotal - discAmount + itemVat
      }]);
    }

    // Reset inputs
    setItemProduct("");
    setItemQty("");
    setItemPrice("");
    setItemDiscount(0);
    setItemTax(0);
  };

  const handleRemoveCartItem = (idx: number) => {
    setCart(cart.filter((_, i) => i !== idx));
  };

  // Calculate invoice sums
  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
    const itemLevelDiscounts = cart.reduce((sum, item) => sum + item.discount, 0);
    const totalTax = cart.reduce((sum, item) => sum + item.tax, 0);
    
    // Auto calculate if active global discount matches
    const finalDiscount = itemLevelDiscounts + invoiceDiscountAmount;
    const finalTotal = subtotal - finalDiscount + totalTax;

    return {
      subtotal,
      tax: totalTax,
      discount: finalDiscount,
      total: finalTotal > 0 ? finalTotal : 0
    };
  };

  // Show Alert Msg helper
  const triggerMsg = (text: string, type: "success" | "error" = "success") => {
    setActionMsg({ text, type });
    setTimeout(() => {
      setActionMsg({ text: "", type: "" });
    }, 6000);
  };

  // Core Submit Handler for Sales & Pre-Invoices
  const handleSaveInvoice = async (isPreInvoice = false) => {
    if (!selectedPersonId || cart.length === 0) {
      triggerMsg("لطفا مشتری و اقلام فاکتور را مشخص نمایید.", "error");
      return;
    }

    const { subtotal, tax, discount, total } = calculateTotals();

    const payload = {
      person_id: selectedPersonId,
      date: invoiceDate,
      subtotal,
      tax,
      discount,
      total,
      status: isPreInvoice ? "در انتظار پرداخت" : "پرداخت شده",
      warehouse_id: selectedWarehouseId,
      salesperson_name: salespersonName,
      payment_method: paymentMethod,
      invoice_type: isPreInvoice ? "pre_invoice" : "invoice",
      description: invoiceDescription,
      items: cart.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount: item.discount,
        tax: item.tax,
        total_price: item.total_price
      }))
    };

    try {
      setLoading(true);
      const res = await fetch("/api/sales-invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "خطایی در ثبت فاکتور رخ داد.");
      }

      triggerMsg(
        isPreInvoice 
          ? `پیش‌فاکتور شماره ${data.invoice_number} با موفقیت صادر شد.` 
          : `فاکتور فروش شماره ${data.invoice_number} با موفقیت ثبت و از انبار کسر شد.`,
        "success"
      );

      // Clean form states
      setCart([]);
      setSelectedPersonId("");
      setInvoiceDescription("");
      setInvoiceDiscountAmount(0);
      loadData();
      setActiveTab("list");
    } catch (err: any) {
      triggerMsg(err.message || "بروز خطا در صادر کردن فاکتور فروش", "error");
    } finally {
      setLoading(false);
    }
  };

  // Convert Pre-invoice to Official Invoice
  const handleConvertPreInvoice = async (id: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/sales-invoices/pre-invoices/${id}/convert`, {
        method: "POST"
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "خطا در تبدیل پیش‌فاکتور.");
      }

      triggerMsg(`پیش‌فاکتور با موفقیت به فاکتور فروش رسمی شماره ${data.invoice_number} تبدیل و تایید گردید.`, "success");
      loadData();
    } catch (err: any) {
      triggerMsg(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Cancel Proforma
  const handleCancelPreInvoice = async (id: string) => {
    if (!window.confirm("آیا از لغو و حذف این پیش‌فاکتور اطمینان دارید؟")) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/sales-invoices/pre-invoices/${id}/cancel`, {
        method: "POST"
      });

      if (res.ok) {
        triggerMsg("پیش‌فاکتور مربوطه با موفقیت لغو و آرشیو شد.", "success");
        loadData();
      } else {
        const d = await res.json();
        throw new Error(d.error);
      }
    } catch (e: any) {
      triggerMsg(e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Customer Orders setup
  const handleAddOrderItem = (prodId: string, qty: number, price: number) => {
    const prod = products.find(p => p.id === prodId);
    if (!prod || qty <= 0) return;

    setOrderCart([...orderCart, {
      product_id: prodId,
      name: prod.name,
      quantity: qty,
      unit_price: price,
      total_price: qty * price
    }]);
  };

  const handleSaveCustomerOrder = async () => {
    if (!orderPersonId || orderCart.length === 0) {
      triggerMsg("لطفا مشتری و اقلام سفارش را معین کنید.", "error");
      return;
    }

    const total = orderCart.reduce((sum, item) => sum + item.total_price, 0);
    const payload = {
      person_id: orderPersonId,
      date: new Date().toISOString().split("T")[0],
      total,
      status: "draft",
      description: orderDescription,
      items: orderCart
    };

    try {
      setLoading(true);
      const res = await fetch("/api/customer-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerMsg("سفارش مشتری با موفقیت در سیستم رزرو گردید.", "success");
        setOrderCart([]);
        setOrderDescription("");
        setOrderPersonId("");
        loadData();
        setActiveTab("list");
      }
    } catch (e) {
      triggerMsg("خطایی در ذخیره سفارش رخ داد.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Sales Return logic
  const handleAddReturnCartItem = (prodId: string, qty: number, price: number) => {
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;

    setReturnCart([...returnCart, {
      product_id: prodId,
      product_name: prod.name,
      quantity: qty,
      unit_price: price,
      tax: 0,
      discount: 0,
      total_price: qty * price
    }]);
  };

  const handleSaveSalesReturn = async () => {
    if (!returnPersonId || returnCart.length === 0 || !returnInvoiceId) {
      triggerMsg("لطفا فاکتور مبدا، مشتری و اقلام مرجوعی را مشخص کنید.", "error");
      return;
    }

    const subtotal = returnCart.reduce((sum, item) => sum + item.total_price, 0);
    const total = subtotal; // Assuming no tax/discount on simple return for now

    const payload = {
      invoice_id: returnInvoiceId,
      person_id: returnPersonId,
      date: new Date().toISOString().split("T")[0],
      subtotal,
      tax: 0,
      discount: 0,
      total,
      description: returnDescription,
      items: returnCart
    };

    try {
      setLoading(true);
      const res = await fetch("/api/sales-returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerMsg("سند مرجوعی کالا صادر شد. کالاها به انبار بازگشت داده شدند و حساب مشتری اصلاح گردید.", "success");
        setReturnCart([]);
        setReturnDescription("");
        setReturnPersonId("");
        setReturnInvoiceId("");
        loadData();
        setActiveTab("list");
      } else {
        const data = await res.json();
        throw new Error(data.error);
      }
    } catch (e: any) {
      triggerMsg(e.message || "خطا در ثبت برگشت از فروش", "error");
    } finally {
      setLoading(false);
    }
  };

  // Quick Customer Creation for Retail/POS
  const handleCreateQuickCustomer = async () => {
    if (!custFirstName || !custLastName || !custPhone) {
      alert("لطفا اطلاعات اصلی مشتری را وارد نمایید.");
      return;
    }

    const payload = {
      first_name: custFirstName,
      last_name: custLastName,
      company_name: "خرید نقدی شخص",
      national_id: "",
      mobile: custPhone,
      phone: custPhone,
      address: "ثبت از صندوق فروشگاهی",
      description: "مشتری سریع سیستم پایانه POS",
      credit_limit: Number(custCreditLimit),
      opening_balance: 0,
      role: "مشتری"
    };

    try {
      const res = await fetch("/api/persons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const created = await res.json();
        setPersons([...persons, created]);
        setSelectedPersonId(created.id);
        setShowQuickCust(false);
        setCustFirstName("");
        setCustLastName("");
        setCustPhone("");
        setCustCreditLimit(0);
        triggerMsg("مشتری خرد جدید با موفقیت ثبت و انتخاب شد.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Barcode integration simulation inside POS cash register
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeSearchText.trim()) return;

    // Search by Barcode or SKU
    const found = products.find(p => p.barcode === barcodeSearchText || p.sku === barcodeSearchText);
    if (found) {
      const existingInCart = cart.findIndex(c => c.product_id === found.id);
      if (existingInCart > -1) {
        const updated = [...cart];
        updated[existingInCart].quantity += 1;
        updated[existingInCart].subtotal = updated[existingInCart].quantity * updated[existingInCart].unit_price;
        updated[existingInCart].total_price = updated[existingInCart].subtotal - updated[existingInCart].discount + updated[existingInCart].tax;
        setCart(updated);
      } else {
        setCart([...cart, {
          product_id: found.id,
          name: found.name,
          sku: found.sku,
          quantity: 1,
          unit_price: found.consumer_price || found.price || 0,
          discount: 0,
          tax: Math.round((found.consumer_price || found.price || 0) * 0.09),
          total_price: (found.consumer_price || found.price || 0) + Math.round((found.consumer_price || found.price || 0) * 0.09)
        }]);
      }
      setBarcodeSearchText("");
    } else {
      alert("کالایی با این بارکد یا شناسه یافت نشد.");
    }
  };

  // Discount rules creation
  const handleSaveDiscountRule = async () => {
    if (!newDiscName || !newDiscValue) return;

    const payload = {
      name: newDiscName,
      type: newDiscType,
      value: Number(newDiscValue),
      min_invoice_amount: Number(newDiscMinAmount || 0),
      applies_to: newDiscApplies,
      target_id: newDiscTargetId || "",
      is_active: 1
    };

    try {
      const res = await fetch("/api/discount-rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setNewDiscName("");
        setNewDiscValue("");
        setNewDiscMinAmount("");
        setNewDiscApplies("all");
        setNewDiscTargetId("");
        loadData();
        triggerMsg("قاعده تخفیف هوشمند جدید با موفقیت ذخیره گردید.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleDiscountRule = async (id: string, active: number) => {
    try {
      const res = await fetch(`/api/discount-rules/${id}/toggle`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: active === 1 ? 0 : 1 })
      });
      if (res.ok) {
        loadData();
        triggerMsg("وضعیت اعمال قاعده تخفیف تغییر یافت.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteDiscountRule = async (id: string) => {
    if (!window.confirm("آیا قصد حذف این آیین‌نامه تخفیف را دارید؟")) return;
    try {
      const res = await fetch(`/api/discount-rules/${id}`, { method: "DELETE" });
      if (res.ok) {
        loadData();
        triggerMsg("قاعده تخفیف با موفقیت حذف گردید.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Convert orders component states
  const [selectedProductOrderText, setSelectedProductOrderText] = useState("");
  const [selectedProductOrderQty, setSelectedProductOrderQty] = useState<number>(1);
  const [selectedProductOrderPrice, setSelectedProductOrderPrice] = useState<number>(0);

  const [selectedProductReturnText, setSelectedProductReturnText] = useState("");
  const [selectedProductReturnQty, setSelectedProductReturnQty] = useState<number>(1);
  const [selectedProductReturnPrice, setSelectedProductReturnPrice] = useState<number>(0);

  const handleReturnInvoiceSelect = (invId: string) => {
    setReturnInvoiceId(invId);
    const original = invoices.find(i => i.id === invId);
    if (original) {
      setReturnPersonId(original.person_id);
      // Load products from original invoice items for returns convenience
      const defaultReturnItems = (original.items || []).map((it: any) => ({
        product_id: it.product_id,
        product_name: it.name || it.product_name || "کالا",
        quantity: it.quantity,
        unit_price: it.unit_price,
        tax: it.tax || 0,
        discount: it.discount || 0,
        total_price: it.total_price
      }));
      setReturnCart(defaultReturnItems);
    }
  };

  // Direct printable rendering popup format
  const handlePrint = (inv: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>فاکتور رسمی رایان تراز - شماره ${inv.invoice_number}</title>
          <style>
            body { font-family: Tahoma, sans-serif; direction: rtl; padding: 25px; line-height: 1.6; }
            .header { text-align: center; border-bottom: 2px solid #ccc; padding-bottom: 10px; margin-bottom: 20px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: center; font-size: 13px; }
            th { background-color: #f5f5f5; }
            .totals { text-align: left; font-weight: bold; font-size: 14px; margin-top: 15px; }
            .footer { margin-top: 50px; text-align: center; font-size: 11px; color: #777; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>فاکتور رسمی فروش کالا و خدمات</h2>
            <h3>شرکت رایان‌تراز البرز</h3>
          </div>
          <div class="meta">
            <div><strong>شماره فاکتور:</strong> ${inv.invoice_number}</div>
            <div><strong>مشتری:</strong> ${inv.person_name}</div>
            <div><strong>تاریخ صدور:</strong> ${inv.date}</div>
          </div>
          <table>
            <thead>
              <tr>
                <th>ردیف</th>
                <th>نام کالا/خدمات</th>
                <th>تعداد</th>
                <th>قیمت واحد (ریال)</th>
                <th>کاهش تخفیف</th>
                <th>مالیات بر ارزش افزوده</th>
                <th>جمع نهایی ردیف</th>
              </tr>
            </thead>
            <tbody>
              ${(inv.items || []).map((item: any, idx: number) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td>${item.name || item.product_name || "جزئیات کالا"}</td>
                  <td>${item.quantity}</td>
                  <td>${(item.unit_price * 10).toLocaleString()}</td>
                  <td>${((item.discount || 0) * 10).toLocaleString()}</td>
                  <td>${((item.tax || 0) * 10).toLocaleString()}</td>
                  <td>${(item.total_price * 10).toLocaleString()}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
          <div class="totals">
            <div>جمع کل ناخالص: ${((inv.subtotal || inv.total) * 10).toLocaleString()} ریال</div>
            <div>تخفیفات کلی فاکتور: ${((inv.discount || 0) * 10).toLocaleString()} ریال</div>
            <div>مالیات کل فاکتور: ${((inv.tax || 0) * 10).toLocaleString()} ریال</div>
            <div style="font-size: 16px; color: #000; margin-top: 10px;">مبلغ قابل پرداخت: ${(inv.total * 10).toLocaleString()} ریال (${inv.total.toLocaleString()} تومان)</div>
          </div>
          <div class="footer">
            مهر و امضا صادرکننده فاکتور &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; امضا و تایید تحویل‌گیرنده
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="flex flex-col gap-6" dir="rtl">
      {/* Alert Banner */}
      {actionMsg.text && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 animate-fade-in ${
          actionMsg.type === "error" 
            ? "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400" 
            : "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
        }`}>
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span className="text-xs font-bold">{actionMsg.text}</span>
        </div>
      )}

      {/* ========================================== */}
      {/* 1. SALES INVOICE WORKBENCH */}
      {/* ========================================== */}
      {currentViewId === "sales-invoice" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-900">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white">صدور فاکتور رسمی فروش</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">ثبت فاکتور، کسر مستقیم از حساب موجودی انبارها و بدهکارسازی خریدار</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("list")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'list' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                لیست فاکتورها
              </button>
              <button
                onClick={() => {
                  setActiveTab("create");
                  setCart([]);
                }}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'create' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                فاکتور جدید +
              </button>
            </div>
          </div>

          {activeTab === "list" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900">
                    <th className="p-3">شماره فاکتور</th>
                    <th className="p-3">تاریخ ثبت</th>
                    <th className="p-3">مشتری</th>
                    <th className="p-3">روش پرداخت</th>
                    <th className="p-3">مبلغ نهایی فاکتور</th>
                    <th className="p-3 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{inv.invoice_number}</td>
                      <td className="p-3 font-mono text-slate-500">{inv.date}</td>
                      <td className="p-3 font-bold">{inv.person_name}</td>
                      <td className="p-3 font-semibold text-slate-600 dark:text-slate-400">{inv.payment_method || "نقدی"}</td>
                      <td className="p-3 font-mono text-emerald-500 font-bold">{formatToman(inv.total)}</td>
                      <td className="p-3 flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 text-slate-800 dark:text-white text-[11px] rounded-md font-bold"
                        >
                          مشاهده ریزاقلام
                        </button>
                        <button
                          onClick={() => handlePrint(inv)}
                          className="px-2.5 py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-500 text-[11px] rounded-md font-bold flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3" /> چاپ فاکتور
                        </button>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">هیچ فاکتور فروشی ثبت نگردیده است.</td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Detail view modal */}
              {selectedInvoice && (
                <div className="fixed inset-0 z-55 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
                  <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-6 space-y-4 shadow-2xl">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-900">
                      <h3 className="font-bold text-sm text-slate-950 dark:text-white">مشاهده جزئیات فاکتور شماره {selectedInvoice.invoice_number}</h3>
                      <button onClick={() => setSelectedInvoice(null)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-500">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 text-[11px] bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-900">
                      <div>طـرف حـساب: <strong className="text-slate-900 dark:text-white">{selectedInvoice.person_name}</strong></div>
                      <div>تـاریخ صدور: <span className="font-mono">{selectedInvoice.date}</span></div>
                      <div>روش پـرداخت: <span className="font-bold text-blue-500">{selectedInvoice.payment_method}</span></div>
                      <div>کارشناس فروش: <span>{selectedInvoice.salesperson_name || "مدیر فروش"}</span></div>
                      <div>انبار تحویلی: <span className="text-emerald-500 font-bold">{selectedInvoice.warehouse_name || "انبار مرکزی"}</span></div>
                      <div className="col-span-full">توضیحات: <span className="text-slate-500">{selectedInvoice.description || "بدون توضیح"}</span></div>
                    </div>
                    <div className="max-h-[220px] overflow-y-auto">
                      <table className="w-full text-right text-[11px]">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-900 text-slate-500 font-bold">
                            <th className="pb-2">ردیف</th>
                            <th className="pb-2">نام کالا</th>
                            <th className="pb-2 text-center">تعداد</th>
                            <th className="pb-2 text-left">قیمت واحد</th>
                            <th className="pb-2 text-left">تخفیف</th>
                            <th className="pb-2 text-left">مجموع کل</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-900/60">
                          {(selectedInvoice.items || []).map((it: any, index: number) => (
                            <tr key={it.id} className="text-slate-700 dark:text-slate-300">
                              <td className="py-2.5 font-mono">{index + 1}</td>
                              <td className="py-2.5 font-bold">{it.name || it.product_name || "شناسه کالا: " + it.product_id}</td>
                              <td className="py-2.5 text-center font-mono">{it.quantity}</td>
                              <td className="py-2.5 text-left font-mono">{formatToman(it.unit_price)}</td>
                              <td className="py-2.5 text-left font-mono text-rose-500">-{formatToman(it.discount)}</td>
                              <td className="py-2.5 text-left font-mono font-bold text-slate-900 dark:text-white">{formatToman(it.total_price)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex flex-col gap-2 pt-3 border-t border-slate-100 dark:border-slate-900 text-[11px] items-end font-semibold text-slate-600 dark:text-slate-300">
                      <div>جمع ناخالص اقلام: <span className="font-mono">{formatToman(selectedInvoice.subtotal || selectedInvoice.total)}</span></div>
                      <div>مالیات کل (۹٪): <span className="font-mono text-slate-500">{formatToman(selectedInvoice.tax || 0)}</span></div>
                      <div className="text-rose-600 font-bold">تخفیفات فاکتور: -<span className="font-mono">{formatToman(selectedInvoice.discount || 0)}</span></div>
                      <div className="text-xs font-bold text-slate-950 dark:text-white pt-1">مبلغ پرداختی نهایی: <span className="font-mono text-emerald-500 text-sm font-bold">{formatToman(selectedInvoice.total)}</span></div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        onClick={() => handlePrint(selectedInvoice)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" /> پرینت چاپی فاکتور رسمی
                      </button>
                      <button
                        onClick={() => setSelectedInvoice(null)}
                        className="px-4 py-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 text-slate-700 dark:text-white text-xs font-bold rounded-lg cursor-pointer"
                      >
                        بستن پنجره
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Creation Workbench */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white">اقلام فاکتور رسمی فروش</h3>
                
                {/* Item selector bar */}
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                  <div className="md:col-span-2 flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 select-none">انتخاب محصول کالا</label>
                    <select
                      value={itemProduct}
                      onChange={(e) => handleProductSelect(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    >
                      <option value="">-- انتخاب کالا --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name} (شناسه: {p.sku || p.id})</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 select-none">تعداد برای فروش</label>
                    <input
                      type="number"
                      value={itemQty}
                      onChange={(e) => setItemQty(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="تعداد"
                      className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-center"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 select-none">قیمت واحد (تومان)</label>
                    <input
                      type="number"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="قیمت واحد"
                      className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-center"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 select-none">تخفیف دستی</label>
                    <input
                      type="number"
                      value={itemDiscount}
                      onChange={(e) => setItemDiscount(Number(e.target.value))}
                      placeholder="تخفیف"
                      className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-center"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleAddCartItem}
                    className="w-full py-2.5 bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold rounded-lg hover:bg-slate-800 dark:hover:bg-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> افزودن به ردیف
                  </button>
                </div>

                {/* Items Cart Display */}
                <div className="border border-slate-100 dark:border-slate-900 rounded-xl overflow-hidden">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900">
                        <th className="p-3">کالا</th>
                        <th className="p-3 text-center">تعداد</th>
                        <th className="p-3 text-left">قیمت واحد</th>
                        <th className="p-3 text-left">تخفیف</th>
                        <th className="p-3 text-left">جمع ردیف</th>
                        <th className="p-3 text-center">حذف</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                      {cart.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                          <td className="p-3">
                            <span className="font-bold text-slate-900 dark:text-white">{item.name}</span>
                            <span className="block text-[9px] text-slate-400 font-mono">{item.sku}</span>
                          </td>
                          <td className="p-3 text-center font-mono font-bold">{item.quantity}</td>
                          <td className="p-3 text-left font-mono">{formatToman(item.unit_price)}</td>
                          <td className="p-3 text-left font-mono text-rose-500">-{formatToman(item.discount)}</td>
                          <td className="p-3 text-left font-mono font-bold text-slate-900 dark:text-white">{formatToman(item.total_price)}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => handleRemoveCartItem(idx)} className="p-1 hover:bg-rose-500/10 text-rose-500 rounded-lg cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {cart.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 select-none">اقلام خرید فاکتور در سبد موجود نمی‌باشد.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Subsidary Calculations */}
                <div className="flex flex-col gap-2 p-4 bg-slate-50 dark:bg-slate-900/30 border border-slate-200/60 dark:border-slate-900 rounded-xl max-w-sm mr-auto text-xs font-semibold">
                  <div className="flex justify-between">
                    <span className="text-slate-500">مجموع ناخالص:</span>
                    <span className="font-mono">{formatToman(calculateTotals().subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">تخفیف کل فاکتور:</span>
                    <span className="font-mono text-rose-500">-{formatToman(calculateTotals().discount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">مالیات ارزش افزوده (۹٪):</span>
                    <span className="font-mono text-slate-500">{formatToman(calculateTotals().tax)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t font-bold text-slate-900 dark:text-white text-sm">
                    <span>جمع نهایی قابل پرداخت:</span>
                    <span className="font-mono text-emerald-500">{formatToman(calculateTotals().total)}</span>
                  </div>
                </div>
              </div>

              {/* Sidebar configurations fields */}
              <div className="space-y-4 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-900 p-5 rounded-2xl">
                <h3 className="font-bold text-xs text-slate-950 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">اطلاعات پرونده فاکتور رسمی</h3>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none">تاریخ فاکتور رسمی</label>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center select-none">
                    <label className="text-[10px] text-slate-500 font-bold">انتخاب خریدار (طرف حساب)</label>
                    <button
                      type="button"
                      onClick={() => setShowQuickCust(true)}
                      className="text-[10px] text-emerald-500 font-bold hover:underline"
                    >
                      + مشتری جدید فوری
                    </button>
                  </div>
                  <select
                    value={selectedPersonId}
                    onChange={(e) => setSelectedPersonId(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                  >
                    <option value="">-- مشتری را برگزینید --</option>
                    {persons.filter(p => p.role === "مشتری").map(p => (
                      <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.code})</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 animate-fade-in">
                  <label className="text-[10px] text-slate-500 font-bold select-none">موجودی انبار تحویل کالا</label>
                  <select
                    value={selectedWarehouseId}
                    onChange={(e) => setSelectedWarehouseId(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                  >
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none">مسئول پرونده فروش</label>
                  <input
                    type="text"
                    value={salespersonName}
                    onChange={(e) => setSalespersonName(e.target.value)}
                    placeholder="نام کارشناس فروش"
                    className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none">روش تصفیه مالی فاکتور</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-bold text-slate-700 dark:text-slate-300"
                  >
                    <option value="نقدی">نقدی (صندوق نقد)</option>
                    <option value="کارتخوان">کارتخوان بانکی (POS)</option>
                    <option value="حواله بانکی">حواله بانکی (شبا)</option>
                    <option value="Credit Sale">نسیه و اعتباری (مدت‌دار)</option>
                    <option value="ترکیبی">تصفیه ترکیبی (چند پرداختی)</option>
                  </select>
                </div>

                {paymentMethod === "ترکیبی" && (
                  <div className="p-3.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] space-y-2 animate-fade-in">
                    <span className="font-bold text-slate-500 block mb-1 font-sans">تسهیم مبالغ تصفیه ترکیبی:</span>
                    <div>
                      <label>سهم نقدی (تومان):</label>
                      <input type="number" value={cashPortion} onChange={e => setCashPortion(Number(e.target.value))} className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-900 border text-xs" />
                    </div>
                    <div>
                      <label>سهم کارتخوان (تومان):</label>
                      <input type="number" value={cardPortion} onChange={e => setCardPortion(Number(e.target.value))} className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-900 border text-xs" />
                    </div>
                    <div>
                      <label>اعتبار به حساب (نسیه):</label>
                      <input type="number" value={creditPortion} onChange={e => setCreditPortion(Number(e.target.value))} className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-900 border text-xs" />
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none">تخفیف مازاد روی کل فاکتور</label>
                  <input
                    type="number"
                    value={invoiceDiscountAmount}
                    onChange={(e) => setInvoiceDiscountAmount(Number(e.target.value))}
                    placeholder="مبلغ تخفیف کل"
                    className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-center text-rose-500 font-semibold"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none font-sans">توضیحات و شراکت سند</label>
                  <textarea
                    value={invoiceDescription}
                    onChange={(e) => setInvoiceDescription(e.target.value)}
                    rows={2}
                    placeholder="جزئیات حمل، مشخصات راننده یا شروط..."
                    className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 resize-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveInvoice(false)}
                  disabled={loading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/10 cursor-pointer flex items-center justify-center gap-1"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "تایید نهایی و صدور فاکتور رسمی فروش"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 2. PRE-INVOICE (PROFORMA) SYSTEM */}
      {/* ========================================== */}
      {currentViewId === "sales-pre-invoice" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-900">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white">پیش‌فاکتور (Proforma Invoice)</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">ثبت استعلام قیمت بدون قفل کردن کالاها یا تغییر مانده بستانکاری حساب مشتریان</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("list")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'list' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                لیست پیش‌فاکتورها
              </button>
              <button
                onClick={() => {
                  setActiveTab("create");
                  setCart([]);
                }}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'create' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                پیش‌فاکتور جدید +
              </button>
            </div>
          </div>

          {activeTab === "list" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900">
                    <th className="p-3">شماره حواله</th>
                    <th className="p-3">تاریخ اعتبار</th>
                    <th className="p-3">نام مشتری</th>
                    <th className="p-3">مبلغ کل برآورد</th>
                    <th className="p-3">وضعیت سند</th>
                    <th className="p-3 text-center">اقدامات هسته</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {preInvoices.map((pinv) => (
                    <tr key={pinv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="p-3 font-mono font-bold text-blue-500">{pinv.invoice_number}</td>
                      <td className="p-3 font-mono text-slate-500">{pinv.date}</td>
                      <td className="p-3 font-bold">{pinv.person_name}</td>
                      <td className="p-3 font-mono text-slate-900 dark:text-slate-200">{formatToman(pinv.total)}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-amber-500/10 text-amber-500">
                          {pinv.status || "معتبر"}
                        </span>
                      </td>
                      <td className="p-3 flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleConvertPreInvoice(pinv.id)}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] rounded-md font-bold flex items-center gap-1 pointer-events-auto cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> تبدیل به فاکتور رسمی
                        </button>
                        <button
                          onClick={() => handleCancelPreInvoice(pinv.id)}
                          className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-[11px] rounded-md font-bold pointer-events-auto cursor-pointer"
                        >
                          لغو پیش‌فاکتور
                        </button>
                      </td>
                    </tr>
                  ))}
                  {preInvoices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">هیچ پیش‌فاکتور فعالی صادر نشده است.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Create Pre-Invoice form. Simulates Invoice workflow but flags isPreInvoice = true */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white">اقلام پیش‌برآورد کالا</h3>
                
                {/* Selector */}
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                  <div className="md:col-span-2 flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 select-none">محصول انتخابی</label>
                    <select
                      value={itemProduct}
                      onChange={(e) => handleProductSelect(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    >
                      <option value="">-- انتخاب کالا --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 select-none">تعداد</label>
                    <input
                      type="number"
                      value={itemQty}
                      onChange={(e) => setItemQty(e.target.value === "" ? "" : Number(e.target.value))}
                      className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 select-none">قیمت واحد</label>
                    <input
                      type="number"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value === "" ? "" : Number(e.target.value))}
                      className="w-full text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-center"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCartItem}
                    className="w-full py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    + افزودن بند
                  </button>
                </div>

                {/* Listing */}
                <div className="border border-slate-100 dark:border-slate-900 rounded-xl overflow-hidden">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900">
                        <th className="p-3">کالا</th>
                        <th className="p-3 text-center">تعداد</th>
                        <th className="p-3 text-left">قیمت واحد</th>
                        <th className="p-3 text-left">مجموع</th>
                        <th className="p-3 text-center">حذف</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                      {cart.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                          <td className="p-3 font-bold">{item.name}</td>
                          <td className="p-3 text-center font-mono">{item.quantity}</td>
                          <td className="p-3 text-left font-mono">{formatToman(item.unit_price)}</td>
                          <td className="p-3 text-left font-mono font-bold">{formatToman(item.total_price)}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => handleRemoveCartItem(idx)} className="p-1 hover:bg-rose-500/10 text-rose-500 rounded-lg cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sidebar metadata */}
              <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-900 p-5 rounded-2xl space-y-4">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white pb-2 border-b">اطلاعات پیش‌فاکتور</h3>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none">مشتری مورد نظر</label>
                  <select
                    value={selectedPersonId}
                    onChange={(e) => setSelectedPersonId(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-950"
                  >
                    <option value="">-- مشتری را برگزینید --</option>
                    {persons.filter(p => p.role === "مشتری").map(p => (
                      <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none">تاریخ اعتبار قیمت</label>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-950 text-left font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold select-none">ملاحظات و توضیحات فنی</label>
                  <textarea
                    value={invoiceDescription}
                    onChange={(e) => setInvoiceDescription(e.target.value)}
                    rows={3}
                    placeholder="پیشنهاد قیمت دارای اعتبار ۴۸ ساعته می‌باشد..."
                    className="w-full text-xs px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-950 resize-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveInvoice(true)}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  صـدور پیش‌فاکتور
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 3. SALES RETURNS SYSTEM */}
      {/* ========================================== */}
      {currentViewId === "sales-return" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-900">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white">برگشت از فروش و مرجوعی کالا</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">ثبت مرجوعی کالا، الحاق خودکار مجدد کالا به بخش کاردکس انبار و بستانکار ساختن حساب طرف حساب</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("list")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'list' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                سابقه مرجوعی‌ها
              </button>
              <button
                onClick={() => {
                  setActiveTab("create");
                  setReturnCart([]);
                }}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'create' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                ثبت مرجوعی جدید +
              </button>
            </div>
          </div>

          {activeTab === "list" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900">
                    <th className="p-3">شماره رسید</th>
                    <th className="p-3">فاکتور مبدا</th>
                    <th className="p-3">تاریخ مرجوعی</th>
                    <th className="p-3">مشتری</th>
                    <th className="p-3">ارزش مرجوعی کالا</th>
                    <th className="p-3 text-center">توضیحات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {returns.map((ret) => (
                    <tr key={ret.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="p-3 font-mono font-bold text-rose-500">{ret.return_number}</td>
                      <td className="p-3 font-mono font-semibold">{ret.invoice_number}</td>
                      <td className="p-3 font-mono text-slate-500">{ret.date}</td>
                      <td className="p-3 font-bold">{ret.person_name}</td>
                      <td className="p-3 font-mono text-emerald-500 font-bold">{formatToman(ret.total)}</td>
                      <td className="p-3 font-sans text-slate-500">{ret.description || "ـ"}</td>
                    </tr>
                  ))}
                  {returns.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">هیچ رسید مرجوعی کالا در سیستم ثبت نشده است.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Creation Return */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
              <div className="lg:col-span-2 space-y-4">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white">انتخاب و اصلاح ردیف‌های کالای مرجوعی</h3>
                
                {/* Advanced Select */}
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div className="md:col-span-2 flex flex-col gap-1">
                      <label className="text-[10px] text-slate-500">انتخاب کالا برای مرجوعی</label>
                      <select
                        value={selectedProductReturnText}
                        onChange={(e) => {
                          setSelectedProductReturnText(e.target.value);
                          const prod = products.find(p => p.id === e.target.value);
                          if (prod) setSelectedProductReturnPrice(prod.consumer_price || prod.price || 0);
                        }}
                        className="w-full text-xs px-2 py-2 border bg-white dark:bg-slate-950 rounded-lg"
                      >
                        <option value="">-- انتخاب کالا --</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500">تعداد کالا</label>
                      <input
                        type="number"
                        value={selectedProductReturnQty}
                        onChange={e => setSelectedProductReturnQty(Number(e.target.value))}
                        className="w-full text-xs px-2 py-2 border bg-white dark:bg-slate-950 rounded-lg text-center"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddReturnCartItem(selectedProductReturnText, selectedProductReturnQty, selectedProductReturnPrice)}
                      className="w-full py-2 bg-rose-500 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      افزودن به مرجوعی
                    </button>
                  </div>
                </div>

                <div className="border border-slate-100 dark:border-slate-900 rounded-xl overflow-hidden">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900">
                        <th className="p-3">کالا</th>
                        <th className="p-3 text-center">تعداد مرجوع شده</th>
                        <th className="p-3 text-left">ارزش واحد</th>
                        <th className="p-3 text-left">مجموع مرجوعی</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                      {returnCart.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold">{item.product_name}</td>
                          <td className="p-3 text-center font-mono text-rose-500 font-bold">{item.quantity}</td>
                          <td className="p-3 text-left font-mono">{formatToman(item.unit_price)}</td>
                          <td className="p-3 text-left font-mono font-bold">{formatToman(item.total_price)}</td>
                        </tr>
                      ))}
                      {returnCart.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-slate-400">کالایی جهت مرجوعی لیست نشده است.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sidebar Return Metadata */}
              <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-900 p-5 rounded-2xl space-y-4">
                <h3 className="font-bold text-xs text-rose-500 pb-2 border-b">اطلاعات پرونده مرجوعی</h3>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold">انتخاب فاکتور فروش مبدا</label>
                  <select
                    value={returnInvoiceId}
                    onChange={(e) => handleReturnInvoiceSelect(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-950 font-mono"
                  >
                    <option value="">-- انتخاب فاکتور --</option>
                    {invoices.map(inv => (
                      <option key={inv.id} value={inv.id}>{inv.invoice_number} ({inv.person_name})</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold">خریدار مرجوع کننده</label>
                  <select
                    value={returnPersonId}
                    disabled
                    className="w-full text-xs px-2.5 py-2 rounded-lg border bg-slate-100 dark:bg-slate-900"
                  >
                    <option value="">-- خودکار از روی فاکتور --</option>
                    {persons.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold">اصلاحیه علت مرجوعی</label>
                  <textarea
                    value={returnDescription}
                    onChange={(e) => setReturnDescription(e.target.value)}
                    rows={3}
                    placeholder="مثال: انصراف خریدار از جنس یا خرابی در تحویل فیزیکی..."
                    className="w-full text-xs px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-950 resize-none font-sans"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveSalesReturn}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  تایید نهایی مرجوعی کالا
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 4. POS SYSTEM (FAST RETAIL INTERFACE) */}
      {/* ========================================== */}
      {currentViewId === "sales-pos" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left panel - Checkout items & Cart (Column spans 7) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-900 select-none">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg"><ShoppingCart className="w-5 h-5" /></span>
                <div>
                  <h2 className="font-bold text-sm text-slate-950 dark:text-white font-sans">صندوق فروشگاهی سریع (POS)</h2>
                  <span className="text-[10px] text-slate-400">مناسب مارکت‌ها، خرده‌فروشی‌ها و تصفیه‌های لحظه‌ای با بارکدخوان</span>
                </div>
              </div>
              <div className="text-[10px] bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-lg font-mono text-slate-500">
                F2: پرداخت فوری | F4: فوکوس بارکدخوان
              </div>
            </div>

            {/* Barcode scan bar */}
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2 items-center">
              <div className="relative flex-1">
                <input
                  ref={labelInputRef}
                  type="text"
                  placeholder="بارکد کالا را اسکن کنید یا بنویسید... (مثال: 50012 یا SKU کالای تعریف‌شده)"
                  value={barcodeSearchText}
                  onChange={(e) => setBarcodeSearchText(e.target.value)}
                  className="w-full text-xs pl-3 pr-10 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-emerald-500 font-mono"
                />
                <Key className="w-4 h-4 text-slate-400 absolute top-3.5 right-3.5" />
              </div>
              <button
                type="submit"
                className="px-5 py-3 bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold rounded-xl cursor-pointer"
              >
                افزودن +
              </button>
            </form>

            <div className="border border-slate-100 dark:border-slate-900 rounded-xl max-h-[300px] overflow-y-auto">
              <table className="w-full text-right text-[11px] select-none">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500">
                    <th className="p-2.5">نام کالا</th>
                    <th className="p-2.5 text-center">تعداد (عدد)</th>
                    <th className="p-2.5 text-left">ارزش واحد</th>
                    <th className="p-2.5 text-left">جمع ردیف</th>
                    <th className="p-2.5 text-center">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900/60">
                  {cart.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2.5 font-bold">{item.name}</td>
                      <td className="p-2.5 text-center">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...cart];
                              if (updated[idx].quantity > 1) {
                                updated[idx].quantity -= 1;
                                updated[idx].subtotal = updated[idx].quantity * updated[idx].unit_price;
                                updated[idx].total_price = updated[idx].subtotal - updated[idx].discount + updated[idx].tax;
                                setCart(updated);
                              }
                            }}
                            className="w-5 h-5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-md font-bold flex items-center justify-center cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono text-xs font-bold w-6 text-center">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...cart];
                              updated[idx].quantity += 1;
                              updated[idx].subtotal = updated[idx].quantity * updated[idx].unit_price;
                              updated[idx].total_price = updated[idx].subtotal - updated[idx].discount + updated[idx].tax;
                              setCart(updated);
                            }}
                            className="w-5 h-5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-md font-bold flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="p-2.5 text-left font-mono">{formatToman(item.unit_price)}</td>
                      <td className="p-2.5 text-left font-mono font-bold text-slate-900 dark:text-white">{formatToman(item.total_price)}</td>
                      <td className="p-2.5 text-center">
                        <button onClick={() => handleRemoveCartItem(idx)} className="p-1 text-slate-400 hover:text-rose-500 rounded-lg cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {cart.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-slate-400">سبد خرید خالی است. کالاها را با اسکن یا کلیک انتخاب کنید.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Quick checkout keys */}
            <div className="flex border-t border-slate-100 dark:border-slate-900 pt-4 gap-4">
              <div className="flex-1 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl text-xs space-y-3 font-semibold">
                <div className="flex justify-between text-slate-500">
                  <span>جمع ناخالص:</span>
                  <span className="font-mono">{formatToman(calculateTotals().subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-400 font-sans">
                  <span>ارزش افزوده (۹٪):</span>
                  <span className="font-mono">{formatToman(calculateTotals().tax)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-950 dark:text-white text-sm">
                  <span>مشتری نهایی صندوق:</span>
                  <span className="text-emerald-500 font-sans">
                    {persons.find(p => p.id === selectedPersonId)?.first_name 
                      ? `${persons.find(p => p.id === selectedPersonId)?.first_name} ${persons.find(p => p.id === selectedPersonId)?.last_name}` 
                      : "نقدی متفرقه"}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 dark:text-white text-base pt-1">
                  <span>مبلغ قابل تصفیه:</span>
                  <span className="font-mono text-emerald-500 text-lg">{formatToman(calculateTotals().total)}</span>
                </div>
              </div>

              {/* Calculator pad */}
              <div className="w-[180px] grid grid-cols-3 gap-1.5 text-xs text-slate-700 font-bold select-none">
                {["7", "8", "9", "4", "5", "6", "1", "2", "3", "C", "0", "F2"].map((kp) => (
                  <button
                    key={kp}
                    type="button"
                    onClick={() => {
                      if (kp === "C") {
                        setCart([]);
                      } else if (kp === "F2") {
                        handleSaveInvoice(false);
                      }
                    }}
                    className={`p-2 rounded-lg text-center cursor-pointer transition-all ${
                      kp === "F2" ? "bg-emerald-600 hover:bg-emerald-500 text-white col-span-1" :
                      kp === "C" ? "bg-rose-500/10 text-rose-500" : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {kp}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right panel - Category catalog / touch-screen friendly (Column spans 5) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-900 select-none">
                <span className="text-xs font-bold text-slate-900 dark:text-white">انتخاب سریع طرف حساب صندوق</span>
                <button
                  type="button"
                  onClick={() => setShowQuickCust(true)}
                  className="text-[10px] bg-emerald-500/10 text-emerald-500 font-bold px-2 py-1 rounded-md"
                >
                  + مشتری فوری
                </button>
              </div>

              <select
                value={selectedPersonId}
                onChange={e => setSelectedPersonId(e.target.value)}
                className="w-full text-xs px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950 font-sans font-bold"
              >
                <option value="">-- مشتری پیش‌فرض نقدی متفرقه --</option>
                {persons.filter(p => p.role === "مشتری").map(p => (
                  <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.code})</option>
                ))}
              </select>
            </div>

            {/* Quick Touch Products Catalog Grid */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-900 select-none">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white font-sans">کاتالوگ لمسی کالاها (خرده‌فروشی)</h3>
                <span className="text-[10px] text-slate-400 font-mono">{products.length} کالا</span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto p-0.5">
                {products.slice(0, 15).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      const updated = [...cart];
                      const exists = updated.findIndex(c => c.product_id === p.id);
                      if (exists > -1) {
                        updated[exists].quantity += 1;
                        updated[exists].subtotal = updated[exists].quantity * updated[exists].unit_price;
                        updated[exists].total_price = updated[exists].subtotal - updated[exists].discount + updated[exists].tax;
                        setCart(updated);
                      } else {
                        setCart([...cart, {
                          product_id: p.id,
                          name: p.name,
                          sku: p.sku,
                          quantity: 1,
                          unit_price: p.consumer_price || p.price || 0,
                          discount: 0,
                          tax: Math.round((p.consumer_price || p.price || 0) * 0.09),
                          total_price: (p.consumer_price || p.price || 0) + Math.round((p.consumer_price || p.price || 0) * 0.09)
                        }]);
                      }
                    }}
                    className="p-3 bg-slate-50 hover:bg-emerald-500/10 dark:bg-slate-900 dark:hover:bg-emerald-500/10 border border-slate-200/60 dark:border-slate-800 rounded-xl text-right flex flex-col gap-1.5 transition-all text-[11px] group relative overflow-hidden cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-500 font-sans">{p.name}</span>
                    <span className="text-[10px] text-emerald-500 font-serif font-bold font-mono">{formatToman(p.consumer_price || p.price || 0)}</span>
                    <div className="absolute right-0 bottom-0 top-0 w-0.5 bg-emerald-500 opacity-0 group-hover:opacity-100 transition-all font-sans" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Client Modal */}
          {showQuickCust && (
            <div className="fixed inset-0 z-55 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full space-y-4 shadow-2xl">
                <div className="flex items-center justify-between pb-2 border-b">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white font-sans">ثبت سریع مشتری خرده‌فروشی</h4>
                  <button onClick={() => setShowQuickCust(false)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-3 font-semibold text-[11px]">
                  <div>
                    <label className="block mb-1">نام:</label>
                    <input type="text" value={custFirstName} onChange={e => setCustFirstName(e.target.value)} placeholder="مثال: علی" className="w-full px-2 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 text-xs" />
                  </div>
                  <div>
                    <label className="block mb-1">نام خانوادگی:</label>
                    <input type="text" value={custLastName} onChange={e => setCustLastName(e.target.value)} placeholder="مثال: علوی" className="w-full px-2 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 text-xs" />
                  </div>
                  <div>
                    <label className="block mb-1">تلفن همراه (موبایل):</label>
                    <input type="text" value={custPhone} onChange={e => setCustPhone(e.target.value)} placeholder="مثال: 09121234567" className="w-full px-2 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 font-mono text-center text-xs" />
                  </div>
                  <div>
                    <label className="block mb-1">سقف اعتبار خرد (تومان):</label>
                    <input type="number" value={custCreditLimit} onChange={e => setCustCreditLimit(Number(e.target.value))} placeholder="مثال: 5000000" className="w-full px-2 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 font-mono text-center text-xs" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={handleCreateQuickCustomer} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg cursor-pointer">ثبت و انتخاب فوری</button>
                  <button onClick={() => setShowQuickCust(false)} className="px-4 py-2 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-white font-bold text-xs rounded-lg cursor-pointer">لغو</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 5. CUSTOMER ORDERS BOOK */}
      {/* ========================================== */}
      {currentViewId === "sales-customer-orders" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-900">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white">سفارشات مشتریان (رزرو کالا)</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">ثبت نوبت تقاضای خریداران جهت تامین و برنامه‌ریزی تولید یا مدیریت فروش‌های آینده</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("list")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'list' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                دفتر سفارشات
              </button>
              <button
                onClick={() => {
                  setActiveTab("create");
                  setOrderCart([]);
                }}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${activeTab === 'create' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}
              >
                ثبت سفارش جدید +
              </button>
            </div>
          </div>

          {activeTab === "list" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900">
                    <th className="p-3">کد سفارش</th>
                    <th className="p-3">مشتری</th>
                    <th className="p-3">تاریخ رزرو</th>
                    <th className="p-3">ارزش خالص سفارش</th>
                    <th className="p-3 text-center">وضعیت</th>
                    <th className="p-3 text-center">اقدامات نوبت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {customerOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="p-3 font-mono font-bold text-emerald-500">{ord.order_number}</td>
                      <td className="p-3 font-bold">{ord.person_name}</td>
                      <td className="p-3 font-mono text-slate-500">{ord.date}</td>
                      <td className="p-3 font-mono font-semibold">{formatToman(ord.total)}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ord.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500' :
                          ord.status === 'cancelled' ? 'bg-rose-500/10 text-rose-500' : 'bg-blue-500/10 text-blue-500'
                        }`}>
                          {ord.status === 'approved' ? 'تایید تأمین' : ord.status === 'cancelled' ? 'لغو شده' : 'پیش‌نویس'}
                        </span>
                      </td>
                      <td className="p-3 flex items-center justify-center gap-2">
                        <button
                          onClick={async () => {
                            await fetch(`/api/customer-orders/${ord.id}/status`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: "approved" })
                            });
                            loadData();
                          }}
                          className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 text-[10px] rounded-md font-bold cursor-pointer"
                        >
                          تایید رزرو
                        </button>
                        <button
                          onClick={async () => {
                            await fetch(`/api/customer-orders/${ord.id}/status`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: "cancelled" })
                            });
                            loadData();
                          }}
                          className="px-2 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-[10px] rounded-md font-bold cursor-pointer"
                        >
                          لغو رزرو
                        </button>
                      </td>
                    </tr>
                  ))}
                  {customerOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">دفترچه سفارشات کالا فاقد نوبت ثبت‌شده است.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Creation Form */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
              <div className="lg:col-span-2 space-y-4">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white">لیست اقلام سفارش مشتری</h3>
                
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div className="md:col-span-2 flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500">مجموعه محصولات</label>
                    <select
                      value={selectedProductOrderText}
                      onChange={e => {
                        setSelectedProductOrderText(e.target.value);
                        const prod = products.find(p => p.id === e.target.value);
                        if (prod) setSelectedProductOrderPrice(prod.consumer_price || prod.price || 0);
                      }}
                      className="w-full text-xs px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-950"
                    >
                      <option value="">-- انتخاب کالا --</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">تعداد کالا</label>
                    <input
                      type="number"
                      value={selectedProductOrderQty}
                      onChange={e => setSelectedProductOrderQty(Number(e.target.value))}
                      className="w-full text-xs px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950 font-mono text-center"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddOrderItem(selectedProductOrderText, selectedProductOrderQty, selectedProductOrderPrice)}
                    className="w-full py-2.5 bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-bold rounded-lg cursor-pointer hover:bg-slate-800"
                  >
                    + افزودن بند
                  </button>
                </div>

                <div className="border border-slate-100 dark:border-slate-900 rounded-xl overflow-hidden">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-100 dark:border-slate-900 font-bold">
                        <th className="p-3">کالا</th>
                        <th className="p-3 text-center">تعداد سفارش</th>
                        <th className="p-3 text-left">مجموع کل ارزش</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                      {orderCart.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold">{item.name}</td>
                          <td className="p-3 text-center font-mono">{item.quantity}</td>
                          <td className="p-3 text-left font-mono font-bold">{formatToman(item.total_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sidebar Order */}
              <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-900 p-5 rounded-2xl space-y-4">
                <h3 className="font-bold text-xs text-emerald-500 pb-2 border-b">پوشه کلی سفارش</h3>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold">خریدار ثبت‌کننده</label>
                  <select
                    value={orderPersonId}
                    onChange={e => setOrderPersonId(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950"
                  >
                    <option value="">-- خریدار را انتخاب نمایید --</option>
                    {persons.filter(p => p.role === "مشتری").map(p => (
                      <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-500 font-bold font-sans">توضیحات و زمان تامین فرضی</label>
                  <textarea
                    value={orderDescription}
                    onChange={e => setOrderDescription(e.target.value)}
                    rows={4}
                    placeholder="تحویل در پایان هفته پس از پردازش تامین کارخانه‌ای..."
                    className="w-full text-xs px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950 resize-none font-sans"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveCustomerOrder}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  تایید و رزرو موقت سفارش
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 6. DISCOUNT rules MANAGEMENT */}
      {/* ========================================== */}
      {currentViewId === "sales-discounts" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-6">
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white">طرح‌های تشویقی و مدیریت تخفیف‌ها</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">پیکربندی هوشمند قوانین کمپین‌های تخفیفی روی محصولات کلیدی یا فاکتورهای بزرگ</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-900 p-5 rounded-2xl space-y-4 font-semibold text-[11px]">
              <h3 className="font-bold text-sm text-slate-950 dark:text-white pb-2 border-b select-none">تعریف کمپین/آیین‌نامه تخفیف جدید</h3>
              
              <div>
                <label className="block mb-1">عنوان قانون تخفیف:</label>
                <input
                  type="text"
                  value={newDiscName}
                  onChange={e => setNewDiscName(e.target.value)}
                  placeholder="مثال: تخفیف افتتاحیه البرز"
                  className="w-full px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950 font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">نوع تخفیف:</label>
                  <select
                    value={newDiscType}
                    onChange={e => setNewDiscType(e.target.value as any)}
                    className="w-full px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950"
                  >
                    <option value="percentage">درصدی (%)</option>
                    <option value="fixed">مبلغ ثابت نقدی</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1">مقدار تخفیف:</label>
                  <input
                    type="number"
                    value={newDiscValue}
                    onChange={e => setNewDiscValue(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="مثال: 15 یا 50000"
                    className="w-full px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950 font-mono text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 select-none">حداقل رقم فاکتور بابت شمولیت (تومان):</label>
                <input
                  type="number"
                  value={newDiscMinAmount}
                  onChange={e => setNewDiscMinAmount(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="صفر به معنی بدون شرط مبلغ است"
                  className="w-full px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950 font-mono text-center"
                />
              </div>

              <div>
                <label className="block mb-1 select-none">نـوع اعمال روی ردیف‌ها:</label>
                <select
                  value={newDiscApplies}
                  onChange={e => setNewDiscApplies(e.target.value as any)}
                  className="w-full px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950"
                >
                  <option value="all">کلیه ردیف‌های سبد (کل فاکتور)</option>
                  <option value="product">فقط روی کالا خاص</option>
                </select>
              </div>

              {newDiscApplies === "product" && (
                <div className="animate-fade-in">
                  <label className="block mb-1 font-bold">انتخاب کالای هدف:</label>
                  <select
                    value={newDiscTargetId}
                    onChange={e => setNewDiscTargetId(e.target.value)}
                    className="w-full px-2.5 py-2 border rounded-lg bg-white dark:bg-slate-950"
                  >
                    <option value="">-- کالا را برگزینید --</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveDiscountRule}
                className="w-full py-3 bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-bold text-xs rounded-xl cursor-pointer"
              >
                ثبت و عمومی‌سازی قاعده تخفیف
              </button>
            </div>

            {/* Rules list */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-bold text-xs text-slate-400 select-none">قواعد تخفیف فعال و مصوب جاری</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {discountRules.map((rule) => (
                  <div 
                    key={rule.id} 
                    className="p-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between gap-4 font-semibold text-[11px] relative overflow-hidden"
                  >
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-slate-900 dark:text-white text-xs">{rule.name}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${rule.is_active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-300 dark:bg-slate-800 text-slate-500'}`}>
                          {rule.is_active ? 'در حال اعمال' : 'متوقف'}
                        </span>
                      </div>
                      <div className="text-slate-500 font-medium">نوع کوپلی: <span className="text-slate-900 dark:text-slate-300">{rule.type === 'percentage' ? `${rule.value} درصد` : `${rule.value.toLocaleString()} تومان`}</span></div>
                      {rule.min_invoice_amount > 0 && <div className="text-slate-400 font-mono text-[10px]">مبنای استحقاق: فاکتورهای بالای {rule.min_invoice_amount.toLocaleString()} تومان</div>}
                      <div className="text-blue-500 font-sans">شمولیت اعمال: {rule.target_name || "کل حجم فاکتور"}</div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
                      <button
                        onClick={() => handleToggleDiscountRule(rule.id, rule.is_active)}
                        className={`px-2.5 py-1 text-[10px] rounded-lg font-bold cursor-pointer ${
                          rule.is_active ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'
                        }`}
                      >
                        {rule.is_active ? "تعلیق موقت" : "فعال کردن"}
                      </button>
                      <button
                        onClick={() => handleDeleteDiscountRule(rule.id)}
                        className="px-2.5 py-1 bg-rose-500/10 text-rose-500 rounded-lg text-[10px] font-bold cursor-pointer"
                      >
                        حذف قانون
                      </button>
                    </div>
                  </div>
                ))}
                {discountRules.length === 0 && (
                  <div className="col-span-2 p-10 text-center text-slate-400 border border-dashed rounded-2xl">کمپین فعال ثبت‌شده ای یافت نشد.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 7. VISUAL ANALYTICS SALES REPORTS */}
      {/* ========================================== */}
      {currentViewId === "sales-reports" && (
        <div className="space-y-6">
          {/* Header statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 select-none block mb-1">ارزش کل ناخالص فروشگاه</span>
                <span className="font-mono text-2xl font-bold text-slate-950 dark:text-white">{formatToman(reportsProfit.revenue || 0)}</span>
              </div>
              <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl"><TrendingUp className="w-6 h-6 animate-bounce" /></div>
            </div>
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 select-none block mb-1">برآورد بهای تمام شده (COGS)</span>
                <span className="font-mono text-2xl font-bold text-rose-500">{formatToman(reportsProfit.costOfGoodsSold || 0)}</span>
              </div>
              <div className="p-3 bg-rose-500/10 text-rose-500 rounded-xl"><Sliders className="w-6 h-6" /></div>
            </div>
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 select-none block mb-1">سود ناخالص عملیاتی (GPM)</span>
                <span className="font-mono text-2xl font-bold text-emerald-500">{formatToman(reportsProfit.grossProfit || 0)}</span>
              </div>
              <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl"><Sparkles className="w-6 h-6" /></div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily sales volume */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl">
              <h3 className="font-bold text-xs text-slate-500 mb-4 select-none">روند آماری فروش روزانه (30 روز اخیر)</h3>
              <div className="h-[240px]">
                {reportsDaily.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={reportsDaily}>
                      <defs>
                        <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                      <YAxis tick={{ fontSize: 9 }} />
                      <Tooltip formatter={(value) => formatToman(Number(value))} />
                      <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 select-none">داده نموداری روزانه فعال کشف نگردید.</div>
                )}
              </div>
            </div>

            {/* Rep Salesperson index */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl">
              <h3 className="font-bold text-xs text-slate-500 mb-4 select-none font-sans">شاخص ارزیابی و عمـلکرد کارشناسان فروش (بنتو)</h3>
              <div className="h-[240px]">
                {reportsSalesperson.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportsSalesperson}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="salesperson_name" tick={{ fontSize: 9 }} />
                      <YAxis tick={{ fontSize: 9 }} />
                      <Tooltip formatter={(value) => formatToman(Number(value))} />
                      <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 select-none">آماری بابت کارشناسان فروش یافت نشد.</div>
                )}
              </div>
            </div>

            {/* Top buyers */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl">
              <h3 className="font-bold text-xs text-slate-500 mb-4 select-none">رده‌بندی فاکتورهای صادره بر اساس مشتریان کلیدی</h3>
              <div className="space-y-3 max-h-[250px] overflow-y-auto">
                {reportsCustomer.map((cust, idx) => (
                  <div key={cust.id} className="p-3.5 bg-slate-50 dark:bg-slate-900 border rounded-xl flex items-center justify-between text-xs font-semibold">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold text-[11px] font-mono">{idx + 1}</span>
                      <strong className="text-slate-900 dark:text-white">{cust.name}</strong>
                    </div>
                    <div className="flex gap-4 font-mono font-bold">
                      <span className="text-slate-400">{cust.count} فاکتور</span>
                      <span className="text-slate-900 dark:text-white">{formatToman(cust.total_amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Product performance */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl">
              <h3 className="font-bold text-xs text-slate-500 mb-4 select-none">تفکیک سوددهی و تقاضای پرفروش‌ترین کالاها</h3>
              <div className="space-y-3 max-h-[250px] overflow-y-auto">
                {reportsProduct.map((prod, idx) => (
                  <div key={prod.id} className="p-3.5 bg-slate-50 dark:bg-slate-900 border rounded-xl flex items-center justify-between text-xs font-semibold">
                    <div className="flex flex-col gap-0.5">
                      <strong className="text-slate-900 dark:text-white">{prod.name}</strong>
                      <span className="text-[10px] text-slate-400 font-mono">SKU ID: {prod.sku || "سیستمی"}</span>
                    </div>
                    <div className="flex gap-4 font-mono font-bold text-left">
                      <span className="text-emerald-500">{prod.quantity} عدد فروش</span>
                      <strong className="text-slate-900 dark:text-white">{formatToman(prod.total_amount)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
