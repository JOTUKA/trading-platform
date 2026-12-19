import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import ContractList from "../components/ContractList";

const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function Portfolio() {
  const { token } = useAuth();
  const [contracts, setContracts] = useState([]);

  const load = () => api("/contracts?limit=50", { token }).then((d) => setContracts(d.contracts)).catch(console.error);
  useEffect(() => { load(); }, []);

  const hasOpen = contracts.some((c) => c.status === "open");
  useEffect(() => {
    if (!hasOpen) return;
    const id = setInterval(load, 2000);
    return () => clearInterval(id);
  }, [hasOpen]);

  const closed = contracts.filter((c) => c.status !== "open");
  const net = closed.reduce((s, c) => s + (c.status === "won" ? c.payout - c.stake : -c.stake), 0);

  return (
    <div>
      <h2 className="page-title">Portfolio</h2>
      <div className="grid">
        <div className="acct"><div className="label">Open trades</div><div className="amount">{contracts.length - closed.length}</div></div>
        <div className="acct"><div className="label">Closed trades</div><div className="amount">{closed.length}</div></div>
        <div className="acct">
          <div className="label">Net profit/loss</div>
          <div className={`amount ${net >= 0 ? "pos" : "neg"}`}>{net >= 0 ? "+" : ""}{fmt(net)}</div>
        </div>
      </div>
      <h3 className="section-title">Trade history</h3>
      <div className="panel"><ContractList contracts={contracts} /></div>
    </div>
  );
}
