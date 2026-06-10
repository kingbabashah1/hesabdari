import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import * as Icons from "lucide-react";
import { MenuItem, SubMenuItem } from "../types";
import { MENU_ITEMS } from "../menuData";

// Helper to render dynamic Lucide icons from their string names
export function LucideIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = (Icons as any)[name];
  if (!IconComponent) {
    return <Icons.HelpCircle className={className} />;
  }
  return <IconComponent className={className} />;
}

interface SidebarProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function Sidebar({
  currentViewId,
  onViewChange,
  isCollapsed,
  setIsCollapsed,
  mobileOpen,
  setMobileOpen,
}: SidebarProps) {
  const [expandedMenuId, setExpandedMenuId] = useState<string | null>("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Auto-expand the main menu category containing the active submodule when view changes or starts
  useEffect(() => {
    const parentMenu = MENU_ITEMS.find((item) =>
      item.submodules.some((sub) => sub.id === currentViewId)
    );
    if (parentMenu) {
      setExpandedMenuId(parentMenu.id);
    }
  }, [currentViewId]);

  // Handle accordion logic: clicking a menu header toggles it or collapses others
  const handleMenuClick = (menu: MenuItem) => {
    // If sidebar is collapsed, clicking a menu category should expand the sidebar
    if (isCollapsed) {
      setIsCollapsed(false);
    }

    if (menu.submodules.length === 0) {
      onViewChange(menu.id);
      return;
    }

    if (expandedMenuId === menu.id) {
      setExpandedMenuId(null);
    } else {
      setExpandedMenuId(menu.id);
    }
  };

  // Filter menu items based on Persian search query
  const filteredMenuItems = MENU_ITEMS.map((item) => {
    // Check if parent matches query
    const parentMatches = item.title.includes(searchQuery);
    // Filter submodules
    const matchedSubmodules = item.submodules.filter((sub) =>
      sub.title.includes(searchQuery)
    );

    if (parentMatches || matchedSubmodules.length > 0) {
      return {
        ...item,
        // If parent matched but no submodules did, keep all submodules. Otherwise filter them.
        submodules: matchedSubmodules.length > 0 ? matchedSubmodules : item.submodules,
      };
    }
    return null;
  }).filter((item): item is MenuItem => item !== null);

  // Close mobile sidebar on transition
  const handleSubmoduleSelect = (subId: string) => {
    onViewChange(subId);
    setMobileOpen(false);
  };

  // Keyboard navigation for accessible list
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const clickableItemsRef = useRef<HTMLButtonElement[]>([]);

  // Collect references to buttons for keyboard navigation
  useEffect(() => {
    clickableItemsRef.current = [];
  }, [searchQuery, expandedMenuId]);

  // Sidebar width classes
  const widthClass = isCollapsed ? "w-20" : "w-72";

  const renderSidebarContent = (isMobileView = false) => {
    const showFull = !isCollapsed || isMobileView;

    return (
      <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-300 overflow-hidden">
        {/* LOGO & Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/40 min-h-[70px]">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-linear-to-tr from-emerald-600 to-teal-500 shadow-md shadow-emerald-950/50 text-white">
              <Icons.Coins className="w-5 h-5 animate-pulse" />
            </div>
            {showFull && (
              <div className="flex flex-col">
                <span className="font-bold text-base text-white tracking-wide">رایان‌تراز البرز</span>
                <span className="text-[10px] text-emerald-400 font-mono tracking-widest font-semibold uppercase">
                  ELECTRON ERP v2.4
                </span>
              </div>
            )}
          </div>

          {/* Inline close toggle for desktop sidebar */}
          {!isMobileView && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden lg:flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all duration-200"
              title={isCollapsed ? "بزرگ کردن منو" : "کوچک کردن منو"}
              aria-label={isCollapsed ? "بزرگ کردن منو" : "کوچک کردن منو"}
            >
              {isCollapsed ? (
                <Icons.ChevronLeft className="w-4 h-4" />
              ) : (
                <Icons.ChevronRight className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* PERSIA NAVIGATION QUICK SEARCH */}
        {showFull && (
          <div className="p-4 border-b border-slate-800/60 bg-slate-950/20">
            <div className="relative">
              <input
                type="text"
                placeholder="جستجوی سریع ماژول..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-hidden placeholder:text-slate-600 text-slate-200 transition-all duration-150"
                dir="rtl"
              />
              <Icons.Search className="w-4 h-4 absolute top-2.5 right-3 text-slate-500" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute top-2.5 left-3 text-slate-500 hover:text-white"
                >
                  <Icons.X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* SCROLLABLE SIDEBAR ACTION LIST */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin">
          {filteredMenuItems.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">
              <Icons.SearchX className="w-8 h-8 mx-auto mb-2 opacity-50" />
              موردی پیدا نشد
            </div>
          ) : (
            filteredMenuItems.map((menu) => {
              const isOpen = expandedMenuId === menu.id;
              const hasSub = menu.submodules.length > 0;
              const isSomeSubActive = menu.submodules.some(
                (sub) => sub.id === currentViewId
              );

              return (
                <div key={menu.id} className="rounded-xl overflow-hidden">
                  {/* Category Header */}
                  <button
                    onClick={() => handleMenuClick(menu)}
                    className={`w-full flex items-center justify-between px-3.5 py-3 text-sm font-medium transition-all duration-200 group relative ${
                      isSomeSubActive
                        ? "bg-slate-800/40 text-emerald-400"
                        : "hover:bg-slate-800/60 text-slate-300 hover:text-white"
                    } ${isCollapsed && !isMobileView ? "justify-center" : ""}`}
                    aria-expanded={isOpen}
                    title={isCollapsed && !isMobileView ? menu.title : undefined}
                    aria-label={menu.title}
                  >
                    <div className="flex items-center gap-3">
                      <LucideIcon
                        name={menu.icon}
                        className={`w-5 h-5 transition-transform duration-200 ${
                          isSomeSubActive ? "text-emerald-400Scale" : "text-slate-400 group-hover:text-emerald-400"
                        }`}
                      />
                      {showFull && <span className="font-semibold text-xs tracking-wide">{menu.title}</span>}
                    </div>

                    {showFull && hasSub && (
                      <Icons.ChevronDown
                        className={`w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    )}

                    {/* Left Active indicator bar */}
                    {isSomeSubActive && (
                      <div className="absolute right-0 top-1/4 bottom-1/4 w-1 bg-emerald-500 rounded-l-md" />
                    )}

                    {/* Collapsed mode hover tooltip */}
                    {isCollapsed && !isMobileView && (
                      <div className="pointer-events-none opacity-0 group-hover:opacity-100 absolute right-full mr-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-slate-950 text-white font-medium text-xs whitespace-nowrap shadow-xl border border-slate-800/80 transition-all duration-200 z-50">
                        <div className="flex flex-col gap-1">
                          <span className="font-bold border-b border-slate-800 pb-1 pr-1">{menu.title}</span>
                          {menu.submodules.map((sub) => (
                            <span 
                              key={sub.id} 
                              className={`text-[11px] pr-2 ${currentViewId === sub.id ? "text-emerald-400 font-bold" : "text-slate-400"}`}
                            >
                              • {sub.title}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </button>

                  {/* Submodule Section with Accordion Smooth Transition */}
                  <AnimatePresence initial={false}>
                    {isOpen && showFull && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="bg-slate-950/30 border-r border-slate-800/40 mr-4 ml-1 my-1 rounded-lg space-y-0.5 overflow-hidden"
                      >
                        {menu.submodules.map((sub) => {
                          const isSubActive = currentViewId === sub.id;
                          return (
                            <button
                              key={sub.id}
                              onClick={() => handleSubmoduleSelect(sub.id)}
                              className={`w-full text-right px-4 py-2.5 text-xs font-normal transition-all duration-150 flex items-center justify-between ${
                                isSubActive
                                  ? "text-emerald-400 font-medium bg-slate-800/25 border-r border-emerald-500"
                                  : "text-slate-400 hover:text-white hover:bg-slate-800/10"
                              }`}
                              role="link"
                              aria-current={isSubActive ? "page" : undefined}
                            >
                              <span>{sub.title}</span>
                              {sub.badge && (
                                <span className={`px-1.5 py-0.5 text-[9px] rounded-full scale-90 ${sub.badgeColor || 'bg-slate-800 text-slate-300'}`}>
                                  {sub.badge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        {/* ERP CONTROLLER / ROLE DISPLAY / LOCAL DATABASE STATUS */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <div className={`flex items-center gap-3 ${isCollapsed && !isMobileView ? "justify-center" : ""}`}>
            <div className="relative group cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-white border border-slate-700 hover:border-emerald-500 transition-all duration-200">
                س‌س
              </div>
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full" title="دیتابیس آفلاین متصل" />
            </div>

            {showFull && (
              <div className="flex-1 flex flex-col min-w-0">
                <span className="font-bold text-xs text-white truncate">سهراب سبزواری</span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                  <Icons.ShieldCheck className="w-3 h-3 text-emerald-400 inline-block" />
                  مدیر ارشد مالی (Admin)
                </span>
              </div>
            )}

            {showFull && (
              <button
                onClick={() => {
                  alert("سیستم با وضعیت آفلاین پایدار همگام‌سازی شده است.");
                }}
                className="w-7 h-7 rounded-md bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-emerald-400 flex items-center justify-center cursor-pointer transition-colors duration-200"
                title="وضعیت همگام‌سازی دیتابیس محلی"
              >
                <Icons.RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          
          {showFull && (
            <div className="mt-3 pt-2 border-t border-slate-850/50 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span className="flex items-center gap-1 text-emerald-500/80 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                محیط دسکتاپ (Offline-First)
              </span>
              <span>SQLite</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* 1. DESKTOP VIEW SIDEBAR (Visible above mobile/tablet screen sizes) */}
      <aside
        ref={sidebarRef}
        className={`hidden md:flex flex-col h-full bg-slate-900 border-l border-slate-800 transition-all duration-300 select-none z-20 shrink-0 ${widthClass}`}
        dir="rtl"
      >
        {renderSidebarContent(false)}
      </aside>

      {/* 2. MOBILE VIEW SIDEBAR DRAWER (Sliding right-to-left drawer overlay) */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden" dir="rtl">
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60"
            />

            {/* Mobile Drawer Slide Container */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="relative w-80 max-w-[85vw] h-full flex flex-col text-slate-300 shadow-2xl z-50"
            >
              {/* Close Button Inside Drawer */}
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 left-4 z-50 p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                aria-label="بستن منو"
              >
                <Icons.X className="w-4 h-4" />
              </button>
              {renderSidebarContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
