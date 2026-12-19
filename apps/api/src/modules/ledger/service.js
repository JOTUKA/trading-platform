const cents = (n) => Math.round(Number(n) * 10000);

export async function ensureAccount(db, tenantId, type, userId = null) {
  if (userId) {
    await db.query(
      `INSERT INTO accounts (tenant_id, user_id, type) VALUES ($1,$2,$3)
       ON CONFLICT (user_id) WHERE type = 'user_wallet' DO NOTHING`,
      [tenantId, userId, type]
    );
    const r = await db.query("SELECT id FROM accounts WHERE user_id=$1 AND type=$2", [userId, type]);
    return r.rows[0].id;
  }
  await db.query(
    `INSERT INTO accounts (tenant_id, type) VALUES ($1,$2)
     ON CONFLICT (tenant_id, type) WHERE user_id IS NULL DO NOTHING`,
    [tenantId, type]
  );
  const r = await db.query(
    "SELECT id FROM accounts WHERE tenant_id=$1 AND type=$2 AND user_id IS NULL",
    [tenantId, type]
  );
  return r.rows[0].id;
}

export async function getBalance(db, accountId) {
  const r = await db.query(
    "SELECT COALESCE(SUM(amount),0)::text AS balance FROM ledger_entries WHERE account_id=$1",
    [accountId]
  );
  return r.rows[0].balance;
}

// Call inside BEGIN/COMMIT. entries: [{ accountId, amount }] (negative = debit, positive = credit)
export async function postTransaction(client, { tenantId, kind, idempotencyKey, entries, metadata = {} }) {
  if (!entries || entries.length < 2) throw new Error("A transaction needs at least 2 entries");
  if (entries.reduce((s, e) => s + cents(e.amount), 0) !== 0) throw new Error("Transaction does not balance");

  const tx = await client.query(
    `INSERT INTO ledger_transactions (tenant_id, kind, idempotency_key, metadata)
     VALUES ($1,$2,$3,$4) ON CONFLICT (tenant_id, idempotency_key) DO NOTHING RETURNING id`,
    [tenantId, kind, idempotencyKey, metadata]
  );
  if (!tx.rows[0]) {
    const ex = await client.query(
      "SELECT id FROM ledger_transactions WHERE tenant_id=$1 AND idempotency_key=$2",
      [tenantId, idempotencyKey]
    );
    return { duplicate: true, id: ex.rows[0].id };
  }
  for (const e of entries) {
    await client.query(
      "INSERT INTO ledger_entries (transaction_id, account_id, amount) VALUES ($1,$2,$3)",
      [tx.rows[0].id, e.accountId, Number(e.amount).toFixed(4)]
    );
  }
  return { duplicate: false, id: tx.rows[0].id };
}

// Lock a wallet row so concurrent spends can't overdraw it. Call inside a transaction.
export async function lockAndCheckFunds(client, accountId, amount) {
  await client.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [accountId]);
  const balance = await getBalance(client, accountId);
  if (cents(balance) < cents(amount)) throw new Error("Insufficient funds");
}
