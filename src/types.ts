export interface SubMenuItem {
  id: string;
  title: string;
  badge?: string;
  badgeColor?: string;
}

export interface MenuItem {
  id: string;
  title: string;
  icon: string; // Reference mapping to Lucide icon components
  submodules: SubMenuItem[];
}

export type UserRole = "Admin" | "Manager" | "Cashier" | "Viewer";

export interface UserSession {
  name: string;
  role: UserRole;
  avatar: string;
}

export interface InvoiceMock {
  id: string;
  customerName: string;
  date: string;
  amount: number;
  status: "پرداخت شده" | "در انتظار پرداخت" | "لغو شده";
}

export interface ProductMock {
  id: string;
  name: string;
  barcode: string;
  price: number;
  stock: number;
  category: string;
}

export interface PersonMock {
  id: string;
  name: string;
  role: "مشتری" | "تامین‌کننده" | "کارمند" | "سهام‌دار";
  balance: number; // Positive is creditor, negative is debtor
  phone: string;
}

export interface WarehouseMock {
  id: string;
  name: string;
  location: string;
  productsCount: number;
}
