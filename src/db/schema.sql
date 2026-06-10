-- RayanTaraz ERP Primary Offline SQLite Database Schema
-- Standard fields on all entities: id, created_at, updated_at, deleted_at

-- 1. Setting Store
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE,
  value TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 2. User Roles & Access Control
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE,
  permissions TEXT, -- JSON array of allowed operations
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 3. Users Table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE,
  password_hash TEXT,
  role_id TEXT,
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 4. Person Groups
CREATE TABLE IF NOT EXISTS person_groups (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 5. Persons & Customers & Suppliers Module
CREATE TABLE IF NOT EXISTS persons (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE,
  first_name TEXT,
  last_name TEXT,
  company_name TEXT,
  national_id TEXT,
  mobile TEXT,
  phone TEXT,
  address TEXT,
  description TEXT,
  credit_limit REAL DEFAULT 0,
  opening_balance REAL DEFAULT 0,
  role TEXT, -- 'Customer' | 'Supplier' | 'Employee' | 'Shareholder'
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 6. Product Categories
CREATE TABLE IF NOT EXISTS product_categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- Brands Table
CREATE TABLE IF NOT EXISTS brands (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- Units of Measurement Table
CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 7. Products Module
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE,
  barcode TEXT UNIQUE,
  name TEXT,
  short_name TEXT,
  category_id TEXT,
  brand_id TEXT,
  unit_id TEXT,
  purchase_price REAL DEFAULT 0,
  sale_price REAL DEFAULT 0,
  wholesale_price REAL DEFAULT 0,
  consumer_price REAL DEFAULT 0,
  minimum_stock REAL DEFAULT 0,
  maximum_stock REAL DEFAULT 0,
  current_stock REAL DEFAULT 0,
  vat_percent REAL DEFAULT 0,
  description TEXT,
  product_image TEXT,
  product_type TEXT DEFAULT 'Physical Product', -- 'Physical Product' | 'Service' | 'Digital Product' | 'Raw Material'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (category_id) REFERENCES product_categories(id),
  FOREIGN KEY (brand_id) REFERENCES brands(id),
  FOREIGN KEY (unit_id) REFERENCES units(id)
);

-- Price History Tracker Module
CREATE TABLE IF NOT EXISTS price_history (
  id TEXT PRIMARY KEY,
  product_id TEXT,
  price_type TEXT, -- 'purchase' | 'sale' | 'wholesale' | 'consumer'
  old_price REAL DEFAULT 0,
  new_price REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 8. Warehouses
CREATE TABLE IF NOT EXISTS warehouses (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE,
  name TEXT,
  manager TEXT,
  address TEXT,
  description TEXT,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 9. Inventory Ledger / Current Balances
CREATE TABLE IF NOT EXISTS inventory (
  id TEXT PRIMARY KEY,
  warehouse_id TEXT,
  product_id TEXT,
  stock REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 9b. Inventory Balances (For Cost Layers & FIFO / Average Costing support)
CREATE TABLE IF NOT EXISTS inventory_balances (
  id TEXT PRIMARY KEY,
  warehouse_id TEXT,
  product_id TEXT,
  qty REAL DEFAULT 0,
  average_cost REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 10. Inventory Movements Tracking
CREATE TABLE IF NOT EXISTS inventory_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT,
  from_warehouse_id TEXT,
  to_warehouse_id TEXT,
  warehouse_id TEXT, -- Concrete warehouse identifier
  quantity REAL,
  type TEXT, -- 'Purchase Entry', 'Sales Exit', 'Warehouse Transfer', 'Manual Adjustment', 'Inventory Count Correction', 'Return From Customer', 'Return To Supplier'
  reference_id TEXT,
  document_number TEXT,
  description TEXT,
  qty_before REAL DEFAULT 0,
  qty_after REAL DEFAULT 0,
  unit_cost REAL DEFAULT 0,
  remaining_qty REAL DEFAULT 0, -- FIFO Costing layers tracking
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (from_warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (to_warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id)
);

-- 11. Sales Invoices
CREATE TABLE IF NOT EXISTS sales_invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT UNIQUE,
  person_id TEXT,
  date TEXT,
  subtotal REAL,
  tax REAL,
  discount REAL,
  total REAL,
  status TEXT, -- 'PAID', 'PENDING', 'CANCELLED'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (person_id) REFERENCES persons(id)
);

-- 12. Sales Invoice Details
CREATE TABLE IF NOT EXISTS sales_invoice_items (
  id TEXT PRIMARY KEY,
  invoice_id TEXT,
  product_id TEXT,
  quantity REAL,
  unit_price REAL,
  total_price REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (invoice_id) REFERENCES sales_invoices(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 13. Purchase Invoices
CREATE TABLE IF NOT EXISTS purchase_invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT UNIQUE,
  person_id TEXT,
  date TEXT,
  subtotal REAL,
  tax REAL,
  discount REAL,
  total REAL,
  status TEXT, -- 'PAID', 'PENDING', 'CANCELLED'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (person_id) REFERENCES persons(id)
);

-- 14. Purchase Invoice Details
CREATE TABLE IF NOT EXISTS purchase_invoice_items (
  id TEXT PRIMARY KEY,
  invoice_id TEXT,
  product_id TEXT,
  quantity REAL,
  unit_price REAL,
  total_price REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (invoice_id) REFERENCES purchase_invoices(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 15. Financial Payments Output (Outflow)
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  reference_id TEXT,
  person_id TEXT,
  amount REAL,
  date TEXT,
  type TEXT, -- 'CASH', 'CHEQUE', 'BANK'
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (person_id) REFERENCES persons(id)
);

-- 16. Financial Receipts Input (Inflow)
CREATE TABLE IF NOT EXISTS receipts (
  id TEXT PRIMARY KEY,
  reference_id TEXT,
  person_id TEXT,
  amount REAL,
  date TEXT,
  type TEXT, -- 'CASH', 'CHEQUE', 'BANK'
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (person_id) REFERENCES persons(id)
);

-- 17. Accounting Double-Entry Documents (Sanad)
CREATE TABLE IF NOT EXISTS accounting_documents (
  id TEXT PRIMARY KEY,
  doc_number INTEGER UNIQUE,
  date TEXT,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 18. Double-Entry ledger allocations
CREATE TABLE IF NOT EXISTS accounting_entries (
  id TEXT PRIMARY KEY,
  doc_id TEXT,
  account_code TEXT,
  description TEXT,
  debit REAL DEFAULT 0,
  credit REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (doc_id) REFERENCES accounting_documents(id)
);

-- 19. Barcode Labeling Templates
CREATE TABLE IF NOT EXISTS barcode_templates (
  id TEXT PRIMARY KEY,
  name TEXT,
  width INTEGER,
  height INTEGER,
  show_price INTEGER,
  show_name INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 20. Advanced Secure Activity Logging (Audit Logs)
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  action TEXT,
  details TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

-- 21. Warehouse Transfers
CREATE TABLE IF NOT EXISTS warehouse_transfers (
  id TEXT PRIMARY KEY,
  transfer_number TEXT UNIQUE,
  source_warehouse_id TEXT,
  destination_warehouse_id TEXT,
  product_id TEXT,
  quantity REAL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (source_warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (destination_warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 22. Stock Adjustments
CREATE TABLE IF NOT EXISTS stock_adjustments (
  id TEXT PRIMARY KEY,
  adjustment_number TEXT UNIQUE,
  warehouse_id TEXT,
  product_id TEXT,
  adjustment_type TEXT, -- 'positive' | 'negative'
  quantity REAL,
  reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 23. Inventory Counts
CREATE TABLE IF NOT EXISTS inventory_counts (
  id TEXT PRIMARY KEY,
  count_number TEXT UNIQUE,
  warehouse_id TEXT,
  count_date TEXT,
  status TEXT DEFAULT 'draft', -- 'draft' | 'completed'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id)
);

-- 24. Inventory Count Items
CREATE TABLE IF NOT EXISTS inventory_count_items (
  id TEXT PRIMARY KEY,
  count_id TEXT,
  product_id TEXT,
  system_qty REAL DEFAULT 0,
  physical_qty REAL DEFAULT 0,
  difference_qty REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (count_id) REFERENCES inventory_counts(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 25. Sales Returns
CREATE TABLE IF NOT EXISTS sales_returns (
  id TEXT PRIMARY KEY,
  return_number TEXT UNIQUE,
  invoice_id TEXT,
  person_id TEXT,
  date TEXT,
  subtotal REAL,
  tax REAL,
  discount REAL,
  total REAL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (invoice_id) REFERENCES sales_invoices(id),
  FOREIGN KEY (person_id) REFERENCES persons(id)
);

-- 26. Sales Return Items
CREATE TABLE IF NOT EXISTS sales_return_items (
  id TEXT PRIMARY KEY,
  return_id TEXT,
  product_id TEXT,
  quantity REAL,
  unit_price REAL,
  tax REAL,
  discount REAL,
  total_price REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (return_id) REFERENCES sales_returns(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 27. Customer Orders
CREATE TABLE IF NOT EXISTS customer_orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE,
  person_id TEXT,
  date TEXT,
  total REAL,
  status TEXT, -- 'draft', 'approved', 'converted', 'cancelled'
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (person_id) REFERENCES persons(id)
);

-- 28. Customer Order Items
CREATE TABLE IF NOT EXISTS customer_order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  product_id TEXT,
  quantity REAL,
  unit_price REAL,
  total_price REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (order_id) REFERENCES customer_orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 29. Discount Rules
CREATE TABLE IF NOT EXISTS discount_rules (
  id TEXT PRIMARY KEY,
  name TEXT,
  type TEXT, -- 'percentage' | 'fixed'
  value REAL,
  min_invoice_amount REAL,
  applies_to TEXT, -- 'all' | 'category' | 'product'
  target_id TEXT, -- selected categoryId or productId if type applies
  is_active INTEGER, -- 1 or 0
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME
);

