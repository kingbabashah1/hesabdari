import { DatabaseService } from "../DatabaseService";
import { WarehouseRepository } from "./WarehouseRepository.js";

export interface InvoiceItem {
  id: string;
  product_id: string;
  name?: string; // product name cache option
  barcode?: string;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: number;
  total_price: number;
}

export interface DBInvoice {
  id: string;
  invoice_number: string;
  person_id: string;
  person_name?: string; // joined name
  date: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: "پرداخت شده" | "در انتظار پرداخت" | "لغو شده";
  items?: InvoiceItem[];
  created_at?: string;
  updated_at?: string;
  
  // added fields
  warehouse_id?: string;
  warehouse_name?: string;
  salesperson_name?: string;
  payment_method?: string;
  invoice_type?: "invoice" | "pre_invoice";
  description?: string;
}

export interface DBReturn {
  id: string;
  return_number: string;
  invoice_id: string;
  invoice_number?: string;
  person_id: string;
  person_name?: string;
  date: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  description: string;
  created_at?: string;
  items?: DBReturnItem[];
}

export interface DBReturnItem {
  id?: string;
  product_id: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  tax: number;
  discount: number;
  total_price: number;
}

export interface DBCustomerOrder {
  id: string;
  order_number: string;
  person_id: string;
  person_name?: string;
  date: string;
  total: number;
  status: "draft" | "approved" | "converted" | "cancelled";
  description: string;
  created_at?: string;
  items?: any[];
}

export interface DiscountRule {
  id: string;
  name: string;
  type: "percentage" | "fixed";
  value: number;
  min_invoice_amount: number;
  applies_to: "all" | "category" | "product";
  target_id?: string;
  target_name?: string;
  is_active: number;
  created_at?: string;
}

export class InvoiceRepository {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  /**
   * Auto generate sequential Invoice Number (Sales or Purchase)
   */
  private generateInvoiceNumber(type: "sales" | "purchase" | "return" | "order" | "pre_sales"): string {
    const table = 
      type === "sales" ? "sales_invoices" : 
      type === "purchase" ? "purchase_invoices" :
      type === "return" ? "sales_returns" :
      type === "order" ? "customer_orders" : "sales_invoices";

    const prefix = 
      type === "sales" ? "INV-" : 
      type === "purchase" ? "PUR-" :
      type === "return" ? "RET-" :
      type === "order" ? "ORD-" : "PINV-";

    let col = "invoice_number";
    if (type === "return") col = "return_number";
    if (type === "order") col = "order_number";

    let queryStr = `SELECT ${col} FROM ${table} `;
    if (type === "pre_sales") {
      queryStr += `WHERE invoice_type = 'pre_invoice' `;
    } else if (type === "sales") {
      queryStr += `WHERE invoice_type != 'pre_invoice' OR invoice_type IS NULL `;
    }
    queryStr += `ORDER BY created_at DESC LIMIT 1`;

    const list = this.dbService.query(queryStr);

    if (list.length === 0) {
      return `${prefix}10001`;
    }

    const lastNumStr = list[0][col];
    const numPart = parseInt(lastNumStr.replace(prefix, ""), 10);
    if (isNaN(numPart)) {
      return `${prefix}10001`;
    }
    return `${prefix}${numPart + 1}`;
  }

  /**
   * Create new Sales Invoice
   */
  public createSalesInvoice(invoice: Omit<DBInvoice, "id" | "invoice_number"> & { items: Omit<InvoiceItem, "id">[] }): DBInvoice {
    const id = "sinv_" + Math.random().toString(36).substr(2, 9);
    const isPreInvoice = invoice.invoice_type === "pre_invoice";
    const invoice_number = this.generateInvoiceNumber(isPreInvoice ? "pre_sales" : "sales");

    // Retrieve Customer details for Credit Check
    const persons = this.dbService.query(
      "SELECT first_name, last_name, opening_balance, credit_limit, role FROM persons WHERE id = :id",
      { id: invoice.person_id }
    );

    if (persons.length === 0) {
      throw new Error("شخص انتخاب شده یافت نشد.");
    }

    const customer = persons[0];

    // Credit limit check
    if (!isPreInvoice && customer.role === "مشتری" && customer.credit_limit > 0) {
      // current_balance represents their current balance (negative means debtor)
      // negative opening_balance means customer owes us money.
      // If we sell to them, opening_balance decreases further (more negative).
      const projectedBalance = (customer.opening_balance || 0) - invoice.total;
      
      // If payment is Credit (نسیه) or and they are going deeper in debt
      if (projectedBalance < 0 && Math.abs(projectedBalance) > customer.credit_limit) {
        throw new Error(
          `خطای سقف اعتبار: مجموع بدهی این مشتری با این فاکتور (${Math.abs(Math.round(projectedBalance)).toLocaleString()} تومان) از سقف اعتبار مجاز او (${customer.credit_limit.toLocaleString()} تومان) فراتر می‌رود.`
        );
      }
    }

    // Determine target warehouse ID (or system default)
    let whId = invoice.warehouse_id || "";
    if (!whId) {
      const firstWhList = this.dbService.query("SELECT id FROM warehouses WHERE deleted_at IS NULL LIMIT 1");
      if (firstWhList.length > 0) {
        whId = firstWhList[0].id;
      } else {
        whId = "wh_default";
        this.dbService.execute(
          `INSERT INTO warehouses (id, code, name, manager, address, description, is_active, created_at, updated_at)
           VALUES (:id, 'WH-MAIN', 'انبار مرکزی (سیستمی)', 'مدیر سیستم', 'دفتر پیش فرض', 'انبار سیستمی پیش پرداخت فاکتور مراجع', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          { id: whId }
        );
      }
    }

    // Insert into sales_invoices
    this.dbService.execute(
      `INSERT INTO sales_invoices (
        id, invoice_number, person_id, date, subtotal, tax, discount, total, status, 
        warehouse_id, salesperson_name, payment_method, invoice_type, description, created_at, updated_at
      ) VALUES (
        :id, :invoice_number, :person_id, :date, :subtotal, :tax, :discount, :total, :status,
        :warehouse_id, :salesperson_name, :payment_method, :invoice_type, :description, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )`,
      {
        id,
        invoice_number,
        person_id: invoice.person_id,
        date: invoice.date,
        subtotal: invoice.subtotal,
        tax: invoice.tax,
        discount: invoice.discount,
        total: invoice.total,
        status: invoice.status === "پرداخت شده" ? "PAID" : "PENDING",
        warehouse_id: whId,
        salesperson_name: invoice.salesperson_name || "مدیر فروش",
        payment_method: invoice.payment_method || "نقدی",
        invoice_type: invoice.invoice_type || "invoice",
        description: invoice.description || ""
      }
    );

    const savedItems: InvoiceItem[] = [];
    const warehouseRepo = new WarehouseRepository();

    for (const item of invoice.items) {
      const itemId = "sitem_" + Math.random().toString(36).substr(2, 9);
      
      this.dbService.execute(
        `INSERT INTO sales_invoice_items (
          id, invoice_id, product_id, quantity, unit_price, discount, tax, total_price, created_at, updated_at
        ) VALUES (
          :id, :invoice_id, :product_id, :qty, :unit_price, :discount, :tax, :total_price, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )`,
        {
          id: itemId,
          invoice_id: id,
          product_id: item.product_id,
          qty: item.quantity,
          unit_price: item.unit_price,
          discount: item.discount || 0,
          tax: item.tax || 0,
          total_price: item.total_price
        }
      );

      // Only reduce inventory if is REAL invoice (not pre-invoice/proforma)
      if (!isPreInvoice) {
        try {
          warehouseRepo.logMovement({
            product_id: item.product_id,
            warehouse_id: whId,
            from_warehouse_id: whId,
            to_warehouse_id: null,
            quantity: item.quantity,
            type: "Sales Exit",
            reference_id: id,
            document_number: invoice_number,
            description: `فروش فاکتور شماره: ${invoice_number} (انبار: ${whId})`,
            user_name: "admin"
          });
        } catch (err) {
          console.error("Failed to log inventory movement inside sales invoice", err);
        }
      }

      savedItems.push({
        ...item,
        id: itemId
      });
    }

    // Only adjust Customer balance if is REAL invoice (not pre-invoice/proforma)
    if (!isPreInvoice) {
      this.dbService.execute(
        `UPDATE persons 
         SET opening_balance = opening_balance - :amount 
         WHERE id = :person_id`,
        { amount: invoice.total, person_id: invoice.person_id }
      );
    }

    return {
      ...invoice,
      id,
      invoice_number,
      warehouse_id: whId,
      items: savedItems
    } as DBInvoice;
  }

  /**
   * Get all Sales Invoices
   */
  public getSalesInvoices(type: "invoice" | "pre_invoice" = "invoice"): DBInvoice[] {
    const rows = this.dbService.query(`
      SELECT s.*, p.first_name || ' ' || p.last_name as person_name, w.name as warehouse_name
      FROM sales_invoices s
      LEFT JOIN persons p ON s.person_id = p.id
      LEFT JOIN warehouses w ON s.warehouse_id = w.id
      WHERE s.deleted_at IS NULL AND s.invoice_type = :type
      ORDER BY s.created_at DESC
    `, { type });

    return rows.map((inv) => {
      const items = this.dbService.query(`
        SELECT i.*, p.name as name, p.barcode as barcode 
        FROM sales_invoice_items i
        LEFT JOIN products p ON i.product_id = p.id
        WHERE i.invoice_id = :id AND i.deleted_at IS NULL
      `, { id: inv.id });

      return {
        id: inv.id,
        invoice_number: inv.invoice_number,
        person_id: inv.person_id,
        person_name: inv.person_name || "بدون نام",
        date: inv.date,
        subtotal: inv.subtotal,
        tax: inv.tax,
        discount: inv.discount,
        total: inv.total,
        status: inv.status === "PAID" ? "پرداخت شده" : "در انتظار پرداخت",
        warehouse_id: inv.warehouse_id,
        warehouse_name: inv.warehouse_name || "لوکیشن پیش فرض",
        salesperson_name: inv.salesperson_name || "مدیر فروش",
        payment_method: inv.payment_method || "نقدی",
        invoice_type: inv.invoice_type || "invoice",
        description: inv.description || "",
        items: items as InvoiceItem[]
      } as DBInvoice;
    });
  }

  /**
   * Convert a pre-invoice (proforma) into a real sales invoice
   */
  public convertPreInvoice(id: string): DBInvoice {
    const rows = this.dbService.query(
      `SELECT * FROM sales_invoices WHERE id = :id AND invoice_type = 'pre_invoice' AND deleted_at IS NULL`,
      { id }
    );

    if (rows.length === 0) {
      throw new Error("پیش‌فاکتور انتخاب شده معتبر نمی‌باشد یا از قبل تبدیل گردیده است.");
    }

    const preInv = rows[0];

    // Fetch details
    const items = this.dbService.query(`
      SELECT * FROM sales_invoice_items WHERE invoice_id = :id AND deleted_at IS NULL
    `, { id });

    // Validate customer credit limit
    const persons = this.dbService.query(
      "SELECT first_name, last_name, opening_balance, credit_limit, role FROM persons WHERE id = :id",
      { id: preInv.person_id }
    );
    if (persons.length === 0) {
      throw new Error("شخص متصل به پیش‌فاکتور یافت نشد.");
    }
    const customer = persons[0];

    if (customer.role === "مشتری" && customer.credit_limit > 0) {
      const projectedBalance = (customer.opening_balance || 0) - preInv.total;
      if (projectedBalance < 0 && Math.abs(projectedBalance) > customer.credit_limit) {
        throw new Error(
          `تجاوز از سقف اعتبار: تبدیل پیش‌فاکتور مقدور نیست. بدهی نهایی مشتری (${Math.abs(Math.round(projectedBalance)).toLocaleString()} تومان) از سقف اعتبار وی بیشتر خواهد شد.`
        );
      }
    }

    // Regenerate real invoice number
    const nextInvoiceNumber = this.generateInvoiceNumber("sales");

    // Update sales_invoice record to 'invoice' type
    this.dbService.execute(`
      UPDATE sales_invoices
      SET invoice_type = 'invoice',
          invoice_number = :invoice_number,
          status = 'PAID',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = :id
    `, { id, invoice_number: nextInvoiceNumber });

    // Deduct stock via warehouse repository
    const warehouseRepo = new WarehouseRepository();
    const whId = preInv.warehouse_id || "wh_default";

    for (const item of items) {
      try {
        warehouseRepo.logMovement({
          product_id: item.product_id,
          warehouse_id: whId,
          from_warehouse_id: whId,
          to_warehouse_id: null,
          quantity: item.quantity,
          type: "Sales Exit",
          reference_id: id,
          document_number: nextInvoiceNumber,
          description: `تبدیل پیش فاکتور شماره ${preInv.invoice_number} به فاکتور رسمی`,
          user_name: "admin"
        });
      } catch (err) {
        console.error("Error updating inventory layers during conversion", err);
      }
    }

    // Adjust balance
    this.dbService.execute(
      `UPDATE persons 
       SET opening_balance = opening_balance - :amount 
       WHERE id = :person_id`,
      { amount: preInv.total, person_id: preInv.person_id }
    );

    return {
      ...preInv,
      invoice_number: nextInvoiceNumber,
      invoice_type: "invoice",
      status: "پرداخت شده"
    } as any;
  }

  /**
   * Delete or Cancel pre-invoice
   */
  public cancelPreInvoice(id: string): void {
    this.dbService.execute(`
      UPDATE sales_invoices
      SET status = 'CANCELLED', deleted_at = CURRENT_TIMESTAMP
      WHERE id = :id AND invoice_type = 'pre_invoice'
    `, { id });
  }

  /**
   * Create Sales Return
   */
  public createSalesReturn(ret: Omit<DBReturn, "id" | "return_number"> & { items: DBReturnItem[] }): DBReturn {
    const id = "ret_" + Math.random().toString(36).substr(2, 9);
    const return_number = this.generateInvoiceNumber("return");

    // Insert return doc
    this.dbService.execute(`
      INSERT INTO sales_returns (
        id, return_number, invoice_id, person_id, date, subtotal, tax, discount, total, description, created_at, updated_at
      ) VALUES (
        :id, :return_number, :invoice_id, :person_id, :date, :subtotal, :tax, :discount, :total, :description, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
    `, {
      id,
      return_number,
      invoice_id: ret.invoice_id,
      person_id: ret.person_id,
      date: ret.date,
      subtotal: ret.subtotal,
      tax: ret.tax,
      discount: ret.discount,
      total: ret.total,
      description: ret.description || ""
    });

    const warehouseRepo = new WarehouseRepository();
    
    // Obtain warehouse from invoice
    let whId = "wh_default";
    const whQuery = this.dbService.query(
      "SELECT warehouse_id FROM sales_invoices WHERE id = :id",
      { id: ret.invoice_id }
    );
    if (whQuery.length > 0 && whQuery[0].warehouse_id) {
      whId = whQuery[0].warehouse_id;
    }

    for (const item of ret.items) {
      const itemId = "ritem_" + Math.random().toString(36).substr(2, 9);
      
      this.dbService.execute(`
        INSERT INTO sales_return_items (
          id, return_id, product_id, quantity, unit_price, tax, discount, total_price, created_at, updated_at
        ) VALUES (
          :id, :return_id, :product_id, :qty, :unit_price, :tax, :discount, :total, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
      `, {
        id: itemId,
        return_id: id,
        product_id: item.product_id,
        qty: item.quantity,
        unit_price: item.unit_price,
        tax: item.tax || 0,
        discount: item.discount || 0,
        total: item.total_price
      });

      // Stock restocking
      try {
        warehouseRepo.logMovement({
          product_id: item.product_id,
          warehouse_id: whId,
          from_warehouse_id: null,
          to_warehouse_id: whId,
          quantity: item.quantity,
          type: "Return From Customer",
          reference_id: id,
          document_number: return_number,
          description: `برگشت کالا به انبار، رسید مرجوعی: ${return_number}`,
          user_name: "admin"
        });
      } catch (err) {
        console.error("Failed to restore stock on sales return", err);
      }
    }

    // Refund customer balance (increase balance)
    this.dbService.execute(`
      UPDATE persons 
      SET opening_balance = opening_balance + :total 
      WHERE id = :person_id
    `, { total: ret.total, person_id: ret.person_id });

    return {
      ...ret,
      id,
      return_number
    };
  }

  /**
   * Get all Sales Returns
   */
  public getSalesReturns(): DBReturn[] {
    const rows = this.dbService.query(`
      SELECT r.*, p.first_name || ' ' || p.last_name as person_name, s.invoice_number
      FROM sales_returns r
      LEFT JOIN persons p ON r.person_id = p.id
      LEFT JOIN sales_invoices s ON r.invoice_id = s.id
      WHERE r.deleted_at IS NULL
      ORDER BY r.created_at DESC
    `);

    return rows.map((ret) => {
      const items = this.dbService.query(`
        SELECT r.*, p.name as product_name
        FROM sales_return_items r
        LEFT JOIN products p ON r.product_id = p.id
        WHERE r.return_id = :id AND r.deleted_at IS NULL
      `, { id: ret.id });

      return {
        ...ret,
        person_name: ret.person_name || "بدون نام",
        invoice_number: ret.invoice_number || "سایر",
        items
      };
    });
  }

  /**
   * Create Customer Order
   */
  public createCustomerOrder(ord: { person_id: string, date: string, total: number, status: string, description: string, items: any[] }): DBCustomerOrder {
    const id = "ord_" + Math.random().toString(36).substr(2, 9);
    const order_number = this.generateInvoiceNumber("order");

    this.dbService.execute(`
      INSERT INTO customer_orders (
        id, order_number, person_id, date, total, status, description, created_at, updated_at
      ) VALUES (
        :id, :order_number, :person_id, :date, :total, :status, :description, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
    `, {
      id,
      order_number,
      person_id: ord.person_id,
      date: ord.date,
      total: ord.total,
      status: ord.status || "draft",
      description: ord.description || ""
    });

    for (const item of ord.items) {
      const itemId = "oitem_" + Math.random().toString(36).substr(2, 9);
      this.dbService.execute(`
        INSERT INTO customer_order_items (
          id, order_id, product_id, quantity, unit_price, total_price, created_at, updated_at
        ) VALUES (
          :id, :order_id, :product_id, :qty, :price, :total, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
      `, {
        id: itemId,
        order_id: id,
        product_id: item.product_id,
        qty: item.quantity,
        price: item.unit_price,
        total: item.total_price
      });
    }

    return {
      id,
      order_number,
      person_id: ord.person_id,
      date: ord.date,
      total: ord.total,
      status: ord.status as any,
      description: ord.description
    };
  }

  /**
   * Get Customer Orders
   */
  public getCustomerOrders(): DBCustomerOrder[] {
    const rows = this.dbService.query(`
      SELECT o.*, p.first_name || ' ' || p.last_name as person_name
      FROM customer_orders o
      LEFT JOIN persons p ON o.person_id = p.id
      WHERE o.deleted_at IS NULL
      ORDER BY o.created_at DESC
    `);

    return rows.map((order) => {
      const items = this.dbService.query(`
        SELECT i.*, p.name as product_name
        FROM customer_order_items i
        LEFT JOIN products p ON i.product_id = p.id
        WHERE i.order_id = :id AND i.deleted_at IS NULL
      `, { id: order.id });

      return {
        ...order,
        person_name: order.person_name || "مشتری نامشخص",
        items
      };
    });
  }

  /**
   * Update order status
   */
  public updateOrderStatus(id: string, status: string): void {
    this.dbService.execute(`
      UPDATE customer_orders SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id
    `, { id, status });
  }

  /**
   * Discount Rules Engine
   */
  public getDiscountRules(): DiscountRule[] {
    return this.dbService.query(`
      SELECT d.*, 
        CASE 
          WHEN d.applies_to = 'category' THEN c.name
          WHEN d.applies_to = 'product' THEN p.name
          ELSE 'کل فاکتور'
        END as target_name
      FROM discount_rules d
      LEFT JOIN categories c ON d.target_id = c.id AND d.applies_to = 'category'
      LEFT JOIN products p ON d.target_id = p.id AND d.applies_to = 'product'
      WHERE d.deleted_at IS NULL
      ORDER BY d.created_at DESC
    `);
  }

  public createDiscountRule(rule: Omit<DiscountRule, "id">): DiscountRule {
    const id = "disc_" + Math.random().toString(36).substr(2, 9);
    
    this.dbService.execute(`
      INSERT INTO discount_rules (
        id, name, type, value, min_invoice_amount, applies_to, target_id, is_active, created_at, updated_at
      ) VALUES (
        :id, :name, :type, :value, :min_invoice_amount, :applies_to, :target_id, :is_active, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
    `, {
      id,
      name: rule.name,
      type: rule.type,
      value: rule.value,
      min_invoice_amount: rule.min_invoice_amount || 0,
      applies_to: rule.applies_to,
      target_id: rule.target_id || null,
      is_active: rule.is_active || 1
    });

    return {
      ...rule,
      id
    };
  }

  public toggleDiscountRule(id: string, is_active: number): void {
    this.dbService.execute(`
      UPDATE discount_rules SET is_active = :is_active, updated_at = CURRENT_TIMESTAMP WHERE id = :id
    `, { id, is_active });
  }

  public deleteDiscountRule(id: string): void {
    this.dbService.execute(`
      UPDATE discount_rules SET deleted_at = CURRENT_TIMESTAMP WHERE id = :id
    `, { id });
  }

  /**
   * Purchase Invoice Creation
   */
  public createPurchaseInvoice(invoice: Omit<DBInvoice, "id" | "invoice_number"> & { items: Omit<InvoiceItem, "id">[] }): DBInvoice {
    const id = "pinv_" + Math.random().toString(36).substr(2, 9);
    const invoice_number = this.generateInvoiceNumber("purchase");

    this.dbService.execute(
      `INSERT INTO purchase_invoices (
        id, invoice_number, person_id, date, subtotal, tax, discount, total, status, created_at, updated_at
      ) VALUES (
        :id, :invoice_number, :person_id, :date, :subtotal, :tax, :discount, :total, :status, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )`,
      {
        id,
        invoice_number,
        person_id: invoice.person_id,
        date: invoice.date,
        subtotal: invoice.subtotal,
        tax: invoice.tax,
        discount: invoice.discount,
        total: invoice.total,
        status: invoice.status === "پرداخت شده" ? "PAID" : "PENDING"
      }
    );

    const warehouseRepo = new WarehouseRepository();
    const firstWhList = this.dbService.query("SELECT id FROM warehouses WHERE deleted_at IS NULL LIMIT 1");
    let whId = "";
    if (firstWhList.length > 0) {
      whId = firstWhList[0].id;
    } else {
      whId = "wh_default";
      this.dbService.execute(
        `INSERT INTO warehouses (id, code, name, manager, address, description, is_active, created_at, updated_at)
         VALUES (:id, 'WH-MAIN', 'انبار مرکزی (سیستمی)', 'مدیر سیستم', 'دفتر پیش فرض', 'انبار سیستمی پیش پرداخت فاکتور مراجع', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        { id: whId }
      );
    }

    const savedItems: InvoiceItem[] = [];
    for (const item of invoice.items) {
      const itemId = "pitem_" + Math.random().toString(36).substr(2, 9);
      
      this.dbService.execute(
        `INSERT INTO purchase_invoice_items (
          id, invoice_id, product_id, quantity, unit_price, total_price, created_at, updated_at
        ) VALUES (
          :id, :invoice_id, :product_id, :qty, :unit_price, :total_price, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )`,
        {
          id: itemId,
          invoice_id: id,
          product_id: item.product_id,
          qty: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price
        }
      );

      try {
        warehouseRepo.logMovement({
          product_id: item.product_id,
          warehouse_id: whId,
          from_warehouse_id: null,
          to_warehouse_id: whId,
          quantity: item.quantity,
          type: "Purchase Entry",
          reference_id: id,
          document_number: invoice_number,
          description: `خرید فاکتور شماره: ${invoice_number}`,
          unit_cost: item.unit_price,
          user_name: "admin"
        });
      } catch (err) {
        console.error("Failed to log inventory movement inside purchase invoice", err);
      }

      savedItems.push({
        ...item,
        id: itemId
      } as InvoiceItem);
    }

    // Adjust Supplier balance (credits increase creditor status)
    this.dbService.execute(
      `UPDATE persons 
       SET opening_balance = opening_balance + :amount 
       WHERE id = :person_id`,
      { amount: invoice.total, person_id: invoice.person_id }
    );

    return {
      ...invoice,
      id,
      invoice_number,
      items: savedItems
    } as DBInvoice;
  }

  public getPurchaseInvoices(): DBInvoice[] {
    const rows = this.dbService.query(`
      SELECT s.*, p.first_name || ' ' || p.last_name as person_name 
      FROM purchase_invoices s
      LEFT JOIN persons p ON s.person_id = p.id
      WHERE s.deleted_at IS NULL
      ORDER BY s.created_at DESC
    `);

    return rows.map((inv) => {
      const items = this.dbService.query(`
        SELECT i.*, p.name as name, p.barcode as barcode 
        FROM purchase_invoice_items i
        LEFT JOIN products p ON i.product_id = p.id
        WHERE i.invoice_id = :id AND i.deleted_at IS NULL
      `, { id: inv.id });

      return {
        id: inv.id,
        invoice_number: inv.invoice_number,
        person_id: inv.person_id,
        person_name: inv.person_name || "بدون نام",
        date: inv.date,
        subtotal: inv.subtotal,
        tax: inv.tax,
        discount: inv.discount,
        total: inv.total,
        status: inv.status === "PAID" ? "پرداخت شده" : "در انتظار پرداخت",
        items: items as InvoiceItem[]
      } as DBInvoice;
    });
  }

  /**
   * Register financial receipts (money coming in - decreases debtor balance)
   */
  public createReceipt(personId: string, amount: number, date: string, type: string, description: string): void {
    const id = "rcp_" + Math.random().toString(36).substr(2, 9);
    this.dbService.execute(`
      INSERT INTO receipts (id, person_id, amount, date, type, description, created_at, updated_at)
      VALUES (:id, :person_id, :amount, :date, :type, :desc, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `, { id, person_id: personId, amount, date, type, desc: description });

    this.dbService.execute(`
      UPDATE persons SET opening_balance = opening_balance + :amount WHERE id = :id
    `, { amount, id: personId });
  }

  /**
   * Register financial payment (money going out - decreases supplier credit)
   */
  public createPayment(personId: string, amount: number, date: string, type: string, description: string): void {
    const id = "pay_" + Math.random().toString(36).substr(2, 9);
    this.dbService.execute(`
      INSERT INTO payments (id, person_id, amount, date, type, description, created_at, updated_at)
      VALUES (:id, :person_id, :amount, :date, :type, :desc, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `, { id, person_id: personId, amount, date, type, desc: description });

    this.dbService.execute(`
      UPDATE persons SET opening_balance = opening_balance - :amount WHERE id = :id
    `, { amount, id: personId });
  }

  // ==========================================================
  // REPORTS QUERIES
  // ==========================================================

  public getDailySales(): any[] {
    return this.dbService.query(`
      SELECT date, COUNT(*) as count, SUM(total) as amount, SUM(discount) as discount, SUM(tax) as tax
      FROM sales_invoices
      WHERE deleted_at IS NULL AND invoice_type != 'pre_invoice'
      GROUP BY date
      ORDER BY date DESC
      LIMIT 30
    `);
  }

  public getMonthlySales(): any[] {
    return this.dbService.query(`
      SELECT SUBSTR(date, 1, 7) as month, COUNT(*) as count, SUM(total) as amount
      FROM sales_invoices
      WHERE deleted_at IS NULL AND invoice_type != 'pre_invoice'
      GROUP BY month
      ORDER BY month DESC
      LIMIT 12
    `);
  }

  public getCustomerSales(): any[] {
    return this.dbService.query(`
      SELECT p.id, p.first_name || ' ' || p.last_name as name, COUNT(s.id) as count, SUM(s.total) as total_amount
      FROM sales_invoices s
      INNER JOIN persons p ON s.person_id = p.id
      WHERE s.deleted_at IS NULL AND s.invoice_type != 'pre_invoice'
      GROUP BY p.id
      ORDER BY total_amount DESC
    `);
  }

  public getProductSales(): any[] {
    return this.dbService.query(`
      SELECT p.id, p.name, p.sku, SUM(i.quantity) as quantity, SUM(i.total_price) as total_amount
      FROM sales_invoice_items i
      INNER JOIN products p ON i.product_id = p.id
      INNER JOIN sales_invoices s ON i.invoice_id = s.id
      WHERE i.deleted_at IS NULL AND s.deleted_at IS NULL AND s.invoice_type != 'pre_invoice'
      GROUP BY p.id
      ORDER BY quantity DESC
    `);
  }

  public getProfitReport(): any {
    // Basic calculation based on selling price and average costing in movements
    const salesTotal = this.dbService.query(`
      SELECT SUM(total) as revenue FROM sales_invoices WHERE deleted_at IS NULL AND invoice_type != 'pre_invoice'
    `)[0]?.revenue || 0;

    const costs = this.dbService.query(`
      SELECT SUM(quantity * unit_cost) as total_cost 
      FROM inventory_movements 
      WHERE type = 'Sales Exit' AND deleted_at IS NULL
    `)[0]?.total_cost || 0;

    return {
      revenue: salesTotal,
      costOfGoodsSold: costs,
      grossProfit: salesTotal - costs
    };
  }

  public getSalespersonPerformance(): any[] {
    return this.dbService.query(`
      SELECT salesperson_name, COUNT(*) as count, SUM(total) as amount
      FROM sales_invoices
      WHERE deleted_at IS NULL AND invoice_type != 'pre_invoice'
      GROUP BY salesperson_name
      ORDER BY amount DESC
    `);
  }
}
