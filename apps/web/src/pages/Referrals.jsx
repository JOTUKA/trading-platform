import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const fmt = (n, d = 2) =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);

export default function Referrals() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api("/referrals", { token }).then(setData).catch(console.error);
  }, []);

  if (!data) return <p className="muted">Loading...</p>;

  const link = `${window.location.origin}/signup?ref=${data.code}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copy your link:", link);
    }
  };

  return (
    <div>
      <h2 className="page-title">Referrals</h2>

      <div className="grid">
        <div className="acct">
          <div className="label">Commission earned</div>
          <div className="amount pos">{fmt(data.totalEarned, 4)} <small>USD</small></div>
        </div>
        <div className="acct">
          <div className="label">Direct referrals</div>
          <div className="amount">{data.referrals.length}</div>
        </div>
        {data.levels > 1 && (
          <div className="acct">
            <div className="label">Level 2 referrals</div>
            <div className="amount">{data.secondLevelCount}</div>
          </div>
        )}
      </div>

      <h3 className="section-title">Your link</h3>
      <div className="panel">
        <div className="copy-row">
          <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} />
          <button className="btn btn-sm" style={{ width: 110 }} onClick={copy}>
            {copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy</>}
          </button>
        </div>
        <p className="muted" style={{ marginTop: 12 }}>
          You earn {data.level1Percent}% of the stake on every trade your referrals make
          {data.levels > 1 ? `, and ${data.level2Percent}% on trades by the people they refer` : ""}.
          Commission is paid to your wallet automatically when each trade settles, whether it wins or loses.
        </p>
      </div>

      <h3 className="section-title">People you referred</h3>
      <div className="panel">
        {data.referrals.length === 0 ? (
          <div className="empty" style={{ padding: 20 }}>No referrals yet. Share your link to get started.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>User</th><th>Joined</th><th style={{ textAlign: "right" }}>You earned</th></tr>
              </thead>
              <tbody>
                {data.referrals.map((r) => (
                  <tr key={r.id}>
                    <td>{r.email}</td>
                    <td className="muted">{new Date(r.joinedAt).toLocaleDateString()}</td>
                    <td style={{ textAlign: "right" }} className="pos">{fmt(r.earned, 4)}</td>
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
