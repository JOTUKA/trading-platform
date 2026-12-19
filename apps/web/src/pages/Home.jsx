import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Copy, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import BalanceCard from "../components/BalanceCard";
import MarketCards from "../components/MarketCards";

const KIND = { dev_credit: "Test funds", deposit: "Deposit", withdrawal: "Withdrawal", withdrawal_refund: "Withdrawal refunded", stake: "Trade stake", payout: "Trade payout", referral: "Referral commission" };
const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function Home() {
  const { user, token } = useAuth();
  const { wallet, refreshWallet } = useOutletContext();
  const [txs, setTxs] = useState([]);
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/signup?ref=${user.referralCode}`;

  const loadTxs = () => api("/wallet/transactions", { token }).then((d) => setTxs(d.transactions)).catch(console.error);
  useEffect(() => { loadTxs(); }, []);

  const addTestFunds = async () => {
    await api("/wallet/dev-credit", { method: "POST", body: { amount: 100 }, token });
    refreshWallet();
    loadTxs();
  };

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div>
      <BalanceCard wallet={wallet} />
      <MarketCards />

      {import.meta.env.DEV && (
        <p style={{ marginTop: 14 }}>
          <button className="btn btn-sm btn-ghost" onClick={addTestFunds}>+ Add $100 test funds (dev only)</button>
        </p>
      )}

      <h3 className="section-title">Recent activity</h3>
      <div className="panel">
        {txs.length === 0 ? (
          <div className="empty" style={{ padding: 20 }}>No transactions yet.</div>
        ) : (
          <table className="table">
            <tbody>
              {txs.slice(0, 8).map((t) => (
                <tr key={t.id}>
                  <td>{KIND[t.kind] || t.kind}</td>
                  <td className="muted">{new Date(t.created_at).toLocaleString()}</td>
                  <td style={{ textAlign: "right" }} className={Number(t.amount) >= 0 ? "pos" : "neg"}>
                    {Number(t.amount) >= 0 ? "+" : ""}{fmt(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h3 className="section-title">Refer and earn</h3>
      <div className="panel">
        <p className="muted" style={{ marginBottom: 12 }}>Share your link. You earn a commission when people you refer trade.</p>
        <div className="copy-row">
          <input className="input" readOnly value={link} />
          <button className="btn btn-sm" style={{ width: 110 }} onClick={copy}>
            {copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy</>}
          </button>
        </div>
      </div>
    </div>
  );
}

