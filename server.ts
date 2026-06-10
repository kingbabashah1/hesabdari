import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DatabaseService } from "./src/db/DatabaseService.js";
import { PersonRepository } from "./src/db/repositories/PersonRepository.js";
import { ProductRepository, CategoryRepository, BrandRepository, UnitRepository, PriceHistoryRepository } from "./src/db/repositories/ProductRepository.js";
import { InvoiceRepository } from "./src/db/repositories/InvoiceRepository.js";
import { WarehouseRepository } from "./src/db/repositories/WarehouseRepository.js";
import { AuditLogRepository } from "./src/db/repositories/AuditLogRepository.js";
import { BackupService } from "./src/db/repositories/BackupService.js";
import { GlobalSearchService } from "./src/db/repositories/GlobalSearchService.js";
import { LicenseService } from "./src/db/repositories/LicenseService.js";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Initialize Database Service
  const dbService = DatabaseService.getInstance();
  await dbService.initialize();

  // Instantiate Repositories
  const personRepo = new PersonRepository();
  const productRepo = new ProductRepository();
  const categoryRepo = new CategoryRepository();
  const brandRepo = new BrandRepository();
  const unitRepo = new UnitRepository();
  const priceHistoryRepo = new PriceHistoryRepository();
  const invoiceRepo = new InvoiceRepository();
  const warehouseRepo = new WarehouseRepository();
  const auditRepo = new AuditLogRepository();
  const backupService = new BackupService();
  const searchService = new GlobalSearchService();
  const licenseService = LicenseService.getInstance();

  // Run Startup Backup checks
  await backupService.autoBackupCheck();

  // Log Startup Audit Action
  auditRepo.log("system_boot", "boot", "سیستم با موفقیت راه‌اندازی شد و پایگاه داده محلی متصل گردید.");

  // ==========================================
  // API ROUTES (REST backend proxies)
  // ==========================================

  // DB STATUS & UTILITIES
  app.get("/api/db-status", (req, res) => {
    try {
      const integrity = dbService.integrityCheck();
      const dbPath = (dbService as any).dbPath;
      let dbSize = 0;
      if (fs.existsSync(dbPath)) {
        dbSize = fs.statSync(dbPath).size;
      }
      
      const personsCount = dbService.query("SELECT COUNT(*) as count FROM persons WHERE deleted_at IS NULL")[0]?.count || 0;
      const productsCount = dbService.query("SELECT COUNT(*) as count FROM products WHERE deleted_at IS NULL")[0]?.count || 0;
      const invoicesCount = dbService.query("SELECT COUNT(*) as count FROM sales_invoices WHERE deleted_at IS NULL")[0]?.count || 0;

      res.json({
        integrityOk: integrity.ok,
        integrityMessage: integrity.message,
        dbPath,
        backupDir: dbService.getBackupDir(),
        dbSize,
        personsCount,
        productsCount,
        invoicesCount,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/db-optimize", (req, res) => {
    try {
      dbService.optimize();
      dbService.vacuum();
      auditRepo.log("admin", "optimize", "بهینه‌سازی پایگاه داده آفلاین انجام شد.");
      res.json({ success: true, message: "پایگاه داده با موفقیت بهینه‌سازی شد." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // LICENSE & SOFTWARE ACTIVATION APIS
  // ==========================================
  app.get("/api/license/status", (req, res) => {
    try {
      const activeLicense = licenseService.validateLicense();
      const deviceId = licenseService.generateDeviceFingerprint();
      res.json({
        deviceId,
        isActivated: activeLicense !== null && (activeLicense.status === "active" || activeLicense.status === "trial"),
        license: activeLicense
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/license/activate", (req, res) => {
    try {
      const { key, startTrial } = req.body;
      let licenseInfo;
      
      if (startTrial) {
        licenseInfo = licenseService.startTrial();
        auditRepo.log("admin", "license_trial", `نسخه آزمایشی ۱۵ روزه سیستم با شناسه دستگاه ${licenseInfo.deviceId} با موفقیت آغاز شد.`);
      } else if (key) {
        licenseInfo = licenseService.activateWithKey(key);
        auditRepo.log("admin", "license_active", `فعالسازی رسمی نرم‌افزار با کلید ${key} و شناسه دستگاه ${licenseInfo.deviceId} با موفقیت انجام گرفت.`);
      } else {
        return res.status(400).json({ error: "کلید فعالسازی فاقد مقدار معتبر است." });
      }

      res.status(200).json({
        success: true,
        message: "فعالسازی با موفقیت انجام شد.",
        license: licenseInfo
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/license/deactivate", (req, res) => {
    try {
      const activeLicense = licenseService.validateLicense();
      const devId = activeLicense ? activeLicense.deviceId : licenseService.generateDeviceFingerprint();
      licenseService.deactivate();
      auditRepo.log("admin", "license_deactive", `غیرفعالسازی نرم‌افزار و حذف فیزیکی لایسنس برای دستگاه ${devId} ثبت شد.`);
      res.json({ success: true, message: "نرم‌افزار با موفقیت غیرفعال گردید." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // External simulated key binding and validation endpoints specified in prompt docs (e.g. cofeclick.ir WordPress plugins proxy)
  app.post("/api/license/offline-validate-signature", (req, res) => {
    const { signature, deviceId } = req.body;
    // Simulated validation of signed hardware token offline offline
    res.json({
      valid: true,
      deviceId: deviceId || licenseService.generateDeviceFingerprint(),
      algorithm: "SHA256-RSA-4096-RayanTaraz",
      timestamp: new Date().toISOString()
    });
  });

  app.get("/api/license/check-update", (req, res) => {
    res.json({
      latestVersion: "1.2.0",
      releaseDate: "2026-06-10",
      changelog: "افزودن ماژول امنیتی پیشرفته لایسنس و همگام‌سازی ابری با وبسایت cofeclick.ir",
      downloadUrl: "https://cofeclick.ir/downloads/erp-setup.exe",
      critical: false
    });
  });

  // PERSONS MODULE APIS
  app.get("/api/persons", (req, res) => {
    try {
      const search = (req.query.search as string) || "";
      const role = (req.query.role as string) || "";
      
      let list;
      if (search || role) {
        list = personRepo.searchAndFilter(search, role || undefined);
      } else {
        list = personRepo.getAll();
      }
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/persons", (req, res) => {
    try {
      const created = personRepo.create(req.body);
      auditRepo.log("admin", "create_person", `طرف حساب جدید ایجاد شد: ${created.first_name} ${created.last_name} (${created.code})`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/persons/:id", (req, res) => {
    try {
      personRepo.update(req.params.id, req.body);
      auditRepo.log("admin", "update_person", `طرف حساب ویرایش شد. شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/persons/:id", (req, res) => {
    try {
      personRepo.delete(req.params.id);
      auditRepo.log("admin", "delete_person", `طرف حساب حذف شد (حذف نرم افزار). شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // PRODUCTS MODULE APIS
  app.get("/api/products", (req, res) => {
    try {
      const search = (req.query.search as string) || "";
      const categoryId = (req.query.categoryId as string) || "";
      const brandId = (req.query.brandId as string) || "";

      let list;
      if (search || categoryId || brandId) {
        list = productRepo.searchAndFilter(search, categoryId || undefined, brandId || undefined);
      } else {
        list = productRepo.getAll();
      }
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/products/code/generate", (req, res) => {
    try {
      const code = productRepo.generateProductCode();
      res.json({ code });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/products/barcode/check-duplicate", (req, res) => {
    try {
      const barcode = (req.query.barcode as string) || "";
      const excludeId = (req.query.excludeId as string) || "";
      const isDuplicate = productRepo.checkDuplicateBarcode(barcode, excludeId || undefined);
      res.json({ duplicate: isDuplicate });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/products", (req, res) => {
    try {
      const created = productRepo.create(req.body);
      auditRepo.log("admin", "create_product", `کالای جدید ثبت شد: ${created.name} (${created.code})`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/products/:id", (req, res) => {
    try {
      productRepo.update(req.params.id, req.body);
      auditRepo.log("admin", "update_product", `کالای ویرایش شد. شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/products/:id", (req, res) => {
    try {
      productRepo.delete(req.params.id);
      auditRepo.log("admin", "delete_product", `کالای حذف شد. شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // CATEGORIES APIS
  app.get("/api/categories", (req, res) => {
    try {
      const list = categoryRepo.getAll();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/categories", (req, res) => {
    try {
      const created = categoryRepo.create(req.body);
      auditRepo.log("admin", "create_category", `دسته‌بندی جدید ثبت شد: ${created.name}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/categories/:id", (req, res) => {
    try {
      categoryRepo.delete(req.params.id);
      auditRepo.log("admin", "delete_category", `دسته‌بندی حذف شد. شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // BRANDS APIS
  app.get("/api/brands", (req, res) => {
    try {
      const list = brandRepo.getAll();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/brands", (req, res) => {
    try {
      const created = brandRepo.create(req.body);
      auditRepo.log("admin", "create_brand", `برند جدید ثبت شد: ${created.name}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/brands/:id", (req, res) => {
    try {
      brandRepo.delete(req.params.id);
      auditRepo.log("admin", "delete_brand", `برند حذف شد. شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // UNITS APIS
  app.get("/api/units", (req, res) => {
    try {
      const list = unitRepo.getAll();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/units", (req, res) => {
    try {
      const created = unitRepo.create(req.body);
      auditRepo.log("admin", "create_unit", `واحد اندازه گیری ثبت شد: ${created.name}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/units/:id", (req, res) => {
    try {
      unitRepo.delete(req.params.id);
      auditRepo.log("admin", "delete_unit", `واحد اندازه گیری حذف شد. شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // PRICE HISTORY API
  app.get("/api/price-history", (req, res) => {
    try {
      const productId = req.query.productId as string;
      const history = priceHistoryRepo.getHistory(productId || undefined);
      res.json(history);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // PRODUCT REPORTS APIS
  app.get("/api/reports/products", (req, res) => {
    try {
      const type = (req.query.type as string) || "all";
      const allProducts = productRepo.getAll();

      if (type === "out-of-stock") {
        const outOfStock = allProducts.filter(p => Number(p.current_stock) <= 0);
        return res.json(outOfStock);
      } else if (type === "low-stock") {
        const lowStock = allProducts.filter(p => Number(p.current_stock) <= Number(p.minimum_stock));
        return res.json(lowStock);
      } else if (type === "price-changes") {
        const changes = priceHistoryRepo.getHistory();
        return res.json(changes);
      } else {
        return res.json(allProducts);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GLOBAL SEARCH API
  app.get("/api/search", (req, res) => {
    try {
      const query = (req.query.q as string) || "";
      const results = searchService.search(query);
      res.json(results);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // WAREHOUSES & ADVANCED INVENTORY ROUTING
  // ==========================================

  // WAREHOUSES
  app.get("/api/warehouses", (req, res) => {
    try {
      const list = warehouseRepo.getAll();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/warehouses", (req, res) => {
    try {
      const created = warehouseRepo.create(req.body);
      auditRepo.log("admin", "create_warehouse", `انبار جدید تعریف شد: ${created.name} (${created.code})`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/warehouses/:id", (req, res) => {
    try {
      warehouseRepo.update(req.params.id, req.body);
      auditRepo.log("admin", "update_warehouse", `انبار با شناسه ${req.params.id} ویرایش شد.`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/warehouses/:id", (req, res) => {
    try {
      warehouseRepo.delete(req.params.id);
      auditRepo.log("admin", "delete_warehouse", `انبار حذف گردید. شناسه: ${req.params.id}`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // STOCK STATUS (BALANCES)
  app.get("/api/inventory/balances", (req, res) => {
    try {
      const warehouseId = req.query.warehouseId as string;
      const productId = req.query.productId as string;
      const list = warehouseRepo.getStockBalances(warehouseId || undefined, productId || undefined);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // KARDEX LEDGER
  app.get("/api/inventory/kardex", (req, res) => {
    try {
      const productId = req.query.productId as string;
      const warehouseId = req.query.warehouseId as string;
      if (!productId) {
        return res.status(400).json({ error: "شناسه کالا (productId) اجباری است." });
      }
      const list = warehouseRepo.getProductKardex(productId, warehouseId || undefined);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // WAREHOUSE TRANSFERS
  app.get("/api/inventory/transfers", (req, res) => {
    try {
      const list = warehouseRepo.getTransfers();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/inventory/transfers", (req, res) => {
    try {
      const created = warehouseRepo.executeTransfer(req.body);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // STOCK ADJUSTMENTS
  app.get("/api/inventory/adjustments", (req, res) => {
    try {
      const list = warehouseRepo.getAdjustments();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/inventory/adjustments", (req, res) => {
    try {
      const created = warehouseRepo.executeAdjustment(req.body);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // MOVEMENTS LIST
  app.get("/api/inventory/movements", (req, res) => {
    try {
      const type = req.query.type as string;
      const list = warehouseRepo.getMovements(type || undefined);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // PHYSIC COUNTING (ANBARGARDANI)
  app.get("/api/inventory/counts", (req, res) => {
    try {
      const list = warehouseRepo.getInventoryCounts();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/inventory/counts", (req, res) => {
    try {
      const { warehouseId, countDate } = req.body;
      if (!warehouseId) {
        return res.status(400).json({ error: "انتخاب انبار الزامی است." });
      }
      const created = warehouseRepo.createInventoryCount(warehouseId, countDate);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/inventory/counts/:id/items", (req, res) => {
    try {
      const list = warehouseRepo.getCountItems(req.params.id);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/inventory/counts/items/:id", (req, res) => {
    try {
      const { physicalQty } = req.body;
      warehouseRepo.updateCountPhysicalItem(req.params.id, Number(physicalQty) || 0);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/inventory/counts/:id/complete", (req, res) => {
    try {
      warehouseRepo.completeInventoryCount(req.params.id, "admin");
      auditRepo.log("admin", "complete_inventory_count", `سند انبارگردانی شناسه ${req.params.id} با موفقیت نهایی و تعدیل شد.`);
      res.json({ success: true, message: "انبارگردانی دوره نهایی و ثبت سیستمی گردید." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // INVENTORY VALUATION REPORT (FIFO & AVERAGE)
  app.get("/api/inventory/valuation", (req, res) => {
    try {
      const warehouseId = req.query.warehouseId as string;
      const list = warehouseRepo.getInventoryValuation(warehouseId || undefined);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // SALES INVOICES
  app.get("/api/sales-invoices", (req, res) => {
    try {
      const type = req.query.invoice_type === "pre_invoice" ? "pre_invoice" : "invoice";
      const list = invoiceRepo.getSalesInvoices(type);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/sales-invoices", (req, res) => {
    try {
      const created = invoiceRepo.createSalesInvoice(req.body);
      const isPre = req.body.invoice_type === "pre_invoice";
      auditRepo.log("admin", isPre ? "create_pre_invoice" : "create_sales_invoice", 
        `${isPre ? "پیش‌فاکتور" : "فاکتور فروش"} جدید صادر شد شماره: ${created.invoice_number}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/sales-invoices/pre-invoices/:id/convert", (req, res) => {
    try {
      const converted = invoiceRepo.convertPreInvoice(req.params.id);
      auditRepo.log("admin", "convert_pre_invoice", `پیش‌فاکتور به فاکتور فروش رسمی تبدیل شد شماره جدید: ${converted.invoice_number}`);
      res.json(converted);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/sales-invoices/pre-invoices/:id/cancel", (req, res) => {
    try {
      invoiceRepo.cancelPreInvoice(req.params.id);
      auditRepo.log("admin", "cancel_pre_invoice", `پیش‌فاکتور لغو گردید شناسه: ${req.params.id}`);
      res.json({ success: true, message: "پیش‌فاکتور لغوشده و حذف گردید." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // SALES RETURNS
  app.get("/api/sales-returns", (req, res) => {
    try {
      const list = invoiceRepo.getSalesReturns();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/sales-returns", (req, res) => {
    try {
      const created = invoiceRepo.createSalesReturn(req.body);
      auditRepo.log("admin", "create_sales_return", `رسید مرجوعی کالا صادر شد شماره: ${created.return_number}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // CUSTOMER ORDERS
  app.get("/api/customer-orders", (req, res) => {
    try {
      const list = invoiceRepo.getCustomerOrders();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/customer-orders", (req, res) => {
    try {
      const created = invoiceRepo.createCustomerOrder(req.body);
      auditRepo.log("admin", "create_customer_order", `سفارش مشتری جدید ثبت شد شماره سفارش: ${created.order_number}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/customer-orders/:id/status", (req, res) => {
    try {
      const { status } = req.body;
      invoiceRepo.updateOrderStatus(req.params.id, status);
      auditRepo.log("admin", "update_order_status", `وضعیت سفارش مشتری به ${status} تغییر یافت.`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // DISCOUNT RULES
  app.get("/api/discount-rules", (req, res) => {
    try {
      const list = invoiceRepo.getDiscountRules();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/discount-rules", (req, res) => {
    try {
      const created = invoiceRepo.createDiscountRule(req.body);
      auditRepo.log("admin", "create_discount_rule", `قاعده تخفیف جدید تعریف شد نام: ${created.name}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/discount-rules/:id/toggle", (req, res) => {
    try {
      const { is_active } = req.body;
      invoiceRepo.toggleDiscountRule(req.params.id, is_active);
      auditRepo.log("admin", "toggle_discount_rule", `تغییر وضعیت فعال بودن قاعده تخفیف ثبت شد.`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/discount-rules/:id", (req, res) => {
    try {
      invoiceRepo.deleteDiscountRule(req.params.id);
      auditRepo.log("admin", "delete_discount_rule", `قاعده تخفیف حذف گردید.`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // SALES REPORTS
  app.get("/api/reports/sales/daily", (req, res) => {
    try {
      const data = invoiceRepo.getDailySales();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/reports/sales/monthly", (req, res) => {
    try {
      const data = invoiceRepo.getMonthlySales();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/reports/sales/customer", (req, res) => {
    try {
      const data = invoiceRepo.getCustomerSales();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/reports/sales/product", (req, res) => {
    try {
      const data = invoiceRepo.getProductSales();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/reports/sales/profit", (req, res) => {
    try {
      const data = invoiceRepo.getProfitReport();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/reports/sales/salesperson", (req, res) => {
    try {
      const data = invoiceRepo.getSalespersonPerformance();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // PURCHASE INVOICES
  app.get("/api/purchase-invoices", (req, res) => {
    try {
      const list = invoiceRepo.getPurchaseInvoices();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/purchase-invoices", (req, res) => {
    try {
      const created = invoiceRepo.createPurchaseInvoice(req.body);
      auditRepo.log("admin", "create_purchase_invoice", `فاکتور خرید جدید صادر شد شماره: ${created.invoice_number}`);
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // BACKUP OPERATIONS APIS
  app.get("/api/backups", (req, res) => {
    try {
      const list = backupService.listBackups();
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/backups", (req, res) => {
    try {
      const filepath = dbService.backup("Manual");
      const filename = path.basename(filepath);
      auditRepo.log("admin", "manual_backup", `تهیه نسخه پشتیبان دستی انجام شد: ${filename}`);
      res.status(201).json({ success: true, path: filepath, filename });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/backups/restore", (req, res) => {
    try {
      const { path: filepath } = req.body;
      if (!filepath) {
        return res.status(400).json({ error: "مسیر فایل پشتیبان خالی است" });
      }
      dbService.restore(filepath);
      // Reinitialize database connection safely
      dbService.initialize().then(() => {
        auditRepo.log("admin", "restore_backup", `بازیابی موفقیت‌آمیز نسخه پشتیبان از: ${path.basename(filepath)}`);
        res.json({ success: true, message: "پایگاه داده با موفقیت به زمان فایل پشتیبان بازیابی گردید." });
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // SYSTEM AUDIT LOGS API
  app.get("/api/audit-logs", (req, res) => {
    try {
      const limit = Number(req.query.limit) || 100;
      const logs = auditRepo.getLatest(limit);
      res.json(logs);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // VITE & FRONTEND INTEGRATION
  // ==========================================

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server starting on port ${PORT}`);
  });
}

startServer();
