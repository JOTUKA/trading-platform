import { Link, useOutletContext } from "react-router-dom";
import MarketCards from "../../components/MarketCards";
import BotCards from "../BotCards";
import MarketRows from "../MarketRows";
import LiveDigits from "../LiveDigits";
import { faqItems } from "../content";
import { Container, Section, FAQ, RiskBand, CtaBand, usePageMeta } from "../ui";

const POINTS = [
  ["Results in seconds", "Contracts settle after 1 to 10 ticks, with one tick every second."],
  ["Made for phones", "A fast, simple interface that works on any phone, with mobile money deposits."],
  ["Account security", "Authenticator-app two-step verification, human checks and lockouts protect your account."],
  ["Clear payouts", "You see the exact payout before you buy. The margin is built in and disclosed."],
  ["Always open", "Volatility indices do not close for nights, weekends or holidays."],
  ["Prices you can check", "A fingerprint of each day's price seed is published in advance, so prices can be checked afterwards."],
];

export default function SiteHome() {
  const { site } = useOutletContext();
  const L = site.limits;
  const hasBots = site.bots.length > 0;
  usePageMeta(`${site.name} | Volatility indices`, site.content.heroSubtitle);
  const even = site.contracts.find((c) => c.type === "DIGITEVEN");
  const odd = site.contracts.find((c) => c.type === "DIGITODD");

  return (
    <>
      <section className="bd-hero">
        <Container className="bd-hero-grid">
          <div>
            <h1>{site.content.heroTitle}</h1>
            <p className="bd-lead">{site.content.heroSubtitle}</p>
            <div className="bd-hero-cta">
              <Link className="bd-btn big" to="/signup">Create account</Link>
              {hasBots ? (
                <Link className="bd-btn big ghost" to="/trading-bots">See the bots</Link>
              ) : (
                <a className="bd-btn big ghost" href="#markets">See the markets</a>
              )}
            </div>
            <p className="bd-fine">
              18+ only. Deposit from {L.minDeposit} {L.currency}. You can lose your whole stake on every trade.
            </p>
          </div>
          <LiveDigits symbol="VX100" name="Vol-X 100 (1s) Index" even={even} odd={odd} />
        </Container>
      </section>

      <Container>
        <div className="bd-stats">
          <div className="bd-stat"><b>{site.markets.length}</b><span>Live markets</span></div>
          {hasBots ? (
            <div className="bd-stat"><b>{site.bots.length}</b><span>Trading bots</span></div>
          ) : (
            <div className="bd-stat"><b>{L.minStake} {L.currency}</b><span>Minimum stake</span></div>
          )}
          <div className="bd-stat"><b>{L.minDeposit} {L.currency}</b><span>Minimum deposit</span></div>
          <div className="bd-stat"><b>24/7</b><span>Always open</span></div>
        </div>
      </Container>

      <Section id="markets" title="Markets" subtitle="Trade the last digit of the price. Each market type shows whether it is open for trading.">
        <MarketRows categories={site.categories} />
      </Section>

      <Section tone="alt" title="Live prices">
        <div className="bd-market-wrap"><MarketCards /></div>
      </Section>

      {hasBots && (
        <Section title="Trading bots" subtitle="Rule-based automation that follows your settings. You choose the market, the stake and a daily loss limit.">
          <BotCards bots={site.bots} currency={L.currency} />
          <p className="bd-more"><Link className="bd-btn ghost" to="/trading-bots">How bots work</Link></p>
        </Section>
      )}

      <Section tone={hasBots ? "alt" : undefined} title="How it works">
        <div className="bd-steps">
          <div className="bd-step"><h3>Create your account</h3><p>Sign up with your email, confirm you are 18 or older, and turn on two-step verification.</p></div>
          <div className="bd-step"><h3>Fund your wallet</h3><p>Deposit from {L.minDeposit} {L.currency}. Funds are credited as soon as your payment is confirmed.</p></div>
          <div className="bd-step"><h3>Pick a market and trade</h3><p>Choose a market, a contract and a stake. You see the payout before you buy and the result within seconds.</p></div>
          <div className="bd-step"><h3>Withdraw</h3><p>Request a withdrawal to your own account. Requests are reviewed before payout.</p></div>
        </div>
      </Section>

      <Section tone={hasBots ? undefined : "alt"} title="Why people use us">
        <div className="bd-points">
          {POINTS.map(([t, d]) => (
            <div className="bd-point" key={t}><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </Section>

      <Section tone={hasBots ? "alt" : undefined}>
        <div className="bd-split">
          <div>
            <h3>Deposit and withdraw</h3>
            <p>Fund your wallet with local payment methods and withdraw to your own account.</p>
            <div className="bd-chips">{site.paymentMethods.map((m) => <span className="bd-chip" key={m.id}>{m.name}</span>)}</div>
            <Link className="bd-btn ghost" to="/payments">Payment details</Link>
          </div>
          <div>
            <h3>Partner programme</h3>
            <p>Earn {site.referral.level1Percent}% of the stakes of people you refer, paid from our revenue whether they win or lose. Promising profit to anyone is not allowed.</p>
            <Link className="bd-btn ghost" to="/partners">Become a partner</Link>
          </div>
        </div>
      </Section>

      <Section tone={hasBots ? undefined : "alt"} title="Questions">
        <FAQ items={faqItems(site).slice(0, 6)} />
        <p className="bd-more"><Link className="bd-btn ghost" to="/help">More answers</Link></p>
      </Section>

      <RiskBand />
      <CtaBand />
    </>
  );
}
