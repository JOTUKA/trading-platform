import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/signup?ref=${user.referralCode}`;

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="card wide">
      <h2>Welcome{user.fullName ? `, ${user.fullName}` : ""}</h2>
      <div className="grid">
        <div className="stat">
          <div className="muted">Balance</div>
          <h3>$0.00</h3>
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
      <h4>Your referral link</h4>
      <div className="row">
        <input className="input" style={{ margin: 0 }} readOnly value={link} />
        <button className="btn btn-sm" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      </div>
      <p className="muted">Trading, wallet and bots are coming in the next phases.</p>
    </div>
  );
}
