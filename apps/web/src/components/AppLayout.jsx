import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Home, TrendingUp, Bot, Briefcase, Wallet, Users, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const NAV = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/trade", label: "Trade", icon: TrendingUp },
  { to: "/bots", label: "Bots", icon: Bot },
  { to: "/portfolio", label: "Portfolio", icon: Briefcase },
  { to: "/wallet", label: "Wallet", icon: Wallet },
  { to: "/referrals", label: "Referrals", icon: Users },
];

export default function AppLayout({ tenant }) {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [wallet, setWallet] = useState(null);
  const { name, branding } = tenant;

  const refreshWallet = useCallback(
    () => api("/wallet", { token }).then(setWallet).catch(console.error),
    [token]
  );
  useEffect(() => { refreshWallet(); }, [refreshWallet]);

  const money = wallet
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: wallet.currency }).format(wallet.balance)
    : "...";
  const initial = (user.fullName || user.email)[0].toUpperCase();

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          {branding.logoUrl && <img src={branding.logoUrl} alt={name} />}
          <span>{name}</span>
        </div>
        {[...NAV, ...(user.role !== "user" ? [{ to: "/admin", label: "Admin", icon: ShieldCheck }] : [])].map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-brand">
            {branding.logoUrl && <img src={branding.logoUrl} alt={name} />}
            <span>{name}</span>
          </div>
          <div className="balance-pill">
            <span>Real account</span>
            <strong>{money}</strong>
          </div>
          <button className="btn btn-sm" onClick={() => navigate("/wallet")}>Deposit</button>
          <Link to="/profile" className="avatar" title="Profile and security">{initial}</Link>
          <button className="btn btn-ghost" onClick={logout} title="Log out"><LogOut size={20} /></button>
        </header>
        <main className="content">
          <Outlet context={{ wallet, refreshWallet }} />
        </main>
      </div>
    </div>
  );
}


