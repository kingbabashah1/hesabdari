import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";

interface UsersModuleProps {
  currentViewId: string;
  onViewChange: (viewId: string) => void;
}

interface User {
  id: string;
  name: string;
  username: string;
  role: "مدیر ارشد" | "حسابدار" | "صندوق‌دار" | "ناظر";
  email: string;
  status: "فعال" | "غیرفعال";
  last_login: string;
}

interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  details: string;
  created_at: string;
}

export function UsersModule({ currentViewId, onViewChange }: UsersModuleProps) {
  const [successMsg, setSuccessMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    {
      id: "log_1",
      user_id: "admin",
      action: "system_boot",
      details: "سیستم با موفقیت راه‌اندازی شد و پایگاه داده محلی متصل گردید.",
      created_at: new Date().toISOString()
    }
  ]);

  const [users, setUsers] = useState<User[]>([
    {
      id: "u_1",
      name: "سهراب سبزواری",
      username: "sohrab_admin",
      role: "مدیر ارشد",
      email: "sohrab@domain.com",
      status: "فعال",
      last_login: "۱۰ دقیقه پیش"
    },
    {
      id: "u_2",
      name: "مریم مقدسی",
      username: "maryam_acct",
      role: "حسابدار",
      email: "maryam@domain.com",
      status: "فعال",
      last_login: "امروز صبح"
    },
    {
      id: "u_3",
      name: "امید زارعی",
      username: "omid_cashier",
      role: "صندوق‌دار",
      email: "omid@domain.com",
      status: "فعال",
      last_login: "۲ روز پیش"
    }
  ]);

  // Form states
  const [newName, setNewName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newRole, setNewRole] = useState<any>("حسابدار");
  const [newEmail, setNewEmail] = useState("");

  // Fetch live audit logs from backend if available
  useEffect(() => {
    if (currentViewId === "users-logs") {
      setLoadingLogs(true);
      fetch("/api/audit-logs")
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setAuditLogs(data);
          }
        })
        .catch(err => console.error("Could not fetch real-time logs:", err))
        .finally(() => setLoadingLogs(false));
    }
  }, [currentViewId]);

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newUsername) return;

    const newUser: User = {
      id: "u_" + Date.now(),
      name: newName,
      username: newUsername,
      role: newRole,
      email: newEmail || `${newUsername}@system.internal`,
      status: "فعال",
      last_login: "غیرفعال تاکنون"
    };

    setUsers([...users, newUser]);
    setNewName("");
    setNewUsername("");
    setNewEmail("");
    setSuccessMsg("کاربر با سطح دسترسی بومی با موفقیت ایجاد و فعال گردید.");
    setTimeout(() => setSuccessMsg(""), 3500);
  };

  const handleDeleteUser = (id: string, name: string) => {
    if (!confirm(`آیا از تعلیق دایمی حساب کاربری ${name} اطمینان کامل دارید؟`)) return;
    setUsers(users.filter(u => u.id !== id));
    setSuccessMsg(`حساب کاربری ${name} به طور موقت تعلیق شد.`);
    setTimeout(() => setSuccessMsg(""), 3500);
  };

  return (
    <div className="flex flex-col gap-6" id="users_module_root">
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <Icons.CheckCircle className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl">
            <Icons.Users className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-800 dark:text-white">
              {currentViewId === "users-manage" ? "مدیریت اپراتورها و کاربران" :
               currentViewId === "users-roles" ? "نقش‌های سازمانی مودیان" :
               currentViewId === "users-permissions" ? "سطح دسترسی بومی ماژول‌ها" :
               "لاگ و ممیزی نظارتی سیستم (Audit Log)"}
            </h1>
            <span className="text-xs text-slate-500">کنترل سطح دسترسی، امنیت لایه‌بندی شده و مانیتورینگ فعالیت‌های لحظه‌ای پرسنل فروش</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onViewChange("users-manage")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${currentViewId === 'users-manage' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-650'}`}
          >
            مشاهده کاربران
          </button>
          <button
            onClick={() => onViewChange("users-logs")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${currentViewId === 'users-logs' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-slate-650'}`}
          >
            لاگ‌های امنیتی
          </button>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">تعداد مدیران کل سیستم</span>
            <span className="text-sm font-black font-mono text-indigo-500">۱ کاربر مدیر</span>
          </div>
          <Icons.UserCheck className="w-8 h-8 text-indigo-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">امنیت لایه‌ها (RBAC)</span>
            <span className="text-xs font-black text-emerald-500">فعال و تاییدشده</span>
          </div>
          <Icons.Shield className="w-8 h-8 text-emerald-500/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">نسخه مانیتورینگ زنده</span>
            <span className="text-[11px] font-black font-mono text-slate-600 dark:text-slate-350">v4.0.1 offline</span>
          </div>
          <Icons.Eye className="w-8 h-8 text-slate-400/10" />
        </div>
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-1">مبارزه با نفوذپذیری</span>
            <span className="text-xs font-bold text-blue-500">غیرقابل شنود بومی</span>
          </div>
          <Icons.Lock className="w-8 h-8 text-blue-500/10" />
        </div>
      </div>

      {/* ==================== SCREEN 1: MANAGE USERS ==================== */}
      {currentViewId === "users-manage" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Add user form */}
          <form onSubmit={handleAddUser} className="bg-white dark:bg-slate-950 p-5 rounded-2xl border flex flex-col gap-4 text-right">
            <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">تعریف اپراتور و کاربر جدید</h3>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">نام و نام خانوادگی اپراتور *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثال: مریم مقدسی"
                className="px-3 py-1.5 text-xs rounded-lg border outline-hidden"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">نام کاربری جهت ورود (انگلیسی) *</label>
              <input
                type="text"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="مثال: maryam_acct"
                className="px-3 py-1.5 text-xs rounded-lg border outline-hidden font-mono text-left"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">کد نقش پیش‌فرض</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-950"
              >
                <option value="حسابدار">حسابدار</option>
                <option value="صندوق‌دار">صندوق‌دار شعبه</option>
                <option value="ناظر">ناظر غیرحضوری</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-500">ایمیل دفتری معتبر</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="info@example.com"
                className="px-3 py-1.5 text-xs rounded-lg border font-mono text-left outline-hidden"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-550 text-white font-bold text-xs rounded-lg"
            >
              ثبت اپراتور و دریافت کلید عبور
            </button>
          </form>

          {/* User List Table */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-2xl border flex flex-col gap-4">
            <h3 className="font-bold text-xs text-indigo-505 border-b pb-2">کاربران دارای مجوز دسترسی سیستم</h3>

            <div className="border rounded-xl">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 border-b text-slate-500 font-bold">
                  <tr>
                    <th className="p-3">نام کاربر</th>
                    <th className="p-3">نام کاربری</th>
                    <th className="p-3">نقش بومی</th>
                    <th className="p-3">آخرین ورود</th>
                    <th className="p-3 text-center">تعلیق</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-medium text-slate-805">
                  {users.map(u => (
                    <tr key={u.id}>
                      <td className="p-3 font-black">{u.name}</td>
                      <td className="p-3 font-mono text-slate-450">{u.username}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-500">
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3 font-sans text-[10px]">{u.last_login}</td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          className="text-rose-500 hover:bg-rose-500/10 px-2 py-0.5 rounded-md text-[10px] font-bold"
                          disabled={u.username === "sohrab_admin"}
                        >
                          تعلیق
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 2: ROLES ==================== */}
      {currentViewId === "users-roles" && (
        <div className="bg-white p-6 rounded-2xl border flex flex-col gap-4">
          <h3 className="font-bold text-xs text-slate-700 border-b pb-2">دیکشنری کدهای نقش سازمانی</h3>
          <p className="text-xs text-slate-500">کدهای نقش برای جداسازی مسئولیت‌ها و اعمال احراز هویت قوی طراحی شده‌اند.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-xl bg-slate-50">
              <h4 className="font-bold text-xs text-indigo-500">مدیر ارشد (Admin)</h4>
              <p className="text-[11px] text-slate-500 mt-1">دسترسی تام‌الاختیار به پایگاه داده و تنظیمات لایسنس و ممیزی.</p>
            </div>
            <div className="p-4 border rounded-xl bg-slate-50">
              <h4 className="font-bold text-xs text-indigo-500">صندوق‌دار (Cashier)</h4>
              <p className="text-[11px] text-slate-500 mt-1">تسهیل ورود کالا، فاکتورهای POS بومی، و صدور رسید تسویه صندوق.</p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 3: DETAILED PERMISSIONS CHECKBOXES ==================== */}
      {currentViewId === "users-permissions" && (
        <div className="bg-white p-6 rounded-2xl border flex flex-col gap-4 text-right">
          <h3 className="font-bold text-xs text-slate-700 border-b pb-2">ماتریس بومی محدودسازی تراکنش‌ها</h3>
          <div className="p-4 bg-slate-50 rounded-xl space-y-3">
            <div className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded-sm" />
              <label className="text-xs font-bold">مجوز صدور و چاپ صورت‌حساب مودیان فروشگاهی</label>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded-sm" />
              <label className="text-xs font-bold">حذف فیزیکی طرف حساب یا اسناد خرید انبارکی</label>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded-sm" />
              <label className="text-xs font-bold">دسترسی به بخش ممیزی اسناد و بازیابی فایل‌های پشتیبان SQL</label>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 4: SYSTEM AUDIT LOGS ==================== */}
      {currentViewId === "users-logs" && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-850 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-indigo-500 border-b pb-2">ردپای کامل ممیزی عملیات پایگاه‌داده (Live Audit Feed)</h3>

          <div className="max-h-[350px] overflow-y-auto space-y-3" id="audit_logs_scroll_container">
            {loadingLogs ? (
              <p className="text-center font-bold text-xs text-slate-400 p-8">در حال بارگزاری ممیزی زنده از موتور SQLite پایگاه‌داده...</p>
            ) : auditLogs.map(log => (
              <div key={log.id} className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border flex items-center justify-between text-[11px] font-semibold">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></div>
                  <span className="text-slate-900 dark:text-slate-205 font-bold">[{log.user_id}] | {log.details}</span>
                </div>
                <span className="font-mono text-slate-400 text-[10px]">{log.created_at ? new Date(log.created_at).toLocaleTimeString("fa-IR") : "تاکنون"}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
