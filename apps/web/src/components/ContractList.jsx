import { describeContract } from "@platform/engine/contracts";

const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function ContractList({ contracts }) {
  if (!contracts.length) return <div className="empty" style={{ padding: 20 }}>No trades yet.</div>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr><th>Market</th><th>Contract</th><th>Stake</th><th>Result</th><th>Time</th></tr>
        </thead>
        <tbody>
          {contracts.map((c) => {
            const profit = c.status === "won" ? c.payout - c.stake : -c.stake;
            return (
              <tr key={c.id}>
                <td>{c.symbol}</td>
                <td>{describeContract(c.type, c.barrier)} / {c.durationTicks}t</td>
                <td>{fmt(c.stake)}</td>
                <td>
                  {c.status === "open" ? (
                    <span className="badge" style={{ marginLeft: 0 }}>Open {c.ticksSeen}/{c.durationTicks}</span>
                  ) : (
                    <span className={profit >= 0 ? "pos" : "neg"}>
                      {profit >= 0 ? "+" : ""}{fmt(profit)} (digit {c.exitDigit})
                    </span>
                  )}
                </td>
                <td className="muted">{new Date(c.createdAt).toLocaleTimeString()}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
