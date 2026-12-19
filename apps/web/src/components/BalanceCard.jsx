import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, TrendingUp, ArrowDownToLine } from "lucide-react";

export default function BalanceCard({ wallet }) {
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(false);
  const amount = wallet
    ? new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(wallet.balance)
    : "...";

  return (
    <div className="balance-card">
      <div className="bal-top">
        <div className="seg">
          <button className="on">Real</button>
          <button disabled title="Coming soon">Demo</button>
        </div>
        <button className="btn-ghost-light" onClick={() => setHidden(!hidden)} aria-label="Toggle balance">
          {hidden ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      <div className="bal-row">
        <div>
          <div className="bal-label">Total trading value</div>
          <div className="bal-amount">{hidden ? "****" : amount} <small>{wallet?.currency}</small></div>
        </div>
        <div className="bal-actions">
          <button className="round-btn" onClick={() => navigate("/trade")}>
            <span><TrendingUp size={22} /></span>Trade
          </button>
          <button className="round-btn outline" onClick={() => navigate("/wallet")}>
            <span><ArrowDownToLine size={22} /></span>Deposit
          </button>
        </div>
      </div>
    </div>
  );
}
