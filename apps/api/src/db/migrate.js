import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "./index.js";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");
await pool.query("CREATE TABLE IF NOT EXISTS _migrations (name text PRIMARY KEY, run_at timestamptz DEFAULT now())");
const done = new Set((await pool.query("SELECT name FROM _migrations")).rows.map(r => r.name));

for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".sql")).sort()) {
  if (done.has(file)) continue;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(fs.readFileSync(path.join(dir, file), "utf8"));
    await client.query("INSERT INTO _migrations (name) VALUES ($1)", [file]);
    await client.query("COMMIT");
    console.log("applied", file);
  } catch (e) {
    await client.query("ROLLBACK");
    console.error("failed", file, e.message);
    process.exit(1);
  } finally {
    client.release();
  }
}
await pool.end();
