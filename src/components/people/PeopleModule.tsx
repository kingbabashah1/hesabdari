import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import { PersonMock } from "../../types";

interface PeopleModuleProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
  persons: PersonMock[];
  setPersons: React.Dispatch<React.SetStateAction<PersonMock[]>>;
}

export function PeopleModule({ currentViewId, onViewChange, persons, setPersons }: PeopleModuleProps) {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("همه");
  const [balanceStatus, setBalanceStatus] = useState<string>("همه"); // "all" | "indebted" | "creditor" | "zero"

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Add/Edit modal/drawer states
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingPerson, setEditingPerson] = useState<any | null>(null);

  // Form states
  const [formName, setFormName] = useState("");
  const [formRole, setFormRole] = useState<"مشتری" | "تامین‌کننده" | "کارمند" | "سهام‌دار">("مشتری");
  const [formPhone, setFormPhone] = useState("");
  const [formBalance, setFormBalance] = useState("");

  // Auto set role based on current view
  useEffect(() => {
    if (currentViewId === "people-customers") {
      setRoleFilter("مشتری");
    } else if (currentViewId === "people-suppliers") {
      setRoleFilter("تامین‌کننده");
    } else if (currentViewId === "people-employees") {
      setRoleFilter("کارمند");
    } else if (currentViewId === "people-shareholders") {
      setRoleFilter("سهام‌دار");
    } else {
      setRoleFilter("همه");
    }
    setSearchTerm("");
    setBalanceStatus("همه");
    setCurrentPage(1);
  }, [currentViewId]);

  // Sync state for Add path
  useEffect(() => {
    if (currentViewId === "people-add") {
      setEditingPerson(null);
      setFormName("");
      setFormRole("مشتری");
      setFormPhone("");
      setFormBalance("");
      setShowFormModal(true);
    }
  }, [currentViewId]);

  const fetchPersons = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/persons");
      if (res.ok) {
        const list = await res.json();
        setPersons(list.map((p: any) => ({
          id: p.id,
          name: p.company_name ? p.company_name : `${p.first_name || ""} ${p.last_name || ""}`.trim() || p.code,
          role: p.role,
          phone: p.phone || p.mobile || "N/A",
          balance: p.opening_balance || 0,
        })));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "مشتری":
        return <Icons.Smile className="w-4 h-4 text-sky-500" />;
      case "تامین‌کننده":
        return <Icons.Truck className="w-4 h-4 text-emerald-500" />;
      case "کارمند":
        return <Icons.Briefcase className="w-4 h-4 text-amber-500" />;
      case "سهام‌دار":
        return <Icons.PieChart className="w-4 h-4 text-purple-500" />;
      default:
        return <Icons.User className="w-4 h-4 text-slate-500" />;
    }
  };

  const formatToman = (val: number) => {
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const currency = absVal.toLocaleString("fa-IR");
    return `${currency} ${isNegative ? "بدهکار" : "بستانکار"}`;
  };

  const formatTomanSimple = (val: number) => {
    return Math.abs(val).toLocaleString("fa-IR") + " تومان";
  };

  // Helper for digit conversion
  const formatLatinNumber = (val: string) => {
    return val.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728));
  };

  const handleSavePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    setLoading(true);
    const balanceNum = Number(formatLatinNumber(formBalance)) || 0;

    try {
      const method = editingPerson ? "PUT" : "POST";
      const url = editingPerson ? `/api/persons/${editingPerson.id}` : "/api/persons";
      const bodyPayload = {
        company_name: formName,
        role: formRole,
        phone: formPhone,
        opening_balance: balanceNum
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload)
      });

      if (res.ok) {
        setSuccessMsg(editingPerson ? "مشخصات طرف حساب با موفقیت به روز گردید" : "طرف حساب جدید با موفقیت ایجاد شد.");
        setShowFormModal(false);
        setEditingPerson(null);
        setFormName("");
        setFormPhone("");
        setFormBalance("");
        fetchPersons();
        setTimeout(() => setSuccessMsg(""), 4500);

        if (currentViewId === "people-add") {
          onViewChange("people-list");
        }
      } else {
        const err = await res.json();
        setErrorMsg(err.error || "بروز خطا ارسالی");
        setTimeout(() => setErrorMsg(""), 4500);
      }
    } catch (e) {
      setErrorMsg("خطا در ارتباط با سرور محلی ERP");
      setTimeout(() => setErrorMsg(""), 4500);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (p: PersonMock) => {
    setEditingPerson(p);
    setFormName(p.name);
    setFormRole(p.role as any);
    setFormPhone(p.phone === "N/A" ? "" : p.phone);
    setFormBalance(p.balance.toString());
    setShowFormModal(true);
  };

  const handleDeleteClick = async (id: string, name: string) => {
    if (!window.confirm(`آیا از حذف طرف حساب «${name}» اطمینان کامل دارید؟`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/persons/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSuccessMsg(`حساب «${name}» با موفقیت حذف گردید.`);
        fetchPersons();
        setTimeout(() => setSuccessMsg(""), 4500);
      } else {
        setErrorMsg("حذف انجام نشد. زیرا این شخص دارای اسناد مالی یا حواله ثبتی است.");
        setTimeout(() => setErrorMsg(""), 4500);
      }
    } catch (e) {
      setErrorMsg("خطا در برقراری ارتباط");
      setTimeout(() => setErrorMsg(""), 4500);
    } finally {
      setLoading(false);
    }
  };

  // Filter application
  const filteredList = persons.filter((p) => {
    // 1. Search Term
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.phone.includes(searchTerm);

    // 2. Role Filter
    const matchesRole = roleFilter === "همه" || p.role === roleFilter;

    // 3. Balance status
    let matchesBalance = true;
    if (balanceStatus === "indebted") {
      matchesBalance = p.balance < 0;
    } else if (balanceStatus === "creditor") {
      matchesBalance = p.balance > 0;
    } else if (balanceStatus === "zero") {
      matchesBalance = p.balance === 0;
    }

    return matchesSearch && matchesRole && matchesBalance;
  });

  // Pagination calculation
  const totalItems = filteredList.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedList = filteredList.slice(startIndex, startIndex + itemsPerPage);

  // Statistics calculation based on roleFilter context
  const targetPersons = persons.filter(p => roleFilter === "همه" || p.role === roleFilter);
  const totalCount = targetPersons.length;
  const indebtedCount = targetPersons.filter(p => p.balance < 0).length;
  const creditorCount = targetPersons.filter(p => p.balance > 0).length;
  const sumBalances = targetPersons.reduce((sum, p) => sum + p.balance, 0);
  const sumDebits = Math.abs(targetPersons.filter(p => p.balance < 0).reduce((sum, p) => sum + p.balance, 0));
  const sumCredits = targetPersons.filter(p => p.balance > 0).reduce((sum, p) => sum + p.balance, 0);

  // Render view titles in Farsi
  const getViewTitle = () => {
    switch (currentViewId) {
      case "people-list":
        return "لیست اشخاص و طرف‌حساب‌ها";
      case "people-add":
        return "ثبت حساب و طرف حساب جدید";
      case "people-customers":
        return "بانک اطلاعاتی مشتریان";
      case "people-suppliers":
        return "بانک اطلاعاتی تامین‌کنندگان کالا";
      case "people-employees":
        return "کارمندان و حقوق بگیران سازمان";
      case "people-shareholders":
        return "سهامداران و سرمایه‌گذاران";
      case "people-report":
        return "گزارشات آماری و تراز حساب اشخاص";
      default:
        return "مدیریت حساب‌های طرف‌تعامل";
    }
  };

  const getViewSubtitle = () => {
    switch (currentViewId) {
      case "people-customers":
        return "مدیریت مشتریان حقیقی و حقوقی خریدار کالا و خدمات شرکت";
      case "people-suppliers":
        return "پایش جامع مشخصات، مطالبات و تعهدات تامین‌کنندگان و کانال‌های تدارکاتی کالا";
      case "people-employees":
        return "ثبت و ارزیابی مساعده، مانده بستانکاری و اطلاعات حقوقی پرسنل رسمی";
      case "people-shareholders":
        return "ثبت مشخصات صاحبان سهام، تراز اندوخته و واریزی سرمایه اولیه شرکای تجاری";
      case "people-report":
        return "تفکیک کلی بدهکاری کل، طلبکاری تجمعی و گزارشات تراز معین مالی";
      default:
        return "بانک اطلاعاتی و تراز حساب‌های پرداختنی و دریافتنی";
    }
  };

  return (
    <div className="flex flex-col gap-6" id="people-module-root">
      {/* Visual Feedback Toasts */}
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <Icons.CheckCircle className="w-4 h-4 animate-spin-once" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2">
          <Icons.AlertOctagon className="w-4 h-4 animate-bounce" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 rounded-xl">
            <Icons.Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">{getViewTitle()}</h1>
            <span className="text-xs text-slate-500 dark:text-slate-400">{getViewSubtitle()}</span>
          </div>
        </div>

        <button
          onClick={() => {
            setEditingPerson(null);
            setFormName("");
            setFormRole(
              currentViewId === "people-customers" ? "مشتری" :
              currentViewId === "people-suppliers" ? "تامین‌کنده" :
              currentViewId === "people-employees" ? "کارمند" :
              currentViewId === "people-shareholders" ? "سهام‌دار" : "مشتری" as any
            );
            setFormPhone("");
            setFormBalance("");
            setShowFormModal(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-505 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
        >
          <Icons.UserPlus className="w-4 h-4" />
          <span>افزودن شخص جدید</span>
        </button>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 block mb-1">تعداد کل طرف حساب‌ها</span>
            <span className="text-lg font-black font-mono text-slate-900 dark:text-white">
              {totalCount.toLocaleString("fa-IR")}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-slate-400">
            <Icons.Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-rose-400 block mb-1">بدهکاران ما (تعهدات دریافتنی)</span>
            <span className="text-lg font-black font-mono text-rose-500">
              {indebtedCount.toLocaleString("fa-IR")} <span className="text-[10px] font-normal">نفر</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400 block mt-1">جمع: {sumDebits.toLocaleString("fa-IR")}ت</span>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 text-rose-500">
            <Icons.TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-emerald-400 block mb-1">بستانکاران ما (تعهدات پرداختنی)</span>
            <span className="text-lg font-black font-mono text-emerald-500">
              {creditorCount.toLocaleString("fa-IR")} <span className="text-[10px] font-normal">شخص</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400 block mt-1">جمع: {sumCredits.toLocaleString("fa-IR")}ت</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500">
            <Icons.TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-indigo-400 block mb-1">موازنه خالص معین</span>
            <span className={`text-sm font-black font-mono ${sumBalances >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {formatTomanSimple(sumBalances)}
            </span>
            <span className="text-[9px] text-slate-400 block mt-1">برآیند کل حساب‌های تراز</span>
          </div>
          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-500">
            <Icons.Calculator className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-850 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <input
            type="text"
            placeholder="جستجوی بومی به کمک نام، شناسه یا تلفن شخص..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 pr-9 text-xs rounded-lg border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/60 font-medium focus:ring-1 focus:ring-indigo-500 text-right outline-hidden"
          />
          <Icons.Search className="w-4 h-4 text-slate-400 absolute top-2.5 right-3" />
        </div>

        {/* Action filter states */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {roleFilter === "همه" && (
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900/40 text-slate-700 dark:text-slate-200"
            >
              <option value="همه">همه نقش‌ها</option>
              <option value="مشتری">مشتری</option>
              <option value="تامین‌کننده">تامین‌کننده</option>
              <option value="کارمند">کارمند</option>
              <option value="سهام‌دار">سهام‌دار</option>
            </select>
          )}

          <select
            value={balanceStatus}
            onChange={(e) => {
              setBalanceStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900/40 text-slate-700 dark:text-slate-200"
          >
            <option value="همه">وضعیت مالی: همه سودها</option>
            <option value="indebted">فقط بدهکاران کالا (-)</option>
            <option value="creditor">فقط بستانکاران شرکت (+)</option>
            <option value="zero">تصفیه شده (حساب صفر)</option>
          </select>
        </div>
      </div>

      {/* REPORT TYPE VIEW OR STANDARD DATA TABLE */}
      {currentViewId === "people-report" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 flex flex-col gap-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Icons.FileBarChart className="w-5 h-5 text-indigo-500" />
              <span>تراز کلی معین حساب‌ها به ترتیب بیشترین مانده بدهی</span>
            </h3>
            <div className="space-y-3.5">
              {persons
                .slice()
                .sort((a, b) => a.balance - b.balance)
                .slice(0, 5)
                .map((p) => (
                  <div key={p.id} className="p-3.5 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-850 flex items-center justify-between text-xs font-semibold">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">{p.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{p.id} — Role: {p.role}</span>
                    </div>
                    <span className={`font-mono font-bold ${p.balance < 0 ? "text-rose-500" : "text-emerald-500"}`}>
                      {formatToman(p.balance)}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-850 p-6 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                <Icons.Activity className="w-5 h-5 text-emerald-500" />
                <span>برآیند سهم‌بندی نقش‌های پولی</span>
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    <span>مشتریان حقیقی</span>
                    <span>{persons.filter(p => p.role === "مشتری").length} نفر</span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: `${(persons.filter(p => p.role === "مشتری").length / Math.max(1, persons.length)) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    <span>تامین‌کنندگان کالا</span>
                    <span>{persons.filter(p => p.role === "تامین‌کننده").length} تامین‌کننده</span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${(persons.filter(p => p.role === "تامین‌کننده").length / Math.max(1, persons.length)) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    <span>کارمندان و حقوق بگیران</span>
                    <span>{persons.filter(p => p.role === "کارمند").length} همکار</span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${(persons.filter(p => p.role === "کارمند").length / Math.max(1, persons.length)) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>
            <div className="p-3 bg-indigo-500/5 text-indigo-500 text-[10px] font-bold rounded-xl border border-indigo-500/10 leading-relaxed mt-4">
              نکته: مدیریت متوازن تراز حساب بدهکاری مشتریان باعث تضمین جریان نقدی پویا صندوق فروشگاهی شما خواهد شد.
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-right border-collapse text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-850 text-slate-500 font-bold">
              <tr>
                <th className="p-4 text-center">کد حساب</th>
                <th className="p-4">نام کامل / نام شرکتی</th>
                <th className="p-4">نوع طرف حساب</th>
                <th className="p-4">شماره تلفن</th>
                <th className="p-4 text-left">مانده حساب (تومان)</th>
                <th className="p-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-850 font-medium">
              {paginatedList.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/55 dark:hover:bg-slate-900/30 transition-colors">
                  <td className="p-4 text-center font-mono font-bold text-slate-400">{p.id}</td>
                  <td className="p-4 font-black text-slate-900 dark:text-white">{p.name}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-1.5 font-bold">
                      {getRoleIcon(p.role)}
                      <span>{p.role}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono font-bold text-slate-500">{p.phone}</td>
                  <td className={`p-4 text-left font-black font-mono text-sm ${p.balance > 0 ? "text-emerald-500" : p.balance < 0 ? "text-rose-500" : "text-slate-400"}`}>
                    {formatToman(p.balance)}
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleEditClick(p)}
                        className="p-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors hover:scale-105"
                      >
                        <Icons.Edit2 className="w-3 h-3" />
                        <span>ویرایش</span>
                      </button>
                      <button
                        onClick={() => handleDeleteClick(p.id, p.name)}
                        className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors hover:scale-105"
                      >
                        <Icons.Trash2 className="w-3 h-3" />
                        <span>حذف فیزیکی</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedList.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-400 font-bold">
                    {loading ? "در حال بازیابی مشخصات تراز حساب‌ها..." : "هیچ شخصی در بانک اطلاعاتی یافت نشد."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* PAGINATION PANEL */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                نمایش ردیف‌های {startIndex + 1} تا {Math.min(startIndex + itemsPerPage, totalItems)} از مجموع {totalItems} ردیف
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="p-1 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 disabled:opacity-50"
                >
                  قبلی
                </button>
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-7 h-7 font-mono font-bold rounded-lg ${currentPage === i + 1 ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-slate-800 text-slate-600 hover:bg-slate-50'}`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 disabled:opacity-50"
                >
                  بعدی
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT MODAL DRAWER AND DIALOGUE */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white w-full max-w-lg rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3">
              <span className="font-bold text-sm">
                {editingPerson ? `ویرایش طرف حساب: ${editingPerson.name}` : "ایجاد طرف حساب و تراز معین جدید"}
              </span>
              <button
                onClick={() => {
                  setShowFormModal(false);
                  if (currentViewId === "people-add") {
                    onViewChange("people-list");
                  }
                }}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
              >
                <Icons.X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePerson} className="space-y-4">
              <div className="flex flex-col gap-1.5 text-right">
                <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">نام و نام خانوادگی / عنوان تجاری شرکت *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="مثال: قطران لوله تهران / علی امینی"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-right text-slate-900 dark:text-white outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 text-right">
                  <label className="text-xs text-slate-600 dark:text-slate-400 font-bold">نقش معاملاتی طرف حساب *</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-900 dark:text-white outline-hidden"
                  >
                    <option value="مشتری">مشتری</option>
                    <option value="تامین‌کننده">تامین‌کننده</option>
                    <option value="کارمند">کارمند</option>
                    <option value="سهام‌دار">سهام‌دار</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 text-right font-mono">
                  <label className="text-xs text-slate-600 dark:text-slate-400 font-bold font-sans">شماره تماس مستقیم</label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="مثال: 09123456789"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-left outline-hidden text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-right font-mono">
                <label className="text-xs text-slate-600 dark:text-slate-400 font-bold font-sans">
                  تراز بدهکار یا بستانکار اولیه (تومان - بستانکار مثبت، بدهکار منفی)
                </label>
                <input
                  type="text"
                  value={formBalance}
                  onChange={(e) => setFormBalance(e.target.value)}
                  placeholder="مثال: -2500000 (یعنی دو میلیون و پانصد هزار تومان بدهکار)"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-left outline-hidden text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-850">
                <button
                  type="button"
                  onClick={() => {
                    setShowFormModal(false);
                    if (currentViewId === "people-add") {
                      onViewChange("people-list");
                    }
                  }}
                  className="px-4 py-2 bg-slate-150 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-lg cursor-pointer transition-colors hover:bg-slate-200"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-505 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Icons.Save className="w-4 h-4" />
                  <span>ثبت و ذخیره تغییرات</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
