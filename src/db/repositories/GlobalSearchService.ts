import { DatabaseService } from "../DatabaseService";

export interface SearchResultItem {
  id: string;
  type: "Person" | "Product" | "Invoice";
  title: string;
  subtitle: string;
  linkId: string; // ID to route to inside frontend
  badge?: string;
}

export class GlobalSearchService {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  /**
   * Search unified database tables across entities
   */
  public search(query: string): SearchResultItem[] {
    if (!query || query.trim().length === 0) return [];

    const results: SearchResultItem[] = [];
    const term = `%${query.trim()}%`;

    // 1. Search Persons
    try {
      const dbPersons = this.dbService.query(
        `SELECT id, code, first_name, last_name, company_name, role 
         FROM persons 
         WHERE deleted_at IS NULL AND (
           first_name LIKE :term OR 
           last_name LIKE :term OR 
           company_name LIKE :term OR 
           code LIKE :term OR
           mobile LIKE :term
         ) LIMIT 10`,
        { term }
      );

      for (const p of dbPersons) {
        const title = p.company_name 
          ? p.company_name 
          : `${p.first_name} ${p.last_name}`.trim();
        results.push({
          id: p.id,
          type: "Person",
          title,
          subtitle: `کد: ${p.code} | نقش: ${p.role}`,
          linkId: p.id,
          badge: p.role
        });
      }
    } catch (err) {
      console.error("Person search failure in SQLite context:", err);
    }

    // 2. Search Products
    try {
      const dbProducts = this.dbService.query(
        `SELECT id, code, barcode, name, category, sale_price 
         FROM products 
         WHERE deleted_at IS NULL AND (
           name LIKE :term OR 
           code LIKE :term OR 
           barcode LIKE :term
         ) LIMIT 10`,
        { term }
      );

      for (const pr of dbProducts) {
        results.push({
          id: pr.id,
          type: "Product",
          title: pr.name,
          subtitle: `کد محصول: ${pr.code} | بارکد: ${pr.barcode} | قیمت: ${pr.sale_price.toLocaleString("fa-IR")} ریال`,
          linkId: pr.id,
          badge: pr.category
        });
      }
    } catch (err) {
      console.error("Product search failure in SQLite context:", err);
    }

    // 3. Search Sales Invoices
    try {
      const dbInvoices = this.dbService.query(
        `SELECT s.id, s.invoice_number, s.total, s.date, s.status, p.first_name, p.last_name, p.company_name
         FROM sales_invoices s
         LEFT JOIN persons p ON s.person_id = p.id
         WHERE s.deleted_at IS NULL AND (
           s.invoice_number LIKE :term OR
           p.first_name LIKE :term OR
           p.last_name LIKE :term OR
           p.company_name LIKE :term
         ) LIMIT 10`,
        { term }
      );

      for (const inv of dbInvoices) {
        const pName = inv.company_name 
          ? inv.company_name 
          : `${inv.first_name} ${inv.last_name}`.trim();
        results.push({
          id: inv.id,
          type: "Invoice",
          title: `فاکتور فروش ${inv.invoice_number}`,
          subtitle: `طرف حساب: ${pName || "نامشخص"} | جمع فاکتور: ${inv.total.toLocaleString("fa-IR")} ریال | تاریخ: ${inv.date}`,
          linkId: inv.id,
          badge: inv.status === "PAID" ? "پرداخت شده" : "در انتظار پرداخت"
        });
      }
    } catch (err) {
      console.error("Invoice search failure in SQLite context:", err);
    }

    return results;
  }
}
