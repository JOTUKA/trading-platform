import { useOutletContext } from "react-router-dom";
import ContractTable from "../ContractTable";
import { faqItems } from "../content";
import { PageHero, Section, FAQ, RiskBand, CtaBand, usePageMeta } from "../ui";

export default function Trading() {
  const { site } = useOutletContext();
  const L = site.limits;
  const even = site.contracts.find((c) => c.type === "DIGITEVEN");
  const stake = 10;
  const payout = even ? stake * even.minMultiplier : 0;
  usePageMeta(`Trading | ${site.name}`, "Digit contracts: Over, Under, Even, Odd, Matches and Differs.");

  return (
    <>
      <PageHero title="How trading works" subtitle="Every contract is a prediction about the last digit of the price." />
      <Section title="Contract types" subtitle="Choose a contract, a digit where needed, a duration and a stake.">
        <ContractTable contracts={site.contracts} />
      </Section>
      <Section tone="alt" title="Step by step">
        <div className="steps">
          <div className="step"><h3>Choose a market</h3><p>Pick one of our synthetic indices and watch the live price.</p></div>
          <div className="step"><h3>Choose a contract</h3><p>For example Even or Odd, or Over or Under a digit you pick.</p></div>
          <div className="step"><h3>Set duration and stake</h3><p>1 to 10 ticks, and a stake from {L.minStake} to {L.maxStake} {L.currency}. The payout is shown before you buy.</p></div>
          <div className="step"><h3>See the result</h3><p>After your chosen number of ticks the last digit decides. A win pays out to your wallet immediately.</p></div>
        </div>
      </Section>
      {even && (
        <Section title="A worked example">
          <div className="callout">
            You stake <strong>{stake.toFixed(2)} {L.currency}</strong> on <strong>Even</strong> for 1 tick. The payout shown is <strong>{payout.toFixed(2)} {L.currency}</strong>.
            If the last digit of the next price is even, you receive {payout.toFixed(2)} (a profit of {(payout - stake).toFixed(2)}). If it is odd, you lose the {stake.toFixed(2)} stake. You can never lose more than your stake on a contract.
          </div>
        </Section>
      )}
      <Section tone="alt" title="Common questions">
        <FAQ items={faqItems(site).slice(3, 8)} />
      </Section>
      <RiskBand />
      <CtaBand />
    </>
  );
}
