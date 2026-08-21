import { describe, expect, it } from "vitest";
import { createVaultRecoveryBundle, recoverVaultPassphrase } from "./vaultCrypto";

describe("رموز استرداد الخزنة", () => {
  it("تغلف رمز الخزنة وتستعيده بأحد الرموز المتولدة فقط", async () => {
    const masterPassword = "Vault-Passphrase-2026";
    const { codes, serializedBundle } = await createVaultRecoveryBundle(masterPassword);

    expect(codes).toHaveLength(5);
    expect(serializedBundle).not.toContain(masterPassword);
    await expect(recoverVaultPassphrase(serializedBundle, codes[0])).resolves.toBe(masterPassword);
    await expect(recoverVaultPassphrase(serializedBundle, "WRONG-CODE")).rejects.toThrow("رمز الاسترداد");
  });
});
