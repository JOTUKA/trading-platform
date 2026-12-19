import crypto from "crypto";

export const SYMBOLS = [
  { symbol: "VX10", name: "Vol-X 10 (1s) Index", vol: 0.10, start: 5000 },
  { symbol: "VX25", name: "Vol-X 25 (1s) Index", vol: 0.25, start: 12000 },
  { symbol: "VX50", name: "Vol-X 50 (1s) Index", vol: 0.50, start: 25000 },
  { symbol: "VX75", name: "Vol-X 75 (1s) Index", vol: 0.75, start: 3000 },
  { symbol: "VX100", name: "Vol-X 100 (1s) Index", vol: 1.0, start: 1500 },
];

const SECONDS_PER_YEAR = 31_536_000;

export const newSeed = () => crypto.randomBytes(32).toString("hex");
export const hashSeed = (seed) => crypto.createHash("sha256").update(seed).digest("hex");

export function randomNormal(seed, symbol, seq) {
  const h = crypto.createHmac("sha256", seed).update(`${symbol}:${seq}`).digest();
  const u1 = (h.readUIntBE(0, 6) + 1) / (2 ** 48 + 1);
  const u2 = (h.readUIntBE(6, 6) + 1) / (2 ** 48 + 1);
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function nextPrice(prev, vol, seed, symbol, seq) {
  const s = vol / Math.sqrt(SECONDS_PER_YEAR);
  const z = randomNormal(seed, symbol, seq);
  return Math.round(prev * Math.exp(-0.5 * s * s + s * z) * 100) / 100;
}

export const lastDigit = (price) => Math.round(price * 100) % 10;
