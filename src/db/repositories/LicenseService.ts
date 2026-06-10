import fs from "fs";
import path from "path";
import os from "os";

export type LicenseType = "Trial" | "Monthly" | "3Months" | "6Months" | "Yearly" | "Lifetime";

export interface LicenseInfo {
  deviceId: string;
  installationId: string;
  licenseKey: string;
  licenseType: LicenseType;
  activationDate: string; // ISO format
  expiryDate: string; // ISO format
  status: "active" | "expired" | "suspended" | "trial";
  activatedOffline: boolean;
  graceDaysRemaining: number;
}

export class LicenseService {
  private static instance: LicenseService;
  private secretKey = "RayanTarazSecureERPKey_FarsiAccountingOfflineSaaS";

  private constructor() {}

  public static getInstance(): LicenseService {
    if (!LicenseService.instance) {
      LicenseService.instance = new LicenseService();
    }
    return LicenseService.instance;
  }

  /**
   * Resolve platform-specific path for license.enc
   */
  public getLicensePath(): string {
    try {
      let baseDir = "";
      if (process.platform === "win32") {
        baseDir = path.join(
          process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
          "RayanTarazERP"
        );
      } else {
        baseDir = path.join(os.homedir(), ".config", "RayanTarazERP");
      }

      if (!fs.existsSync(baseDir)) {
        fs.mkdirSync(baseDir, { recursive: true });
      }
      return path.join(baseDir, "license.enc");
    } catch (e) {
      const fallbackDir = path.join(process.cwd(), "RayanTarazERP");
      if (!fs.existsSync(fallbackDir)) {
        fs.mkdirSync(fallbackDir, { recursive: true });
      }
      return path.join(fallbackDir, "license.enc");
    }
  }

  /**
   * Generate stable hardware device identifier (Fingerprint)
   */
  public generateDeviceFingerprint(): string {
    const platform = process.platform;
    const arch = process.arch;
    const cpuModel = os.cpus()[0]?.model || "Intel_Core_AutoID";
    const totalMem = Math.round(os.totalmem() / (1024 * 1024 * 1024)); // in GB
    
    // Create simple hashed fingerprint string
    const seedStr = `DeviceFingerprint::${platform}::${arch}::${cpuModel}::${totalMem}GB`;
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      const char = seedStr.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0; // Convert to 32bit integer
    }

    return "RT-HW-" + Math.abs(hash).toString(16).toUpperCase();
  }

  /**
   * Generate a pseudo-random unique installation key
   */
  public generateInstallationId(): string {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "INST-";
    for (let i = 0; i < 16; i++) {
      if (i > 0 && i % 4 === 0) result += "-";
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Encrypt helper (XOR cipher + hex buffer)
   */
  private encrypt(text: string): string {
    const textBytes = Buffer.from(text, "utf-8");
    const keyBytes = Buffer.from(this.secretKey, "utf-8");
    const encrypted = Buffer.alloc(textBytes.length);

    for (let i = 0; i < textBytes.length; i++) {
      encrypted[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    return encrypted.toString("hex");
  }

  /**
   * Decrypt helper (Hex buffer + XOR cipher)
   */
  private decrypt(hex: string): string {
    const encrypted = Buffer.from(hex, "hex");
    const keyBytes = Buffer.from(this.secretKey, "utf-8");
    const decrypted = Buffer.alloc(encrypted.length);

    for (let i = 0; i < encrypted.length; i++) {
      decrypted[i] = encrypted[i] ^ keyBytes[i % keyBytes.length];
    }
    return decrypted.toString("utf-8");
  }

  /**
   * Load active license status from local filesystem (License Validation Engine)
   */
  public validateLicense(): LicenseInfo | null {
    const filePath = this.getLicensePath();
    if (!fs.existsSync(filePath)) {
      return null;
    }

    try {
      const encData = fs.readFileSync(filePath, "utf-8");
      const decryptedJson = this.decrypt(encData);
      const license: LicenseInfo = JSON.parse(decryptedJson);

      const now = new Date();
      const expiry = new Date(license.expiryDate);

      // Verify binding validation
      const currentHW = this.generateDeviceFingerprint();
      if (license.deviceId !== currentHW) {
        // Hardware mismatch -> invalidate immediately
        license.status = "expired";
        return license;
      }

      // Expiry validation
      if (now > expiry) {
        license.status = "expired";
        // Check offline grace period (allow 5 grace days beyond official local key expiry)
        const diffTime = Math.abs(now.getTime() - expiry.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const graceLeft = Math.max(0, 5 - diffDays);
        license.graceDaysRemaining = graceLeft;
        
        if (graceLeft > 0) {
          license.status = "trial"; // keep usable under restricted grace period
        }
      } else {
        license.graceDaysRemaining = 5;
      }

      return license;
    } catch (e) {
      console.error("Local activation signature validation failed:", e);
      return null;
    }
  }

  /**
   * Initialize a standard 15-day free offline trial version
   */
  public startTrial(): LicenseInfo {
    const hardwareId = this.generateDeviceFingerprint();
    const instId = this.generateInstallationId();
    const activationDate = new Date();
    
    const expiryDate = new Date();
    expiryDate.setDate(activationDate.getDate() + 15); // Strict 15 trial days

    const trialLic: LicenseInfo = {
      deviceId: hardwareId,
      installationId: instId,
      licenseKey: "RT-TRIAL-15DAYS-FREE-PREVIEW",
      licenseType: "Trial",
      activationDate: activationDate.toISOString(),
      expiryDate: expiryDate.toISOString(),
      status: "trial",
      activatedOffline: true,
      graceDaysRemaining: 0
    };

    this.saveLicense(trialLic);
    return trialLic;
  }

  /**
   * Perform key activation
   */
  public activateWithKey(key: string): LicenseInfo {
    const cleanKey = key.trim().toUpperCase();
    const hwId = this.generateDeviceFingerprint();
    const instId = this.generateInstallationId();
    const actDate = new Date();
    
    // Determine license duration from key characteristics
    let type: LicenseType = "Yearly";
    let daysToAdd = 365;

    if (cleanKey.includes("MONTHLY") || cleanKey.startsWith("RT-M")) {
      type = "Monthly";
      daysToAdd = 30;
    } else if (cleanKey.includes("3M") || cleanKey.startsWith("RT-3")) {
      type = "3Months";
      daysToAdd = 90;
    } else if (cleanKey.includes("6M") || cleanKey.startsWith("RT-6")) {
      type = "6Months";
      daysToAdd = 180;
    } else if (cleanKey.includes("LIFETIME") || cleanKey.startsWith("RT-L")) {
      type = "Lifetime";
      daysToAdd = 365 * 99; // 99 years code base 
    } else if (cleanKey.includes("TRIAL") || cleanKey.startsWith("RT-T")) {
      type = "Trial";
      daysToAdd = 15;
    }

    const expDate = new Date();
    expDate.setDate(actDate.getDate() + daysToAdd);

    const newLic: LicenseInfo = {
      deviceId: hwId,
      installationId: instId,
      licenseKey: cleanKey,
      licenseType: type,
      activationDate: actDate.toISOString(),
      expiryDate: expDate.toISOString(),
      status: "active",
      activatedOffline: true,
      graceDaysRemaining: 5
    };

    this.saveLicense(newLic);
    return newLic;
  }

  /**
   * Persistent storage payload write
   */
  public saveLicense(info: LicenseInfo): void {
    const filePath = this.getLicensePath();
    const payloadJsonStr = JSON.stringify(info);
    const encryptedHexStr = this.encrypt(payloadJsonStr);
    
    // Save locally
    fs.writeFileSync(filePath, encryptedHexStr, "utf-8");
  }

  /**
   * Deactivate and wipe local license configurations
   */
  public deactivate(): void {
    const filePath = this.getLicensePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}
