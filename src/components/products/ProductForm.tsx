import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import { Product, Category, Brand, Unit } from "./ProductList";

interface ProductFormProps {
  editProduct?: Product | null;
  onSaved: () => void;
  onCancel: () => void;
}

export default function ProductForm({ editProduct, onSaved, onCancel }: ProductFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);

  // Form states
  const [code, setCode] = useState("");
  const [barcode, setBarcode] = useState("");
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [consumerPrice, setConsumerPrice] = useState("");
  const [minimumStock, setMinimumStock] = useState("");
  const [maximumStock, setMaximumStock] = useState("");
  const [currentStock, setCurrentStock] = useState("");
  const [vatPercent, setVatPercent] = useState("");
  const [description, setDescription] = useState("");
  const [productImage, setProductImage] = useState("");
  const [productType, setProductType] = useState<'Physical Product' | 'Service' | 'Digital Product' | 'Raw Material'>('Physical Product');

  const [saving, setSaving] = useState(false);
  const [duplicateBarcodeWarning, setDuplicateBarcodeWarning] = useState(false);

  useEffect(() => {
    // Load dropdown options
    const fetchMetadata = async () => {
      try {
        const [cRes, bRes, uRes] = await Promise.all([
          fetch("/api/categories"),
          fetch("/api/brands"),
          fetch("/api/units")
        ]);
        if (cRes.ok) setCategories(await cRes.ok ? cRes.json() : []);
        if (bRes.ok) setBrands(await bRes.ok ? bRes.json() : []);
        if (uRes.ok) setUnits(await uRes.ok ? uRes.json() : []);
      } catch (e) {
        console.error("Error loading form metadata:", e);
      }
    };
    fetchMetadata();
  }, []);

  useEffect(() => {
    const initializeForm = async () => {
      if (editProduct) {
        // Edit mode
        setCode(editProduct.code || "");
        setBarcode(editProduct.barcode || "");
        setName(editProduct.name || "");
        setShortName(editProduct.short_name || "");
        setCategoryId(editProduct.category_id || "");
        setBrandId(editProduct.brand_id || "");
        setUnitId(editProduct.unit_id || "");
        setPurchasePrice(editProduct.purchase_price ? String(editProduct.purchase_price) : "");
        setSalePrice(editProduct.sale_price ? String(editProduct.sale_price) : "");
        setWholesalePrice(editProduct.wholesale_price ? String(editProduct.wholesale_price) : "");
        setConsumerPrice(editProduct.consumer_price ? String(editProduct.consumer_price) : "");
        setMinimumStock(editProduct.minimum_stock ? String(editProduct.minimum_stock) : "");
        setMaximumStock(editProduct.maximum_stock ? String(editProduct.maximum_stock) : "");
        setCurrentStock(editProduct.current_stock ? String(editProduct.current_stock) : "");
        setVatPercent(editProduct.vat_percent ? String(editProduct.vat_percent) : "");
        setDescription(editProduct.description || "");
        setProductImage(editProduct.product_image || "");
        setProductType(editProduct.product_type || "Physical Product");
      } else {
        // Add mode - Auto-generate details
        try {
          const res = await fetch("/api/products/code/generate");
          if (res.ok) {
            const data = await res.json();
            setCode(data.code || "");
          }
        } catch (e) {
          console.error(e);
        }
        setCode("");
        // Generate random internal barcode
        setBarcode(Math.floor(100000000000 + Math.random() * 900000000000).toString());
        setName("");
        setShortName("");
        setCategoryId("");
        setBrandId("");
        setUnitId("");
        setPurchasePrice("");
        setSalePrice("");
        setWholesalePrice("");
        setConsumerPrice("");
        setMinimumStock("5");
        setMaximumStock("5000");
        setCurrentStock("0");
        setVatPercent("0");
        setDescription("");
        setProductImage("");
        setProductType("Physical Product");
      }
    };
    initializeForm();
  }, [editProduct]);

  // Check barcode duplication
  useEffect(() => {
    if (!barcode) {
      setDuplicateBarcodeWarning(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const url = `/api/products/barcode/check-duplicate?barcode=${barcode}${editProduct ? `&excludeId=${editProduct.id}` : ""}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setDuplicateBarcodeWarning(data.duplicate);
        }
      } catch (e) {
        console.error(e);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [barcode, editProduct]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert("لطفاً نام محصول را وارد کنید.");
    if (duplicateBarcodeWarning) return alert("امکان ثبت بارکد تکراری وجود ندارد. لطفاً بارکد را اصلاح کنید.");

    setSaving(true);
    const payload = {
      code,
      barcode,
      name,
      short_name: shortName,
      category_id: categoryId || null,
      brand_id: brandId || null,
      unit_id: unitId || null,
      purchase_price: Number(purchasePrice) || 0,
      sale_price: Number(salePrice) || 0,
      wholesale_price: Number(wholesalePrice) || 0,
      consumer_price: Number(consumerPrice) || 0,
      minimum_stock: Number(minimumStock) || 0,
      maximum_stock: Number(maximumStock) || 0,
      current_stock: Number(currentStock) || 0,
      vat_percent: Number(vatPercent) || 0,
      description,
      product_image: productImage,
      product_type: productType
    };

    try {
      const url = editProduct ? `/api/products/${editProduct.id}` : "/api/products";
      const method = editProduct ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        onSaved();
      } else {
        const err = await res.json();
        alert(`خطا در ثبت اطلاعات: ${err.error || "شناسایی نشده"}`);
      }
    } catch (e) {
      console.error(e);
      alert("خطای دسترسی به شبکه.");
    } finally {
      setSaving(false);
    }
  };

  const handleBarcodeRegen = () => {
    setBarcode(Math.floor(100000000000 + Math.random() * 900000000000).toString());
  };

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-6" id="product_form_module">
      <div className="flex items-center justify-between border-b pb-4 border-slate-100 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg">
            {editProduct ? <Icons.Edit2 className="w-5 h-5" /> : <Icons.Plus className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white">
              {editProduct ? `ویرایش اطلاعات کالا: ${editProduct.name}` : "ثبت و تعریف کالا و خدمات جدید"}
            </h2>
            <span className="text-xs text-slate-500">پیکربندی دقیق تمامی ابعاد کالا، انبارداری و قیمت‌گذاری چند سطحی</span>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-350 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer flex items-center gap-1.5"
        >
          <Icons.X className="w-4 h-4" />
          انصراف و بازگشت
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: product metadata & identities */}
        <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-850 space-y-4">
          <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2.5 border-slate-200/55 dark:border-slate-800">
            <Icons.Tags className="w-4 h-4" />
            مشخصات کلی و ساختاری کالا
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">کد محصول (سیستم)</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="تولید خودکار"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left tracking-wider"
              />
            </div>

            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[11px] text-slate-500 font-bold">شناسه بارکد کالا</label>
              <div className="relative">
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className={`w-full px-3 py-2 pr-10 text-xs rounded-xl border bg-white dark:bg-slate-950 font-mono text-left tracking-wider outline-hidden focus:ring-1 focus:ring-emerald-500 ${
                    duplicateBarcodeWarning ? "border-rose-500 ring-rose-500/20" : "border-slate-250 dark:border-slate-800"
                  }`}
                />
                <button
                  type="button"
                  onClick={handleBarcodeRegen}
                  className="absolute left-2.5 top-2.5 text-slate-400 hover:text-indigo-500"
                  title="ایجاد بارکد تصادفی سیستم"
                >
                  <Icons.RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              {duplicateBarcodeWarning && (
                <span className="text-[10px] text-rose-500 font-bold">⚠️ این بارکد تکراری است و قبلاً برای کالای دیگری ثبت شده.</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">نوع کالا / ماهیت کالا</label>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="Physical Product">کالای فیزیکی</option>
                <option value="Service">خدمات تخصصی</option>
                <option value="Digital Product">محصول دیجیتالی</option>
                <option value="Raw Material">مواد اولیه</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[11px] text-slate-500 font-bold">نام تجاری کالا (فوق العاده دقیق)</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: لنت ترمز جلو فلزی جفت ایساکو مناسب سمند"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 outline-hidden focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[11px] text-slate-500 font-bold">نام کوتاه یا مخفف کالا (جهت فاکتور POS)</label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="مثال: لنت جلو سمند ایساکو"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 outline-hidden focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Section 2: classifications & categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-850 space-y-4">
            <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2.5 border-slate-200/55 dark:border-slate-800">
              <Icons.FolderTree className="w-4 h-4" />
              طبقه‌بندی و دسته‌بندی کالا
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5 sm:col-span-1">
                <label className="text-[11px] text-slate-500 font-bold">دسته‌بندی اصلی</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-2 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950"
                >
                  <option value="">انتخاب کنید...</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-1">
                <label className="text-[11px] text-slate-500 font-bold">برند کالا</label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="w-full px-2 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950"
                >
                  <option value="">انتخاب برند...</option>
                  {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-1">
                <label className="text-[11px] text-slate-500 font-bold">واحد سنجش</label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full px-2 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950"
                >
                  <option value="">انتخاب واحد...</option>
                  {units.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-850 space-y-4">
            <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2.5 border-slate-200/55 dark:border-slate-800">
              <Icons.Warehouse className="w-4 h-4" />
              مدیریت حد موجودی (انبارداری)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-500 font-bold">موجودی فیزیکی فعلی</label>
                <input
                  type="text"
                  value={currentStock}
                  onChange={(e) => setCurrentStock(e.target.value)}
                  disabled={productType === "Service"}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-500 font-bold">حداقل آستانه سفارش</label>
                <input
                  type="text"
                  value={minimumStock}
                  onChange={(e) => setMinimumStock(e.target.value)}
                  disabled={productType === "Service"}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-500 font-bold">سقف حد انبار</label>
                <input
                  type="text"
                  value={maximumStock}
                  onChange={(e) => setMaximumStock(e.target.value)}
                  disabled={productType === "Service"}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Prices management */}
        <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-850 space-y-4">
          <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2.5 border-slate-200/55 dark:border-slate-800">
            <Icons.Coins className="w-4 h-4" />
            سطوح قیمت‌گذاری محصولات و مالیات ارزش افزوده
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">آخرین قیمت خرید (تومان)</label>
              <input
                type="text"
                required
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">قیمت تک فروشی (تومان)</label>
              <input
                type="text"
                required
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left font-bold text-emerald-600"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">قیمت عمده فروشی (تومان)</label>
              <input
                type="text"
                value={wholesalePrice}
                onChange={(e) => setWholesalePrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left text-blue-600"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">قیمت مصرف‌کننده (تومان)</label>
              <input
                type="text"
                value={consumerPrice}
                onChange={(e) => setConsumerPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left text-purple-600"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-slate-500 font-bold">درصد مالیات VAT (٪)</label>
              <input
                type="text"
                value={vatPercent}
                onChange={(e) => setVatPercent(e.target.value)}
                placeholder="٪۰"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-left"
              />
            </div>
          </div>
        </div>

        {/* Section 4: descriptions and image info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-850 space-y-4 md:col-span-2">
            <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2.5 border-slate-200/55 dark:border-slate-800">
              <Icons.FileText className="w-4 h-4" />
              توضیحات و مشخصات فنی کالا
            </h3>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="نکات تعمیراتی، مکان قفسه در انبار فروش، یا محدودیت‌های تحویل خدمات را یادداشت نمایید..."
              className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 outline-hidden focus:ring-1 focus:ring-emerald-500 leading-relaxed"
            />
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-850 space-y-4">
            <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5 border-b pb-2.5 border-slate-200/55 dark:border-slate-800">
              <Icons.Image className="w-4 h-4" />
              تصویر فیزیکی کالا
            </h3>
            <div className="flex flex-col gap-2">
              <input
                type="text"
                value={productImage}
                onChange={(e) => setProductImage(e.target.value)}
                placeholder="آدرس اینترنتی تصویر کالا (URL)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono"
              />
              <span className="text-[10px] text-slate-400">یک لینک معتبر تصویر جایگذاری کنید تا به عنوان لوگوی تصویر نمایش داده شود.</span>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="border-t pt-4 border-slate-100 dark:border-slate-850 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-250 text-slate-700 dark:bg-slate-900 dark:hover:bg-slate-850 dark:text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
          >
            لغو تغییرات
          </button>
          <button
            type="submit"
            disabled={saving || duplicateBarcodeWarning}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/10 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Icons.Loader2 className="w-4 h-4 animate-spin" />
                در حال ذخیره...
              </>
            ) : (
              <>
                <Icons.Save className="w-4 h-4" />
                تایید نهایی و ثبت سخت افزاری
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
