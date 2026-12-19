import test from "node:test";
import assert from "node:assert/strict";
import { CONTRACT_TYPES, winProbability, quotePayout, isWin, validateContract, lastDigit, nextPrice } from "../src/index.js";

test("every contract returns 95% of stakes to players on average (5% edge)", () => {
  for (const [type, def] of Object.entries(CONTRACT_TYPES)) {
    const barriers = def.needsBarrier
      ? Array.from({ length: def.barriers[1] - def.barriers[0] + 1 }, (_, i) => def.barriers[0] + i)
      : [null];
    for (const b of barriers) {
      const payout = quotePayout(type, b, 100, 0.05);
      assert.ok(payout > 100, `${type} ${b}: payout must exceed stake`);
      assert.ok(Math.abs(winProbability(type, b) * payout - 95) < 0.05, `${type} ${b}: return to player`);
    }
  }
});

test("win rules", () => {
  assert.equal(isWin("DIGITOVER", 4, 5), true);
  assert.equal(isWin("DIGITOVER", 4, 4), false);
  assert.equal(isWin("DIGITUNDER", 4, 3), true);
  assert.equal(isWin("DIGITUNDER", 4, 4), false);
  assert.equal(isWin("DIGITEVEN", null, 0), true);
  assert.equal(isWin("DIGITODD", null, 0), false);
  assert.equal(isWin("DIGITMATCH", 7, 7), true);
  assert.equal(isWin("DIGITDIFF", 7, 7), false);
});

test("barrier validation", () => {
  assert.ok(validateContract("DIGITOVER", 9));
  assert.ok(validateContract("DIGITUNDER", 0));
  assert.ok(validateContract("DIGITMATCH", 10));
  assert.equal(validateContract("DIGITOVER", 4), null);
  assert.equal(validateContract("DIGITEVEN", null), null);
});

test("last digits are close to uniform", () => {
  for (const vol of [0.1, 1.0]) {
    let price = 5000;
    const counts = Array(10).fill(0);
    for (let i = 0; i < 100000; i++) {
      price = nextPrice(price, vol, "test-seed", "VX", i);
      counts[lastDigit(price)]++;
    }
    counts.forEach((c) => assert.ok(c > 9500 && c < 10500, `digit count ${c} out of range (vol ${vol})`));
  }
});
