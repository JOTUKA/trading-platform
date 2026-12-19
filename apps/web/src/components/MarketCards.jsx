import { useNavigate } from "react-router-dom";
import { useMarkets } from "../lib/useMarkets";
import Sparkline from "./Sparkline";

const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function MarketCards() {
  const markets = useMarkets();
  const navigate = useNavigate();

  return (
    <>
      <h3 className="section-title">Most traded markets</h3>
      <div className="market-grid">
        {markets.map((m) => {
          const up = m.change5m >= 0;
          return (
            <button key={m.symbol} className="market" onClick={() => navigate(`/trade?symbol=${m.symbol}`)}>
              <div className="market-head">
                <span className="vol-badge">{Math.round(m.vol * 100)}</span>
                <span className="badge" style={{ marginLeft: 0 }}>1s</span>
              </div>
              <div className="market-name">{m.name}</div>
              <div className="market-price">{fmt(m.price)}</div>
              <div className="market-foot">
                <Sparkline data={m.spark} up={up} />
                <span className={up ? "pos" : "neg"}>{up ? "+" : ""}{m.change5m.toFixed(2)}%</span>
                <span className="muted">(5m)</span>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}
