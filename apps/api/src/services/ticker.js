import { WebSocketServer } from "ws";
import { pool } from "../db/index.js";
import { SYMBOLS, nextPrice, newSeed, hashSeed } from "@platform/engine";

const BUFFER = 300; // 5 minutes of 1s ticks
const state = new Map(); // symbol -> { price, seq, buf: [{t, p}] }
let seed = null;
let wss = null;
let running = false;
const listeners = [];
export const onTicks = (fn) => listeners.push(fn);

const today = () => new Date().toISOString().slice(0, 10);

async function loadSeed(day) {
  const find = () => pool.query("SELECT id, day::text AS day, seed FROM tick_seeds WHERE day=$1", [day]);
  let r = await find();
  if (r.rows[0]) return r.rows[0];
  const s = newSeed();
  await pool.query(
    "INSERT INTO tick_seeds (day, seed, seed_hash) VALUES ($1,$2,$3) ON CONFLICT (day) DO NOTHING",
    [day, s, hashSeed(s)]
  );
  r = await find();
  return r.rows[0];
}

async function rollDay(day) {
  await pool.query("UPDATE tick_seeds SET revealed=true WHERE id=$1", [seed.id]);
  seed = await loadSeed(day);
  for (const st of state.values()) st.seq = 0;
}

function broadcast(rows) {
  const msg = JSON.stringify({
    type: "ticks",
    ticks: rows.map((r) => ({ s: r.symbol, p: r.price, t: r.ts, n: r.seq })),
  });
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
}

async function tick() {
  if (running) return;
  running = true;
  try {
    const day = today();
    if (day !== seed.day) await rollDay(day);

    const now = Date.now();
    const rows = [];
    for (const s of SYMBOLS) {
      const st = state.get(s.symbol);
      const price = nextPrice(st.price, s.vol, seed.seed, s.symbol, st.seq);
      rows.push({ symbol: s.symbol, seq: st.seq, price, ts: now });
      st.price = price;
      st.seq += 1;
      st.buf.push({ t: now, p: price });
      if (st.buf.length > BUFFER) st.buf.shift();
    }
    broadcast(rows);
    for (const fn of listeners) fn(rows);

    const values = [];
    const params = [];
    rows.forEach((r, i) => {
      const o = i * 5;
      values.push(`($${o + 1},$${o + 2},$${o + 3},$${o + 4},to_timestamp($${o + 5}::double precision / 1000))`);
      params.push(r.symbol, seed.id, r.seq, r.price, r.ts);
    });
    await pool.query(
      `INSERT INTO ticks (symbol, seed_id, seq, price, ts) VALUES ${values.join(",")} ON CONFLICT DO NOTHING`,
      params
    );
  } catch (e) {
    console.error("tick error:", e.message);
  } finally {
    running = false;
  }
}

export async function startTicker(server) {
  wss = new WebSocketServer({ server, path: "/ws" });
  await pool.query("UPDATE tick_seeds SET revealed=true WHERE day < $1", [today()]);
  seed = await loadSeed(today());

  for (const s of SYMBOLS) {
    const hist = await pool.query(
      "SELECT price::float AS price, seed_id, seq, ts FROM ticks WHERE symbol=$1 ORDER BY ts DESC LIMIT $2",
      [s.symbol, BUFFER]
    );
    const rows = hist.rows.reverse();
    const last = rows[rows.length - 1];
    state.set(s.symbol, {
      price: last ? last.price : s.start,
      seq: last && last.seed_id === seed.id ? last.seq + 1 : 0,
      buf: rows.map((r) => ({ t: r.ts.getTime(), p: r.price })),
    });
  }
  setInterval(tick, 1000);
  console.log("Ticker started");
}

export function getMarkets() {
  return SYMBOLS.map((s) => {
    const st = state.get(s.symbol);
    const spark = st.buf.map((x) => x.p);
    const first = spark[0] ?? st.price;
    const change5m = first ? ((st.price - first) / first) * 100 : 0;
    return { symbol: s.symbol, name: s.name, vol: s.vol, price: st.price, change5m, spark };
  });
}

export function getRecentTicks(symbol, count = 120) {
  const st = state.get(symbol);
  return st ? st.buf.slice(-count) : null;
}

