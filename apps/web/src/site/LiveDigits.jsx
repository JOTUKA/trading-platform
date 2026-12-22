import { lastDigit } from "@platform/engine/contracts";
import { useTicks } from "../lib/useTicks";
import { fmt, fmtX } from "./ui";

// Real live data: the latest price and the last digit of each recent price.
export default function LiveDigits({ symbol = "VX100", name, even, odd }) {
  const ticks = useTicks(symbol, 24);
  const last = ticks[ticks.length - 1];
  const prev = ticks[ticks.length - 2];
  const delta = last && prev ? last.p - prev.p : 0;
  const up = delta >= 0;

  return (
    <div className="bd-console" aria-label="Live price and last digits">
      <div className="bd-console-head">
        <span>{name || symbol}</span>
        <span className="bd-live"><i />Live</span>
      </div>
      <div className="bd-console-price">{last ? fmt(last.p) : "..."}</div>
      <div className={up ? "bd-up" : "bd-down"}>{last && prev ? `${up ? "+" : ""}${delta.toFixed(2)} last tick` : "\u00a0"}</div>
      <div className="bd-digits">
        {ticks.map((t, i) => {
          const d = lastDigit(t.p);
          const now = i === ticks.length - 1;
          return <span key={t.t} className={`bd-dg ${d % 2 === 0 ? "even" : "odd"}${now ? " now" : ""}`}>{d}</span>;
        })}
      </div>
      <p className="bd-cap">The last digit of each price, newest on the right. Filled circles are even digits.</p>
      {even && odd && (
        <div className="bd-pays">
          <div>Even pays<b>{fmtX(even.minMultiplier)}</b></div>
          <div>Odd pays<b>{fmtX(odd.minMultiplier)}</b></div>
        </div>
      )}
    </div>
  );
}
