import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ERPHeader from "./components/ERPHeader";
import Views from "./components/Views";
import { MenuItem, SubMenuItem, PersonMock, ProductMock, InvoiceMock, WarehouseMock } from "./types";
import { MENU_ITEMS } from "./menuData";
import ActivationWizard from "./components/ActivationWizard";

export default function App() {
  const [currentViewId, onViewChange] = useState<string>(() => {
    if (typeof window !== "undefined" && window.location.pathname === "/system/developer-audit") {
      return "system-developer-audit";
    }
    return "dashboard-summary";
  });
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(true);

  // License checking states
  const [isActivated, setIsActivated] = useState<boolean>(false);
  const [licenseLoading, setLicenseLoading] = useState<boolean>(true);
  const [licenseInfo, setLicenseInfo] = useState<any>(null);
  const [deviceId, setDeviceId] = useState<string>("");

  const [persons, setPersons] = useState<PersonMock[]>([]);
  const [products, setProducts] = useState<ProductMock[]>([]);

  const [warehouses, setWarehouses] = useState<WarehouseMock[]>([
    {
      id: "W-1",
      name: "انبار مرکزی کالا البرز",
      location: "کرج - بلوار هفت تیر - خ صدرا",
      productsCount: 1400,
    },
    {
      id: "W-2",
      name: "انبار پشتیبانی شرق تهران",
      location: "تهران - تهرانپارس - خیابان جشنواره",
      productsCount: 280,
    },
  ]);

  const [invoices, setInvoices] = useState<InvoiceMock[]>([]);

  // License and System Activation check
  const verifySystemLicense = async () => {
    try {
      const res = await fetch("/api/license/status");
      if (res.ok) {
        const data = await res.json();
        setIsActivated(data.isActivated);
        setLicenseInfo(data.license);
        setDeviceId(data.deviceId);
      }
    } catch (e) {
      console.error("Critical: Could not carry out system licensing evaluation.", e);
    } finally {
      setLicenseLoading(false);
    }
  };

  useEffect(() => {
    verifySystemLicense();
  }, [currentViewId]);

  // Initial Theme Binding
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Load live, offline SQLite database states from Express API
  useEffect(() => {
    const loadData = async () => {
      try {
        const perRes = await fetch("/api/persons");
        const prodRes = await fetch("/api/products");
        const invRes = await fetch("/api/sales-invoices");

        if (perRes.ok) {
          const list = await perRes.json();
          if (list && list.length > 0) {
            setPersons(list.map((p: any) => ({
              id: p.id,
              name: p.company_name ? p.company_name : `${p.first_name || ""} ${p.last_name || ""}`.trim() || p.code,
              role: p.role,
              phone: p.phone || p.mobile || "N/A",
              balance: p.opening_balance || 0,
            })));
          } else {
            // Seed defaults into database if empty so user has high-fidelity experience immediately
            const defaults = [
              { first_name: "شرکت قطعات خودرو سایپا (تهران)", role: "تامین‌کننده", phone: "۰۲۱-۴۴۸۹-۰۰۰۰", opening_balance: 12500000 },
              { first_name: "اتوسرویس کیان غرب", role: "مشتری", phone: "۰۹۱۲-۳۴۵-۶۷۸۹", opening_balance: -3400000 },
              { first_name: "آرش علیزاده", role: "کارمند", phone: "۰۹۱۸-۸۲۷-۱۱۴۳", opening_balance: -1500000 },
              { first_name: "سارا کبیری", role: "سهام‌دار", phone: "۰۹۳۶-۵۹۱-۷۴۰۰", opening_balance: 50000000 }
            ];
            for (const item of defaults) {
              await fetch("/api/persons", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(item)
              });
            }
            const rePer = await fetch("/api/persons");
            const relist = await rePer.json();
            setPersons(relist.map((p: any) => ({
              id: p.id,
              name: p.company_name ? p.company_name : `${p.first_name || ""} ${p.last_name || ""}`.trim() || p.code,
              role: p.role,
              phone: p.phone || p.mobile || "N/A",
              balance: p.opening_balance || 0,
            })));
          }
        }

        if (prodRes.ok) {
          const list = await prodRes.json();
          if (list && list.length > 0) {
            setProducts(list.map((pr: any) => ({
              id: pr.id,
              name: pr.name,
              barcode: pr.barcode,
              price: pr.sale_price,
              stock: pr.current_stock,
              category: pr.category,
              code: pr.code
            })));
          } else {
            // Seed products
            const defaults = [
              { name: "لنت ترمز عقب جک S5 شرکتی", category: "قطعات خودرو", sale_price: 1120000, current_stock: 45, barcode: "626012495304" },
              { name: "دیسک و صفحه کلاچ پژو ۲۰۶ والئو", category: "قطعات خودرو", sale_price: 3450000, current_stock: 8, barcode: "626021259301" },
              { name: "روغن موتور بهران پیشتاز", category: "روغن صوتی", sale_price: 680000, current_stock: 82, barcode: "626099102344" }
            ];
            for (const pr of defaults) {
              await fetch("/api/products", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(pr)
              });
            }
            const reProd = await fetch("/api/products");
            const relist = await reProd.json();
            setProducts(relist.map((pr: any) => ({
              id: pr.id,
              name: pr.name,
              barcode: pr.barcode,
              price: pr.sale_price,
              stock: pr.current_stock,
              category: pr.category,
              code: pr.code
            })));
          }
        }

        if (invRes.ok) {
          const list = await invRes.json();
          setInvoices(list);
        }
      } catch (err) {
        console.error("Error establishing active local Express liaison:", err);
      }
    };
    loadData();
  }, [currentViewId]);

  // Handle responsive auto-collapse sidebar on tablet viewport resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setIsCollapsed(true);
      } else if (window.innerWidth >= 1024) {
        setIsCollapsed(false);
      }
    };
    handleResize(); // run once inside mount
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Determine active item title based on currentViewId
  const getActiveViewTitle = (): string => {
    for (const menu of MENU_ITEMS) {
      const match = menu.submodules.find((sub) => sub.id === currentViewId);
      if (match) {
        return `${menu.title} / ${match.title}`;
      }
    }
    return "پیشخوان مدیریت مالی";
  };

  if (licenseLoading) {
    return (
      <div className="h-screen w-screen flex flex-col justify-center items-center bg-slate-950 text-indigo-400 font-sans" dir="rtl">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-xs font-bold">در حال بارگذاری هسته امنیتی لایسنس رایان تراز...</span>
      </div>
    );
  }

  if (!isActivated) {
    return (
      <ActivationWizard
        deviceId={deviceId}
        onActivated={() => {
          setIsActivated(true);
          verifySystemLicense();
        }}
      />
    );
  }

  return (
    <div
      className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-sans select-none"
      dir="rtl"
    >
      {/* 1. Fully custom sidebar loaded with accordion controls */}
      <Sidebar
        currentViewId={currentViewId}
        onViewChange={onViewChange}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* 2. Main content area wrapper flowing from right to left (RTL) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Dynamic header containing navigation and status widgets */}
        <ERPHeader
          onMenuToggle={() => setMobileOpen(!mobileOpen)}
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          currentTitle={getActiveViewTitle()}
        />

        {/* Scrollable sub-views layout routing */}
        <main className="flex-1 overflow-hidden">
          <Views
            currentViewId={currentViewId}
            onViewChange={onViewChange}
            persons={persons}
            setPersons={setPersons}
            products={products}
            setProducts={setProducts}
            invoices={invoices}
            setInvoices={setInvoices}
            warehouses={warehouses}
            setWarehouses={setWarehouses}
            darkMode={darkMode}
          />
        </main>
      </div>
    </div>
  );
}
