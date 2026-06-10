import { DatabaseService } from "../DatabaseService";

export interface DBAuditLog {
  id: string;
  user_id: string;
  action: string;
  details: string;
  created_at?: string;
}

export class AuditLogRepository {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  /**
   * Log action safely
   */
  public log(userId: string, action: string, details: string): void {
    const id = "log_" + Math.random().toString(36).substr(2, 9);
    try {
      this.dbService.execute(
        `INSERT INTO audit_logs (id, user_id, action, details, created_at, updated_at)
         VALUES (:id, :user_id, :action, :details, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        { id, user_id: userId, action, details }
      );
    } catch (e) {
      console.error("Failed to write offline audit log:", e);
    }
  }

  /**
   * Get latest logs
   */
  public getLatest(limit: number = 100): DBAuditLog[] {
    return this.dbService.query(
      "SELECT * FROM audit_logs WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT :limit",
      { limit }
    ) as DBAuditLog[];
  }
}
