import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export default function Dashboard() {
  const { user, token } = useAuth();
  const [copied, setCopied] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [txs, setTxs] = useState([]);
  const link = `${window.location.origin}/signup?ref=${user.referralCode}`;

  const refresh = async () => {
    const [w, t] = await Promise.all([
      api("/wallet", { token }),
      api("/wallet/transactions", { token }),
    ]);
    setWallet(w);
    setTxs(t.transactions);
  };

  useEffect(() => {
    refresh().catch(console.error);
  }, []);

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const addTestFunds = async () => {
    await api("/wallet/dev-credit", { method: "POST", body: { amount: 100 }, token });
    refresh();
  };

  return (
    <div className="card wide">
      <h2>Welcome{user.fullName ? `, ${user.fullName}` : ""}</h2>
      <div className="grid">
        <div className="stat">
          <div className="muted">Balance</div>
          <h3>{wallet ? `${Number(wallet.balance).toFixed(2)} ${wallet.currency}` : "..."}</h3>
        </div>
        <div className="stat">
          <div className="muted">Open trades</div>
          <h3>0</h3>
        </div>
        <div className="stat">
          <div className="muted">Referral earnings</div>
          <h3>$0.00</h3>
        </div>
      </div>

      {import.meta.env.DEV && (
        <p>
          <button className="btn btn-sm" onClick={addTestFunds}>Add $100 test funds (dev only)</button>
        </p>
      )}

      <h4>Recent activity</h4>
      {txs.length === 0 ? (
        <p className="muted">No transactions yet.</p>
      ) : (
        <table style={{ width: "100%", fontSize: 14 }}>
          <tbody>
            {txs.map((t) => (
              <tr key={t.id}>
                <td>{new Date(t.created_at).toLocaleString()}</td>
                <td>{t.kind}</td>
                <td style={{ textAlign: "right" }}>{Number(t.amount).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h4>Your referral link</h4>
      <div className="row">
        <input className="input" style={{ margin: 0 }} readOnly value={link} />
        <button className="btn btn-sm" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      </div>
    </div>
  );
}
