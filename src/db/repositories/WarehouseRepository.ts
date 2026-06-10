import { DatabaseService } from "../DatabaseService";

export interface DBWarehouse {
  id: string;
  code: string;
  name: string;
  manager: string;
  address: string;
  description: string;
  is_active: number;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface DBInventoryBalance {
  id: string;
  warehouse_id: string;
  warehouse_name?: string;
  product_id: string;
  product_name?: string;
  product_code?: string;
  product_barcode?: string;
  qty: number;
  average_cost: number;
  created_at?: string;
  updated_at?: string;
}

export interface DBInventoryMovement {
  id: string;
  product_id: string;
  product_name?: string;
  from_warehouse_id?: string | null;
  from_warehouse_name?: string;
  to_warehouse_id?: string | null;
  to_warehouse_name?: string;
  warehouse_id?: string | null;
  warehouse_name?: string;
  quantity: number;
  type: string;
  reference_id: string;
  document_number: string;
  description: string;
  qty_before: number;
  qty_after: number;
  unit_cost: number;
  remaining_qty: number;
  created_at: string;
}

export interface DBWarehouseTransfer {
  id: string;
  transfer_number: string;
  source_warehouse_id: string;
  source_warehouse_name?: string;
  destination_warehouse_id: string;
  destination_warehouse_name?: string;
  product_id: string;
  product_name?: string;
  quantity: number;
  description: string;
  created_at: string;
}

export interface DBStockAdjustment {
  id: string;
  adjustment_number: string;
  warehouse_id: string;
  warehouse_name?: string;
  product_id: string;
  product_name?: string;
  adjustment_type: "positive" | "negative";
  quantity: number;
  reason: string;
  created_at: string;
}

export interface DBInventoryCount {
  id: string;
  count_number: string;
  warehouse_id: string;
  warehouse_name?: string;
  count_date: string;
  status: "draft" | "completed";
  created_at: string;
}

export interface DBInventoryCountItem {
  id: string;
  count_id: string;
  product_id: string;
  product_name?: string;
  product_code?: string;
  system_qty: number;
  physical_qty: number;
  difference_qty: number;
}

export class WarehouseRepository {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  /**
   * Get all active warehouses
   */
  public getAll(): DBWarehouse[] {
    return this.dbService.query(
      "SELECT * FROM warehouses WHERE deleted_at IS NULL ORDER BY code ASC"
    ) as DBWarehouse[];
  }

  /**
   * Find warehouse by id
   */
  public findById(id: string): DBWarehouse | null {
    const res = this.dbService.query(
      "SELECT * FROM warehouses WHERE id = :id AND deleted_at IS NULL",
      { id }
    );
    return res.length > 0 ? (res[0] as DBWarehouse) : null;
  }

  /**
   * Create new Warehouse
   */
  public create(warehouse: Omit<DBWarehouse, "id" | "is_active">): DBWarehouse {
    const id = "wh_" + Math.random().toString(36).substr(2, 9);
    const code = warehouse.code ? warehouse.code.trim() : "WH-" + Math.floor(100 + Math.random() * 900);
    const is_active = 1;

    this.dbService.execute(
      `INSERT INTO warehouses (id, code, name, manager, address, description, is_active, created_at, updated_at)
       VALUES (:id, :code, :name, :manager, :address, :description, :is_active, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      {
        id,
        code,
        name: warehouse.name,
        manager: warehouse.manager || "",
        address: warehouse.address || "",
        description: warehouse.description || "",
        is_active
      }
    );

    return {
      id,
      code,
      name: warehouse.name,
      manager: warehouse.manager || "",
      address: warehouse.address || "",
      description: warehouse.description || "",
      is_active
    };
  }

  /**
   * Update Warehouse details
   */
  public update(id: string, warehouse: Partial<DBWarehouse>): void {
    this.dbService.execute(
      `UPDATE warehouses 
       SET code = COALESCE(:code, code),
           name = COALESCE(:name, name),
           manager = COALESCE(:manager, manager),
           address = COALESCE(:address, address),
           description = COALESCE(:description, description),
           is_active = COALESCE(:is_active, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = :id`,
      {
        id,
        code: warehouse.code,
        name: warehouse.name,
        manager: warehouse.manager,
        address: warehouse.address,
        description: warehouse.description,
        is_active: warehouse.is_active
      }
    );
  }

  /**
   * Soft Delete Warehouse
   */
  public delete(id: string): void {
    this.dbService.execute(
      "UPDATE warehouses SET deleted_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id }
    );
  }

  /**
   * Get stock balances across warehouses with filtering options
   */
  public getStockBalances(warehouseId?: string, productId?: string): DBInventoryBalance[] {
    let sql = `
      SELECT ib.*, w.name as warehouse_name, p.name as product_name, p.code as product_code, p.barcode as product_barcode
      FROM inventory_balances ib
      JOIN warehouses w ON ib.warehouse_id = w.id
      JOIN products p ON ib.product_id = p.id
      WHERE ib.deleted_at IS NULL AND w.deleted_at IS NULL AND p.deleted_at IS NULL
    `;
    const params: Record<string, any> = {};

    if (warehouseId) {
      sql += " AND ib.warehouse_id = :wh_id";
      params.wh_id = warehouseId;
    }
    if (productId) {
      sql += " AND ib.product_id = :p_id";
      params.p_id = productId;
    }

    sql += " ORDER BY w.name ASC, p.name ASC";
    return this.dbService.query(sql, params) as DBInventoryBalance[];
  }

  /**
   * CORE INVENTORY ENGINE FUNCTION
   * All inventory changes MUST call logMovement to persist movements and keep state consistent
   */
  public logMovement(params: {
    product_id: string;
    warehouse_id: string;
    from_warehouse_id?: string | null;
    to_warehouse_id?: string | null;
    quantity: number; // Must be absolute non-negative quantity
    type: "Purchase Entry" | "Sales Exit" | "Warehouse Transfer" | "Manual Adjustment" | "Inventory Count Correction" | "Return From Customer" | "Return To Supplier";
    reference_id: string;
    document_number: string;
    description: string;
    unit_cost?: number; // Optional purchase cost for layer costing
    user_name?: string;
  }): string {
    const {
      product_id,
      warehouse_id,
      from_warehouse_id,
      to_warehouse_id,
      quantity,
      type,
      reference_id,
      document_number,
      description,
      unit_cost = 0,
      user_name = "admin"
    } = params;

    if (quantity <= 0) {
      throw new Error("مقدار دریافتی در تراکنش انبارداری باید بزرگتر از صفر باشد.");
    }

    // Determine direction
    const isAddingStock = ["Purchase Entry", "Return From Customer", "Inventory Count Correction", "Manual Adjustment", "Warehouse Transfer"].includes(type) && (!from_warehouse_id || to_warehouse_id === warehouse_id);
    const isDeductingStock = ["Sales Exit", "Return To Supplier", "Warehouse Transfer"].includes(type) && (from_warehouse_id === warehouse_id);

    // Get current balance in this warehouse
    const balanceRecords = this.dbService.query(
      "SELECT * FROM inventory_balances WHERE warehouse_id = :wh_id AND product_id = :p_id AND deleted_at IS NULL",
      { wh_id: warehouse_id, p_id: product_id }
    );

    let qtyBefore = 0;
    let oldAvgCost = 0;
    let balanceId = "";

    if (balanceRecords.length > 0) {
      qtyBefore = Number(balanceRecords[0].qty) || 0;
      oldAvgCost = Number(balanceRecords[0].average_cost) || 0;
      balanceId = balanceRecords[0].id;
    } else {
      balanceId = "bal_" + Math.random().toString(36).substr(2, 9);
      // Fetch default purchase price from products as seed cost
      const prodPrices = this.dbService.query("SELECT purchase_price FROM products WHERE id = :p_id", { p_id: product_id });
      oldAvgCost = prodPrices.length > 0 ? (Number(prodPrices[0].purchase_price) || 0) : 0;
    }

    let qtyAfter = qtyBefore;
    if (type === "Inventory Count Correction") {
      // In count correction, quantity parameter represents physical target qty, direction calculated on differences
      qtyAfter = quantity;
    } else if (isDeductingStock) {
      qtyAfter = qtyBefore - quantity;
    } else {
      qtyAfter = qtyBefore + quantity;
    }

    const netQuantityDiff = qtyAfter - qtyBefore;

    // Calculate Average Cost Layer if Purchase Entry
    let newAvgCost = oldAvgCost;
    if (type === "Purchase Entry" && unit_cost > 0) {
      const oldInvestment = qtyBefore * oldAvgCost;
      const newInvestment = quantity * unit_cost;
      if (qtyAfter > 0) {
        newAvgCost = (oldInvestment + newInvestment) / qtyAfter;
      } else {
        newAvgCost = unit_cost;
      }
    }

    // Save/Update Inventory Balances
    if (balanceRecords.length > 0) {
      this.dbService.execute(
        "UPDATE inventory_balances SET qty = :qty, average_cost = :avg_cost, updated_at = CURRENT_TIMESTAMP WHERE id = :id",
        { qty: qtyAfter, avg_cost: newAvgCost, id: balanceId }
      );
    } else {
      this.dbService.execute(
        `INSERT INTO inventory_balances (id, warehouse_id, product_id, qty, average_cost, created_at, updated_at)
         VALUES (:id, :wh_id, :p_id, :qty, :avg_cost, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        { id: balanceId, wh_id: warehouse_id, p_id: product_id, qty: qtyAfter, avg_cost: newAvgCost }
      );
    }

    // Maintain backwards compatibility with legacy `inventory` table
    const legacyInv = this.dbService.query(
      "SELECT id FROM inventory WHERE warehouse_id = :wh_id AND product_id = :p_id AND deleted_at IS NULL",
      { wh_id: warehouse_id, p_id: product_id }
    );
    if (legacyInv.length > 0) {
      this.dbService.execute(
        "UPDATE inventory SET stock = :stock, updated_at = CURRENT_TIMESTAMP WHERE id = :id",
        { stock: qtyAfter, id: legacyInv[0].id }
      );
    } else {
      this.dbService.execute(
        `INSERT INTO inventory (id, warehouse_id, product_id, stock, created_at, updated_at)
         VALUES (:id, :wh_id, :p_id, :stock, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        { id: "inv_" + Math.random().toString(36).substr(2, 9), wh_id: warehouse_id, p_id: product_id, stock: qtyAfter }
      );
    }

    // FIFO costing logic: consume oldest layers if exiting or log remaining layer if entering
    let remainingQty = 0;
    if (type === "Purchase Entry") {
      remainingQty = quantity;
    } else if (isDeductingStock) {
      // Consume older purchase entry movements for this product & warehouse
      let unconsumedLayers = this.dbService.query(
        `SELECT * FROM inventory_movements 
         WHERE product_id = :product_id AND type = 'Purchase Entry' AND remaining_qty > 0 AND deleted_at IS NULL 
         ORDER BY created_at ASC`,
        { product_id }
      );

      let qtyToConsume = quantity;
      for (const layer of unconsumedLayers) {
        if (qtyToConsume <= 0) break;
        const avail = Number(layer.remaining_qty) || 0;
        if (avail >= qtyToConsume) {
          const updatedRemaining = avail - qtyToConsume;
          this.dbService.execute(
            "UPDATE inventory_movements SET remaining_qty = :rem WHERE id = :id",
            { rem: updatedRemaining, id: layer.id }
          );
          qtyToConsume = 0;
        } else {
          this.dbService.execute(
            "UPDATE inventory_movements SET remaining_qty = 0 WHERE id = :id",
            { id: layer.id }
          );
          qtyToConsume -= avail;
        }
      }
    }

    // Insert Movement Log
    const movementId = "mvm_" + Math.random().toString(36).substr(2, 9);
    this.dbService.execute(
      `INSERT INTO inventory_movements (
        id, product_id, from_warehouse_id, to_warehouse_id, warehouse_id, quantity, type, 
        reference_id, document_number, description, qty_before, qty_after, unit_cost, remaining_qty, created_at, updated_at
      ) VALUES (
        :id, :product_id, :from_wh, :to_wh, :wh_id, :qty, :type, 
        :ref_id, :doc_num, :desc, :before, :after, :unit_cost, :rem_qty, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )`,
      {
        id: movementId,
        product_id,
        from_wh: from_warehouse_id || null,
        to_wh: to_warehouse_id || null,
        wh_id: warehouse_id,
        qty: quantity,
        type,
        ref_id: reference_id,
        doc_num: document_number,
        desc: description,
        before: qtyBefore,
        after: qtyAfter,
        unit_cost: unit_cost || oldAvgCost,
        rem_qty: remainingQty
      }
    );

    // Synchronize Master Product Quantity cache sum
    this.dbService.execute(
      `UPDATE products 
       SET current_stock = COALESCE((SELECT SUM(qty) FROM inventory_balances WHERE product_id = :p_id AND deleted_at IS NULL), 0)
       WHERE id = :p_id`,
      { p_id: product_id }
    );

    // Log to Audit Log System
    const auditId = "aud_" + Math.random().toString(36).substr(2, 9);
    const auditDetails = `عملیات انبارداری [${type}] برای کالا مرجع ${product_id} در انبار ${warehouse_id} صادر شد. سند: ${document_number}، مقدار تراکنش: ${quantity}، موجودی قبل: ${qtyBefore}، موجودی بعد: ${qtyAfter}`;
    this.dbService.execute(
      `INSERT INTO audit_logs (id, user_id, action, details, created_at, updated_at)
       VALUES (:id, :usr, 'inventory_movement', :det, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      { id: auditId, usr: user_name, det: auditDetails }
    );

    return movementId;
  }

  /**
   * Find product Kardex Ledger (Kardex Card)
   */
  public getProductKardex(productId: string, warehouseId?: string): any[] {
    let sql = `
      SELECT m.*, 
             p.name as product_name, p.code as product_code, p.unit_id, u.name as unit_name,
             w.name as warehouse_name
      FROM inventory_movements m
      JOIN products p ON m.product_id = p.id
      LEFT JOIN units u ON p.unit_id = u.id
      JOIN warehouses w ON m.warehouse_id = w.id
      WHERE m.product_id = :product_id AND m.deleted_at IS NULL
    `;
    const params: Record<string, any> = { product_id: productId };

    if (warehouseId) {
      sql += " AND m.warehouse_id = :wh_id";
      params.wh_id = warehouseId;
    }

    sql += " ORDER BY m.created_at ASC, m.id ASC";
    const movements = this.dbService.query(sql, params);

    // Compute running balance chronologically
    let runningBalance = 0;
    return movements.map((m) => {
      const isIncoming = ["Purchase Entry", "Return From Customer", "positive", "Inventory Count Correction"].includes(m.type) || (m.to_warehouse_id === m.warehouse_id);
      const isOutgoing = ["Sales Exit", "Return To Supplier", "negative"].includes(m.type) || (m.from_warehouse_id === m.warehouse_id && m.type === "Warehouse Transfer");

      let incomingQty = 0;
      let outgoingQty = 0;

      if (m.type === "Inventory Count Correction" || m.type === "Manual Adjustment") {
        const diff = m.qty_after - m.qty_before;
        if (diff >= 0) {
          incomingQty = diff;
        } else {
          outgoingQty = Math.abs(diff);
        }
      } else if (isIncoming) {
        incomingQty = m.quantity;
      } else {
        outgoingQty = m.quantity;
      }

      runningBalance = m.qty_after;

      return {
        id: m.id,
        date: m.created_at,
        document_number: m.document_number || "سند سیستم",
        movement_type: m.type,
        warehouse: m.warehouse_name,
        incoming_qty: incomingQty,
        outgoing_qty: outgoingQty,
        balance: runningBalance,
        description: m.description,
        unit_cost: m.unit_cost
      };
    });
  }

  /**
   * Warehouse Transfer Execute Logic
   */
  public executeTransfer(transfer: {
    source_warehouse_id: string;
    destination_warehouse_id: string;
    product_id: string;
    quantity: number;
    description: string;
    user_name?: string;
  }): DBWarehouseTransfer {
    const id = "trf_" + Math.random().toString(36).substr(2, 9);
    const transfer_number = "TRF-" + Math.floor(1000 + Math.random() * 9000);

    // 1. Write the core transfer record
    this.dbService.execute(
      `INSERT INTO warehouse_transfers (
        id, transfer_number, source_warehouse_id, destination_warehouse_id, product_id, quantity, description, created_at, updated_at
      ) VALUES (
        :id, :tf_num, :src_wh, :dst_wh, :prd_id, :qty, :desc, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )`,
      {
        id,
        tf_num: transfer_number,
        src_wh: transfer.source_warehouse_id,
        dst_wh: transfer.destination_warehouse_id,
        prd_id: transfer.product_id,
        qty: transfer.quantity,
        desc: transfer.description
      }
    );

    // 2. Perform OUTGOING movement log on Source Warehouse
    const srcWhInfo = this.findById(transfer.source_warehouse_id);
    const dstWhInfo = this.findById(transfer.destination_warehouse_id);
    const prodNameRes = this.dbService.query("SELECT name FROM products WHERE id=:p_id", { p_id: transfer.product_id });
    const prodName = prodNameRes.length > 0 ? prodNameRes[0].name : "کالای در حال انتقال";

    this.logMovement({
      product_id: transfer.product_id,
      warehouse_id: transfer.source_warehouse_id,
      from_warehouse_id: transfer.source_warehouse_id,
      to_warehouse_id: transfer.destination_warehouse_id,
      quantity: transfer.quantity,
      type: "Warehouse Transfer",
      reference_id: id,
      document_number: transfer_number,
      description: `خروج بابت انتقالی به انبار: ${dstWhInfo?.name || "انبار مقصد"} (${transfer.description})`,
      user_name: transfer.user_name || "admin"
    });

    // 3. Perform INCOMING movement log on Destination Warehouse
    this.logMovement({
      product_id: transfer.product_id,
      warehouse_id: transfer.destination_warehouse_id,
      from_warehouse_id: transfer.source_warehouse_id,
      to_warehouse_id: transfer.destination_warehouse_id,
      quantity: transfer.quantity,
      type: "Warehouse Transfer",
      reference_id: id,
      document_number: transfer_number,
      description: `ورود بابت انتقالی از انبار: ${srcWhInfo?.name || "انبار مبدا"} (${transfer.description})`,
      user_name: transfer.user_name || "admin"
    });

    return {
      id,
      transfer_number,
      source_warehouse_id: transfer.source_warehouse_id,
      destination_warehouse_id: transfer.destination_warehouse_id,
      product_id: transfer.product_id,
      product_name: prodName,
      quantity: transfer.quantity,
      description: transfer.description,
      created_at: new Date().toISOString()
    };
  }

  /**
   * Execute Stock Adjustment
   */
  public executeAdjustment(adjustment: {
    warehouse_id: string;
    product_id: string;
    adjustment_type: "positive" | "negative";
    quantity: number;
    reason: string;
    user_name?: string;
  }): DBStockAdjustment {
    const id = "adj_" + Math.random().toString(36).substr(2, 9);
    const adjustment_number = "ADJ-" + Math.floor(1000 + Math.random() * 9000);

    this.dbService.execute(
      `INSERT INTO stock_adjustments (
        id, adjustment_number, warehouse_id, product_id, adjustment_type, quantity, reason, created_at, updated_at
      ) VALUES (
        :id, :adj_num, :wh_id, :prd_id, :type, :qty, :reason, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )`,
      {
        id,
        adj_num: adjustment_number,
        wh_id: adjustment.warehouse_id,
        prd_id: adjustment.product_id,
        type: adjustment.adjustment_type,
        qty: adjustment.quantity,
        reason: adjustment.reason
      }
    );

    const desc = `تعدیل موجودی ${adjustment.adjustment_type === "positive" ? "مثبت" : "منفی"} - علت: ${adjustment.reason}`;
    
    this.logMovement({
      product_id: adjustment.product_id,
      warehouse_id: adjustment.warehouse_id,
      quantity: adjustment.quantity,
      type: "Manual Adjustment",
      from_warehouse_id: adjustment.adjustment_type === "negative" ? adjustment.warehouse_id : null,
      to_warehouse_id: adjustment.adjustment_type === "positive" ? adjustment.warehouse_id : null,
      reference_id: id,
      document_number: adjustment_number,
      description: desc,
      user_name: adjustment.user_name || "admin"
    });

    const prodNameRes = this.dbService.query("SELECT name FROM products WHERE id=:p_id", { p_id: adjustment.product_id });
    const prodName = prodNameRes.length > 0 ? prodNameRes[0].name : "";

    return {
      id,
      adjustment_number,
      warehouse_id: adjustment.warehouse_id,
      product_id: adjustment.product_id,
      product_name: prodName,
      adjustment_type: adjustment.adjustment_type,
      quantity: adjustment.quantity,
      reason: adjustment.reason,
      created_at: new Date().toISOString()
    };
  }

  /**
   * Create Inventory Count Sheet (Anbar Gardani)
   */
  public createInventoryCount(warehouseId: string, countDate: string): DBInventoryCount {
    const id = "cnt_" + Math.random().toString(36).substr(2, 9);
    const count_number = "CNT-" + Math.floor(1000 + Math.random() * 9000);

    this.dbService.execute(
      `INSERT INTO inventory_counts (id, count_number, warehouse_id, count_date, status, created_at, updated_at)
       VALUES (:id, :cnt_num, :wh_id, :date, 'draft', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      {
        id,
        cnt_num: count_number,
        wh_id: warehouseId,
        date: countDate || new Date().toISOString().split("T")[0]
      }
    );

    // Auto-generate Sheet items for all active products 
    const products = this.dbService.query("SELECT id, name, code FROM products WHERE deleted_at IS NULL AND product_type != 'Service'");
    
    for (const prod of products) {
      // Find current stock in this warehouse
      const stockRes = this.dbService.query(
        "SELECT qty FROM inventory_balances WHERE warehouse_id = :wh_id AND product_id = :p_id AND deleted_at IS NULL",
        { wh_id: warehouseId, p_id: prod.id }
      );
      const systemQty = stockRes.length > 0 ? (Number(stockRes[0].qty) || 0) : 0;
      const itemId = "cntitem_" + Math.random().toString(36).substr(2, 9);

      this.dbService.execute(
        `INSERT INTO inventory_count_items (id, count_id, product_id, system_qty, physical_qty, difference_qty, created_at, updated_at)
         VALUES (:id, :cnt_id, :p_id, :sys_qty, :sys_qty, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        {
          id: itemId,
          cnt_id: id,
          p_id: prod.id,
          sys_qty: systemQty
        }
      );
    }

    const whInfo = this.findById(warehouseId);

    return {
      id,
      count_number,
      warehouse_id: warehouseId,
      warehouse_name: whInfo?.name || "",
      count_date: countDate,
      status: "draft",
      created_at: new Date().toISOString()
    };
  }

  /**
   * Save count items physical records
   */
  public updateCountPhysicalItem(itemId: string, physicalQty: number): void {
    const itemRecords = this.dbService.query("SELECT system_qty FROM inventory_count_items WHERE id = :id", { id: itemId });
    if (itemRecords.length === 0) return;

    const sysQty = Number(itemRecords[0].system_qty) || 0;
    const diff = physicalQty - sysQty;

    this.dbService.execute(
      `UPDATE inventory_count_items 
       SET physical_qty = :phys, difference_qty = :diff, updated_at = CURRENT_TIMESTAMP
       WHERE id = :id`,
      { phys: physicalQty, diff, id: itemId }
    );
  }

  /**
   * Finalize and complete Inventory Count
   * Triggers automatic stock corrections for each difference
   */
  public completeInventoryCount(countId: string, userName: string = "admin"): void {
    const countInfo = this.dbService.query("SELECT * FROM inventory_counts WHERE id = :id AND deleted_at IS NULL", { id: countId });
    if (countInfo.length === 0) throw new Error("سند انبارگردانی یافت نشد.");
    if (countInfo[0].status === "completed") throw new Error("این سند قبلا نهایی و ثبت سیستمی شده است.");

    const warehouseId = countInfo[0].warehouse_id;
    const countNum = countInfo[0].count_number;

    const items = this.dbService.query(
      `SELECT ci.*, p.name as product_name
       FROM inventory_count_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.count_id = :count_id`,
      { count_id: countId }
    );

    for (const item of items) {
      const diff = Number(item.difference_qty) || 0;
      if (diff === 0) continue; // No correction required

      const isPositive = diff > 0;
      const absQty = Math.abs(diff);

      const correctionDetails = `کسری / اضافات انبارگردانی دوره سند ${countNum} - ${item.product_name}`;

      // Adjust using logMovement
      this.logMovement({
        product_id: item.product_id,
        warehouse_id: warehouseId,
        quantity: item.physical_qty, // Overrides stock with correct target physical quantity directly on correction
        type: "Inventory Count Correction",
        from_warehouse_id: !isPositive ? warehouseId : null,
        to_warehouse_id: isPositive ? warehouseId : null,
        reference_id: countId,
        document_number: countNum,
        description: correctionDetails,
        user_name: userName
      });
    }

    // Set Status to Completed
    this.dbService.execute(
      "UPDATE inventory_counts SET status = 'completed', updated_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id: countId }
    );
  }

  /**
   * Get list of historical warehouse transfers
   */
  public getTransfers(): DBWarehouseTransfer[] {
    return this.dbService.query(`
      SELECT t.*, 
             w1.name as source_warehouse_name,
             w2.name as destination_warehouse_name,
             p.name as product_name
      FROM warehouse_transfers t
      JOIN warehouses w1 ON t.source_warehouse_id = w1.id
      JOIN warehouses w2 ON t.destination_warehouse_id = w2.id
      JOIN products p ON t.product_id = p.id
      WHERE t.deleted_at IS NULL
      ORDER BY t.created_at DESC
    `) as DBWarehouseTransfer[];
  }

  /**
   * Get list of physical adjustment logs
   */
  public getAdjustments(): DBStockAdjustment[] {
    return this.dbService.query(`
      SELECT sa.*, w.name as warehouse_name, p.name as product_name
      FROM stock_adjustments sa
      JOIN warehouses w ON sa.warehouse_id = w.id
      JOIN products p ON sa.product_id = p.id
      WHERE sa.deleted_at IS NULL
      ORDER BY sa.created_at DESC
    `) as DBStockAdjustment[];
  }

  /**
   * Get list of Inventory Count documents
   */
  public getInventoryCounts(): DBInventoryCount[] {
    return this.dbService.query(`
      SELECT c.*, w.name as warehouse_name
      FROM inventory_counts c
      JOIN warehouses w ON c.warehouse_id = w.id
      WHERE c.deleted_at IS NULL
      ORDER BY c.created_at DESC
    `) as DBInventoryCount[];
  }

  /**
   * Get items of a specific count
   */
  public getCountItems(countId: string): DBInventoryCountItem[] {
    return this.dbService.query(`
      SELECT ci.*, p.name as product_name, p.code as product_code
      FROM inventory_count_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.count_id = :count_id
    `, { count_id: countId }) as DBInventoryCountItem[];
  }

  /**
   * Get overall movements history
   */
  public getMovements(type?: string): DBInventoryMovement[] {
    let sql = `
      SELECT m.*, p.name as product_name
      FROM inventory_movements m
      JOIN products p ON m.product_id = p.id
      WHERE m.deleted_at IS NULL
    `;
    const params: Record<string, any> = {};
    if (type) {
      sql += " AND m.type = :type";
      params.type = type;
    }
    sql += " ORDER BY m.created_at DESC";
    return this.dbService.query(sql, params) as DBInventoryMovement[];
  }

  /**
   * Get FIFO Valuation for all products in stock
   */
  public getInventoryValuation(warehouseId?: string): any[] {
    // Valuation calculates value for both FIFO layer costing and Average cost layer
    // For FIFO we consume available quantity by looking at Purchase entry with remaining_qty > 0
    let balanceQuery = `
      SELECT ib.*, p.name as product_name, p.code as product_code, p.purchase_price as default_purchase,
             w.name as warehouse_name
      FROM inventory_balances ib
      JOIN products p ON ib.product_id = p.id
      JOIN warehouses w ON ib.warehouse_id = w.id
      WHERE ib.deleted_at IS NULL AND p.deleted_at IS NULL AND w.deleted_at IS NULL
    `;
    const params: Record<string, any> = {};
    if (warehouseId) {
      balanceQuery += " AND ib.warehouse_id = :wh_id";
      params.wh_id = warehouseId;
    }

    const balances = this.dbService.query(balanceQuery, params);

    return balances.map((bal) => {
      const prodId = bal.product_id;
      const totalQty = Number(bal.qty) || 0;

      // 1. Average Cost Valuation calculation
      const avgCostValuation = totalQty * (Number(bal.average_cost) || Number(bal.default_purchase) || 0);

      // 2. FIFO Cost Valuation layers lookup
      const unconsumedLayers = this.dbService.query(
        `SELECT remaining_qty, unit_cost FROM inventory_movements 
         WHERE product_id = :p_id AND type = 'Purchase Entry' AND remaining_qty > 0 AND deleted_at IS NULL 
         ORDER BY created_at ASC`,
        { p_id: prodId }
      );

      let remainingStockToValue = totalQty;
      let fifoValuation = 0;

      for (const layer of unconsumedLayers) {
        if (remainingStockToValue <= 0) break;
        const layerQty = Number(layer.remaining_qty) || 0;
        const layerCost = Number(layer.unit_cost) || 0;

        if (layerQty >= remainingStockToValue) {
          fifoValuation += remainingStockToValue * layerCost;
          remainingStockToValue = 0;
        } else {
          fifoValuation += layerQty * layerCost;
          remainingStockToValue -= layerQty;
        }
      }

      // If there is inventory surplus beyond tracked purchase layers, value the rest with default purchase price or average cost
      if (remainingStockToValue > 0) {
        const fallBackCost = Number(bal.average_cost) || Number(bal.default_purchase) || 0;
        fifoValuation += remainingStockToValue * fallBackCost;
      }

      return {
        product_id: prodId,
        product_name: bal.product_name,
        product_code: bal.product_code,
        warehouse_name: bal.warehouse_name,
        qty: totalQty,
        average_cost: Number(bal.average_cost) || Number(bal.default_purchase) || 0,
        average_value: avgCostValuation,
        fifo_value: fifoValuation
      };
    });
  }
}
