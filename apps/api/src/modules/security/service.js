import { pool } from "../../db/index.js";
import { decrypt, sha256 } from "../../lib/crypto.js";
import { verifyTotp } from "../../lib/totp.js";

// Accepts a 6-digit authenticator code or a one-time recovery code
export async function checkSecondFactor(user, rawCode) {
  const code = String(rawCode || "").replace(/\s/g, "");
  if (/^\d{6}$/.test(code)) {
    if (!user.totp_enabled || !user.totp_secret_enc) return false;
    const step = verifyTotp(decrypt(user.totp_secret_enc), code);
    if (!step) return false;
    // each 30-second code works once
    const r = await pool.query("UPDATE users SET totp_last_step=$2 WHERE id=$1 AND totp_last_step < $2", [user.id, step]);
    return r.rowCount === 1;
  }
  if (!code) return false;
  const r = await pool.query(
    "UPDATE recovery_codes SET used_at=now() WHERE user_id=$1 AND code_hash=$2 AND used_at IS NULL",
    [user.id, sha256(code.toLowerCase().replace(/-/g, ""))]
  );
  return r.rowCount === 1;
}
