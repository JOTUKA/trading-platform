import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);

const LABEL = { pending: "Pending", completed: "Completed", failed: "Failed", rejected: "Rejected" };

export default function Wallet() {
  const { token } = useAuth();
  const { wallet, refreshWallet } = useOutletContext();
  const [tab, setTab] = useState("deposit");
  const [cfg, setCfg] = useState(null);
  const [list, setList] = useState([]);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = () => api("/payments", { token }).then((d) => setList(d.payments)).catch(console.error);

  useEffect(() => {
    api("/payments/config", { token }).then(setCfg).catch(console.error);
    load();
  }, []);

  const pendingDeposit = list.some((p) => p.kind === "deposit" && p.status === "pending");
  useEffect(() => {
    if (!pendingDeposit) return;
    const id = setInterval(async () => {
      await load();
      refreshWallet();
    }, 2000);
    return () => clearInterval(id);
  }, [pendingDeposit]);

  const switchTab = (t) => {
    setTab(t);
    setError("");
    setNotice("");
    setAmount("");
  };

  const amt = Number(amount);
  const kes = cfg && amt > 0 ? (tab === "deposit" ? Math.ceil(amt * cfg.kesPerUsd) : Math.floor(amt * cfg.kesPerUsd)) : null;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api(`/payments/${tab === "deposit" ? "deposits" : "withdrawals"}`, {
        method: "POST",
        token,
        body: { amount: amt, phone, idempotencyKey: uid() },
      });
      setNotice(
        tab === "deposit"
          ? cfg?.provider === "mock"
            ? "Test mode: your deposit will complete automatically in a few seconds."
            : "Check your phone and enter your M-Pesa PIN to complete the deposit."
          : "Withdrawal requested. It will be reviewed and sent to your M-Pesa."
      );
      setAmount("");
      await load();
      refreshWallet();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 className="page-title">Wallet</h2>
      <div className="grid">
        <div className="acct">
          <div className="label">Available balance</div>
          <div className="amount">{wallet ? fmt(wallet.balance) : "..."} <small>{wallet?.currency}</small></div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16, maxWidth: 520 }}>
        <div className="tabs" style={{ marginBottom: 16 }}>
          <button className={tab === "deposit" ? "on" : ""} onClick={() => switchTab("deposit")}>Deposit</button>
          <button className={tab === "withdraw" ? "on" : ""} onClick={() => switchTab("withdraw")}>Withdraw</button>
        </div>

        <form onSubmit={submit}>
          {notice && <div className="toast won">{notice}</div>}
          {error && <div className="error">{error}</div>}

          <label className="field-label" style={{ marginTop: 0 }}>Amount (USD)</label>
          <input
            className="input"
            inputMode="decimal"
            placeholder={cfg ? `Min ${tab === "deposit" ? cfg.minDeposit : cfg.minWithdrawal}` : ""}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {kes && <p className="muted" style={{ marginTop: -6, marginBottom: 14 }}>
            {tab === "deposit" ? "You will pay" : "You will receive"} KES {kes.toLocaleString()} (rate {cfg.kesPerUsd})
          </p>}

          <label className="field-label" style={{ marginTop: 0 }}>M-Pesa number</label>
          <input className="input" inputMode="tel" placeholder="0712345678" value={phone} onChange={(e) => setPhone(e.target.value)} required />

          <button className="btn" disabled={busy || !amount || !phone}>
            {busy ? "Please wait..." : tab === "deposit" ? "Deposit with M-Pesa" : "Request withdrawal"}
          </button>
          {cfg && tab === "withdraw" && (
            <p className="muted" style={{ marginTop: 10 }}>Minimum withdrawal: {fmt(cfg.minWithdrawal)} USD. Requests are reviewed before payout.</p>
          )}
        </form>
      </div>

      <h3 className="section-title">Payment history</h3>
      <div className="panel">
        {list.length === 0 ? (
          <div className="empty" style={{ padding: 20 }}>No payments yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Type</th><th>Amount</th><th>Status</th><th>Receipt</th><th>Date</th></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>{p.kind === "deposit" ? "Deposit" : "Withdrawal"}</td>
                    <td>{fmt(p.amountUsd)} <span className="muted">(KES {p.amountKes.toLocaleString()})</span></td>
                    <td className={p.status === "completed" ? "pos" : p.status === "pending" ? "muted" : "neg"}>{LABEL[p.status]}</td>
                    <td className="muted">{p.receipt || "-"}</td>
                    <td className="muted">{new Date(p.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
