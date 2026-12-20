import { useEffect } from "react";
import { Link } from "react-router-dom";

export const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export function usePageMeta(title, description) {
  useEffect(() => {
    const prev = document.title;
    document.title = title;
    let m = document.querySelector('meta[name="description"]');
    if (!m) {
      m = document.createElement("meta");
      m.name = "description";
      document.head.appendChild(m);
    }
    if (description) m.content = description;
    return () => { document.title = prev; };
  }, [title, description]);
}

export const Container = ({ children, className = "" }) => <div className={`container ${className}`}>{children}</div>;

export function PageHero({ title, subtitle }) {
  return (
    <section className="page-hero">
      <Container>
        <h1>{title}</h1>
        {subtitle && <p className="lead">{subtitle}</p>}
      </Container>
    </section>
  );
}

export function Section({ title, subtitle, children, tone, id }) {
  return (
    <section className={`section${tone === "alt" ? " alt" : ""}`} id={id}>
      <Container>
        {title && <h2 className="section-h">{title}</h2>}
        {subtitle && <p className="section-sub">{subtitle}</p>}
        {children}
      </Container>
    </section>
  );
}

export function FAQ({ items }) {
  return (
    <div className="faq">
      {items.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}

export function RiskBand() {
  return (
    <section className="risk-band">
      <Container>
        <strong>Risk warning:</strong> Trading synthetic indices carries a high risk of losing your entire stake, and most users lose money.
        Payouts include a built-in margin, so repeated trading loses money on average. Only trade with money you can afford to lose.
        You must be 18 or older. <Link to="/legal/risk">Read the full Risk Disclosure</Link>.
      </Container>
    </section>
  );
}

export function CtaBand({ title = "Ready to take a look?", text = "Create an account in a few minutes. You decide if and when to deposit." }) {
  return (
    <section className="cta-band">
      <Container>
        <h2>{title}</h2>
        <p>{text}</p>
        <Link className="s-btn big accent" to="/signup">Create account</Link>
      </Container>
    </section>
  );
}
