import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";

export interface Category {
  id: string;
  name: string;
}

export interface Brand {
  id: string;
  name: string;
}

export interface Unit {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  code: string;
  barcode: string;
  name: string;
  short_name: string;
  category_id: string;
  brand_id: string;
  unit_id: string;
  purchase_price: number;
  sale_price: number;
  wholesale_price: number;
  consumer_price: number;
  minimum_stock: number;
  maximum_stock: number;
  current_stock: number;
  vat_percent: number;
  description: string;
  product_image: string;
  product_type: 'Physical Product' | 'Service' | 'Digital Product' | 'Raw Material';
  category_name?: string;
  brand_name?: string;
  unit_name?: string;
  created_at?: string;
}

interface ProductListProps {
  onEdit: (product: Product) => void;
  onNavigateToAdd: () => void;
}

export default function ProductList({ onEdit, onNavigateToAdd }: ProductListProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [loading, setLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const loadData = async () => {
    try {
      setLoading(true);
      const [pRes, cRes, bRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories"),
        fetch("/api/brands")
      ]);
      if (pRes.ok) setProducts(await pRes.json());
      if (cRes.ok) setCategories(await cRes.json());
      if (bRes.ok) setBrands(await bRes.json());
    } catch (e) {
      console.error("Error loading products list:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`آیا از حذف کالا "${name}" اطمینان دارید؟`)) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id));
      } else {
        alert("خطا در حذف کالا");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getProductTypeBadgeColor = (type: string) => {
    switch (type) {
      case "Physical Product": return "bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/20";
      case "Service": return "bg-purple-500/10 text-purple-500 ring-1 ring-purple-500/20";
      case "Digital Product": return "bg-indigo-500/10 text-indigo-500 ring-1 ring-indigo-500/20";
      case "Raw Material": return "bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/20";
      default: return "bg-slate-500/10 text-slate-500";
    }
  };

  const getProductTypeFarsi = (type: string) => {
    switch (type) {
      case "Physical Product": return "کالای فیزیکی";
      case "Service": return "خدمات";
      case "Digital Product": return "محصول دیجیتال";
      case "Raw Material": return "مواد اولیه";
      default: return type;
    }
  };

  // Filter application
  const filteredProducts = products.filter(p => {
    const matchesSearch = 
      (p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || "") ||
      (p.code?.toLowerCase().includes(searchQuery.toLowerCase()) || "") ||
      (p.barcode?.toLowerCase().includes(searchQuery.toLowerCase()) || "") ||
      (p.short_name?.toLowerCase().includes(searchQuery.toLowerCase()) || "");

    const matchesCategory = selectedCategory ? p.category_id === selectedCategory : true;
    const matchesBrand = selectedBrand ? p.brand_id === selectedBrand : true;

    return matchesSearch && matchesCategory && matchesBrand;
  });

  // Pagination calculation
  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedBrand]);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("fa-IR").format(num);
  };

  return (
    <div className="flex flex-col gap-6" id="product_list_module">
      <div className="flex justify-between items-center bg-slate-50/60 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Icons.Package className="w-5 h-5 text-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">فهرست جامع محصولات، خدمات و مواد اولیه ثبت شده</span>
        </div>
        <button
          onClick={onNavigateToAdd}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer transition-all duration-200 shadow-sm shadow-emerald-500/20"
        >
          <Icons.Plus className="w-4 h-4" />
          تعریف کالا و خدمات جدید
        </button>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 block mb-1">تعداد ردیف کالاها</span>
            <span className="text-lg font-black font-mono text-slate-900 dark:text-white">
              {products.length.toLocaleString("fa-IR")}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-slate-400">
            <Icons.Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-emerald-400 block mb-1">کل موجودی فیزیکی انبار</span>
            <span className="text-lg font-black font-mono text-emerald-500">
              {products.reduce((sum, p) => sum + (p.product_type === 'Physical Product' ? p.current_stock : 0), 0).toLocaleString("fa-IR")}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500">
            <Icons.Warehouse className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-orange-400 block mb-1">کالاهای رو به اتمام (کسری)</span>
            <span className="text-lg font-black font-mono text-orange-500">
              {products.filter(p => p.product_type === 'Physical Product' && p.current_stock <= p.minimum_stock).length.toLocaleString("fa-IR")}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-orange-500/10 text-orange-500">
            <Icons.AlertTriangle className="w-5 h-5 animate-pulse" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-indigo-400 block mb-1">ارزش کل ریالی انبار (خرید)</span>
            <span className="text-sm font-bold text-indigo-500 block truncate">
              {formatNumber(products.reduce((sum, p) => sum + (p.purchase_price * p.current_stock), 0))} ریال
            </span>
          </div>
          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-500">
            <Icons.TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-850 rounded-2xl">
        <div className="relative">
          <label className="text-[11px] text-slate-500 dark:text-slate-400 font-bold block mb-1.5">جستجوی هوشمند و سریع</label>
          <input
            type="text"
            placeholder="نام، بارکد، کد کالا یا نام کوتاه..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 pr-10 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 focus:ring-1 focus:ring-emerald-500 outline-hidden tracking-wide text-slate-900 dark:text-white"
          />
          <Icons.Search className="w-4 h-4 absolute bottom-3 right-3 text-slate-400" />
        </div>

        <div>
          <label className="text-[11px] text-slate-500 dark:text-slate-400 font-bold block mb-1.5">دسته بندی کالاها</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-350 focus:ring-1 focus:ring-emerald-500"
          >
            <option value="">همه دسته‌بندی‌ها</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] text-slate-500 dark:text-slate-400 font-bold block mb-1.5">برند تولیدی</label>
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-350 focus:ring-1 focus:ring-emerald-500"
          >
            <option value="">همه برندها</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2 items-center justify-center py-20 text-slate-400 text-xs font-bold">
          <Icons.Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
          <span>در حال بارگذاری فهرست کالاها و خدمات...</span>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col gap-4 items-center justify-center p-12 bg-slate-50/50 dark:bg-slate-900/10 border border-dashed rounded-2xl text-center">
          <Icons.CloudLightning className="w-12 h-12 text-slate-400" />
          <div className="space-y-1">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">هیچ کالایی یافت نشد</h4>
            <p className="text-xs text-slate-500">یا پایگاه داده خالی است یا فیلترهای بالا نتیجه‌ای به همراه نداشتند.</p>
          </div>
          <button
            onClick={onNavigateToAdd}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold w-fit cursor-pointer"
          >
            تعریف اولین محصول
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="border border-slate-150 dark:border-slate-850 rounded-2xl overflow-hidden bg-white dark:bg-slate-950">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-850 text-slate-500 font-bold">
                    <th className="p-3">تصویر</th>
                    <th className="p-3">کد کالا</th>
                    <th className="p-3">بارکد استاندارد</th>
                    <th className="p-3">عنوان تجاری</th>
                    <th className="p-3">نوع کالا</th>
                    <th className="p-3">دسته‌بندی و برند</th>
                    <th className="p-3 text-left">قیمت خرید (تومان)</th>
                    <th className="p-3 text-left">قیمت فروش (تومان)</th>
                    <th className="p-3 text-center">موجودی کالا</th>
                    <th className="p-3 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850 font-medium">
                  {paginatedProducts.map((p) => {
                    const isLowStock = Number(p.current_stock) <= Number(p.minimum_stock);
                    const isOutOfStock = Number(p.current_stock) <= 0;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-all duration-150">
                        <td className="p-3">
                          {p.product_image ? (
                            <img
                              src={p.product_image}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 object-cover rounded-lg border dark:border-slate-800 bg-slate-50"
                            />
                          ) : (
                            <div className="w-11 h-11 bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 rounded-xl flex items-center justify-center border dark:border-slate-850">
                              <Icons.Package className="w-5 h-5" />
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-mono font-bold text-indigo-500">{p.code}</td>
                        <td className="p-3 font-mono text-slate-500">{p.barcode || "-"}</td>
                        <td className="p-3">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-950 dark:text-white text-xs">{p.name}</span>
                            {p.short_name && (
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">{p.short_name}</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getProductTypeBadgeColor(p.product_type)}`}>
                            {getProductTypeFarsi(p.product_type)}
                          </span>
                        </td>
                        <td className="p-3 space-y-0.5">
                          <div className="text-slate-900 dark:text-slate-200">{p.category_name || "بدون دسته بندی"}</div>
                          <div className="text-[10px] text-slate-400">{p.brand_name || "بدون برند"}</div>
                        </td>
                        <td className="p-3 text-left font-mono font-bold text-slate-600 dark:text-slate-400">
                          {p.purchase_price > 0 ? formatNumber(p.purchase_price) : "عدم تعیین"}
                        </td>
                        <td className="p-3 text-left font-mono font-bold text-slate-900 dark:text-white">
                          {p.sale_price > 0 ? formatNumber(p.sale_price) : "عدم تعیین"}
                        </td>
                        <td className="p-3 text-center">
                          {p.product_type === "Service" ? (
                            <span className="text-[10px] text-slate-400">- نامحدود (خدمات) -</span>
                          ) : (
                            <div className="flex flex-col items-center">
                              <span
                                className={`px-2.5 py-1 rounded-lg font-bold font-mono text-[11px] ${
                                  isOutOfStock
                                    ? "bg-rose-500/10 text-rose-500 border border-rose-500/10"
                                    : isLowStock
                                    ? "bg-orange-500/10 text-orange-500 border border-orange-500/10"
                                    : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/10"
                                }`}
                              >
                                {p.current_stock} {p.unit_name || "عدد"}
                              </span>
                              {isLowStock && !isOutOfStock && (
                                <span className="text-[9px] text-orange-500 font-bold mt-1 animate-pulse">هشدار کسری انبار</span>
                              )}
                              {isOutOfStock && (
                                <span className="text-[9px] text-rose-500 font-bold mt-1 animate-pulse">اتمام موجودی انبار</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => onEdit(p)}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-350 rounded-lg cursor-pointer hover:text-emerald-500 transition-colors"
                              title="ویرایش اطلاعات کالا"
                            >
                              <Icons.Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(p.id, p.name)}
                              className="p-1.5 hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 rounded-lg cursor-pointer transition-colors"
                              title="حذف دائمی کالا"
                            >
                              <Icons.Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Simple Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-100 dark:border-slate-850">
              <span className="text-xs text-slate-500">
                نمایش {(currentPage - 1) * itemsPerPage + 1} تا {Math.min(currentPage * itemsPerPage, totalItems)} از {totalItems} کالا
              </span>
              <div className="flex items-center gap-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="p-2 border rounded-xl disabled:opacity-50 hover:bg-white dark:hover:bg-slate-900 cursor-pointer text-slate-600 dark:text-slate-400"
                >
                  <Icons.ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold px-4 text-slate-800 dark:text-slate-200">
                  صفحه {currentPage} از {totalPages}
                </span>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="p-2 border rounded-xl disabled:opacity-50 hover:bg-white dark:hover:bg-slate-900 cursor-pointer text-slate-600 dark:text-slate-400"
                >
                  <Icons.ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
