import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import "./site.css";

export default function SiteLayout({ tenant }) {
  const { user } = useAuth();
  const [site, setSite] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    api("/site").then(setSite).catch((e) => setErr(e.message));
  }, []);
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const { name, branding } = tenant;
  const hasBots = !!(site && site.bots && site.bots.length);

  const nav = [
    ["/markets", "Markets"],
    ...(hasBots ? [["/trading-bots", "Bots"]] : []),
    ["/payments", "Payments"],
    ["/partners", "Partners"],
    ["/help", "Help"],
  ];
  const cols = [
    ["Trade", [["/markets", "Markets"], ...(hasBots ? [["/trading-bots", "Trading bots"]] : []), ["/payments", "Payments"]]],
    ["Company", [["/about", "About us"], ["/security", "Security"], ["/partners", "Partners"], ["/contact", "Contact"]]],
    ["Support", [["/help", "Help centre"], ["/legal/responsible", "Responsible trading"]]],
    ["Legal", [["/legal/terms", "Terms and conditions"], ["/legal/privacy", "Privacy policy"], ["/legal/risk", "Risk disclosure"]]],
  ];

  return (
    <div className="bd">
      <header className="bd-nav">
        <div className="bd-container bd-nav-inner">
          <Link to="/" className="bd-brand">
            {branding.logoUrl && <img src={branding.logoUrl} alt="" />}
            <span>{name}</span>
          </Link>
          <nav className={`bd-links${open ? " open" : ""}`} aria-label="Main">
            {nav.map(([to, label]) => (
              <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "active" : "")}>{label}</NavLink>
            ))}
          </nav>
          <div className="bd-cta">
            {user ? (
              <Link className="bd-btn small" to="/dashboard">Dashboard</Link>
            ) : (
              <>
                <Link className="bd-link" to="/login">Log in</Link>
                <Link className="bd-btn small" to="/signup">Sign up</Link>
              </>
            )}
          </div>
          <button className="bd-toggle" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      <main>
        {site ? (
          <Outlet context={{ site, tenant }} />
        ) : (
          <div className="bd-container" style={{ padding: "90px 22px" }}>{err || "Loading..."}</div>
        )}
      </main>

      <footer className="bd-footer">
        <div className="bd-container">
          <div className="bd-foot-grid">
            <div>
              <div className="bd-brand" style={{ color: "#fff", marginBottom: 12 }}>
                {branding.logoUrl && <img src={branding.logoUrl} alt="" />}
                <span>{name}</span>
              </div>
              <p>Trade volatility indices around the clock, with clear payouts and limits you control.</p>
            </div>
            {cols.map(([h, links]) => (
              <div key={h}>
                <h4>{h}</h4>
                {links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
              </div>
            ))}
          </div>
          <div className="bd-foot-risk">
            <p>
              Trading carries a high risk of losing your entire stake, and most users lose money. Only trade with money you can afford to lose.
              18+ only. Services are not available in all countries.
            </p>
            <p style={{ marginTop: 10 }}>&copy; {new Date().getFullYear()} {(site && site.company.name) || name}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
