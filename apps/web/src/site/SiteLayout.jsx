import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import "./site.css";

const NAV = [["/markets", "Markets"], ["/trading", "Trading"], ["/payments", "Payments"], ["/bots", "Bots"], ["/partners", "Partners"], ["/help", "Help"]];
const COLS = [
  ["Trade", [["/markets", "Markets"], ["/trading", "Contract types"], ["/bots", "Bots"], ["/fairness", "Fairness"]]],
  ["Company", [["/about", "About us"], ["/security", "Security"], ["/partners", "Partners"], ["/contact", "Contact"]]],
  ["Support", [["/help", "Help centre"], ["/payments", "Payment methods"], ["/legal/responsible", "Responsible trading"]]],
  ["Legal", [["/legal/terms", "Terms and conditions"], ["/legal/privacy", "Privacy policy"], ["/legal/risk", "Risk disclosure"]]],
];

export default function SiteLayout({ tenant }) {
  const { user } = useAuth();
  const [site, setSite] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => { api("/site").then(setSite).catch((e) => setErr(e.message)); }, []);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);

  const { name, branding } = tenant;
  const cta = user ? (
    <Link className="s-btn" to="/dashboard">Dashboard</Link>
  ) : (
    <>
      <Link className="s-link" to="/login">Log in</Link>
      <Link className="s-btn" to="/signup">Sign up</Link>
    </>
  );

  return (
    <div className="site">
      <header className="site-nav">
        <div className="container nav-inner">
          <Link to="/" className="nav-brand">
            {branding.logoUrl && <img src={branding.logoUrl} alt={name} />}
            <span>{name}</span>
          </Link>
          <nav className={`nav-links${open ? " open" : ""}`}>
            {NAV.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          </nav>
          <div className="nav-cta">{cta}</div>
          <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X size={24} /> : <Menu size={24} />}</button>
        </div>
      </header>

      <main>
        {site ? <Outlet context={{ site, tenant }} /> : <div className="container" style={{ padding: "80px 20px" }}>{err || "Loading..."}</div>}
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="foot-grid">
            <div>
              <div className="nav-brand" style={{ color: "#fff", marginBottom: 12 }}>
                {branding.logoUrl && <img src={branding.logoUrl} alt={name} />}
                <span>{name}</span>
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.7 }}>Trade synthetic indices with clear payouts, M-Pesa deposits and verifiable prices.</p>
            </div>
            {COLS.map(([h, links]) => (
              <div key={h}>
                <h4>{h}</h4>
                {links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
              </div>
            ))}
          </div>
          <div className="foot-risk">
            <p><strong>Risk warning:</strong> Trading synthetic indices carries a high risk of losing your entire stake, and most users lose money. Payouts include a built-in margin. Only trade with money you can afford to lose. 18+ only. Services are not available in all countries. See the <Link to="/legal/risk" style={{ display: "inline", textDecoration: "underline" }}>Risk Disclosure</Link>.</p>
            {site && (
              <p style={{ marginTop: 10 }}>
                &copy; {new Date().getFullYear()} {site.company.name || name}. {site.company.license}
              </p>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
