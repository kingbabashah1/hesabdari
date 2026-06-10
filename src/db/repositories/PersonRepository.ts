import { DatabaseService } from "../DatabaseService";

export interface DBPerson {
  id: string;
  code: string;
  first_name: string;
  last_name: string;
  company_name: string;
  national_id: string;
  mobile: string;
  phone: string;
  address: string;
  description: string;
  credit_limit: number;
  opening_balance: number;
  role: string; // 'مشتری' | 'تامین‌کننده' | 'کارمند' | 'سهام‌دار'
  status: string; // 'active' | 'inactive'
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export class PersonRepository {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  /**
   * Auto-generate a modern sequentially unique person code
   */
  private generatePersonCode(): string {
    const list = this.dbService.query(
      "SELECT code FROM persons ORDER BY created_at DESC LIMIT 1"
    );
    if (list.length === 0) {
      return "P-1001";
    }
    const lastCode = list[0].code; // e.g. "P-1001"
    const numPart = parseInt(lastCode.replace("P-", ""), 10);
    if (isNaN(numPart)) {
      return "P-1001";
    }
    return `P-${numPart + 1}`;
  }

  /**
   * Retrieve all active (not soft deleted) persons
   */
  public getAll(): DBPerson[] {
    return this.dbService.query(
      "SELECT * FROM persons WHERE deleted_at IS NULL ORDER BY created_at DESC"
    ) as DBPerson[];
  }

  /**
   * Get single person by ID
   */
  public getById(id: string): DBPerson | null {
    const rows = this.dbService.query(
      "SELECT * FROM persons WHERE id = :id AND deleted_at IS NULL",
      { id }
    );
    return rows.length > 0 ? (rows[0] as DBPerson) : null;
  }

  /**
   * Create a new person record
   */
  public create(person: Omit<DBPerson, "code" | "id" | "status">): DBPerson {
    const id = "p_" + Math.random().toString(36).substr(2, 9);
    const code = this.generatePersonCode();
    const status = "active";
    
    this.dbService.execute(
      `INSERT INTO persons (
        id, code, first_name, last_name, company_name, national_id, 
        mobile, phone, address, description, credit_limit, opening_balance, 
        role, status, created_at, updated_at
      ) VALUES (
        :id, :code, :first_name, :last_name, :company_name, :national_id,
        :mobile, :phone, :address, :description, :credit_limit, :opening_balance,
        :role, :status, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )`,
      {
        id,
        code,
        first_name: person.first_name || "",
        last_name: person.last_name || "",
        company_name: person.company_name || "",
        national_id: person.national_id || "",
        mobile: person.mobile || "",
        phone: person.phone || "",
        address: person.address || "",
        description: person.description || "",
        credit_limit: person.credit_limit || 0,
        opening_balance: person.opening_balance || 0,
        role: person.role || "مشتری",
        status
      }
    );

    return {
      ...person,
      id,
      code,
      status
    };
  }

  /**
   * Update existing person
   */
  public update(id: string, person: Partial<DBPerson>): void {
    const existing = this.getById(id);
    if (!existing) {
      throw new Error(`Person with ID ${id} not found.`);
    }

    this.dbService.execute(
      `UPDATE persons SET
        first_name = COALESCE(:first_name, first_name),
        last_name = COALESCE(:last_name, last_name),
        company_name = COALESCE(:company_name, company_name),
        national_id = COALESCE(:national_id, national_id),
        mobile = COALESCE(:mobile, mobile),
        phone = COALESCE(:phone, phone),
        address = COALESCE(:address, address),
        description = COALESCE(:description, description),
        credit_limit = COALESCE(:credit_limit, credit_limit),
        opening_balance = COALESCE(:opening_balance, opening_balance),
        role = COALESCE(:role, role),
        status = COALESCE(:status, status),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = :id AND deleted_at IS NULL`,
      {
        id,
        first_name: person.first_name,
        last_name: person.last_name,
        company_name: person.company_name,
        national_id: person.national_id,
        mobile: person.mobile,
        phone: person.phone,
        address: person.address,
        description: person.description,
        credit_limit: person.credit_limit,
        opening_balance: person.opening_balance,
        role: person.role,
        status: person.status
      }
    );
  }

  /**
   * Soft Delete person record
   */
  public delete(id: string): void {
    const existing = this.getById(id);
    if (!existing) {
      throw new Error(`Person with ID ${id} not found.`);
    }

    this.dbService.execute(
      "UPDATE persons SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = :id",
      { id }
    );
  }

  /**
   * Filter and Search Persons
   */
  public searchAndFilter(searchQuery: string, roleFilter?: string): DBPerson[] {
    let sql = `SELECT * FROM persons WHERE deleted_at IS NULL`;
    const params: Record<string, any> = {};

    if (roleFilter) {
      sql += ` AND role = :role`;
      params.role = roleFilter;
    }

    if (searchQuery) {
      sql += ` AND (
        first_name LIKE :query OR
        last_name LIKE :query OR
        company_name LIKE :query OR
        code LIKE :query OR
        mobile LIKE :query
      )`;
      params.query = `%${searchQuery}%`;
    }

    sql += ` ORDER BY created_at DESC`;

    return this.dbService.query(sql, params) as DBPerson[];
  }
}
