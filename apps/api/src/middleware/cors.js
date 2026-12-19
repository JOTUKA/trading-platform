import cors from "cors";
import { pool } from "../db/index.js";

const cache = new Map();

// Only browsers on a registered tenant domain may call the API
export const corsMw = cors({
  origin: async (origin, cb) => {
    if (!origin) return cb(null, true);
    try {
      const host = new URL(origin).hostname.toLowerCase();
      const hit = cache.get(host);
      if (hit && hit.exp > Date.now()) return cb(null, hit.ok);
      const { rowCount } = await pool.query("SELECT 1 FROM tenant_domains WHERE domain=$1", [host]);
      const ok = rowCount > 0;
      cache.set(host, { ok, exp: Date.now() + 60_000 });
      cb(null, ok);
    } catch (e) {
      cb(e);
    }
  },
});
