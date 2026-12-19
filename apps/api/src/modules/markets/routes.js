import { Router } from "express";
import { pool } from "../../db/index.js";
import { getMarkets, getRecentTicks } from "../../services/ticker.js";

const router = Router();

router.get("/", (req, res) => res.json({ markets: getMarkets() }));

router.get("/fairness", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT day::text AS day, seed_hash, CASE WHEN revealed THEN seed END AS seed
       FROM tick_seeds ORDER BY day DESC LIMIT 30`
    );
    res.json({ seeds: rows });
  } catch (e) {
    next(e);
  }
});

router.get("/:symbol/ticks", (req, res) => {
  const count = Math.min(Number(req.query.count) || 120, 300);
  const ticks = getRecentTicks(req.params.symbol.toUpperCase(), count);
  if (!ticks) return res.status(404).json({ error: "Unknown market" });
  res.json({ ticks });
});

export default router;
