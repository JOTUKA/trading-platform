import { lastDigit } from "@platform/engine/contracts";

export default function DigitStats({ ticks }) {
  const digits = ticks.slice(-100).map((t) => lastDigit(t.p));
  const counts = Array(10).fill(0);
  digits.forEach((d) => counts[d]++);
  const total = digits.length || 1;
  const pct = counts.map((c) => (c / total) * 100);
  const max = Math.max(...pct);
  const min = Math.min(...pct);
  const cur = digits.length ? digits[digits.length - 1] : null;

  return (
    <div className="digits">
      {pct.map((p, d) => {
        let cls = "digit-ring";
        if (digits.length && p === max) cls += " hi";
        else if (digits.length && p === min) cls += " lo";
        if (d === cur) cls += " cur";
        return (
          <div key={d} className="digit">
            <span className={cls}>{d}</span>
            <small>{p.toFixed(1)}%</small>
          </div>
        );
      })}
    </div>
  );
}
