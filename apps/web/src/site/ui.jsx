import { useEffect } from "react";
import { Link } from "react-router-dom";

export const fmt = (n) =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
export const fmtX = (n) => `${Number(n).toFixed(2)}x`;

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
    return () => {
      document.title = prev;
    };
  }, [title, description]);
}

export const Container = ({ children, className = "" }) => (
  <div className={`bd-container ${className}`}>{children}</div>
);

export function PageHero({ title, subtitle }) {
  return (
    <section className="bd-pagehero">
      <Container>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </Container>
    </section>
  );
}

export function Section({ title, subtitle, children, tone, id }) {
  return (
    <section className={`bd-section${tone === "alt" ? " alt" : ""}`} id={id}>
      <Container>
        {title && <h2 className="bd-h2">{title}</h2>}
        {subtitle && <p className="bd-sub">{subtitle}</p>}
        {children}
      </Container>
    </section>
  );
}

export function FAQ({ items }) {
  return (
    <div className="bd-faq">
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
    <section className="bd-risk">
      <Container>
        <strong>Risk warning:</strong> Trading carries a high risk of losing your entire stake, and most users lose money. Payouts include
        a built-in margin. Only trade with money you can afford to lose. You must be 18 or older.{" "}
        <Link to="/legal/risk">Read the Risk Disclosure</Link>.
      </Container>
    </section>
  );
}

export function CtaBand({ title = "Open an account", text = "It takes a few minutes. You decide if and when to deposit.", to = "/signup", label = "Create account" }) {
  return (
    <section className="bd-ctaband">
      <Container>
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <Link className="bd-btn big light" to={to}>{label}</Link>
      </Container>
    </section>
  );
}

export const Tag = ({ status }) => (
  <span className={`bd-tag ${status === "live" ? "live" : "soon"}`}>{status === "live" ? "Live" : "Soon"}</span>
);
