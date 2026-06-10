import { DatabaseService } from "../DatabaseService";

export interface DBCategory {
  id: string;
  name: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface DBBrand {
  id: string;
  name: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface DBUnit {
  id: string;
  name: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface DBPriceHistory {
  id: string;
  product_id: string;
  product_name?: string;
  product_code?: string;
  price_type: 'purchase' | 'sale' | 'wholesale' | 'consumer';
  old_price: number;
  new_price: number;
  created_at?: string;
}

export interface DBProduct {
  id: string;
  code: string;
  barcode: string;
  name: string;
  short_name: string;
  category_id: string;
  brand_id: string;
  unit_id: string;
  purchase_price: number;
  sale_price: number;
  wholesale_price: number;
  consumer_price: number;
  minimum_stock: number;
  maximum_stock: number;
  current_stock: number;
  vat_percent: number;
  description: string;
  product_image: string;
  product_type: 'Physical Product' | 'Service' | 'Digital Product' | 'Raw Material';
  
  // Custom joined strings for front-end rendering
  category_name?: string;
  brand_name?: string;
  unit_name?: string;
  
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export class CategoryRepository {
  private dbService: DatabaseService = DatabaseService.getInstance();

  public getAll(): DBCategory[] {
    return this.dbService.query(
      "SELECT * FROM product_categories WHERE deleted_at IS NULL ORDER BY name ASC"
    ) as DBCategory[];
  }

  public create(category: { name: string }): DBCategory {
    const id = "cat_" + Math.random().toString(36).substr(2, 9);
    this.dbService.execute(
      `INSERT INTO product_categories (id, name, created_at, updated_at) 
       VALUES (:id, :name, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      { id, name: category.name }
    );
    return { id, name: category.name };
  }

  public delete(id: string): void {
    this.dbService.execute(
      "UPDATE product_categories SET deleted_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id }
    );
  }
}

export class BrandRepository {
  private dbService: DatabaseService = DatabaseService.getInstance();

  public getAll(): DBBrand[] {
    return this.dbService.query(
      "SELECT * FROM brands WHERE deleted_at IS NULL ORDER BY name ASC"
    ) as DBBrand[];
  }

  public create(brand: { name: string }): DBBrand {
    const id = "brd_" + Math.random().toString(36).substr(2, 9);
    this.dbService.execute(
      `INSERT INTO brands (id, name, created_at, updated_at) 
       VALUES (:id, :name, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      { id, name: brand.name }
    );
    return { id, name: brand.name };
  }

  public delete(id: string): void {
    this.dbService.execute(
      "UPDATE brands SET deleted_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id }
    );
  }
}

export class UnitRepository {
  private dbService: DatabaseService = DatabaseService.getInstance();

  public getAll(): DBUnit[] {
    return this.dbService.query(
      "SELECT * FROM units WHERE deleted_at IS NULL ORDER BY name ASC"
    ) as DBUnit[];
  }

  public create(unit: { name: string }): DBUnit {
    const id = "unt_" + Math.random().toString(36).substr(2, 9);
    this.dbService.execute(
      `INSERT INTO units (id, name, created_at, updated_at) 
       VALUES (:id, :name, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      { id, name: unit.name }
    );
    return { id, name: unit.name };
  }

  public delete(id: string): void {
    this.dbService.execute(
      "UPDATE units SET deleted_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id }
    );
  }
}

export class PriceHistoryRepository {
  private dbService: DatabaseService = DatabaseService.getInstance();

  public getHistory(productId?: string): DBPriceHistory[] {
    let sql = `
      SELECT ph.*, p.name as product_name, p.code as product_code 
      FROM price_history ph 
      JOIN products p ON ph.product_id = p.id
      WHERE ph.deleted_at IS NULL
    `;
    const params: Record<string, any> = {};
    if (productId) {
      sql += " AND ph.product_id = :productId";
      params.productId = productId;
    }
    sql += " ORDER BY ph.created_at DESC";
    return this.dbService.query(sql, params) as DBPriceHistory[];
  }

  public record(productId: string, priceType: 'purchase' | 'sale' | 'wholesale' | 'consumer', oldPrice: number, newPrice: number): void {
    if (oldPrice === newPrice) return;
    const id = "ph_" + Math.random().toString(36).substr(2, 9);
    this.dbService.execute(
      `INSERT INTO price_history (id, product_id, price_type, old_price, new_price, created_at, updated_at)
       VALUES (:id, :productId, :priceType, :oldPrice, :newPrice, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      { id, productId, priceType, oldPrice, newPrice }
    );
  }
}

export class ProductRepository {
  private dbService: DatabaseService;
  private priceHistoryRepo: PriceHistoryRepository;

  constructor() {
    this.dbService = DatabaseService.getInstance();
    this.priceHistoryRepo = new PriceHistoryRepository();
  }

  /**
   * Generates a unique product sequential identifier in Farsi accounting standard
   */
  public generateProductCode(): string {
    const list = this.dbService.query(
      "SELECT code FROM products ORDER BY code DESC, created_at DESC LIMIT 1"
    );
    if (list.length === 0) {
      return "PRD1001";
    }
    const lastCode = list[0].code || "PRD1000";
    const numPart = parseInt(lastCode.replace("PRD", ""), 10);
    if (isNaN(numPart)) {
      return "PRD1001";
    }
    return `PRD${numPart + 1}`;
  }

  /**
   * Generates off-grid randomized backup barcode
   */
  public generateBarcode(): string {
    return Math.floor(100000000000 + Math.random() * 900000000000).toString();
  }

  public checkDuplicateBarcode(barcode: string, excludeId?: string): boolean {
    if (!barcode) return false;
    let sql = "SELECT COUNT(*) as count FROM products WHERE barcode = :barcode AND deleted_at IS NULL";
    const params: Record<string, any> = { barcode };
    if (excludeId) {
      sql += " AND id != :excludeId";
      params.excludeId = excludeId;
    }
    const res = this.dbService.query(sql, params);
    return res[0]?.count > 0;
  }

  public getAll(): DBProduct[] {
    return this.dbService.query(`
      SELECT p.*,
             c.name as category_name,
             b.name as brand_name,
             u.name as unit_name
      FROM products p
      LEFT JOIN product_categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      LEFT JOIN units u ON p.unit_id = u.id
      WHERE p.deleted_at IS NULL
      ORDER BY p.created_at DESC
    `) as DBProduct[];
  }

  public getById(id: string): DBProduct | null {
    const rows = this.dbService.query(`
      SELECT p.*,
             c.name as category_name,
             b.name as brand_name,
             u.name as unit_name
      FROM products p
      LEFT JOIN product_categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      LEFT JOIN units u ON p.unit_id = u.id
      WHERE p.id = :id AND p.deleted_at IS NULL
    `, { id });
    return rows.length > 0 ? (rows[0] as DBProduct) : null;
  }

  public create(product: Partial<DBProduct>): DBProduct {
    const id = "prd_" + Math.random().toString(36).substr(2, 9);
    const code = product.code?.trim() || this.generateProductCode();
    const barcode = product.barcode?.trim() || this.generateBarcode();

    if (this.checkDuplicateBarcode(barcode)) {
      throw new Error(`بارکد تکراری است: ${barcode}`);
    }

    this.dbService.execute(
      `INSERT INTO products (
        id, code, barcode, name, short_name, category_id, brand_id, unit_id,
        purchase_price, sale_price, wholesale_price, consumer_price,
        minimum_stock, maximum_stock, current_stock, vat_percent,
        description, product_image, product_type, created_at, updated_at
      ) VALUES (
        :id, :code, :barcode, :name, :short_name, :category_id, :brand_id, :unit_id,
        :purchase_price, :sale_price, :wholesale_price, :consumer_price,
        :minimum_stock, :maximum_stock, :current_stock, :vat_percent,
        :description, :product_image, :product_type, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )`,
      {
        id,
        code,
        barcode,
        name: product.name || "",
        short_name: product.short_name || "",
        category_id: product.category_id || null,
        brand_id: product.brand_id || null,
        unit_id: product.unit_id || null,
        purchase_price: Number(product.purchase_price) || 0,
        sale_price: Number(product.sale_price) || 0,
        wholesale_price: Number(product.wholesale_price) || 0,
        consumer_price: Number(product.consumer_price) || 0,
        minimum_stock: Number(product.minimum_stock) || 0,
        maximum_stock: Number(product.maximum_stock) || 0,
        current_stock: Number(product.current_stock) || 0,
        vat_percent: Number(product.vat_percent) || 0,
        description: product.description || "",
        product_image: product.product_image || "",
        product_type: product.product_type || "Physical Product"
      }
    );

    // Record initial prices in price history
    if (Number(product.purchase_price) > 0) this.priceHistoryRepo.record(id, 'purchase', 0, Number(product.purchase_price));
    if (Number(product.sale_price) > 0) this.priceHistoryRepo.record(id, 'sale', 0, Number(product.sale_price));
    if (Number(product.wholesale_price) > 0) this.priceHistoryRepo.record(id, 'wholesale', 0, Number(product.wholesale_price));
    if (Number(product.consumer_price) > 0) this.priceHistoryRepo.record(id, 'consumer', 0, Number(product.consumer_price));

    return this.getById(id)!;
  }

  public update(id: string, product: Partial<DBProduct>): void {
    const existing = this.getById(id);
    if (!existing) {
      throw new Error(`کالایی با شناسه ${id} یافت نشد.`);
    }

    if (product.barcode && this.checkDuplicateBarcode(product.barcode, id)) {
      throw new Error(`بارکد تکراری است: ${product.barcode}`);
    }

    // Save Price History changes
    if (product.purchase_price !== undefined && Number(product.purchase_price) !== existing.purchase_price) {
      this.priceHistoryRepo.record(id, 'purchase', existing.purchase_price, Number(product.purchase_price));
    }
    if (product.sale_price !== undefined && Number(product.sale_price) !== existing.sale_price) {
      this.priceHistoryRepo.record(id, 'sale', existing.sale_price, Number(product.sale_price));
    }
    if (product.wholesale_price !== undefined && Number(product.wholesale_price) !== existing.wholesale_price) {
      this.priceHistoryRepo.record(id, 'wholesale', existing.wholesale_price, Number(product.wholesale_price));
    }
    if (product.consumer_price !== undefined && Number(product.consumer_price) !== existing.consumer_price) {
      this.priceHistoryRepo.record(id, 'consumer', existing.consumer_price, Number(product.consumer_price));
    }

    this.dbService.execute(
      `UPDATE products SET
        name = COALESCE(:name, name),
        short_name = COALESCE(:short_name, short_name),
        barcode = COALESCE(:barcode, barcode),
        category_id = COALESCE(:category_id, category_id),
        brand_id = COALESCE(:brand_id, brand_id),
        unit_id = COALESCE(:unit_id, unit_id),
        purchase_price = COALESCE(:purchase_price, purchase_price),
        sale_price = COALESCE(:sale_price, sale_price),
        wholesale_price = COALESCE(:wholesale_price, wholesale_price),
        consumer_price = COALESCE(:consumer_price, consumer_price),
        minimum_stock = COALESCE(:minimum_stock, minimum_stock),
        maximum_stock = COALESCE(:maximum_stock, maximum_stock),
        current_stock = COALESCE(:current_stock, current_stock),
        vat_percent = COALESCE(:vat_percent, vat_percent),
        description = COALESCE(:description, description),
        product_image = COALESCE(:product_image, product_image),
        product_type = COALESCE(:product_type, product_type),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = :id AND deleted_at IS NULL`,
      {
        id,
        name: product.name !== undefined ? product.name : null,
        short_name: product.short_name !== undefined ? product.short_name : null,
        barcode: product.barcode !== undefined ? product.barcode : null,
        category_id: product.category_id !== undefined ? product.category_id : null,
        brand_id: product.brand_id !== undefined ? product.brand_id : null,
        unit_id: product.unit_id !== undefined ? product.unit_id : null,
        purchase_price: product.purchase_price !== undefined ? Number(product.purchase_price) : null,
        sale_price: product.sale_price !== undefined ? Number(product.sale_price) : null,
        wholesale_price: product.wholesale_price !== undefined ? Number(product.wholesale_price) : null,
        consumer_price: product.consumer_price !== undefined ? Number(product.consumer_price) : null,
        minimum_stock: product.minimum_stock !== undefined ? Number(product.minimum_stock) : null,
        maximum_stock: product.maximum_stock !== undefined ? Number(product.maximum_stock) : null,
        current_stock: product.current_stock !== undefined ? Number(product.current_stock) : null,
        vat_percent: product.vat_percent !== undefined ? Number(product.vat_percent) : null,
        description: product.description !== undefined ? product.description : null,
        product_image: product.product_image !== undefined ? product.product_image : null,
        product_type: product.product_type !== undefined ? product.product_type : null
      }
    );
  }

  public delete(id: string): void {
    this.dbService.execute(
      "UPDATE products SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id }
    );
  }

  public searchAndFilter(searchQuery: string, categoryId?: string, brandId?: string): DBProduct[] {
    let sql = `
      SELECT p.*,
             c.name as category_name,
             b.name as brand_name,
             u.name as unit_name
      FROM products p
      LEFT JOIN product_categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      LEFT JOIN units u ON p.unit_id = u.id
      WHERE p.deleted_at IS NULL
    `;
    const params: Record<string, any> = {};

    if (categoryId) {
      sql += " AND p.category_id = :categoryId";
      params.categoryId = categoryId;
    }

    if (brandId) {
      sql += " AND p.brand_id = :brandId";
      params.brandId = brandId;
    }

    if (searchQuery) {
      sql += ` AND (
        p.name LIKE :query OR
        p.short_name LIKE :query OR
        p.code LIKE :query OR
        p.barcode LIKE :query OR
        p.description LIKE :query
      )`;
      params.query = `%${searchQuery}%`;
    }

    sql += " ORDER BY p.created_at DESC";
    return this.dbService.query(sql, params) as DBProduct[];
  }
}
