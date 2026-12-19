import { useEffect, useRef, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { quotePayout } from "@platform/engine/contracts";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { useTicks } from "../lib/useTicks";
import PriceChart from "../components/PriceChart";
import DigitStats from "../components/DigitStats";
import ContractList from "../components/ContractList";

const PAIRS = {
  overunder: {
    label: "Over/Under",
    range: [1, 8],
    left: { type: "DIGITUNDER", label: "Under", cls: "down" },
    right: { type: "DIGITOVER", label: "Over", cls: "up" },
  },
  evenodd: {
    label: "Even/Odd",
    range: null,
    left: { type: "DIGITEVEN", label: "Even", cls: "down" },
    right: { type: "DIGITODD", label: "Odd", cls: "up" },
  },
  matchdiff: {
    label: "Match/Differ",
    range: [0, 9],
    left: { type: "DIGITDIFF", label: "Differs", cls: "down" },
    right: { type: "DIGITMATCH", label: "Matches", cls: "up" },
  },
};

const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const range = ([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);

export default function Trade() {
  const { token } = useAuth();
  const { wallet, refreshWallet } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [config, setConfig] = useState(null);
  const [category, setCategory] = useState("overunder");
  const [barrier, setBarrier] = useState(5);
  const [duration, setDuration] = useState(1);
  const [stake, setStake] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [contracts, setContracts] = useState([]);
  const prev = useRef({});

  const symbol = params.get("symbol") || "VX100";
  const ticks = useTicks(symbol);
  const last = ticks.length ? ticks[ticks.length - 1].p : null;
  const pair = PAIRS[category];

  const stakeNum = Number(stake);
  const stakeOk =
    config &&
    Number.isFinite(stakeNum) &&
    stakeNum >= config.minStake &&
    stakeNum <= config.maxStake &&
    Math.round(stakeNum * 100) / 100 === stakeNum;
  const quote = (side) =>
    stakeOk ? quotePayout(side.type, pair.range ? barrier : null, stakeNum, config.houseEdge) : null;

  const loadContracts = async () => {
    const d = await api("/contracts?limit=20", { token });
    for (const c of d.contracts) {
      if (prev.current[c.id] === "open" && c.status !== "open") {
        setResult(c);
        refreshWallet();
      }
      prev.current[c.id] = c.status;
    }
    setContracts(d.contracts);
  };

  useEffect(() => {
    api("/contracts/config", { token }).then(setConfig).catch(console.error);
    loadContracts().catch(console.error);
  }, []);

  const hasOpen = contracts.some((c) => c.status === "open");
  useEffect(() => {
    if (!hasOpen) return;
    const id = setInterval(() => loadContracts().catch(console.error), 1000);
    return () => clearInterval(id);
  }, [hasOpen]);

  const pick = (k) => {
    setCategory(k);
    const r = PAIRS[k].range;
    if (r) setBarrier((b) => Math.min(Math.max(b, r[0]), r[1]));
  };

  const bump = (d) => {
    const next = Math.round(((stakeNum || 0) + d) * 100) / 100;
    setStake(String(Math.max(config?.minStake || 0.5, next)));
  };

  const buy = async (side) => {
    setError("");
    setResult(null);
    setBusy(true);
    try {
      await api("/contracts", {
        method: "POST",
        token,
        body: {
          symbol,
          type: side.type,
          barrier: pair.range ? barrier : undefined,
          stake: stakeNum,
          durationTicks: duration,
          idempotencyKey: uid(),
        },
      });
      refreshWallet();
      await loadContracts();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="trade-head">
        <select className="select" value={symbol} onChange={(e) => setParams({ symbol: e.target.value })}>
          {(config?.symbols || [{ symbol, name: symbol }]).map((s) => (
            <option key={s.symbol} value={s.symbol}>{s.name}</option>
          ))}
        </select>
        <div className="price-big">{last ? fmt(last) : "..."}</div>
      </div>

      <div className="trade">
        <div>
          <div className="panel"><PriceChart ticks={ticks} /></div>
          <h3 className="section-title">Last digit stats <span className="muted">(last 100 ticks)</span></h3>
          <div className="panel"><DigitStats ticks={ticks} /></div>
        </div>

        <div className="panel ticket">
          {result && (
            <div className={`toast ${result.status}`}>
              {result.status === "won"
                ? `Won +${fmt(result.payout - result.stake)}`
                : `Lost -${fmt(result.stake)}`}{" "}
              (exit digit {result.exitDigit})
            </div>
          )}

          <div className="tabs">
            {Object.entries(PAIRS).map(([k, p]) => (
              <button key={k} className={k === category ? "on" : ""} onClick={() => pick(k)}>{p.label}</button>
            ))}
          </div>

          {pair.range && (
            <>
              <div className="field-label">Last digit prediction</div>
              <div className="digit-pick">
                {range(pair.range).map((d) => (
                  <button key={d} className={d === barrier ? "on" : ""} onClick={() => setBarrier(d)}>{d}</button>
                ))}
              </div>
            </>
          )}

          <div className="field-label">Duration (ticks)</div>
          <div className="stepper">
            <button className="step" onClick={() => setDuration(Math.max(1, duration - 1))}><Minus size={16} /></button>
            <span className="step-val">{duration}</span>
            <button className="step" onClick={() => setDuration(Math.min(10, duration + 1))}><Plus size={16} /></button>
          </div>

          <div className="field-label">Stake ({wallet?.currency || "USD"})</div>
          <div className="stepper">
            <button className="step" onClick={() => bump(-1)}><Minus size={16} /></button>
            <input
              className="input"
              style={{ margin: 0, textAlign: "center" }}
              inputMode="decimal"
              value={stake}
              onChange={(e) => setStake(e.target.value)}
            />
            <button className="step" onClick={() => bump(1)}><Plus size={16} /></button>
          </div>
          <div className="chips-row">
            {[1, 5, 10, 25].map((v) => (
              <button key={v} className="chip-btn" onClick={() => setStake(String(v))}>{v}</button>
            ))}
          </div>

          <div className="buy-row">
            {[pair.left, pair.right].map((side) => (
              <button key={side.type} className={`buy-btn ${side.cls}`} disabled={busy || !stakeOk} onClick={() => buy(side)}>
                {side.label}{pair.range ? ` ${barrier}` : ""}
                <small>{quote(side) ? `Payout ${fmt(quote(side))}` : "-"}</small>
              </button>
            ))}
          </div>

          {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
          {config && !stakeOk && stake !== "" && (
            <p className="muted" style={{ marginTop: 10 }}>Stake must be between {config.minStake} and {config.maxStake}.</p>
          )}
          <p className="muted" style={{ marginTop: 12, fontSize: 12 }}>
            Settles on the {duration === 1 ? "next tick" : `${duration}th tick`} after purchase. Trading carries a risk of losing your stake.
          </p>
        </div>
      </div>

      <h3 className="section-title">Recent trades</h3>
      <div className="panel"><ContractList contracts={contracts.slice(0, 10)} /></div>
    </div>
  );
}
