import { MenuItem } from "./types";

export const MENU_ITEMS: MenuItem[] = [
  {
    id: "dashboard",
    title: "داشبورد مدیریت",
    icon: "LayoutDashboard",
    submodules: [
      { id: "dashboard-summary", title: "خلاصه وضعیت مالی" },
      { id: "dashboard-pnl", title: "نمودار سود و زیان" },
      { id: "dashboard-today-sales", title: "فروش امروز", badge: "فعال", badgeColor: "bg-emerald-500/20 text-emerald-400" },
      { id: "dashboard-alerts", title: "موجودی هشدارها", badge: "۵", badgeColor: "bg-amber-500/20 text-amber-500" }
    ]
  },
  {
    id: "people",
    title: "اشخاص و طرف حساب",
    icon: "Users",
    submodules: [
      { id: "people-list", title: "لیست اشخاص" },
      { id: "people-add", title: "افزودن حساب جدید" },
      { id: "people-customers", title: "مشتریان حقیقی و حقوقی" },
      { id: "people-suppliers", title: "تامین‌کنندگان کالا" },
      { id: "people-employees", title: "کارمندان و حقوق‌بگیران" },
      { id: "people-shareholders", title: "سهام‌داران شرکت" },
      { id: "people-report", title: "گزارش گردش حساب اشخاص" }
    ]
  },
  {
    id: "products",
    title: "کالاها و خدمات",
    icon: "Package",
    submodules: [
      { id: "products-list", title: "لیست کالاها" },
      { id: "products-add", title: "افزودن کالا" },
      { id: "products-categories", title: "دسته بندی کالاها" },
      { id: "products-brands", title: "برندها" },
      { id: "products-units", title: "واحدهای اندازه گیری" },
      { id: "products-barcode", title: "بارکد و چاپ بارکد" },
      { id: "products-pricing", title: "قیمت گذاری" },
      { id: "products-reports", title: "گزارش کالاها" }
    ]
  },
  {
    id: "warehouse",
    title: "انبارداری و حواله‌ها",
    icon: "Database",
    submodules: [
      { id: "warehouse-multi", title: "انبارها" },
      { id: "warehouse-stock", title: "موجودی کالاها" },
      { id: "warehouse-incoming", title: "ورود کالا" },
      { id: "warehouse-outgoing", title: "خروج کالا" },
      { id: "warehouse-transfer", title: "انتقال بین انبارها" },
      { id: "warehouse-adjustment", title: "تعدیل موجودی" },
      { id: "warehouse-kardex", title: "کاردکس کالا" },
      { id: "warehouse-turnover", title: "گردش انبار" },
      { id: "warehouse-counting", title: "انبارگردانی" },
      { id: "warehouse-reports", title: "گزارشات انبار" }
    ]
  },
  {
    id: "sales",
    title: "سیستم فروش و فاکتور",
    icon: "FileText",
    submodules: [
      { id: "sales-invoice", title: "فاکتور فروش" },
      { id: "sales-pre-invoice", title: "پیش فاکتور" },
      { id: "sales-return", title: "برگشت از فروش" },
      { id: "sales-pos", title: "صندوق فروشگاهی POS", badge: "سریع", badgeColor: "bg-emerald-500/20 text-emerald-400 font-bold" },
      { id: "sales-customer-orders", title: "سفارشات مشتریان" },
      { id: "sales-discounts", title: "مدیریت تخفیف ها" },
      { id: "sales-reports", title: "گزارش فروش" }
    ]
  },
  {
    id: "purchase",
    title: "خرید و تامین کالا",
    icon: "ShoppingCart",
    submodules: [
      { id: "purchase-new", title: "ثبت فاکتور خرید جدید" },
      { id: "purchase-list", title: "لیست خریدهای انجام‌شده" },
      { id: "purchase-suppliers", title: "مدیریت خرید از تامین‌کننده" },
      { id: "purchase-returns", title: "برگشت از خرید و اصلاحی" }
    ]
  },
  {
    id: "accounting",
    title: "حسابداری مالی و اسناد",
    icon: "Calculator",
    submodules: [
      { id: "accounting-vouchers", title: "سند حسابداری (دوبل)" },
      { id: "accounting-ledger", title: "دفتر روزنامه و دفتر کل" },
      { id: "accounting-balance-sheet", title: "ترازنامه مالی" },
      { id: "accounting-pnl", title: "سود و زیان شرکت" },
      { id: "accounting-expenses", title: "مدیریت هزینه‌ها و درآمدها" }
    ]
  },
  {
    id: "reports",
    title: "سیستم گزارشات هوشمند",
    icon: "BarChart3",
    submodules: [
      { id: "reports-sales", title: "گزارش جامع فروش" },
      { id: "reports-purchase", title: "گزارش هزینه‌کرد و خرید" },
      { id: "reports-pnl", title: "صورت سود و زیان دوره‌ای" },
      { id: "reports-stock", title: "گزارش تفکیکی موجودی کالا" },
      { id: "reports-debtors", title: "لیست بدهکاران و بستانکاران" },
      { id: "reports-flow", title: "گزارش ریز گردش حساب‌ها" }
    ]
  },
  {
    id: "cash",
    title: "خزانه، صندوق و پرداخت",
    icon: "Briefcase",
    submodules: [
      { id: "cash-receipts", title: "دریافت نقد و چک (ورودی)" },
      { id: "cash-payments", title: "پرداخت و حواله بانکی (خروجی)" },
      { id: "cash-balances", title: "مانده بانک‌ها و صندوق‌ها" },
      { id: "cash-liquidity", title: "تحلیل جریان نقدینگی" }
    ]
  },
  {
    id: "users",
    title: "کاربران و امنیت",
    icon: "ShieldAlert",
    submodules: [
      { id: "users-manage", title: "مدیریت کاربران سیستم" },
      { id: "users-roles", title: "نقش‌ها و سطح دسترسی" },
      { id: "users-permissions", title: "دسترس‌یابی ماژول‌ها" },
      { id: "users-logs", title: "لاگ و ردپای امنیتی سیستم", badge: "مهم", badgeColor: "bg-red-500/20 text-red-400 animate-pulse" }
    ]
  },
  {
    id: "settings",
    title: "تنظیمات سیستم",
    icon: "Settings",
    submodules: [
      { id: "settings-db", title: "مدیریت پایگاه داده", badge: "هسته SQL", badgeColor: "bg-indigo-500/20 text-indigo-400" },
      { id: "settings-license", title: "مدیریت لایسنس و فعال‌سازی", badge: "فعال", badgeColor: "bg-emerald-500/20 text-emerald-400" },
      { id: "settings-company", title: "پروفایل و اطلاعات شرکت" },
      { id: "settings-tax", title: "تنظیمات مالیات بر ارزش افزوده" },
      { id: "settings-invoice", title: "ویرایش فالب پیش‌فرض فاکتور" },
      { id: "settings-barcode", title: "پیکربندی اندازه و ظاهر بارکد" },
      { id: "settings-print", title: "اتصال به چاپگر فاکتور و لیبل" },
      { id: "settings-theme", title: "تنظیمات زبان و قالب بصری" }
    ]
  }
];
