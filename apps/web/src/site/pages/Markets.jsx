import { Link, useOutletContext } from "react-router-dom";
import { useMarkets } from "../../lib/useMarkets";
import Sparkline from "../../components/Sparkline";
import { PageHero, Section, RiskBand, CtaBand, usePageMeta, fmt } from "../ui";

export default function Markets() {
  const { site } = useOutletContext();
  const markets = useMarkets();
  const L = site.limits;
  usePageMeta(`Markets | ${site.name}`, "Live synthetic indices that run 24/7.");

  return (
    <>
      <PageHero title="Markets" subtitle="Five synthetic indices, live around the clock. Prices update every second." />
      <Section title="Volatility indices" subtitle="The number in each name is the annualised volatility the index is built to mimic. A higher number means bigger and faster price swings.">
        <div className="scroll-x">
          <table className="table-site">
            <thead><tr><th>Market</th><th>Volatility</th><th>Price</th><th>Change (5m)</th><th>Chart</th><th></th></tr></thead>
            <tbody>
              {markets.map((m) => {
                const up = m.change5m >= 0;
                return (
                  <tr key={m.symbol}>
                    <td><strong>{m.name}</strong></td>
                    <td>{Math.round(m.vol * 100)}%</td>
                    <td style={{ fontVariantNumeric: "tabular-nums" }}>{fmt(m.price)}</td>
                    <td className={up ? "pos" : "neg"}>{up ? "+" : ""}{m.change5m.toFixed(2)}%</td>
                    <td><Sparkline data={m.spark} up={up} /></td>
                    <td><Link className="s-btn" to={`/trade?symbol=${m.symbol}`}>Trade</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
      <Section tone="alt" title="How the prices are made" subtitle="These markets are produced by our own price engine, once per second, using a random process with a fixed volatility. No news, company or economy moves them, and past patterns do not predict what comes next.">
        <p><Link to="/fairness" className="s-btn outline">How we prove they are fair</Link></p>
      </Section>
      <Section title="Trading limits">
        <div className="grid-3">
          <div className="feature"><h3>Stake</h3><p>{L.minStake} to {L.maxStake} {L.currency} per contract.</p></div>
          <div className="feature"><h3>Duration</h3><p>1 to 10 ticks. One tick is one second.</p></div>
          <div className="feature"><h3>Hours</h3><p>Markets are open 24 hours a day, 7 days a week.</p></div>
        </div>
      </Section>
      <RiskBand />
      <CtaBand />
    </>
  );
}
