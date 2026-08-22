import { describe, expect, it } from "vitest";
import { createVaultRecoveryBundle, recoverVaultPassphrase } from "./vaultCrypto";

describe("رموز استرداد الخزنة", () => {
  it("تغلف رمز الخزنة وتستعيده بأحد الرموز التي يحددها المستخدم فقط", async () => {
    const masterPassword = "Vault-Passphrase-2026";
    const codes = ["My-Backup-Code-01", "My-Backup-Code-02"];
    const { serializedBundle, codeCount } = await createVaultRecoveryBundle(masterPassword, codes);

    expect(codeCount).toBe(2);
    expect(serializedBundle).not.toContain(masterPassword);
    await expect(recoverVaultPassphrase(serializedBundle, codes[0])).resolves.toBe(masterPassword);
    await expect(recoverVaultPassphrase(serializedBundle, "WRONG-CODE")).rejects.toThrow("رمز الاسترداد");
  });
});
