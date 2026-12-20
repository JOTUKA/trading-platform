import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api } from "../../lib/api";
import { PageHero, Section, RiskBand, CtaBand, usePageMeta } from "../ui";

export default function Fairness() {
  const { site } = useOutletContext();
  const [seeds, setSeeds] = useState([]);
  usePageMeta(`Fairness | ${site.name}`, "How daily seed commitments make our prices verifiable.");
  useEffect(() => { api("/markets/fairness").then((d) => setSeeds(d.seeds)).catch(console.error); }, []);

  return (
    <>
      <PageHero title="Fairness" subtitle="Prices that are committed to in advance and can be checked afterwards." />
      <Section title="How it works">
        <div className="steps" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          <div className="step"><h3>Commit</h3><p>Each day we generate a secret random seed and publish its SHA-256 hash below, before trading on that day.</p></div>
          <div className="step"><h3>Trade</h3><p>Every price is calculated from that seed. We cannot change a price later without breaking the hash.</p></div>
          <div className="step"><h3>Reveal</h3><p>When the day ends we publish the seed. Anyone can check it matches the hash and recompute the prices.</p></div>
        </div>
        <div className="callout">
          <strong>The method.</strong> For market M and tick number n, compute HMAC-SHA256 of the text "M:n" using the seed as the key. Turn the first two 6-byte halves into two numbers u1 and u2 between 0 and 1,
          and get a normal random value z = sqrt(-2 ln u1) x cos(2 pi u2). The next price is the previous price x exp(-s&sup2;/2 + s x z), rounded to 2 decimals, where s is the market's volatility divided by the square root of 31,536,000.
          The last digit is the final digit of the price. A downloadable price history and a one-click checker are planned.
        </div>
        <div className="callout">
          <strong>What this does and does not prove.</strong> We know the seed during the day, so the commitment does not hide prices from us. What it proves is that the prices were not altered after the fact.
        </div>
      </Section>
      <Section tone="alt" title="Daily commitments">
        <div className="scroll-x">
          <table className="table-site">
            <thead><tr><th>Day (UTC)</th><th>Seed hash (SHA-256)</th><th>Revealed seed</th></tr></thead>
            <tbody>
              {seeds.map((s) => (
                <tr key={s.day}>
                  <td>{s.day}</td>
                  <td className="mono">{s.seed_hash}</td>
                  <td className="mono">{s.seed || "Revealed after the day ends"}</td>
                </tr>
              ))}
              {!seeds.length && <tr><td colSpan={3} className="muted">No data yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Section>
      <RiskBand />
      <CtaBand />
    </>
  );
}
