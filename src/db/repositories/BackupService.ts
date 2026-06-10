import { DatabaseService } from "../DatabaseService";
import fs from "fs";
import path from "path";

export class BackupService {
  private dbService: DatabaseService;

  constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  /**
   * Run automatic backup evaluations. Checks settings to see if Daily/Weekly schedules require a flush.
   */
  public async autoBackupCheck(): Promise<void> {
    try {
      const db = this.dbService.getDb();
      
      // Fetch backup settings
      const intervalQuery = db.exec("SELECT value FROM settings WHERE key='backup_interval'");
      const lastBackupQuery = db.exec("SELECT value FROM settings WHERE key='last_backup_timestamp'");

      const interval = intervalQuery.length > 0 ? intervalQuery[0].values[0][0] as string : "Daily"; 
      const lastBackupStr = lastBackupQuery.length > 0 ? lastBackupQuery[0].values[0][0] as string : "";

      if (interval === "Manual") {
        console.log("Auto-backup is set to Manual. Skipping...");
        return;
      }

      const now = Date.now();
      let shouldBackup = false;

      if (!lastBackupStr) {
        shouldBackup = true;
      } else {
        const lastBackupTime = parseInt(lastBackupStr, 10);
        const diffMs = now - lastBackupTime;
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (interval === "Daily" && diffDays >= 1) {
          shouldBackup = true;
        } else if (interval === "Weekly" && diffDays >= 7) {
          shouldBackup = true;
        }
      }

      if (shouldBackup) {
        console.log(`Auto backup triggered. Interval: ${interval}`);
        const backupPath = this.dbService.backup(interval as ("Daily" | "Weekly"));
        
        // Save back settings
        this.saveBackupTimestamp(now.toString());
        console.log(`Auto backup successfully completed. File: ${backupPath}`);
      }
    } catch (err) {
      console.error("Auto backup execution cycle error:", err);
    }
  }

  /**
   * Update last backup timestamp
   */
  private saveBackupTimestamp(timestamp: string): void {
    const db = this.dbService.getDb();
    
    // Check if key exists
    const check = db.exec("SELECT id FROM settings WHERE key='last_backup_timestamp'");
    if (check.length > 0) {
      db.run("UPDATE settings SET value=:val, updated_at=CURRENT_TIMESTAMP WHERE key='last_backup_timestamp'", {
        val: timestamp
      });
    } else {
      db.run(
        "INSERT INTO settings (id, key, value, created_at, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
        ["st_backuptime", "last_backup_timestamp", timestamp]
      );
    }
    this.dbService.flush();
  }

  /**
   * Get list of all available backups in the Backup directory
   */
  public listBackups(): Array<{ name: string; path: string; size: number; date: string }> {
    const dir = this.dbService.getBackupDir();
    if (!fs.existsSync(dir)) return [];

    try {
      const files = fs.readdirSync(dir);
      return files
        .filter((f) => f.startsWith("erp_backup_") && f.endsWith(".db"))
        .map((f) => {
          const filePath = path.join(dir, f);
          const stat = fs.statSync(filePath);
          return {
            name: f,
            path: filePath,
            size: stat.size,
            date: stat.mtime.toISOString().replace("T", " ").substr(0, 19)
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date));
    } catch (e) {
      console.error("Failed to read backup files:", e);
      return [];
    }
  }
}
