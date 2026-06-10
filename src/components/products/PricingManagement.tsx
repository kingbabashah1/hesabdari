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
  user_id?: string;
}

export default function PricingManagement() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Prices modification local form states
  const [purchasePrice, setPurchasePrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [consumerPrice, setConsumerPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // History states
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/products");
      if (res.ok) setProducts(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSelectProduct = async (p: Product) => {
    setSelectedProduct(p);
    setPurchasePrice(String(p.purchase_price || 0));
    setSalePrice(String(p.sale_price || 0));
    setWholesalePrice(String(p.wholesale_price || 0));
    setConsumerPrice(String(p.consumer_price || 0));

    // Fetch price changes log
    try {
      setLoadingHistory(true);
      const res = await fetch(`/api/price-history?productId=${p.id}`);
      if (res.ok) {
        setPriceHistory(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleUpdatePrices = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    setSubmitting(true);
    try {
      const payload = {
        ...selectedProduct,
        purchase_price: Number(purchasePrice) || 0,
        sale_price: Number(salePrice) || 0,
        wholesale_price: Number(wholesalePrice) || 0,
        consumer_price: Number(consumerPrice) || 0,
      };

      const res = await fetch(`/api/products/${selectedProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert("بروزرسانی دقیق قیمت‌ها با موفقیت اعمال گردید.");
        setSelectedProduct(null);
        fetchProducts();
      } else {
        alert("خطا در همگام‌سازی قیمت‌های جدید.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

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

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.barcode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-855 flex flex-col gap-6" id="pricing_module">
      <div className="border-b pb-4 border-slate-100 dark:border-slate-850">
        <h2 className="font-bold text-base text-slate-900 dark:text-white">کابین کنترل و سطح بندی قیمت گذاری کالاها</h2>
        <span className="text-xs text-slate-500">پایش زنجیره ارزش، همگام‌سازی قیمت‌های خرید با سطوح عمده و خرده‌فروشی دسکتاپ</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Products List panel */}
        <div className="xl:col-span-2 flex flex-col gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="جستجوی سریع کالا بر اساس نام، بارکد یا کد مرجع..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pr-10 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500"
            />
            <Icons.Search className="w-4 h-4 absolute bottom-3 right-3 text-slate-400" />
          </div>

          {loading ? (
            <div className="text-center text-slate-400 text-xs py-12 font-bold animate-pulse">در حال فراخوانی لیست قیمت‌گذاری...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 text-center text-slate-405 text-xs border border-dashed rounded-xl">هیچ محصولی یافت نشد.</div>
          ) : (
            <div className="border border-slate-200 dark:border-slate-850 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-855 text-slate-500 font-bold">
                      <th className="p-3">کد کالا</th>
                      <th className="p-3">عنوان تجاری کالا</th>
                      <th className="p-3 text-left">قیمت خرید</th>
                      <th className="p-3 text-left bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">قیمت فروش تک</th>
                      <th className="p-3 text-left">قیمت عمده</th>
                      <th className="p-3 text-left">قیمت مصرف کننده</th>
                      <th className="p-3 text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                    {filteredProducts.map((p) => (
                      <tr
                        key={p.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-slate-900/30 transition-colors cursor-pointer ${
                          selectedProduct?.id === p.id ? "bg-indigo-500/5 hover:bg-indigo-503/10" : ""
                        }`}
                        onClick={() => handleSelectProduct(p)}
                      >
                        <td className="p-3 font-mono font-bold text-slate-500">{p.code}</td>
                        <td className="p-3 font-bold text-slate-950 dark:text-white">{p.name}</td>
                        <td className="p-3 text-left font-mono text-slate-600 dark:text-slate-400">{formatNumber(p.purchase_price)}</td>
                        <td className="p-3 text-left font-mono font-bold bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">{formatNumber(p.sale_price)}</td>
                        <td className="p-3 text-left font-mono text-slate-600 dark:text-slate-400">{formatNumber(p.wholesale_price)}</td>
                        <td className="p-3 text-left font-mono text-slate-600 dark:text-slate-400">{formatNumber(p.consumer_price)}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-1 text-[10px] bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white rounded-lg transition-colors font-bold select-none cursor-pointer">
                            تغییر قیمت‌ها
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Pricing Editor Side Block */}
        <div className="flex flex-col gap-6">
          {selectedProduct ? (
            <div className="flex flex-col gap-6">
              {/* Form updating values */}
              <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-855 space-y-4">
                <div className="border-b pb-2 border-slate-200 dark:border-slate-800">
                  <h3 className="font-bold text-xs text-indigo-500 flex items-center gap-1.5">
                    <Icons.TrendingUp className="w-4 h-4 animate-bounce" />
                    ویرایش سطوح قیمتی کالا
                  </h3>
                  <span className="text-[10px] text-slate-500 line-clamp-1">{selectedProduct.name}</span>
                </div>

                <form onSubmit={handleUpdatePrices} className="space-y-4 text-xs font-bold">
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 mb-0.5">قیمت خرید جدید (تومان)</label>
                    <input
                      type="number"
                      required
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-250 dark:border-slate-800 bg-white font-mono text-left"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 mb-0.5">قیمت فروش تک جدید (تومان)</label>
                    <input
                      type="number"
                      required
                      value={salePrice}
                      onChange={(e) => setSalePrice(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-250 dark:border-slate-800 bg-white font-mono text-left font-bold text-emerald-600"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 mb-0.5">قیمت فروش عمده جدید (تومان)</label>
                    <input
                      type="number"
                      value={wholesalePrice}
                      onChange={(e) => setWholesalePrice(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-250 dark:border-slate-800 bg-white font-mono text-left text-blue-600"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 mb-0.5">قیمت مصرف‌کننده جدید (تومان)</label>
                    <input
                      type="number"
                      value={consumerPrice}
                      onChange={(e) => setConsumerPrice(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-250 dark:border-slate-800 bg-white font-mono text-left text-purple-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl font-bold text-xs cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Icons.Check className="w-4 h-4" />
                    {submitting ? "در حال ذخیره..." : "ثبت قیمتهای جدید"}
                  </button>
                </form>
              </div>

              {/* Price Change Chart/Timeline logs */}
              <div className="p-5 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-855 space-y-4 flex-1">
                <h4 className="font-bold text-xs text-slate-500 border-b pb-2 border-slate-200 dark:border-slate-800">
                  سوابق و هیستوری زمانی تغییرات قیمت
                </h4>

                {loadingHistory ? (
                  <div className="text-center text-slate-400 py-6 text-xs font-bold">در حال دریافت هیستوری قیمت...</div>
                ) : priceHistory.length === 0 ? (
                  <div className="text-center text-slate-400 text-[11px] py-6 leading-relaxed">
                    هیچ سابقه قیمتی برای این کالا کات زنی نشده. قیمت اولیه سیستم حفظ شده است.
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                    {priceHistory.map((h) => {
                      const isUp = h.new_price > h.old_price;
                      return (
                        <div key={h.id} className="p-3 bg-white dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-850 flex flex-col gap-1.5 text-[11px]">
                          <div className="flex justify-between items-center text-slate-400">
                            <span>{getPriceTypeFarsi(h.price_type)}</span>
                            <span className="font-mono text-[9px]">
                              {h.change_date ? new Date(h.change_date).toLocaleDateString("fa-IR") : "-"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 font-mono font-bold">
                              <span className="text-slate-400 line-through">{formatNumber(h.old_price)}</span>
                              <Icons.ArrowLeft className="w-3 h-3 text-slate-400" />
                              <span className="text-slate-900 dark:text-white">{formatNumber(h.new_price)}</span>
                            </div>

                            <span className={`flex items-center gap-0.5 text-[10px] font-bold ${isUp ? "text-rose-500" : "text-emerald-500"}`}>
                              {isUp ? <Icons.TrendingUp className="w-3 h-3" /> : <Icons.TrendingDown className="w-3 h-3" />}
                              {formatNumber(Math.abs(h.new_price - h.old_price))}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 border border-dashed text-center text-slate-405 rounded-2xl flex flex-col items-center justify-center gap-3">
              <Icons.ShieldAlert className="w-10 h-10 text-slate-400" />
              <p className="text-xs leading-relaxed max-w-[200px]">برای بررسی نوسانات، پایش سوابق و تنظیم قیمت، یک محصول را از جدول سمت راست برگزینید.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
