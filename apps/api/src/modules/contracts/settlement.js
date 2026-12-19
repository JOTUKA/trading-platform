import { pool } from "../../db/index.js";
import { lastDigit, isWin } from "@platform/engine";
import { onTicks } from "../../services/ticker.js";
import { ensureAccount, postTransaction } from "../ledger/service.js";
import { payReferralCommissions } from "../referrals/service.js";

async function settleSymbol({ symbol, price, ts }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Only contracts bought BEFORE this tick was generated count it
    const { rows } = await client.query(
      "SELECT * FROM contracts WHERE symbol=$1 AND status='open' AND start_ms < $2 FOR UPDATE",
      [symbol, ts]
    );
    if (!rows.length) {
      await client.query("COMMIT");
      return;
    }
    const digit = lastDigit(price);

    for (const c of rows) {
      const seen = c.ticks_seen + 1;
      if (seen < c.duration_ticks) {
        await client.query("UPDATE contracts SET ticks_seen=$2 WHERE id=$1", [c.id, seen]);
        continue;
      }
      const won = isWin(c.type, c.barrier, digit);
      await client.query(
        `UPDATE contracts SET status=$2, ticks_seen=$3, exit_price=$4, exit_digit=$5, settled_at=now()
         WHERE id=$1 AND status='open'`,
        [c.id, won ? "won" : "lost", seen, price, digit]
      );
      if (won) {
        const wallet = await ensureAccount(client, c.tenant_id, "user_wallet", c.user_id);
        const house = await ensureAccount(client, c.tenant_id, "house");
        await postTransaction(client, {
          tenantId: c.tenant_id,
          kind: "payout",
          idempotencyKey: `settle:${c.id}`,
          entries: [
            { accountId: house, amount: -Number(c.payout) },
            { accountId: wallet, amount: Number(c.payout) },
          ],
          metadata: { contractId: c.id },
        });
      }
      await payReferralCommissions(client, c);
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

let queue = Promise.resolve();

export function registerSettlement() {
  onTicks((rows) => {
    queue = queue
      .then(async () => {
        for (const t of rows) {
          try {
            await settleSymbol(t);
          } catch (e) {
            console.error("settlement error", t.symbol, e.message);
          }
        }
      })
      .catch(() => {});
  });
}
