import { useState } from "react";

export default function PaymentTable({ methods, searchable }) {
  const [q, setQ] = useState("");
  const rows = methods.filter((m) => `${m.name} ${m.region}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      {searchable && (
        <input className="input" style={{ maxWidth: 360 }} placeholder="Search payment methods" value={q} onChange={(e) => setQ(e.target.value)} />
      )}
      <div className="scroll-x">
        <table className="table-site">
          <thead>
            <tr><th>Method</th><th>Region</th><th>Deposit (min - max)</th><th>Withdrawal</th><th>Deposit time</th><th>Withdrawal time</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td><strong>{m.name}</strong></td>
                <td>{m.region}</td>
                <td>{m.deposit}</td>
                <td>{m.withdrawal}</td>
                <td>{m.depositTime}</td>
                <td>{m.withdrawalTime}</td>
                <td><span className={`tag ${m.status === "live" ? "live" : "soon"}`}>{m.status === "live" ? "Available" : "Coming soon"}</span></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="muted">No methods match your search.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
