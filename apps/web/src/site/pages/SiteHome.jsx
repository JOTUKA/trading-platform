import { Link, useOutletContext } from "react-router-dom";
import { Zap, ShieldCheck, Smartphone, Lock, Clock, Eye, Users, Bot } from "lucide-react";
import { useMarkets } from "../../lib/useMarkets";
import Sparkline from "../../components/Sparkline";
import MarketCards from "../../components/MarketCards";
import ContractTable from "../ContractTable";
import PaymentTable from "../PaymentTable";
import { faqItems, fmtX } from "../content";
import { Container, Section, FAQ, RiskBand, CtaBand, usePageMeta, fmt } from "../ui";

function Hero({ site }) {
  const markets = useMarkets();
  const m = markets.find((x) => x.symbol === "VX100") || markets[0];
  const even = site.contracts.find((c) => c.type === "DIGITEVEN");
  const odd = site.contracts.find((c) => c.type === "DIGITODD");
  const up = m ? m.change5m >= 0 : true;
  const L = site.limits;

  return (
    <section className="hero">
      <Container className="hero-grid">
        <div>
          <span className="pill">Markets open 24/7</span>
          <h1>{site.content.heroTitle}</h1>
          <p className="lead">{site.content.heroSubtitle}</p>
          <div className="hero-cta">
            <Link className="s-btn big accent" to="/signup">Create account</Link>
            <Link className="s-btn big ghost" to="/markets">View markets</Link>
          </div>
          <ul className="hero-facts">
            <li>Deposit from {L.minDeposit} {L.currency}</li>
            <li>Results in seconds</li>
            <li>18+ only</li>
          </ul>
        </div>
        <div className="phone">
          <div className="screen">
            <div className="top"><span className="mk">{m ? m.name : "Loading..."}</span><span>Live</span></div>
            <div className="px">{m ? fmt(m.price) : "..."}</div>
            {m && <div className={up ? "pos" : "neg"} style={{ fontSize: 13, fontWeight: 600 }}>{up ? "+" : ""}{m.change5m.toFixed(2)}% (5m)</div>}
            <div className="chart-mini">{m && <Sparkline data={m.spark} up={up} />}</div>
            <div className="fake"><span>Duration<b>1 tick</b></span><span>Stake<b>10.00 {L.currency}</b></span></div>
            <div className="btns">
              <div style={{ background: "#f04438" }}>Even<small>Payout {even ? (even.minMultiplier * 10).toFixed(2) : "-"}</small></div>
              <div style={{ background: "#12b76a" }}>Odd<small>Payout {odd ? (odd.minMultiplier * 10).toFixed(2) : "-"}</small></div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

const FEATURES = [
  [Zap, "Results in seconds", "Contracts settle after 1 to 10 ticks, with one tick every second."],
  [ShieldCheck, "Verifiable prices", "Each day's price sequence is committed to with a published hash and can be checked once the seed is revealed."],
  [Smartphone, "Built for mobile", "A fast interface that works on any phone, with M-Pesa deposits."],
  [Lock, "Account security", "Authenticator-app 2FA, human checks and lockouts protect your account."],
  [Clock, "Always open", "Synthetic markets do not close for nights, weekends or holidays."],
  [Eye, "Transparent pricing", "You see the exact payout before you buy. The margin is built in and disclosed."],
];

export default function SiteHome() {
  const { site } = useOutletContext();
  const L = site.limits;
  usePageMeta(`${site.name} - Trade synthetic indices`, site.content.heroSubtitle);
  const live = site.paymentMethods.filter((m) => m.status === "live");

  return (
    <>
      <Hero site={site} />

      <section className="stats">
        <Container>
          <div className="stat-item"><b>{site.markets.length}</b><span>Synthetic markets</span></div>
          <div className="stat-item"><b>1 per second</b><span>Price updates</span></div>
          <div className="stat-item"><b>{L.minStake} {L.currency}</b><span>Minimum stake</span></div>
          <div className="stat-item"><b>Daily</b><span>Published fairness hash</span></div>
        </Container>
      </section>

      <Section title="Live markets" subtitle="Computer-generated indices that run around the clock. The number in each name is its volatility level: higher means bigger and faster price swings.">
        <div className="market-wrap"><MarketCards /></div>
        <p style={{ marginTop: 18 }}><Link to="/markets" className="s-btn outline">See all markets</Link></p>
      </Section>

      <Section tone="alt" title="How it works" subtitle="From sign-up to your first trade in a few minutes.">
        <div className="steps">
          <div className="step"><h3>Create your account</h3><p>Sign up with your email, confirm you are 18 or older, and secure it with an authenticator app.</p></div>
          <div className="step"><h3>Fund with M-Pesa</h3><p>Deposit from {L.minDeposit} {L.currency}. Funds are credited as soon as M-Pesa confirms your payment.</p></div>
          <div className="step"><h3>Pick a market and trade</h3><p>Choose a market, a contract and a stake. You see the payout before you buy and the result within seconds.</p></div>
          <div className="step"><h3>Withdraw</h3><p>Request a withdrawal to your M-Pesa number. Requests are reviewed before they are paid out.</p></div>
        </div>
      </Section>

      <Section title="Contracts you can trade" subtitle="Every contract is about the last digit of the price when your trade ends. Payout shown is for each 1 staked, and it is shown in full on the trade screen before you buy.">
        <ContractTable contracts={site.contracts} />
        <div className="callout">The more likely an outcome, the less it pays. Payouts include a built-in margin of about {Math.round(L.houseEdge * 100)}%, so over many trades users get back less than they stake on average.</div>
        <p style={{ marginTop: 18 }}><Link to="/trading" className="s-btn outline">How trading works</Link></p>
      </Section>

      <Section tone="alt" title="Why traders pick us">
        <div className="grid-3">
          {FEATURES.map(([Icon, t, d]) => (
            <div className="feature" key={t}>
              <div className="ic"><Icon size={22} /></div>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Prices you can check" subtitle="Before trading starts each day we publish a hash of a secret seed. When the day ends we reveal the seed. Anyone can confirm that it matches the hash and that the day's prices follow from it.">
        <Link to="/fairness" className="s-btn outline">See how fairness works</Link>
      </Section>

      <Section tone="alt" title="Payments" subtitle="Deposit and withdraw with local methods. More methods are being added by country.">
        <PaymentTable methods={live.length ? live : site.paymentMethods} />
        <p style={{ marginTop: 18 }}><Link to="/payments" className="s-btn outline">All payment methods</Link></p>
      </Section>

      <Section>
        <div className="grid-2">
          <div className="feature">
            <div className="ic"><Bot size={22} /></div>
            <h3>Trading bots (coming soon)</h3>
            <p>Automate your rules with a stake limit, a daily loss limit and a kill switch. Bots do not remove risk, and no bot can beat the platform margin.</p>
            <p style={{ marginTop: 14 }}><Link to="/bots" className="s-btn outline">Learn more</Link></p>
          </div>
          <div className="feature">
            <div className="ic"><Users size={22} /></div>
            <h3>Partner programme</h3>
            <p>Earn {site.referral.level1Percent}% of the stakes of people you refer, paid from our revenue, win or lose. No promises of profit are allowed.</p>
            <p style={{ marginTop: 14 }}><Link to="/partners" className="s-btn outline">Learn more</Link></p>
          </div>
        </div>
      </Section>

      <Section tone="alt" title="Questions">
        <FAQ items={faqItems(site).slice(0, 7)} />
        <p style={{ marginTop: 18 }}><Link to="/help" className="s-btn outline">More answers</Link></p>
      </Section>

      <RiskBand />
      <CtaBand />
    </>
  );
}
