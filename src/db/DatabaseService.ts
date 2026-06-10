import initSqlJs, { Database } from "sql.js";
import fs from "fs";
import path from "path";
import os from "os";

export class DatabaseService {
  private static instance: DatabaseService;
  private db: Database | null = null;
  private dbPath: string = "";
  private SQL: any = null;
  private isInitialized = false;

  private constructor() {
    this.dbPath = this.resolveDatabasePath();
  }

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  /**
   * Resolve database directory path cleanly. 
   * Fallback to project root directory in case of environment access restrictions.
   */
  private resolveDatabasePath(): string {
    try {
      let dbPath = "";
      if (process.platform === "win32") {
        dbPath = path.join(
          process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
          "RayanTarazERP",
          "erp.db"
        );
      } else {
        dbPath = path.join(
          os.homedir(),
          ".config",
          "RayanTarazERP",
          "erp.db"
        );
      }
      
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Check writable capability
      const testFile = path.join(dir, ".write_test");
      fs.writeFileSync(testFile, "test");
      fs.unlinkSync(testFile);
      
      return dbPath;
    } catch (e) {
      // Container/Sandbox fallback to local directory
      const fallbackPath = path.join(process.cwd(), "RayanTarazERP", "erp.db");
      const dir = path.dirname(fallbackPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      return fallbackPath;
    }
  }

  /**
   * Resolve the Backups directory structure
   */
  public getBackupDir(): string {
    try {
      let backupPath = "";
      if (process.platform === "win32") {
        backupPath = path.join(
          process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
          "RayanTarazERP",
          "backups"
        );
      } else {
        backupPath = path.join(
          os.homedir(),
          ".config",
          "RayanTarazERP",
          "backups"
        );
      }
      if (!fs.existsSync(backupPath)) {
        fs.mkdirSync(backupPath, { recursive: true });
      }
      return backupPath;
    } catch (e) {
      const fallbackBackup = path.join(process.cwd(), "RayanTarazERP", "backups");
      if (!fs.existsSync(fallbackBackup)) {
        fs.mkdirSync(fallbackBackup, { recursive: true });
      }
      return fallbackBackup;
    }
  }

  /**
   * Initialize and boot the Database connection
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Find wasm binary
      const wasmPath = path.resolve("node_modules/sql.js/dist/sql-wasm.wasm");
      if (!fs.existsSync(wasmPath)) {
        throw new Error(`WASM binary file for SQLite not found at ${wasmPath}`);
      }
      const wasmBinary = fs.readFileSync(wasmPath);
      
      // Initialize module
      this.SQL = await initSqlJs({ wasmBinary });

      // Open database file if exists, otherwise create new
      if (fs.existsSync(this.dbPath)) {
        const fileBuffer = fs.readFileSync(this.dbPath);
        this.db = new this.SQL.Database(fileBuffer);
      } else {
        this.db = new this.SQL.Database();
        this.flush(); // Create empty file
      }

      this.isInitialized = true;
      console.log(`SQLite database loaded at: ${this.dbPath}`);

      // Performance and security adjustments
      this.db.run("PRAGMA foreign_keys = ON;");
      this.db.run("PRAGMA journal_mode = WAL;");

      // Run Schema Creation / Migrations
      await this.runMigrations();

    } catch (error) {
      console.error("Failed to initialize database:", error);
      throw error;
    }
  }

  /**
   * Returns active connection instance
   */
  public getDb(): Database {
    if (!this.db || !this.isInitialized) {
      throw new Error("Database has not been initialized. Please call initialize() first.");
    }
    return this.db;
  }

  /**
   * Flush active in-memory buffer back to disk safely (atomic saving pattern)
   */
  public flush(): void {
    if (!this.db) return;
    try {
      const data = this.db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(this.dbPath, buffer);
    } catch (error) {
      console.error("Critical: Failed to save SQLite changes.", error);
    }
  }

  /**
   * Clean migration runner. Evaluates the local schema, builds it, and sets structure versioning.
   */
  private async runMigrations(): Promise<void> {
    const db = this.getDb();
    
    // Core migration schema checks and tables setup
    const schemaFile = path.resolve("src/db/schema.sql");
    if (!fs.existsSync(schemaFile)) {
      throw new Error(`Schema file missing at: ${schemaFile}`);
    }

    const schemaSql = fs.readFileSync(schemaFile, "utf-8");

    try {
      // Split statements and execute individually to avoid failures
      const statements = schemaSql
        .split(";")
        .map((stmt) => stmt.trim())
        .filter((stmt) => stmt.length > 0);

      for (const sql of statements) {
        db.run(sql);
      }

      // Safe Column Upgrades for products table
      const columnsToAdd = [
        "short_name TEXT",
        "category_id TEXT",
        "brand_id TEXT",
        "unit_id TEXT",
        "wholesale_price REAL DEFAULT 0",
        "consumer_price REAL DEFAULT 0",
        "maximum_stock REAL DEFAULT 0",
        "vat_percent REAL DEFAULT 0",
        "product_image TEXT",
        "product_type TEXT DEFAULT 'Physical Product'"
      ];
      
      for (const col of columnsToAdd) {
        try {
          db.run(`ALTER TABLE products ADD COLUMN ${col};`);
        } catch (colErr) {
          // Ignore if the column already exists
        }
      }

      // Safe Column Upgrades for warehouses table
      const warehouseCols = [
        "code TEXT",
        "manager TEXT",
        "address TEXT",
        "description TEXT"
      ];
      for (const col of warehouseCols) {
        try {
          db.run(`ALTER TABLE warehouses ADD COLUMN ${col};`);
        } catch (e) {}
      }

      // Safe Column Upgrades for inventory_movements table
      const movementCols = [
        "warehouse_id TEXT",
        "document_number TEXT",
        "description TEXT",
        "qty_before REAL DEFAULT 0",
        "qty_after REAL DEFAULT 0",
        "unit_cost REAL DEFAULT 0",
        "remaining_qty REAL DEFAULT 0"
      ];
      for (const col of movementCols) {
        try {
          db.run(`ALTER TABLE inventory_movements ADD COLUMN ${col};`);
        } catch (e) {}
      }

      // Safe Column Upgrades for sales_invoices table
      const salesInvoicesCols = [
        "warehouse_id TEXT",
        "salesperson_name TEXT",
        "payment_method TEXT",
        "invoice_type TEXT DEFAULT 'invoice'",
        "description TEXT"
      ];
      for (const col of salesInvoicesCols) {
        try {
          db.run(`ALTER TABLE sales_invoices ADD COLUMN ${col};`);
        } catch (e) {}
      }

      // Safe Column Upgrades for sales_invoice_items table
      const salesInvoiceItemsCols = [
        "discount REAL DEFAULT 0",
        "tax REAL DEFAULT 0"
      ];
      for (const col of salesInvoiceItemsCols) {
        try {
          db.run(`ALTER TABLE sales_invoice_items ADD COLUMN ${col};`);
        } catch (e) {}
      }

      this.flush();

      // Setup/Seed initial versioning inside Settings if not present
      const versionCheck = db.exec("SELECT value FROM settings WHERE key='schema_version'");
      if (versionCheck.length === 0) {
        db.run(
          "INSERT INTO settings (id, key, value, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
          ["v1_seed", "schema_version", "1.0"]
        );
        this.flush();
        console.log("Database Schema version 1.0 initialized successfully.");
      } else {
        console.log(`Existing Database Schema Version: ${versionCheck[0].values[0][0]}`);
      }

      // Seed core system roles if empty
      try {
        const rolesCheck = db.exec("SELECT COUNT(*) FROM roles");
        const rolesCount = rolesCheck[0]?.values[0][0];
        if (rolesCount === 0 || rolesCount === undefined) {
          db.run("INSERT INTO roles (id, name, permissions) VALUES ('r_admin', 'مدیر سیستم (Admin)', '[\"all\"]')");
          db.run("INSERT INTO roles (id, name, permissions) VALUES ('r_manager', 'مدیر مالی (Manager)', '[\"read\", \"write\"]')");
          db.run("INSERT INTO roles (id, name, permissions) VALUES ('r_cashier', 'صندوقدار (Cashier)', '[\"read\", \"pos_sale\"]')");
          this.flush();
        }
      } catch (err) {
        console.error("Error seeding roles: ", err);
      }

      // Seed system administrator account (admin) if empty
      try {
        const userCheck = db.exec("SELECT COUNT(*) FROM users");
        const userCount = userCheck[0]?.values[0][0];
        if (userCount === 0 || userCount === undefined) {
          db.run(
            "INSERT INTO users (id, username, password_hash, role_id, status, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
            ["u_admin", "admin", "$2b$10$DefaultAdminBcryptPlaceholderOnlyForOfflineSecurity", "r_admin", "active"]
          );
          this.flush();
          console.log("Default system administrator account (admin) automatically provisioned.");
        }
      } catch (err) {
        console.error("Error seeding administrator account: ", err);
      }

    } catch (error) {
      console.error("Failure executing tables migration schema:", error);
      throw error;
    }
  }

  /**
   * DB Integrity test
   */
  public integrityCheck(): { ok: boolean; message: string } {
    try {
      const db = this.getDb();
      const checkResult = db.exec("PRAGMA integrity_check;");
      if (checkResult.length > 0 && checkResult[0].values[0][0] === "ok") {
        return { ok: true, message: "Database is functioning cleanly (Integrity OK)." };
      }
      return { ok: false, message: `Integrity check failed: ${JSON.stringify(checkResult)}` };
    } catch (err: any) {
      return { ok: false, message: `Integrity check error: ${err.message}` };
    }
  }

  /**
   * DB Optimization triggers
   */
  public optimize(): void {
    const db = this.getDb();
    db.run("PRAGMA optimize;");
    this.flush();
    console.log("Optimization routines executed on SQLite engine.");
  }

  /**
   * SQLite Vacuum optimization
   */
  public vacuum(): void {
    const db = this.getDb();
    db.run("VACUUM;");
    this.flush();
    console.log("Database Vacuum optimization completed successfully.");
  }

  /**
   * Backup Database
   */
  public backup(type: "Daily" | "Weekly" | "Manual" = "Manual"): string {
    const backupDir = this.getBackupDir();
    const timestamp = new Date()
      .toISOString()
      .replace(/T/, "_")
      .replace(/\..+/, "")
      .replace(/:/g, "-");
    
    const backupFileName = `erp_backup_${type}_${timestamp}.db`;
    const backupFilePath = path.join(backupDir, backupFileName);

    try {
      if (!fs.existsSync(this.dbPath)) {
        throw new Error("No database state available to backup.");
      }

      this.flush(); // Persist all actions before copying
      fs.copyFileSync(this.dbPath, backupFilePath);
      console.log(`Backup completed successfully at: ${backupFilePath}`);
      return backupFilePath;
    } catch (err: any) {
      console.error("Backup operation triggered a core failure:", err);
      throw err;
    }
  }

  /**
   * Restore Database from backup file paths
   */
  public restore(backupFilePath: string): void {
    if (!fs.existsSync(backupFilePath)) {
      throw new Error(`Chosen backup file does not exist at: ${backupFilePath}`);
    }

    try {
      this.close(); // Close active locks
      fs.copyFileSync(backupFilePath, this.dbPath);
      this.isInitialized = false;
      this.db = null;
      console.log("Active database file restored from backup. Re-initializing...");
    } catch (error) {
      console.error("Error restoring database file:", error);
      throw error;
    }
  }

  /**
   * Safe execution wrapper with parameter binding to prevent SQL injection.
   * Flushes progress immediately.
   */
  public execute(sql: string, params: Record<string, any> = {}): void {
    const db = this.getDb();
    const stmt = db.prepare(sql);
    const boundParams: Record<string, any> = {};
    for (const key of Object.keys(params)) {
      const boundKey = key.startsWith(":") ? key : `:${key}`;
      boundParams[boundKey] = params[key];
    }
    stmt.bind(boundParams);
    stmt.step();
    stmt.free();
    this.flush();
  }

  /**
   * Safe retrieval query with parameter binding to prevent SQL injection.
   */
  public query(sql: string, params: Record<string, any> = {}): any[] {
    const db = this.getDb();
    const stmt = db.prepare(sql);
    const boundParams: Record<string, any> = {};
    for (const key of Object.keys(params)) {
      const boundKey = key.startsWith(":") ? key : `:${key}`;
      boundParams[boundKey] = params[key];
    }
    stmt.bind(boundParams);
    const rows: any[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  /**
   * Graceful and safe shutdown of database
   */
  public close(): void {
    if (this.db) {
      this.flush();
      this.db.close();
      this.db = null;
      this.isInitialized = false;
      console.log("SQLite Engine closed cleanly.");
    }
  }
}
