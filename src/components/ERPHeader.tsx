import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";

interface ERPHeaderProps {
  onMenuToggle: () => void; // Trigger drawer for mobile
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  currentTitle: string;
}

export default function ERPHeader({
  onMenuToggle,
  isCollapsed,
  setIsCollapsed,
  darkMode,
  setDarkMode,
  currentTitle,
}: ERPHeaderProps) {
  const [timeStr, setTimeStr] = useState("");
  const [unreadNotifications, setUnreadNotifications] = useState(3);

  // Simple clock updating every second in Persian/Local format
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        calendar: "persian",
        numberingSystem: "latn", // keep digits readable but in regional format
      };
      
      const timeFmt = now.toLocaleTimeString("fa-IR", options);
      const dateFmt = now.toLocaleDateString("fa-IR", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      
      setTimeStr(`${dateFmt} | ساعت ${timeFmt}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update DOM class for dark mode compatibility
  const toggleTheme = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  return (
    <header
      className="h-[70px] bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-850 px-6 flex items-center justify-between z-10 select-none shadow-xs rtl-transition"
      dir="rtl"
    >
      {/* Right Section: Mobile Hamburger & Desktop Collapse Controller + Active Route Text */}
      <div className="flex items-center gap-4">
        {/* Hamburger trigger for mobile size */}
        <button
          onClick={onMenuToggle}
          className="md:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="تغییر وضعیت منو"
        >
          <Icons.Menu className="w-5 h-5" />
        </button>

        {/* Toggle button for Desktop Collapsing */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer transition-colors duration-150"
          title={isCollapsed ? "نمایش کامل منو" : "منوی آیکون"}
        >
          <Icons.AlignRight className={`w-5 h-5 transition-transform duration-200 ${isCollapsed ? "rotate-180" : ""}`} />
        </button>

        {/* Active Route Title */}
        <div className="hidden sm:flex flex-col">
          <h1 className="font-bold text-slate-900 dark:text-white text-sm tracking-tight flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            {currentTitle}
          </h1>
        </div>
      </div>

      {/* Middle section: System Time (FA-IR layout) */}
      <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/80 px-3 py-1.5 rounded-full select-none">
        <Icons.Clock className="w-3.5 h-3.5 text-emerald-500" />
        <span className="font-mono">{timeStr || "در حال دریافت زمان..."}</span>
      </div>

      {/* Left section: Client Actions (Theme toggle, notifications, local store sync badge) */}
      <div className="flex items-center gap-3">
        {/* Connection status */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs rounded-full border border-emerald-500/20 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
          پایگاه داده محلی فعال
        </div>

        {/* Light/Dark mode toggler */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer transition-colors duration-150"
          title={darkMode ? "حالت روز" : "حالت شب"}
        >
          {darkMode ? <Icons.Sun className="w-4 h-4 text-amber-500" /> : <Icons.Moon className="w-4 h-4" />}
        </button>

        {/* Notification alerts */}
        <div className="relative">
          <button
            onClick={() => {
              setUnreadNotifications(0);
              alert("هشدارها و نوتیفیکیشن‌های سیستم بررسی شدند.");
            }}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer transition-colors duration-150"
            title="اعلان‌ها"
          >
            <Icons.Bell className="w-4 h-4" />
          </button>
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -left-1 bg-red-500 text-white font-bold text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center animate-bounce border-2 border-white dark:border-slate-950">
              {unreadNotifications}
            </span>
          )}
        </div>

        {/* User shortcut with logout action shortcut */}
        <div className="flex items-center gap-2 border-r border-slate-200 dark:border-slate-800 pr-3 mr-2">
          <div className="hidden md:flex flex-col text-left items-end">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-200">شرکت تهران پترو</span>
            <span className="text-[10px] text-slate-400 font-mono">شناسه: ۱۰۳۸۰۴</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold text-xs ring-2 ring-slate-100 dark:ring-slate-900">
            ت‌پ
          </div>
        </div>
      </div>
    </header>
  );
}
