import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import { Product } from "./ProductList";

export default function BarcodePrint() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [barcodeText, setBarcodeText] = useState("PRD1001");
  const [productName, setProductName] = useState("کالای پیش‌فرض سیستم");
  const [productPrice, setProductPrice] = useState(150000);
  const [printQty, setPrintQty] = useState(24);

  // Template settings
  const [showPrice, setShowPrice] = useState(true);
  const [showName, setShowName] = useState(true);
  const [labelWidth, setLabelWidth] = useState(250);
  const [labelHeight, setLabelHeight] = useState(140);
  const [fontSize, setFontSize] = useState(11);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/products");
        if (res.ok) {
          const list = await res.json();
          setProducts(list);
          if (list.length > 0) {
            setSelectedProductId(list[0].id);
            setBarcodeText(list[0].barcode || list[0].code);
            setProductName(list[0].name);
            setProductPrice(list[0].sale_price || list[0].purchase_price || 0);
          }
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchProducts();
  }, []);

  const handleProductChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const pId = e.target.value;
    setSelectedProductId(pId);
    const prod = products.find(p => p.id === pId);
    if (prod) {
      setBarcodeText(prod.barcode || prod.code);
      setProductName(prod.name);
      setProductPrice(prod.sale_price || prod.purchase_price || 0);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return alert("لطفاً مسدود‌کننده پاپ‌آپ مرورگر خود را خاموش نمایید.");

    // Simple raw vector lines generator to map into print preview HTML
    const barsCount = 25;
    const barElements = Array.from({ length: barsCount })
      .map((_, i) => {
        const h = (barcodeText.charCodeAt(i % barcodeText.length) + i * 2) % 3 !== 0;
        return `<div style="width: 2.5px; height: 50px; background-color: ${h ? '#000' : 'transparent'}; margin-right: 1.5px;"></div>`;
      })
      .join("");

    const labelsHTML = Array.from({ length: printQty })
      .map(
        (_, i) => `
        <div style="
          width: ${labelWidth}px;
          height: ${labelHeight}px;
          border: 1px dotted #ccc;
          padding: 8px;
          margin: 6px;
          box-sizing: border-box;
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          font-family: inherit;
          text-align: center;
          page-break-inside: avoid;
        ">
          ${showName ? `<div style="font-size: ${fontSize}px; font-weight: bold; height: 32px; overflow: hidden; line-height: 1.2;">${productName}</div>` : ""}
          <div style="display: flex; align-items: flex-end; justify-content: center; height: 50px; margin: 4px 0;">
            ${barElements}
          </div>
          <div style="font-family: monospace; font-size: 11px; font-weight: bold; letter-spacing: 3px;">${barcodeText}</div>
          ${showPrice ? `<div style="font-size: ${fontSize - 1}px; font-weight: bold; color: #111;">قیمت: ${new Intl.NumberFormat("fa-IR").format(productPrice)} تومان</div>` : ""}
        </div>
      `
      )
      .join("");

    printWindow.document.write(`
      <html dir="rtl">
        <head>
          <title>چاپ فیزیکی لیبل بارکد کالا</title>
          <style>
            body { font-family: Tahoma, sans-serif; margin: 0; padding: 20px; text-align: center; background-color: #fff; }
            @media print {
              body { padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="no-print" style="background:#f1f5f9; padding: 10px; margin-bottom: 20px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:12px; font-weight:bold;">پیش‌نمایش نهایی لیبل چاپی باربارا-پرینت</span>
            <button onclick="window.print();" style="background:#059669; color:#fff; border:none; padding:8px 16px; border-radius:6px; font-weight:bold; cursor:pointer;">شروع دستور چاپگر فیزیکی (Print)</button>
          </div>
          <div style="display: flex; flex-wrap: wrap; justify-content: center;">
            ${labelsHTML}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const simulatedBars = Array.from({ length: 30 }).map((_, i) => {
    const isLit = (barcodeText.charCodeAt(i % barcodeText.length) + i * 3) % 4 === 0 || i % 6 === 0;
    return (
      <div
        key={i}
        className={`w-[2.5px] rounded-t-xs ${isLit ? "bg-slate-900 dark:bg-slate-100" : "bg-transparent"}`}
        style={{ height: "65px" }}
      />
    );
  });

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-855 flex flex-col gap-6" id="barcode_print_module">
      <div className="border-b pb-4 border-slate-100 dark:border-slate-850">
        <h2 className="font-bold text-base text-slate-900 dark:text-white">طراحی، سفارشی‌سازی و چاپ گروهی لیبل بارکد</h2>
        <span className="text-xs text-slate-500">تنظیم ابعاد برچسب فیزیکی، قیمت، عنوان محصول با خروجی برداری مستقیم هماهنگ با چاپگرها</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Print Configuration Form */}
        <div className="flex flex-col gap-5 p-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl leading-relaxed self-start">
          <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2">
            <Icons.Settings className="w-4 h-4" />
            تنظیمات چیدمان و ابعاد استیکر
          </h3>

          <div className="flex flex-col gap-4 text-xs font-bold text-slate-705 dark:text-slate-300">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500">انتخاب کالا جهت تست عملکرد</label>
              <select
                value={selectedProductId}
                onChange={handleProductChange}
                className="w-full px-2 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white"
              >
                <option value="">یک کالا انتخاب کنید...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500">تعداد برچسب‌های چاپی (صفحه لیبل)</label>
              <input
                type="number"
                min="1"
                max="200"
                value={printQty}
                onChange={(e) => setPrintQty(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white font-mono text-left"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-500">عرض استیکر (پیکسل)</label>
                <input
                  type="range"
                  min="180"
                  max="350"
                  value={labelWidth}
                  onChange={(e) => setLabelWidth(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-500">ارتفاع استیکر (پیکسل)</label>
                <input
                  type="range"
                  min="100"
                  max="220"
                  value={labelHeight}
                  onChange={(e) => setLabelHeight(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t pt-3 border-slate-200 dark:border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showName}
                  onChange={(e) => setShowName(e.target.checked)}
                  className="rounded-sm text-indigo-600 focus:ring-0"
                />
                <span className="text-[11px] text-slate-600 dark:text-slate-400">نمایش نام تجاری کالا در استیکر</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPrice}
                  onChange={(e) => setShowPrice(e.target.checked)}
                  className="rounded-sm text-indigo-600 focus:ring-0"
                />
                <span className="text-[11px] text-slate-600 dark:text-slate-400">نمایش قیمت فروش در استیکر</span>
              </label>
            </div>
          </div>
        </div>

        {/* Live Sticker Preview Drawer Block */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-855 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col items-center gap-4">
            <span className="text-xs font-bold text-slate-500">پیش‌نمایش ابعاد واقعی استیکر لیبل</span>

            {/* Simulated printable sticker container */}
            <div
              className="bg-white dark:bg-slate-950 p-4 border border-dashed border-indigo-500/40 rounded-xl shadow-md flex flex-col items-center justify-between text-center select-none"
              style={{
                width: `${labelWidth}px`,
                height: `${labelHeight}px`,
              }}
            >
              {showName && (
                <span
                  className="font-bold text-slate-950 dark:text-slate-100 line-clamp-2 w-full leading-tight"
                  style={{ fontSize: `${fontSize}px` }}
                >
                  {productName}
                </span>
              )}

              <div className="flex items-end justify-center gap-[2.2px] h-[58px]">
                {simulatedBars}
              </div>

              <span className="text-[10px] font-mono tracking-widest text-slate-800 dark:text-slate-300 font-bold">
                {barcodeText.toUpperCase()}
              </span>

              {showPrice && (
                <span
                  className="font-mono font-bold text-slate-900 dark:text-slate-200"
                  style={{ fontSize: `${fontSize - 1}px` }}
                >
                  {new Intl.NumberFormat("fa-IR").format(productPrice)} تومان
                </span>
              )}
            </div>

            <button
              onClick={handlePrint}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-emerald-600/10"
            >
              <Icons.Printer className="w-4 h-4 ml-1" />
              تولید پیش‌نویس و صدور شاسی چاپ فیزیکی
            </button>
          </div>

          <div className="p-4 rounded-xl bg-indigo-500/5 text-indigo-500 text-xs flex gap-3 leading-relaxed border border-indigo-505/20">
            <Icons.HelpCircle className="w-5 h-5 shrink-0" />
            <div className="space-y-0.5">
              <span className="font-bold block">راهنمای چاپ بی عیب و نقص بارکد کالا:</span>
              <p className="text-[10px] text-slate-500">برای چاپ نهایی تمیز، دستور پرینت با ابعاد ۱۰۰٪ بدون بزرگنمایی حواشی مرورگر (Margins: None / Scale: Default) صادر گردد.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
