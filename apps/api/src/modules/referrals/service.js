import { ensureAccount, postTransaction } from "../ledger/service.js";

const round4 = (n) => Math.round(n * 10000) / 10000;

export async function payReferralCommissions(client, contract) {
  const t = await client.query("SELECT settings FROM tenants WHERE id=$1", [contract.tenant_id]);
  const s = t.rows[0]?.settings || {};
  const edge = s.houseEdge ?? 0.05;
  const rate = s.referralRate ?? 0;
  const levels = Math.min(Math.max(s.referralLevels ?? 1, 0), 2);
  if (!rate || !levels) return;

  const house = await ensureAccount(client, contract.tenant_id, "house");
  let currentId = contract.user_id;

  for (let level = 1; level <= levels; level++) {
    const r = await client.query("SELECT referred_by FROM users WHERE id=$1", [currentId]);
    const referrerId = r.rows[0]?.referred_by;
    if (!referrerId) return;

    const amount = round4(Number(contract.stake) * edge * rate * (level === 1 ? 1 : 0.5));
    if (amount > 0) {
      const wallet = await ensureAccount(client, contract.tenant_id, "user_wallet", referrerId);
      await postTransaction(client, {
        tenantId: contract.tenant_id,
        kind: "referral",
        idempotencyKey: `ref:${contract.id}:${level}`,
        entries: [
          { accountId: house, amount: -amount },
          { accountId: wallet, amount },
        ],
        metadata: { contractId: contract.id, fromUserId: contract.user_id, level },
      });
    }
    currentId = referrerId;
  }
}
