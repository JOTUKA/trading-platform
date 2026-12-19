import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Smartphone, CreditCard, Bitcoin, Wallet, Bot, FlaskConical, Copy, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const KIND = { dev_credit: "Test funds", deposit: "Deposit", withdrawal: "Withdrawal", stake: "Trade stake", payout: "Trade payout", referral: "Referral commission" };

export default function Home() {
  const { user, token } = useAuth();
  const { wallet, refreshWallet } = useOutletContext();
  const navigate = useNavigate();
  const [txs, setTxs] = useState([]);
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/signup?ref=${user.referralCode}`;
  const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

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

  const isNew = txs.length === 0;

  return (
    <div>
      <div className="banner">
        <div>
          <h2>{isNew ? "Make your first deposit" : `Welcome back, ${user.fullName?.split(" ")[0] || "trader"}`}</h2>
          <p>{isNew ? "Fund your account to start trading synthetic indices." : "Jump back into the markets."}</p>
          <button className="btn btn-sm btn-accent" onClick={() => navigate(isNew ? "/wallet" : "/trade")}>
            {isNew ? "Deposit now" : "Start trading"}
          </button>
        </div>
      </div>

      <div className="chips">
        <strong>Ways to deposit</strong>
        <span className="chip"><Smartphone size={16} /> M-Pesa</span>
        <span className="chip"><CreditCard size={16} /> Card</span>
        <span className="chip"><Bitcoin size={16} /> Crypto</span>
      </div>

      <h3 className="section-title">My accounts</h3>
      <div className="grid">
        <div className="acct">
          <div className="acct-icon"><Wallet size={20} /></div>
          <div className="label">Real account</div>
          <div className="amount">{wallet ? fmt(wallet.balance) : "..."} <small>{wallet?.currency}</small></div>
        </div>
        <div className="acct disabled">
          <div className="acct-icon"><FlaskConical size={20} /></div>
          <div className="label">Demo account <span className="badge">Soon</span></div>
          <div className="amount">10,000.00 <small>USD</small></div>
        </div>
        <div className="acct disabled">
          <div className="acct-icon"><Bot size={20} /></div>
          <div className="label">Trading bots <span className="badge">Soon</span></div>
          <div className="amount">0 <small>active</small></div>
        </div>
      </div>

      {import.meta.env.DEV && (
        <p style={{ marginTop: 14 }}>
          <button className="btn btn-sm btn-ghost" onClick={addTestFunds}>+ Add $100 test funds (dev only)</button>
        </p>
      )}

      <h3 className="section-title">Recent activity</h3>
      <div className="panel">
        {isNew ? (
          <div className="empty" style={{ padding: 20 }}>No transactions yet.</div>
        ) : (
          <table className="table">
            <tbody>
              {txs.map((t) => (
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
