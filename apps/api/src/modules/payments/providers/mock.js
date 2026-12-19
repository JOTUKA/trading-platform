import crypto from "crypto";

export async function initiateDeposit() {
  return { providerRef: "mock_" + crypto.randomUUID() };
}
