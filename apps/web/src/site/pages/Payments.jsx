import { useOutletContext } from "react-router-dom";
import PaymentTable from "../PaymentTable";
import { PageHero, Section, RiskBand, CtaBand, usePageMeta } from "../ui";

export default function Payments() {
  const { site } = useOutletContext();
  usePageMeta(`Payments | ${site.name}`, "Deposit and withdraw with local payment methods.");
  return (
    <>
      <PageHero title="Payment methods" subtitle="Use your favourite local method to fund your account and get paid." />
      <Section title="Available methods" subtitle="Methods are added country by country. Limits are in USD.">
        <PaymentTable methods={site.paymentMethods} searchable />
      </Section>
      <Section tone="alt" title="Good to know">
        <div className="grid-3">
          <div className="feature"><h3>Your name only</h3><p>Deposit and withdraw using payment accounts registered in your own name.</p></div>
          <div className="feature"><h3>Clear conversion</h3><p>For M-Pesa you see the amount in KES before you confirm.</p></div>
          <div className="feature"><h3>Reviewed withdrawals</h3><p>Withdrawals are reviewed before they are paid out, and we may ask you to verify your identity first.</p></div>
        </div>
      </Section>
      <RiskBand />
      <CtaBand />
    </>
  );
}
